# Catch Up Column — Bug Audit

Regenerated **2026-06-27** from a fresh four-pass review (Supabase migrations + edge
functions, client data/auth layer, app screens + components, and docs) against the
current working tree. Findings are ordered by severity. File:line references are
clickable in editors that support them.

Later passes are added as dated sections below (newest: the 2026-11-13/14
hardening pass). The 2026-05-05 audit's resolved list, which described the v1
design system, was removed 2026-12-10; git history has it. **What's still open
and not accepted is in "Top-priority list" and "Hardening pass → Open".**

---

## Pre-launch pass — 2026-07-03

A launch-prep review (four parallel audits: edition front-page revamp, backend
security, client bugs, store readiness) plus fixes. **The two "pending deploy"
items below are now confirmed LIVE** — migration `20260627000000` shows as `remote`
in `supabase migration list`, and `compile-editions` is deployed at v13 (2026-06-27)
with the 20-minute tolerance. All four edge functions were verified byte-identical
to the repo via `supabase functions download`.

New this pass — **all fixed in the working tree**, see the dated resolved section:

- **HIGH — cross-group post injection** (`posts` UPDATE had no group-membership
  `WITH CHECK`). Fixed in migration `20260703000000_security_hardening.sql`.
- **MEDIUM — every user's email readable by any authenticated user** (`users`
  SELECT `using(true)`). Fixed via column-privilege revoke + client changes.
- **LOW/MED — `unsubscribe_token` readable by co-members.** Fixed via column revoke.
- **LOW — `prepare_account_deletion` callable directly by `authenticated`.** Revoked.
- **MEDIUM x2 — edition front-page byline & dateline clip** at long names / large
  font scales. Fixed with `flexShrink`/`numberOfLines`.

## ~~Pending deploy~~ — cleared

The 2026-07-03 security-hardening migration is **live**. `docs/PRESUBMISSION_CHECKLIST.md`
Gate 2 records every local migration as having a `remote` counterpart (30 as of
2026-09-24), which includes `20260703000000_security_hardening.sql`. The
coupled client changes shipped in the same tree. Nothing is pending here.

---

## Audit pass — 2026-09-10

