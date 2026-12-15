---
name: edge-functions
description: Use when adding or editing a Supabase Edge Function in `supabase/functions/` (Deno) — the cron compiler, manual publish, unsubscribe, account deletion, story reports, or the shared email/push dispatch helpers. Catches the session up on the Deno/esm.sh setup, the two client patterns (service-role vs caller-scoped), CORS, the claim/lease delivery model, and deploy/config.
---

# Edge functions & delivery — Catch Up Column

These are Deno functions that run server-side, most with elevated privileges: edition compilation (cron), moderator immediate-publish, unsubscribe, account deletion, and in-app story reports. They call SQL RPCs defined in `supabase/migrations/` and deliver editions via Resend (email) and Expo (push). This is **not** React Native — it's Deno, ESM-only, with its own runtime and types. SQL bodies live in **`db-migrations`**; app-side calls into these functions live in **`data-layer`** (`supabase.functions.invoke` / `lib/editions.ts`).

## Read first (sources of truth, in order)

1. **`supabase/functions/_shared/edition-dispatch.ts`** — the reusable email + push engine. Read this before touching any delivery path; it owns the claim/lease idempotency.
2. **`supabase/functions/_shared/edition-email.ts`** — the email subject/HTML/plain-text renderers (table-based, email-safe, full brand treatment). Design decisions (photos, full content, colophon, subject chain) are documented in the file header; preview fixtures live in `_shared/preview/render-email-fixtures.ts` (dev-only, `deno run --allow-write`).
3. **A function that matches your trigger model:**
   - `compile-editions/index.ts` — cron + manual, `CRON_SECRET` auth, sweeps all pending editions.
   - `publish-edition-now/index.ts` — caller-JWT auth, single edition, then service-role dispatch.
   - `unsubscribe/index.ts` — public and token-based. **GET changes nothing:** it 303-redirects to the confirm page on the site (`web/unsubscribe/`), because Supabase serves a GET's HTML as `text/plain` on its own domain, and a link that acted on GET let mail scanners unsubscribe people. **POST unsubscribes:** the page's button sends `?format=json` (JSON back, CORS for `WEB_BASE_URL`, no preflight), and RFC 8058 one-click from the `List-Unsubscribe` header gets plain text. It only ever turns email off (`unsubscribe_by_token`); the page tells people the way back is the Group page's "Email me each edition" switch (`set_delivery_preferences`), so keep the two names in step.
   - `delete-account/index.ts` — caller-verified then service-role cleanup + auth deletion.
   - `report-story/index.ts` — caller-JWT auth and **caller-scoped only** (no service role): RLS on `posts` is the membership check, so a post the caller can't see is a 404 `post_not_found`. Sends one plain-text Resend email to `SUPPORT_EMAIL` (default `support@catchupcolumn.com`) with `reply_to` = the reporter. Every report spends one send of Resend's daily cap, shared with auth codes and edition email. No reports table — the inbox is the record (`lib/report.ts`). Never log the note.
4. **`supabase/functions/deno.json`** and **`supabase/config.toml`** (`[edge_runtime]`, per-function `verify_jwt`).

## Hard rules

- **Deno, not Node.** Imports are ESM URLs (`import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.102.1'`); the import map is `supabase/functions/deno.json`. **Pin the exact version, the same one in every function, `deno.json` and `scripts/group-zero/`** (since 2026-11-13): a floating `@2` resolves at deploy time, so two deploys of the same commit could run different code. Shared code is imported with explicit `.ts` extensions (`'../_shared/edition-dispatch.ts'`). Env is `Deno.env.get(...)`. The entrypoint is `Deno.serve(async (req) => …)`.
- **Pick the right client — this is the most common mistake:**
  - **Service-role client** (`createClient(url, SERVICE_ROLE_KEY, { auth: { autoRefreshToken: false, persistSession: false } })`) — bypasses RLS; required for the dispatch RPCs granted only `to service_role` (`claim_edition_for_email`, `get_edition_*`, `mark_*`). Use for all worker/cron/dispatch work.
  - **Caller-scoped client** (anon key + `global: { headers: { Authorization: authHeader } }`) — preserves the user's identity so `auth.uid()` resolves inside the RPC. Required when an RPC enforces a per-user check (e.g. `publish_edition_now`'s moderator gate). `publish-edition-now` uses the caller client for the RPC, then a service-role client for dispatch.
  - Using the wrong key fails as a *permissions* error, often silently — verify before debugging anything else.
