# Catch Up Column

A private weekly newspaper you write together with your people. Members write
short updates (with optional photos) through the week, and on each Group's publish
day everything is compiled into one "edition" — delivered in-app, by push, and by
email.

**Audience (set 2026-09-14):** post-grad friend groups first, families second. Six
to ten people who were close in one place and now live in five states; the pain
isn't that they stopped caring, it's that there's no occasion. Families stay a
first-class use case — "The Williams Family Weekly" must still feel native. The
reasoning is [docs/POSITIONING.md](docs/POSITIONING.md); the binding version is
[CLAUDE.md](CLAUDE.md) → Target Audience.

**There are no likes, reactions, comments, follower counts, feed, or ads anywhere
in the schema.** That is the product, not a gap. See CLAUDE.md → Non-features
before proposing any of them — each one has a decision behind it, and advertising
in particular was costed and rejected rather than waved off.

## Status

Feature-complete for 1.0, and in TestFlight (build 10 passed Beta App Review
2026-12-03). Working today: passwordless email-code sign-in (a password is an
optional second way in, set from Profile), 3-screen onboarding, Group creation
with an https invite link that works without the app, the post composer (text
with up to 4 photos), weekly compilation on a 15-minute cron scoped by each
Group's `publish_day`/`publish_time`/`timezone`, the reminder two days before
press, the newspaper-styled edition reader, Resend email and push with per-Group
switches, report / block / take down / remove, and account deletion with
moderator handoff.

**Not shipped yet:** the redrawn illustrations, the real test Groups
([docs/POSITIONING.md](docs/POSITIONING.md) §0), and App Store submission. The
order of the remaining work is [docs/HANDOFF.md](docs/HANDOFF.md) → Next steps.

## Tech Stack

- **Mobile:** React Native 0.86 + Expo SDK 57 (managed workflow), Expo Router 7 with typed routes.
  `(tabs)/_layout.tsx` imports `Tabs` from `expo-router/js-tabs` — the plain
  `expo-router` export is deprecated as of SDK 57.
- **Language:** TypeScript (strict), path alias `@/*` → repo root
- **Backend:** Supabase — Postgres + RLS, Auth, Storage, Edge Functions (Deno)
- **Email:** Resend on both surfaces — edition email through the API from the edge
  function (`RESEND_API_KEY`/`EMAIL_FROM` secrets), auth email (the sign-in code)
  through SMTP configured in the Supabase dashboard. Different config, same vendor;
  only the second is subject to the Auth rate limit. [docs/LAUNCH.md](docs/LAUNCH.md) step 5
- **Push:** Expo Notifications (token registered server‑side, pushes sent from the edge function)
- **Fonts:** Lora (serif) + Jost (UI sans) via `@expo-google-fonts`, identical on every platform
- **Crash reporting:** Sentry (crashes only — no tracing, no replay, no PII); inert until `EXPO_PUBLIC_SENTRY_DSN` is set in the EAS environment
- **OTA:** `expo-updates` + EAS Update, `runtimeVersion.policy: "fingerprint"`

## Repo Layout

```
app/                       Expo Router file-based routes
  (auth)/                  login, signup, onboarding, set-password
  (tabs)/                  home, inbox, post (compose), groups, profile
  group/                   create, join, welcome, [id] detail, editions/
  edition/[id]/            front page + story reader
  +native-intent.tsx       maps https links (/join, /write, /edition) to routes
components/                Reusable UI; composer/, skeletons/, illustrations/
constants/                 colors, typography, layout, motion, strings, icons, loading
hooks/                     auth, composer draft, email code, delivery settings, …
lib/                       supabase client + domain modules (auth, groups, posts,
                           editions, blocks, report, notifications, image, …)
types/                     Shared DB + domain types
supabase/
  migrations/              42 SQL migrations
  templates/               Auth email templates (pasted into the dashboard)
  functions/
    compile-editions/      Cron-driven compile + email + push
    publish-edition-now/   Moderator-only immediate publish
    delete-account/        Auth-aware account deletion
    unsubscribe/           Token-based per-group unsubscribe endpoint
    report-story/          In-app "Report this story" → email to support@
    _shared/               Email rendering, email/push dispatch, reminder notices
design/                    BRAND.md + working docs (illustration rework, multi-photo)
docs/                      HANDOFF (launch order), LAUNCH, PRESUBMISSION, STORE_LISTING, …
web/                       The Vercel site: legal pages, /join, /write, /edition, AASA
scripts/group-zero/        Deno operator script + readout queries for test Groups
assets/                    App icon, splash, notification icon
```

## Getting Started

### Prerequisites

- Node 20.19.4+ (Node 22 recommended — run `nvm use` to pick up `.nvmrc`) and npm.
  Older Node fails at startup with `TypeError: configs.toReversed is not a function`,
  thrown from Metro's config loader.
- Expo CLI (`npx expo` is fine — no global install needed)
- A Supabase project (cloud or local via `supabase` CLI)
- A Resend account + API key (for email delivery)
- Xcode (iOS sim) and/or Android Studio (Android emulator) for native runs

### 1. Install

```bash
npm install
```

### 2. Configure environment

Copy `.env.example` → `.env.local` and fill in your Supabase project values:

```bash
EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon-key>
```

The Supabase client throws at load if either var is missing — fail loud beats silent 401s.

### 3. Apply database migrations

```bash
npx supabase link --project-ref <project-ref>
npx supabase db push --remote
```

> **Supabase CLI v3 (since 2026-11-02):** `npm install` brings the pinned CLI
> (3.0.0), so `npx supabase` runs it. v3 targets the **local** stack unless you
> pass `--remote` (keep it last). The push, the deploys and `secrets set` below
> change your hosted project, so each asks first, default No; in a script,
> pass `--yes`.