A full-repo audit ahead of App Store submission (dependencies, dead code,
client bugs, query cost, delivery). **Fixed in the working tree** — see
[Resolved in the 2026-09-10 pass](#resolved-in-the-2026-09-10-pass).

Two corrections to *this document*, which had drifted:

- **L5 was wrong** (now struck below). It advises dropping `created_by` from
  `createGroup`'s insert "and letting the trigger own it." `groups.created_by`
  has **no DB default** (checked in `001_initial_schema.sql` and
  `20260426000001_fix_group_created_trigger.sql`), and `handle_new_group()`
  reads `new.created_by` to insert the moderator row. Dropping it would insert
  NULL and fail the `group_members.user_id` FK — every group creation would
  break. The column is *required*, not redundant, and RLS already constrains
  it (`with check (created_by = auth.uid())`). L5 is struck below.
- The old "Resolved" list referenced v1 tokens that no longer exist (it was
  removed 2026-12-10).

---

## Late publish slots — 2026-09-25

### ~~H1. A Group publishing at 23:40 or later never auto-publishes~~ — FIXED, live 2026-09-25
- **Where:** `compile_due_editions`, last defined in
  `supabase/migrations/20260525000000_manual_publish.sql:141` (due check),
  `:144` (slot-scoped duplicate guard) and `:167` (the guard's re-check after
  the advisory lock).
- **Found by** the Group Zero readout-queries work (`scripts/group-zero/readout.sql`
  q0 reports it as "SLOT NEVER FIRES"). Confirmed on production 2026-09-24. It
  was never recorded here before.
- The due check compared times of day: `local_now::time >= publish_time and
  local_now::time < publish_time + tolerance`. `time + interval` wraps at
  midnight (`23:45 + 20 min = 00:05`), so at the cron's 20-minute tolerance no
  time of day satisfied both halves for any publish_time ≥ 23:40. The app's
  picker offers 11:45 PM. A Group on that slot only ever published by hand.
- The obvious fix has two traps. A 23:45 window runs to 00:05 on the *next*
  day, where the day-of-week check sees the wrong day. And the duplicate guard
  ("an edition on local_now's date, at or after publish_time") would not
  recognise the 23:45 edition at the 00:00 tick, so the Group would get two
  editions.
- **Fix:** `supabase/migrations/20260925212248_fix_late_publish_slot_wrap.sql`
  adds `due_publish_slot(...)`, which returns the matched slot as a local
  timestamp (today's or yesterday's) or null. `compile_due_editions` now uses
  it for the due check and both guard checks, so all three compare timestamps.
  For every slot before 23:40 the result is identical to the old logic; the PR
  has the production sweep that shows it. `publish_edition_now` has no slot
  logic and is unchanged.
- **Status: live.** Pushed 2026-09-25 22:01 UTC with the owner's approval.
  Verified: both functions' md5s match the PR's expected values, ACLs
  unchanged, all 31 migrations in sync, the helper returns Friday's 23:45 slot
  at Saturday 00:02 and null outside windows, and the first tick after the push
  (22:15 UTC) returned 200 with a clean compile result. `scripts/group-zero/`
  no longer refuses these slots and the readout's q0 warning is gone.
- DST behaviour is unchanged. A slot inside the spring-forward gap (e.g. 02:30
  America/New_York on 2026-03-08) doesn't publish that week. A slot inside the
  fall-back repeat publishes once.

### ~~H2. About 1 in 4 cron ticks times out at pg_net's 5 s default~~ — FIXED, live 2026-09-28
- **Where:** the `compile-editions-every-15-minutes` cron job
  (`supabase/migrations/20260426000007_compile_editions_rpc_and_cron.sql:170`)
  calls `net.http_post` with no `timeout_milliseconds`, so pg_net waits 5000 ms.
- **Seen 2026-09-25:** 6 of the 24 retained ticks (pg_net keeps ~6 h) timed out
  — 16:30, 17:00, 18:00, 18:30, 20:30, 22:00 UTC — with no non-200s. The
  2026-09-24 check saw 11/11 at 200, mostly *before* that day's 15:46 UTC
  function redeploy, so the heavier v2 function may be why. **2026-09-28:** 5
  of 24 (10:30, 11:00, 12:00, 14:00, 15:00 UTC — four on the hour). DNS + TLS
  took ~60 ms of each 5 s; the rest was waiting on the function.
- **Why it matters:** if a timed-out run is cut off rather than finishing
  server-side (still unknown — the dashboard's invocation log answers it), a
  run cut off mid-email leaves the edition claimed but unmarked, and 5 minutes
  later the next tick re-sends it to every recipient; one cut off before it
  compiles loses that tick. At the old 20-minute tolerance, slots on the
  quarter hour (everything the app's picker offers) already got two ticks, but
  a slot 1–10 minutes past a quarter hour got **one** — Castaways' Fri 12:37
  gets only 12:45.
- **Fix:** `supabase/migrations/20260928155710_compile_robustness.sql` sets
  `timeout_milliseconds := 150000` via `cron.alter_job` — Supabase's edge
  function request idle timeout, so pg_net never gives up before the platform
  would. The command is otherwise byte-identical, vault lookups included.
  `compile-editions` now passes `p_tolerance_minutes: 30`: every slot, at any
  minute, gets exactly two in-window ticks (swept on production: 1,440 slots,
  all two; at 20, 960 had one). The slot guard makes the second a no-op — in
  the same sweep all 1,440 second ticks, and a replay of every production
  cron edition, hit it. `scripts/group-zero/` mirrors the 30.
- **Status: live 2026-09-28** (#45). Migration pushed 16:45 UTC; cron row
  `jobid 1`, md5 `29e93a5d…`, carries `timeout_milliseconds := 150000`.
  `compile-editions` deployed 16:45 UTC as v19 (the first attempt returned a
  Supabase-side `500 internal error` and changed nothing; the retry
  succeeded), `verify_jwt` still false, download-and-diff against `main`
  clean, `p_tolerance_minutes: 30`. First tick after both (17:00 UTC — on the
  hour, where four of the five 2026-09-28 timeouts fell): `200`, not timed out.
  **Re-count timeouts** over the next hours — expect 0; a 504 would mean the
  function itself ran past 150 s.

### ~~H3. One Group with an unrecognised timezone fails the compile for every Group~~ — FIXED, live 2026-09-28
- **Where:** `compile_due_editions`' Group loop. Found by the H1 work 2026-09-25.
- The `exists (select 1 from pg_timezone_names …)` filter doesn't protect:
  `EXPLAIN` shows Postgres evaluates each Group's `at time zone` before that
  filter, so one bad `groups.timezone` raises and the whole call fails — every
  Group misses its slot, and the cron only logs a 500. Reproduced read-only on
  production 2026-09-28 with a synthetic `'Mars/Olympus'` row in a CTE:
  `22023: time zone "Mars/Olympus" not recognized`.
- **Fix (same migration):** the loop joins `pg_timezone_names` and every
  conversion reads the zone from the joined row, so an unknown zone can't
  reach one in any plan — a data dependency, not a filter order. Skipped
  Groups are reported in the result's `details` (`reason: 'invalid timezone'`,
  plus the zone). A `check_group_timezone` trigger rejects such a zone on
  insert/update with `invalid_timezone`; `createGroup` then retries on `UTC`
  and the create screen tells the person, with the hour on their own clock.
  Every other behaviour of `compile_due_editions` is byte-identical (the PR
  diffs the body against production's `prosrc`); both production rows pass
  the trigger.
- **Status: live 2026-09-28** (#45, pushed 16:45 UTC): `compile_due_editions`
  md5 `a6080d5d…`, `check_group_timezone` md5 `34d87e6e…` on `groups`
  (insert, and updates of `timezone`). The app's UTC fallback ships with the
  next build (JS, so OTA also reaches it); until then an unknown zone gets
  the trigger's error and the generic "Something went wrong" — no worse than
  before, when such a Group would be created and then break every compile.

---

## Guideline 1.2 work — decided trade-offs, 2026-10-31 to 2026-11-02

Found while building report, block, take-down and the creator hand-over
(#64–#70). Each one is a conscious decision by the owner, recorded here so it
isn't mistaken for an oversight. The operator's side of them is in
`docs/MODERATION.md`.

### ~~G1. Report spam can use up Resend's shared 100/day cap~~ — ACCEPTED for 1.0 2026-10-31
- **Decision (owner, 2026-10-31): accept for 1.0.**
- **Where:** `supabase/functions/report-story/index.ts` (#64), which sends one
  Resend email per report and has no rate limit of its own.
- Resend's free tier allows 100 sends a day and 3,000 a month, and sign-in
  codes, edition email and reports all draw on it (`docs/LAUNCH.md` step 5).
  Any signed-in member can send reports about the stories they can read, as
  fast as they can tap *Send report*. One account could use up the day's sends,
  and then sign-in codes fail for everyone until the next day.
- What limits it today: only a member of the story's Group can report it
  (`verify_jwt`, then the read runs under RLS), and every report names its
  sender, so the operator can see who did it and remove or ban them.
- **Fix (if it happens):** a per-reporter limit in the function (a few an
  hour), or reports on a separate sender or plan.

### ~~G2. Push isn't filtered by blocks, or by an edition that's empty for one person~~ — ACCEPTED for 1.0 2026-11-02
- **Decision (owner, 2026-11-02): accept for 1.0.**
- **Where:** `pushEdition` in `supabase/functions/_shared/edition-dispatch.ts`
  and `get_edition_push_targets` (`20260505000040`).
- Email is filtered for each recipient since #70: someone who blocked every
  writer in an edition gets no email, and an edition whose stories were all
  taken down before its email went out sends none. Push does neither. If B
  wrote an edition alone, C, who blocked B, still gets "Your Group is ready!",
  and so does everyone for an edition emptied by take-downs before the push
  went out. Tapping it opens an edition that reads as empty to them.
- The push carries only the Group's name, so nothing of the blocked person
  reaches C. The cost is one notification that leads nowhere.
- **Fix:** give the push targets the same per-recipient check as the email
  payload (skip a member who can see no story in the edition), and skip the
  push for an edition with no posts.

### ~~G3. A moderator's block also hides stories in a Group they run~~ — BY DESIGN 2026-11-02
- **Decision (owner, 2026-11-02): by design.** *Remove* or *Unblock* covers it.
- **Where:** the posts SELECT policy
  (`supabase/migrations/20261101204252_user_blocks.sql:127`) hides a blocked
  writer's stories from the blocker everywhere, the blocker's own Groups
  included. So a moderator who blocks someone can't see that person's stories
  to take them down from the app. `take_down_post` itself still works.
- The moderator can unblock, take the story down and block again, or remove
  the person, which bans them and deletes their unpublished posts. Their
  published stories stay until someone takes them down, as with any removal.

### ~~G4. Deleting an account removes that person's published stories~~ — KEPT 2026-10-31
- **Decision (owner, 2026-10-31): kept as is.** Found by #65.
- **Where:** `posts.author_id` references `users` with `on delete cascade`
  (`supabase/migrations/001_initial_schema.sql:48`).
- Deleting an account deletes every story its owner wrote, in every Group,
  including stories in published editions. Those editions lose that person's
  sections, and an edition they wrote alone is left with no posts.
  `prepare_account_deletion` deletes their photos too, so the photos in edition
  emails already sent stop loading. The Privacy Policy and Terms promise this:
  deleting your account removes your posts and photos.
- **For moderation:** never use the dashboard's "Delete user" to act on a
  report. It destroys the stories you may need as evidence and frees the email
  address to sign up again. Ban the account in Auth instead
  (`docs/MODERATION.md` step 5).

---

## Medium

### ~~M1. Per-recipient email failures are never retried~~ — ACCEPTED for launch 2026-10-30
- **Decision (owner, 2026-10-30): accept the trade-off for launch.** A
  recipient whose send fails misses that edition's email; the edition still
  reaches them in the app and by push. The fix below stays on file for when
  delivery guarantees matter.
- **Where:** `supabase/functions/_shared/edition-dispatch.ts:154`
- `mark_edition_emailed` is called after the send loop **regardless of `failed > 0`**, and the function never re-attempts the recipients that errored. A transient Resend 4xx/5xx for a subset of members means those members **permanently** miss that edition's email.
- This is a **deliberate trade-off** (the inline comment: "not retrying to avoid duplicate sends") — the edition still arrives in-app and via push. Flagged so it's a conscious decision, not an oversight.
- **Fix (if delivery guarantees matter):** track send state per recipient (e.g. a `edition_email_recipients` table) so a retry sweep can target only the ones that failed, instead of an all-or-nothing per-edition marker.

---

## Low

### ~~L2. EMAIL_FROM defaults to the Resend sandbox sender~~ — RESOLVED 2026-09-22
- **Where:** `supabase/functions/_shared/edition-dispatch.ts:22`
- Falls back to `'Catch Up Column <onboarding@resend.dev>'` when the env var is unset. Fine for dev; tanks deliverability in production.
- **Production was never on the fallback.** Verified 2026-09-22 by comparing the `secrets list` digest (the SHA-256 of the value) against the expected string: `EMAIL_FROM` is exactly `Catch Up Column <hello@catchupcolumn.com>`, and has been since 2026-07-17. The fallback stays in code for dev. Whether Resend has the domain `verified` is a separate check, ~~still open in `docs/LAUNCH.md` step 4~~ — `verified`, read from the Resend dashboard by the owner 2026-10-30 (`docs/LAUNCH.md` step 4).

### ~~L3. Auth init still proceeds if profile creation fails twice~~ — FIXED 2026-10-03
- **Where:** `hooks/use-auth.ts:23`
- `ensureUserProfile` now throws (good) and the hook retries once (added 2026-06-27), but if **both** attempts fail it still `console.warn`s and clears loading, so a brand-new user whose profile row was never created lands on screens that join on `users.id`.
- Intentionally *not* an auto-sign-out (that would log out returning users on a flaky network — their profile already exists, so the failure is harmless). Residual risk is limited to genuinely-new users on a hard RLS/network failure.
- **Why it moved up:** under the Group Zero invite flow every friend is that genuinely-new user.
- **Fix (2026-10-03):** `useAuth` now returns `profileError` and `retryProfile`.
  When both writes fail, `settleProfile` reads the row before deciding:
  present means a returning user on a bad signal, so carry on as before;
  missing means block. If the read fails too, it blocks only an account still
  owing onboarding (brand new, almost certainly no row). A returning user is
  still never locked out over a flaky network, which keeps the original
  no-auto-sign-out reasoning above. While blocked, `app/_layout.tsx` renders
  `ProfileSetupError` instead of the navigator ("Your account is almost
  ready": *Try again*, *Sign out*, and the support address). `ready` is
  false meanwhile, so the redirect gate and the pending-invite auto-join wait,
  and pick up from a fresh navigator once a retry succeeds. Push registration
  now waits for the row too, since `push_tokens.user_id` references it.
- **Not exercised on a device.** Typechecked and linted only. To see it, make
  the profile insert fail for a brand-new account (for example, a
  local stack whose `users` insert policy rejects it) and sign up.

### L4. `fetchThisWeeksBylines` dedupes by author across all of the user's groups
- **Where:** `lib/posts.ts:46`
- Passed all of the user's group ids and dedupes by `author_id` globally, so someone who wrote in two of your groups this week collapses into a single byline carrying their **earliest** timestamp. Acceptable for the Home "this week" strip, but confirm it's intended — a per-group byline would read more accurately.

### ~~L5. `createGroup` still passes `created_by` to the insert~~ — WITHDRAWN 2026-09-10
- **Where:** `lib/groups.ts` (`createGroup`)
- This finding was **incorrect**. `groups.created_by` has no DB default, and
  `handle_new_group()` reads `new.created_by` to create the moderator row —
  so omitting it inserts NULL and breaks group creation with an FK error.
  Passing it is required. The pre-insert `created_by === auth.uid()` assertion
  plus the RLS `with check` are the correct belt-and-braces. **No change.**

### L6. Set a password gets no strong-password suggestion — ACCEPTED for 1.0 (2026-11-30)
- **Device re-check (owner, 2026-11-30, build 10 with the OTA): #77 didn't
  fix it.** Change your password, on an account whose password was already
  saved in the Keychain, showed the read-only Email field but iOS offered no
  Strong Password. The saved password itself was there. **Accepted for 1.0**
  (owner): people type their own password, sign-in autofills, and a password
  is optional. The untried fallback stays an editable username field. Not
  re-checked: a first-time Set a password, and the update prompt after
  *Forgot your password?*. Revisit alongside Sign in with Apple.
- **Update (owner, 2026-11-05): fixed after all,** since the fix rides the
  batched OTA at no extra cost. #77 adds the read-only Email field below.
  Re-check after the OTA. If iOS ignores a non-editable username field, the
  fallback is an editable one, or accepting it again. The 11-05 re-run also
  found no "update saved password" prompt after *Forgot your password?*, from
  the same screen.
- **Decision (owner, 2026-11-04): accept for 1.0.** People type their own
  password; nothing else is affected.
- **Where:** `app/(auth)/set-password.tsx`. The screen has only the
  `newPassword` field, with no `username` field.
- Found on build 10 (PRESUBMISSION Gate 5): iOS neither offered "Use Strong
  Password" nor offered to save the password. The setup is fine. The AASA file
  lists `webcredentials` (live, and in Apple's CDN), `app.json` declares it, a
  universal link opens the app, and the password sign-in screen
  (`components/password-sign-in.tsx`, which has an email field marked
  `emailAddress`) does offer to save. iOS's password AutoFill wants a username
  on the same form to know which account the password belongs to, and that is
  the likely cause. It wasn't confirmed by a fix.
- **Fix (JS only, ships by OTA):** add a read-only field showing the account's
  email, with `textContentType="username"` / `autoComplete="username"`, above
  New password. Re-test on a device.

---

## Minor / hygiene

### N1. `types/database.ts` is hand-written with `Relationships: []`
- **Where:** `types/database.ts`, forcing `as unknown as GroupRowWithMembers` casts in `lib/groups.ts:21`/`:148`.
- **Fix:** generate via `supabase gen types typescript` so joined selects type without casts. (Carried over from the previous audit as #29 — still open.)

### ~~N2. Dead `emptyMail` icon token~~ — FIXED 2026-09-10
- **Where:** `constants/icons.ts`
- It was worse than one token: **ten** of the registry's entries were
  unreferenced (`emptyMail`, `chevronRight`, `chevronLeft`, `emptyInbox`,
  `emptyProfile`, `qr`, and the four `tab*` glyphs that `custom-tab-bar`'s own
  `TAB_META` had superseded). All ten deleted, and the file's stale
  "After Phase 5 …" header rewritten.

### N3. `SnapColumn` disables `react-hooks/exhaustive-deps`
- **Where:** `components/snap-column.tsx:50` — the effect omits `selectedIndex`, so an external change while `visible` stays true won't scroll to match. Still latent (current call sites don't hit the case), but as of 2026-09-10 **ESLint is wired** (`npm run lint`), so this and the four other `eslint-disable` comments now suppress a rule that actually runs — they're real decisions, not decoration. `npm run lint` is at 0 errors; 32 warnings remain (2026-12-10) and are documented as expected in the `verify-changes` skill.

### ~~N4. Post sort uses `localeCompare` on ISO timestamps~~ — FIXED 2026-09-10
- **Where:** `lib/editions.ts` (`fetchEditionWithPosts`) and `app/(tabs)/inbox.tsx` (`buildSections`, which had the same pattern on `published_at`)
- Both now compare `new Date(x).getTime()`.

---

## Hardening pass — 2026-11-13 and 11-14 (#85–#89)

A four-surface review (database, edge functions, app client, dependencies).
Everything under **Fixed** is live: migration `20261113191544` applied,
functions deployed and the OTA published on 2026-11-14.

**Fixed, database (#87):**
- Any moderator could INSERT into `editions` with the server-only delivery
  columns, enough to stall every Group's email and push sweep. The policy and
  the client write grants are gone.
- A post could be filed straight into a published edition, or another Group's.
  The posts INSERT policy now requires `edition_id is null`.
- A user could rewrite their own `users.email`, the address editions are sent
  to. The client UPDATE grant is `display_name`, `avatar_url`, `bio` only.
- Two leftover "group cover images" policies let any signed-in user insert or
  overwrite any object under `avatars/groups/`. Dropped.
- A Group's last moderator could demote themselves, leaving it unmanageable.
  `prevent_last_moderator_demotion` refuses it.
- Invite codes were unique only case-sensitively while joins compare
  case-insensitively. Unique index on `lower(invite_code)`.
- Index on `posts(author_id)`.

**Fixed, edge functions (#88):**
- A run killed between sending and marking could email an edition twice. Each
  send carries a Resend `Idempotency-Key` of `edition-email/<edition>/<user>`.
- No outbound call had a timeout. Resend 15 s, Expo 20 s, and the cron sweep
  stops starting work after 100 s.
- An avatar URL from anywhere was embedded in the email. Only this project's
  public `avatars` bucket is, now.
- An Expo network failure didn't count against the push retry cap.
- `CRON_SECRET` is compared in constant time; every function pins
  `@supabase/supabase-js@2.102.1`.

**Fixed, app (#89):**
- The push-token save failed silently for any token already stored
  (`push_tokens` has no UPDATE policy, and the upsert updated). It inserts or
  does nothing, and reads its error.
- A stored `https://` image URL was handed to the image loader. Only storage
  paths are signed and shown.
- Every `useAuth` mount re-ran the profile upsert. Once per user now.
- A tapped push routes only a UUID. Sentry breadcrumbs drop console arguments.

**Open, none blocking 1.0:**
- **Unsubscribe acts on GET**, so a mail scanner that follows links can
  unsubscribe someone. **Fixed by #127 (2026-12-14) once `unsubscribe` is
  deployed:** the link now opens a confirm page on the site, and only its
  button unsubscribes.
- **Switching Groups in the composer while a draft can't save drops the
  words.** Needs a UX decision.
- **`users.avatar_url` and `groups.cover_image_url` accept any URL** at the
  database level. The app and the email no longer load outside URLs, so this
  is defence in depth.
- ~~**`app/_layout.tsx` set `initialRouteName: '(auth)/login'`,**~~ FIXED
  2026-11-14. It named no child of the root layout, so the router ignored it
  on the phone and the web export failed on it. It was never what kept cold
  start off the tab tree: `app/index.tsx`'s redirect does that. The setting is
  removed rather than corrected, because a valid anchor would put the sign-in
  stack underneath every deep link. Merged in #91 after the 11-14 OTA, so it
  reaches the phone with the second OTA (HANDOFF Step 5).
- **`query-string` / `decode-uri-component` advisory** through expo-router 57
  (GHSA-qr28-fpjm-wq7f, high). Fixed only in SDK 58. Since 2026-12-12 it is in
  `KNOWN` in `dependency-health.yml`, so the weekly check fails only on new
  high/critical advisories; delete the entry with the SDK 58 upgrade (the run
  posts a notice once it's gone). Its neighbour there is zod <4.6.6 via
  `@expo/cli` (GHSA-mrhx-c7xc-m3w5, dev CLI only, never on a phone): the
  `@expo/cli` that drops it also bumps expo-constants and
  expo-modules-autolinking and moves the runtime fingerprint, so it goes with
  the final build's `npx expo install --fix`. The same day the fixable ones
  (cross-spawn, glob, terser, node-forge) were updated in the lockfile alone,
  both fingerprints unchanged; plain `npm audit fix` would have moved them.
- **`deno lint` reports 10 existing problems,** so it isn't a CI gate.
  (`edition-dispatch.test.ts` and `loop-notices.test.ts` run in CI since
  2026-12-10.)
- Cosmetic, seen 2026-11-14: the Publish now confirmation says "every sunday
  at 9:00 am" in lowercase; Profile shows "Your account" and a letter avatar
  for a moment before the profile loads.

---

## Latent / defense-in-depth

### D1. Edition-number uniqueness leans on the advisory lock, not the constraint path
- **2026-11-14:** the direct-insert path this warns about did exist (a leftover
  moderator INSERT policy) and is closed by `20261113191544`.
- **Where:** `supabase/migrations/20260525000000_manual_publish.sql:204`
- `max(edition_number)+1` under a per-group `pg_try_advisory_xact_lock` is race-safe for every current writer (all edition inserts go through the locked RPC). It is **not** safe against a hypothetical future direct-insert path that skips the lock. No such path exists today — noted so it isn't introduced unknowingly.

### ~~D2. Auth: minimum password length 6, no email confirmation~~ — LARGELY CLOSED 2026-09-16

Email sign-in codes landed and are now the default for both sign-in and sign-up,
so there is no password-signup path left to create an unverified account: the
code *is* proof of address. `enable_confirmations` can stay off deliberately
rather than undecided. The password-length setting still applies to accounts
created before the change; raising it in the dashboard remains worthwhile but no
longer gates anything. *(2026-09-24: `docs/LAUNCH.md` step 5 records it as
already raised on 2026-08-22 — the two disagree; confirm in the dashboard.)*
**Resolved 2026-09-28: it was already 8** — LAUNCH's 2026-08-22 record was right
and this entry's belief was wrong. 8 stays (decided 2026-09-25, now that anyone
can set a password from Profile), with no composition rules and the app's
`PASSWORD_MIN_LENGTH` matching it. The project is on Free, where leaked-password
protection isn't offered, so the app checks `lib/common-passwords.ts` instead
(LAUNCH step 5 → "Passwords and code lifetime", item 6).

### D3. `users.display_name`/`avatar_url`/`bio` still enumerable by any authenticated user
- **Where:** `users` SELECT policy remains `using (true)` (only the `email` *column* was locked down this pass).
- Deliberately left open: bylines and member previews need display_name/avatar across groups, and scoping the row policy to co-members risks breaking the invite-preview and author-embed paths. Residual is limited to display-name/avatar/bio enumeration, not contact info. Revisit only if profile enumeration becomes a concern.

### D4. Do NOT revoke EXECUTE on `is_group_member` / `is_group_moderator` from `authenticated`
- A prior audit suggested this as a membership-oracle hardening. **It would break the app:** these SECURITY DEFINER helpers are called inside RLS `USING`/`WITH CHECK` expressions, which evaluate with the *querying* role's privileges — revoking EXECUTE from `authenticated` yields "permission denied for function" on every groups/posts/editions/members read. The oracle risk (a boolean membership check) is negligible; leave the default grant in place.

---

## Top-priority list

Rewritten 2026-12-10. The 2026-09-10 list's items are all closed: SDK 57 runs
on a phone (build 10, 2026-11-03), `EMAIL_FROM` was verified (L2), M1 was
accepted, the auth dashboard is set (LAUNCH step 5), and iOS universal links
open build 10 (2026-11-04). `docs/PRESUBMISSION_CHECKLIST.md` is the
submission-day list; this is only the code-side residue.

**Nothing here blocks 1.0.** Open, in rough order:

1. **Hardening pass → Open** (above): unsubscribe acting on GET (fixed by #127
   once `unsubscribe` is deployed), the composer's Group switch dropping
   an unsaved draft, unrestricted `avatar_url` / `cover_image_url`.
2. Accepted for 1.0, revisit after launch: G1, G2, M1, L6.
3. Hygiene: L4, N1, N3, and Android universal links (deferred with Android).

Closed 2026-12-12: **CI's schema lint gated only new errors.** The two
`PGRST301` raises are fixed (`20261212000000_fix_invalid_errcodes.sql`, errcode
`28000`) and `KNOWN` in `ci.yml` is empty, so any schema-lint error fails CI.
Production gets the migration with the next `db push --remote`.

---

## Resolved in the 2026-09-10 pass

Found and fixed in this pass (all typechecked; `npm run lint` at 0 errors;
`deno check` clean). **None of these are verified on a device** — see the
session summary for what still needs a real build.

**Bugs**

- **The Editions list showed an empty grey box instead of every lead photo.**
  `inbox.tsx` passed the raw `posts.image_url` — a *storage path* in a private
  bucket — straight to `<AppImage>`, which can't render it. Every other photo
  surface goes through `EditorialPhoto`/`usePostImageUrl`, which sign first.
  Extracted `components/edition-row.tsx`, which signs its own thumbnail (and is
  memoised, so a list re-render no longer re-signs every row).
- **`getInitials` existed three times and had drifted.** `components/avatar.tsx`
  had the emoji fix (spread to code points); `avatar-picker.tsx` and
  `profile.tsx` still used `part[0]`, so a name starting with an emoji or other
  astral character rendered a broken surrogate half. One copy now, in
  `lib/names.ts`, with a `fallback` argument for the 'CU' placeholder case.
- **The composer could file two posts for one edition.** Autosave debounces at
  1200ms; tapping **Save** inside that window ran while the autosave's `create`
  was still in flight, and `handleSave` read the `existingPost` *state* (still
  null) rather than `existingPostRef`. Both inserted. `handleSave` now waits out
  an in-flight save, claims the save slot, and reads the ref.
- **Dead Expo push tokens were never pruned.** `DeviceNotRegistered` tickets
  (uninstall, revoked permission, reissued token) were counted as ordinary
  failures, so one dead device burned all three of an edition's push attempts
  every week and its row sat in `push_tokens` forever. `pushEdition` now deletes
  those tokens and excludes them from the retry budget — permanent failures
  aren't retriable. Expo requires this.
- **Sign-out left session state behind.** It ran inline in `profile.tsx` against
  `supabase` directly (against the `data-layer` rule that all access goes
  through `lib/`). Now `lib/auth.ts` owns `signOut(userId)`, which drops the
  push token *and* the cached signed URLs before ending the session, and
  `deleteAccount` routes through it.

**Performance**

- **Home ran the app's heaviest query in full to show one edition.**
  `fetchEditionsForUser` was unbounded and embeds every post's whole `body` (the
  lead picker ranks by length), and Home and the Editions tab each ran it
  independently on every focus. It now takes a `limit` (default 60, documented
  as needing pagination before it's raised) and Home passes `{ limit: 1 }`.
- **Signed photo URLs were re-fetched on every mount.** An edition front page
  signed the lead, the secondary and each brief separately, then signed them all
  again on the way back from a story. Now cached per storage path for the
  session in `lib/posts.ts`, expiring a minute before the signature does.

**Bloat**

- `components/illustrations/sketch-border.tsx` — never imported. Deleted.
- Ten unreferenced `constants/icons.ts` tokens. Deleted (see N2).
- `assets/fonts/SpaceMono-Regular.ttf` — Expo-template leftover, referenced
  nowhere. Deleted.
- `react-test-renderer` devDependency — no test runner exists, and it was
  pinned to a React version no longer installed. Removed.
- `formatWeekOf` was duplicated verbatim in `inbox.tsx` and
  `edition/[id]/index.tsx`. Moved to `lib/edition-layout.ts`.
- A `mimeType` field was threaded through three screens and two `lib`
  signatures and **never read** — every upload force-converts to JPEG in
  `resizeImageForUpload`. Removed, which collapsed three single-field wrapper
  types to plain `string | null`.
- `app/group/create.tsx` rendered its cover with RN's `Image` instead of
  `AppImage` (the same inconsistency that was fixed in group detail earlier).
- `package.json` was still named `catchupcolumn-init`.
- **`app/group/create.tsx` imported the `@expo/vector-icons` barrel**
  (`import { Ionicons } from '@expo/vector-icons'`) where every other file uses
  the direct subpath. The barrel re-exports ~20 icon families and each pulls
  its `.ttf` in as an asset, so one line was shipping 17 unused fonts. Switched
  to `@expo/vector-icons/Ionicons`: measured **6.3MB → 4.1MB** of bundled
  assets (20 font files → the 3 the app actually uses).

**Currency / tooling**

- **Expo SDK 54 → 57** (RN 0.81.5 → 0.86.3, React 19.1 → 19.2.3, TS 5.9 → 6.0).
  `npm audit` went 36 → 20 findings and 15 high → 2; the remainder are
  build-toolchain transitives, not shipped code. Two migrations were required:
  `Tabs`/`BottomTabBarProps` now come from `expo-router/js-tabs` (the plain
  `expo-router` export is deprecated), and `app.json` dropped `newArchEnabled`
  and `edgeToEdgeEnabled` (both mandatory now) with `splash` moved into the
  `expo-splash-screen` plugin. `expo-doctor` is 21/21.
- **ESLint is wired** — `eslint-config-expo` flat config, `npm run lint`.