- **Validate env up front, fail with 500.** Every function reads its env (`SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SUPABASE_ANON_KEY`, `RESEND_API_KEY`, `CRON_SECRET`, optional `FUNCTIONS_PUBLIC_URL`/`EMAIL_FROM`/`WEB_BASE_URL`/`SUPPORT_EMAIL`) and returns a clear 500 if a required one is missing. `SUPABASE_*` are auto-injected; `RESEND_API_KEY` and `CRON_SECRET` are manual secrets. `WEB_BASE_URL` (default `https://www.catchupcolumn.com`) is the base for every link in the edition email — links are https on purpose (Gmail blocks `catchupcolumn://` deep links); the web pages hand off to the app. It must be the **`www`** host, never the apex: the apex 308s to `www` and universal links can only claim `www`, so an apex value quietly stops the email handing off to the app (production had exactly this until 2026-09-22).
- **The colophon's write line** (LOOP_SPEC §4): `Next edition: {day}. Write for it →`, linking to `${WEB_BASE_URL}/write/{group_id}`, which the app's `+native-intent.tsx` opens in the composer and `web/write/` covers without the app. `sendEditionEmail` reads `groups.publish_day` once per edition with the service role (`nextEditionDayOf`) and passes `next_edition_day` + `write_url`; a failed read leaves the line out and never stops a send. A plain weekday on purpose — "tomorrow" would go stale in an email read days later. It names the day only: no prompt, no count of who has written.
- **The email renders each post's blocks.** A post is text with up to 4 photos set into it (`posts.blocks`, design/MULTI_PHOTO_POSTS.md); `get_edition_email_payload` returns `blocks` (null on legacy posts) with `body`, `image_url` and `author_id`. Read them only through `_shared/post-blocks.ts` (`postBlocksOf` → legacy posts become `[photo?, text]`; `photoDisplayPath`) — the Deno mirror of `lib/post-blocks.ts`, kept in step by hand. `edition-email.ts` prints the pieces in reading order: text as paragraphs, photos flat per BRAND §5, no photo credit (removed 2026-12-01, #81 — the byline names the writer; the alt text still does); the plain-text part marks each photo where it sits (`[Photo 2 of 4]`).
- **Edition-email photos are signed at send time, display copy first.** `sendEditionEmail` signs every photo of every post in **one** `createSignedUrls` batch from the private `post-images` bucket (1-year TTL — deliberate: emails are re-read and forwarded), using `photoDisplayPath` (the ~1280px display copy, falling back to the master), and attaches `signed_photo_urls` keyed by photo id. A photo that fails to sign is logged and left out; a send never fails over a photo. Legacy public-URL values are normalized by `toStoragePath` (mirrors `lib/posts.ts`).
- **Each recipient's email leaves out the writers they've blocked** (one-way blocking, `user_blocks`, 20261101204252). `get_edition_email_payload` gives every recipient `hidden_author_ids` — this edition's writers they've blocked — and `sendEditionEmail` filters `posts` per recipient before rendering, so the subject (rendered inside the recipient loop), masthead counts, preheader names and body all match what that person may read. A recipient with nothing left is skipped and logged (by user id, never naming who they blocked), not sent an empty email. A missing field means nothing is hidden, which is what a payload from before the migration looks like — so `db push` first, then deploy the functions; the other order sends unfiltered emails until the push. Photos are still signed once per edition. Nobody else's email changes, the push is untouched (it carries only the Group's name), and an email already sent can't be recalled.
- **An edition with no stories left is marked emailed, not sent.** A take-down (or a writer's account deletion) can empty an edition between a failed send and its retry. `sendEditionEmail` logs it and calls `mark_edition_emailed`, so the sweep stops picking it up instead of looping or mailing an empty paper.
- **Sign only files in the author's own post folder.** The service role bypasses storage RLS, so `attachSignedPhotoUrls` refuses any path that isn't a plain file name inside `<author_id>/posts/<post_id>/`. The database already holds `blocks` to this (`posts_blocks_valid`); the worker's check also covers `image_url`, which stays unconstrained for old builds. Keep the check if you touch photo signing — without it a post could get another member's photo signed into its Group's email.
- **CORS + response helpers are boilerplate — copy them.** Handle `OPTIONS` → `corsHeaders`; reject non-target methods with `json(405, …)`; wrap JSON responses in the `json(status, body)` helper (spreads `corsHeaders` + `Content-Type`). `unsubscribe` has its own `reply()`: JSON for the site's page, plain text for one-click.
- **Authenticate per the trigger model:**
  - Cron/manual-internal (`compile-editions`) → match `Authorization: Bearer <CRON_SECRET>`; `verify_jwt = false` in `config.toml`.
  - User action (`publish-edition-now`, `delete-account`, `report-story`) → require the `Authorization` header, `getUser()` on the caller client, let the RPC (or RLS, for `report-story`'s reads) enforce access.
  - Public link (`unsubscribe`) → no auth, opaque UUID token only; `verify_jwt = false`. Never return HTML from a GET here: Supabase rewrites it to plain text.
- **Delivery is idempotent via claim/lease — never bypass it.** Claim before sending (`claim_edition_for_email` / `claim_edition_for_push`), do the work, then `mark_*` on success or `release_*` on failure. A 5-minute stale claim auto-recovers a crashed worker. **Email sends at most once** (`mark_edition_emailed` after the first attempt; per-recipient failures are logged, *not* retried, to avoid duplicates). **Push retries up to `MAX_PUSH_ATTEMPTS` (3)**, then is marked pushed despite failures — but only *retriable* failures count; dead tokens are pruned and discounted (see below).
- **Trust delivery-provider payloads, not just HTTP status:**
  - **Every outbound `fetch` has a timeout** (`AbortSignal.timeout`: Resend 15 s, Expo 20 s), and the cron sweeps take a `deadline` so they stop starting work before the function is killed (`DISPATCH_BUDGET_MS` in `compile-editions`). A new outbound call needs both.
  - **Each edition email carries `Idempotency-Key: edition-email/<edition_id>/<user_id>`,** so a run killed between sending and `mark_edition_emailed` can't mail anyone twice when the claim is retried (Resend honours a key for 24 hours). A Resend *network* error throws, which releases the claim for the next tick; don't turn it into a per-recipient failure, or an outage marks the edition emailed with nobody mailed.
  - **Only this project's public `avatars` bucket is embedded** (`safeAvatarUrl`). Any other URL in `users.avatar_url` is left out of the email.
  - **Resend** — non-2xx is a hard fail; one POST per recipient.
  - **Expo push** — a 200 can still contain per-ticket errors. Batch ≤ 100 and inspect the `data[]` ticket array (`status: 'ok' | 'error'`), don't assume success from the HTTP code. Tickets come back in request order, so the index identifies the token.
  - **A `DeviceNotRegistered` ticket means delete the token, not retry it.** `details.error === 'DeviceNotRegistered'` (app uninstalled, permission revoked, token reissued) is permanent: `pushEdition` prunes those rows from `push_tokens` and excludes them from the retry budget, so one dead device can't burn all three attempts every week or accumulate garbage rows. Any new push path must do the same — Expo requires it.
- **Reuse `_shared`, don't re-implement.** New delivery logic extends `edition-dispatch.ts`; new email markup extends `edition-email.ts`. Both `compile-editions` and `publish-edition-now` already depend on them.
- **Map RPC exceptions to stable codes.** When an RPC can `raise exception` (e.g. `publish_edition_now`), parse `error.message` for the known codes and return a stable `{ code, status }` (see `mapRpcError` in `publish-edition-now`). The app switches on these.

## `_shared/` inventory

| Export (file) | Use |
| --- | --- |
| `dispatchPendingEmails` (`edition-dispatch.ts`) | Cron sweep: claim + email up to 50 unsent editions. |
| `dispatchPendingPushes` (`edition-dispatch.ts`) | Cron sweep: claim + push editions under the retry cap. |
| `sendEditionEmail` (`edition-dispatch.ts`) | Email one edition to all recipients (mark-once): each gets the stories they haven't hidden by blocking, with a subject to match; a recipient with nothing left is skipped, and an edition with no stories is marked emailed without sending. |
| `pushEdition` (`edition-dispatch.ts`) | Push one edition (batch ≤100, ticket inspection, dead-token pruning, retry accounting). |
| `dispatchSingleEdition` (`edition-dispatch.ts`) | Email + push one edition with the same claim/lease — used by manual publish. |
| `renderEditionEmailHtml` / `renderEditionEmailText` / `renderEditionEmailSubject` (`edition-email.ts`) | Brand-styled email HTML + plain-text part + content-led subject (first titled post → names fallback). Posts render block by block. |
| `postBlocksOf` / `photoBlocksOf` / `photoDisplayPath`, block types (`post-blocks.ts`) | The read side of `lib/post-blocks.ts` for Deno. The only way to read a post's pieces here. |
| `MAX_PUSH_ATTEMPTS`, `EMAIL_FROM` (`edition-dispatch.ts`) | Shared constants. |
| `sendExpoPushBatch` / `pruneDeadPushTokens` / `ExpoPushMessage` (`edition-dispatch.ts`) | The one Expo sender (ticket inspection, dead-token list) and the pruner. Any new push path uses these. |
| `sendEmptyWeekNotes` / `emptyWeekCopy` (`loop-notices.ts`) | The empty-week note (LOOP_SPEC §3b): for each Group `compile_due_editions` skipped with reason `'no posts'`, `claim_empty_week_note` claims the slot's `'empty_week'` notice and returns the moderators; one push, "No paper this week", opening the composer. |
| `isLetter` (`edition-email.ts`) / `editionPushCopy` (`edition-dispatch.ts`) | A one-writer edition is a letter (LOOP_SPEC §3a): kicker, folio, greeting, subject and preheader in the email (counted per recipient after their blocks; the payload's `recipient_user_id` lets the writer's own copy say "your letter"), and "A letter from Ruth" in the push — except to the writer and their blockers (`pushEdition` reads the edition's authors and `user_blocks`). |
| `sendDueReminders` / `reminderCopy` / `REMINDER_LEAD_HOURS` (`loop-notices.ts`) | The reminder before the deadline (LOOP_SPEC §2): `claim_due_reminders` claims each due Group's slot in `group_slot_notices` first, then pushes "Two days to press" (data `compose_group_id`, which the app opens in the composer). Claimed before sending and never released, so a failed send is skipped for the week rather than repeated. Its binding tone rules are in the file header. Tested by `loop-notices.test.ts`. |

## Deploy & local test

```bash
# Local: brings up the API + a hot-reloading functions runtime; Mailpit ([local_smtp], :54324) captures email.
npx supabase start
curl -X POST http://localhost:54321/functions/v1/compile-editions \
  -H "Authorization: Bearer $CRON_SECRET" -H "Content-Type: application/json"

# Deploy — by hand, after merge. --use-api bundles server-side (no Docker).
# CLI v3: --remote last; it asks first (default No), --yes in a script.
npx supabase functions deploy <name> --use-api --remote
```

- **Merging deploys nothing.** CI only type-checks and renders fixtures. Every change under `supabase/functions/` must be deployed by hand, and a `_shared/` change must go to **every importer** — today `compile-editions` and `publish-edition-now` (via `edition-dispatch.ts`; `loop-notices.ts` only through `compile-editions`); `unsubscribe`, `delete-account` and `report-story` import nothing shared. `report-story` keeps its own copy of the Resend call and the `EMAIL_FROM` default on purpose, so edition-delivery changes never put it on the redeploy list. Production sat on a 2026-07-11 build, sending the retired v1 email, until 2026-09-24 because nobody did this.
- **Verify what's live by source, not timestamp.** Download into a scratch worktree and let git diff it — recipe in `docs/LAUNCH.md` → Deploying edge functions. Empty `git status` means production matches `main`.

- **`config.toml` gotcha:** any function not verifying a Supabase JWT needs `[functions.<name>] verify_jwt = false` (set for `compile-editions` and `unsubscribe`). Forgetting it makes cron/public calls 401. `report-story` spells out `verify_jwt = true`; `publish-edition-now` and `delete-account` get the same from the default.
- **Secrets:** set `RESEND_API_KEY` and `CRON_SECRET` (and `EMAIL_FROM`/`FUNCTIONS_PUBLIC_URL`/`WEB_BASE_URL`/`SUPPORT_EMAIL` if overriding) in the Supabase dashboard / `supabase secrets set NAME=value --remote`. They are *not* in `.env`.
- **Email preview:** `deno run --allow-write=preview-out supabase/functions/_shared/preview/render-email-fixtures.ts preview-out` renders fixture editions (thin/full/untitled/long, and `8-posts-4-photos`: eight posts at the four-photo limit plus a legacy post, with signed-URL-length sources — ~45KB in October 2026) to HTML+text with byte sizes (Gmail clips at ~102KB). Eyeball in a browser at 600px and ~375px before shipping renderer changes.
- **Typecheck:** `npm run typecheck` does **not** cover these (`tsconfig.json` excludes `supabase/functions/**`). Use `find supabase/functions -name '*.ts' -print0 | xargs -0 deno check` — not `deno check supabase/functions/**/*.ts`, whose `**` doesn't recurse in non-globstar shells and silently skips `_shared/`.

## Workflow for a function change

1. Read `_shared/edition-dispatch.ts` and the closest existing function for the trigger model.
2. Choose the client(s): caller-scoped for identity checks, service-role for dispatch. Often both, in that order.
3. Reuse `_shared` for delivery; copy the CORS/`json`/env-validation boilerplate.
4. If adding RPCs, define them in a migration first (`db-migrations`) with the right `grant` (`service_role` for workers).
5. Preserve claim/lease idempotency and stable error codes.
6. Set `verify_jwt` in `config.toml` and ensure secrets exist before deploy; smoke-test with `curl` against the local stack.

## Keep this skill alive (self-maintenance)

Before finishing a session that changed how functions are structured or how delivery works — without being asked:

- Update the `_shared/` inventory and hard rules here if helpers, the client patterns, or the claim/lease model changed.
- If a new function is added, note its trigger model and whether it needs `verify_jwt = false`.
- Keep the secrets/env list and the RPC-grant expectations consistent with the `db-migrations` skill.