This creates all tables, RLS policies, storage buckets (`avatars`, `post-images`, `group-covers`), and the cron job that invokes the compile function every 15 minutes. (The cron reads its URL and secret from Vault; `docs/LAUNCH.md` → Verifying the compile-editions cron.)

### 4. Deploy edge functions

```bash
npx supabase functions deploy compile-editions --use-api --remote   # --use-api: no Docker
npx supabase functions deploy publish-edition-now --use-api --remote
npx supabase functions deploy delete-account --use-api --remote
npx supabase functions deploy unsubscribe --use-api --remote
npx supabase functions deploy report-story --use-api --remote
```

**Merging does not deploy these.** CI type-checks the functions but nothing ships
them — re-run the deploys after any change under `supabase/functions/` (a change
to `_shared/` affects every function that imports it). On 2026-09-24 production
was found still running a 2026-07-11 build, the retired v1 email included; see
`docs/LAUNCH.md` → Deploying edge functions.

Set the function secrets:

```bash
npx supabase secrets set \
  CRON_SECRET=<shared-secret-for-manual-invocations> \
  RESEND_API_KEY=<resend-api-key> \
  FUNCTIONS_PUBLIC_URL=https://<project-ref>.supabase.co/functions/v1 \
  WEB_BASE_URL=https://www.catchupcolumn.com \
  EMAIL_FROM='Catch Up Column <hello@your-verified-domain>' \
  --remote
```

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are injected automatically. `EMAIL_FROM` defaults to the Resend sandbox sender, which is fine for dev but tanks deliverability in production — point it at a verified domain before shipping.

### 5. Run the app

```bash
npx expo start          # dev server
npx expo run:ios        # iOS simulator
npx expo run:android    # Android emulator
```

## Weekly Compilation

`supabase/functions/compile-editions` is the heart of the publishing pipeline. The cron job hits it every 15 minutes; on each run it:

1. Calls the `compile_due_editions` RPC, which finds every group whose publish window falls inside the current tolerance, claims all uncompiled posts for those groups (drafts included), and inserts a new `editions` row linking them. The same tick sends the reminder two days before each slot and the moderators' empty-week note (`_shared/loop-notices.ts`).
2. Fetches the email payload for each newly compiled edition (plus any earlier editions whose previous send failed and still have retry budget).
3. Renders the newspaper‑styled HTML email and sends to each subscribed recipient via Resend.
4. Fans out Expo push notifications to the group's subscribed devices; a tap opens the edition.

Idempotency, per‑group timezone math, push retries, and unsubscribe handling live in the migrations — start from `20260426000007_*`, `20260505000030_*`, `20260505000040_*` and `20260925212248_*` (late-slot wrap).

You can fire the function manually for testing:

```bash
curl -X POST \
  -H "Authorization: Bearer $CRON_SECRET" \
  https://<project-ref>.supabase.co/functions/v1/compile-editions
```

## Design System

The visual language is documented in [design/BRAND.md](design/BRAND.md). Quick reference:

The system is **v2 (2026-07-17), "NYT structure, HeyTea charm"** — the v1 orange /
peach / yellow palette is retired.

- **Palette:** near-monochrome. Ink `#1A1A1A` on warm paper `paperWarm`, structure drawn with `Colors.hairline` rules, and one scarce vermilion `#E8442E` accent confined to bold small-caps kicker/stamp roles — never body copy, fills, or surfaces.
- **Type:** Lora (every serif role) + Jost (all UI chrome), identical on every platform. Pick families from `Typography.families` in [constants/typography.ts](constants/typography.ts) — don't hardcode font names.
- **Tokens:** semantic only. Use `Colors.ink` / `Colors.paperWarm`, never raw hex; use `Layout.padding.*`, `Layout.borderRadius.*`, and `Layout.touchTargetMin` at component sites.
- **Accessibility floor, non-negotiable:** 16px minimum body, ≥48px touch targets (rows ≥56px), high contrast, tested at larger system font sizes.
- **Illustrations** (the paperboy and his dog) live in app chrome only — never inside editions.

## Conventions

- Functional components with hooks; arrow‑function `const` exports.
- Files in kebab‑case (`edition-post.tsx`), components in PascalCase.
- `StyleSheet.create()` colocated at the bottom of each component file.
- Keep components under ~150 lines; break out helpers into `components/` or `lib/`.
- TypeScript strict mode — no inline `any`. DB row/insert/update types live in [types/database.ts](types/database.ts).

## Useful Files

- [CLAUDE.md](CLAUDE.md) — the spec: schema, terminology, audience, non-features, code style. **Start here.**
- [design/BRAND.md](design/BRAND.md) — the visual system, source of truth
- [docs/POSITIONING.md](docs/POSITIONING.md) — strategy: audience, retention, monetization, and the order of work
- [docs/ORGANIZER_PLAYBOOK.md](docs/ORGANIZER_PLAYBOOK.md) — the one page handed to someone starting a Group
- [docs/LAUNCH.md](docs/LAUNCH.md) + [docs/PRESUBMISSION_CHECKLIST.md](docs/PRESUBMISSION_CHECKLIST.md) — the submission runbook and its tickable gates
- [todo.md](todo.md) — what's left
- [bugs.md](bugs.md) — the audit log
- `.claude/skills/` — per-surface conventions (`frontend-design`, `data-layer`, `db-migrations`, `edge-functions`, `verify-changes`); read the matching `SKILL.md` before working in that area
