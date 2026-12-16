# CLAUDE.md — Catch Up Column

## Project Overview

Catch Up Column is a mobile app where a friend group or a family collaborates on a private weekly newsletter — like a digital Sunday newspaper made by your own people. Members contribute short written entries (with optional photos) throughout the week, and at a set time the app compiles everything into a single "edition" delivered to the whole group.

## Target Audience

**Direction set 2026-09-14.** Full reasoning, and the work it implies, in
[`docs/POSITIONING.md`](docs/POSITIONING.md) — read its §0 (2026-11-13) first; it amends the revenue path and the order of work.

**Primary: post-grad friend groups.** Six to ten people who were close in one place and now live in five states. The pain isn't that they stopped caring — it's that there's no occasion. The group text is dead or it's memes; social media reports that their friends exist, not how they are. Catch Up Column manufactures the occasion.

**The community behind it** is people consciously leaving the attention economy who don't want to lose their friends in the process — the digital-minimalism / r/nosurf / Light Phone world. They supply the *organizer*: the one member who starts a Group and brings in six friends who have never heard of any of that and don't need to.

**Secondary, and still first-class: families.** Grandparents, parents, scattered siblings. Every feature must keep working for a family Group, and "The Williams Family Weekly" must still feel native. This is a generalization of the audience, not a replacement — do not strip family framing out, just stop assuming it.

What this means for the work:

- **The absence of engagement mechanics is the product, not a gap.** There are no likes, reactions, comments, or follower counts anywhere in the schema or migrations, and there is no feed. Never add them and never propose them as an improvement — they are precisely what this audience is leaving. See Non-features below.
- **The accessibility floor is not negotiable, and it isn't "the grandparent feature."** Minimum 16px body, ≥48px touch targets (rows ≥56px), high contrast, tested at larger system font sizes. Family Groups contain grandparents, and large readable type is good editorial design for everyone.
- **Simplicity over capability.** Think "family group text" ease of use, not "SaaS onboarding." A 26-year-old and their grandmother must both get through onboarding without asking anyone for help.

## Tech Stack

- **Frontend:** React Native with Expo (managed workflow) — **SDK 57** (upgraded from 54 on 2026-09-10)
- **Backend:** Supabase (Postgres DB, Auth, Storage, Edge Functions)
- **Email Delivery:** Resend (for sending weekly edition emails)
- **Language:** TypeScript throughout

## Project Structure

```
catch-up-column/
├── app/                    # Expo Router file-based routing
│   ├── (auth)/             # Auth screens (login, signup, onboarding)
│   ├── (tabs)/             # Main tab navigator (4 tabs; the bar draws a raised center "+")
│   │   ├── home.tsx        # Home — brandmark, latest edition, entry to Groups
│   │   ├── inbox.tsx       # "Editions" tab — weekly editions list
│   │   ├── groups.tsx      # "Groups" tab — list of Groups you belong to
│   │   └── profile.tsx     # User profile and settings
│   ├── compose.tsx         # Composer — full-screen modal with Close and Done
│   ├── compose-picker.tsx  # "Write for…" — native sheet the "+" opens
│   ├── edition/[id]/       # Edition reading screens (front page + story reader)
│   ├── group/              # Group create/join/detail screens
│   └── _layout.tsx         # Root layout
│                           # NB: (tabs)/_layout.tsx imports Tabs from
│                           # 'expo-router/js-tabs' — the plain `expo-router`
│                           # export is deprecated as of SDK 57.
├── components/             # Reusable UI components
├── lib/                    # Utilities, Supabase client, helpers
├── hooks/                  # Custom React hooks
├── constants/              # Design tokens: colors, typography, layout, icons, strings
├── design/                 # BRAND.md — visual system source of truth
├── supabase/
│   ├── migrations/         # SQL migration files
│   └── functions/          # Supabase Edge Functions
├── assets/                 # Fonts, images, icons
└── types/                  # Shared TypeScript types
```

## Database Schema

Summary of the live schema. Sources of truth: `supabase/migrations/` (full DDL, RLS, RPCs) and `types/database.ts` (client-visible TS mirror — server-only delivery columns are intentionally absent there).

### users
- `id` (uuid, PK, matches Supabase auth.users.id)
- `display_name` (text, not null)
- `avatar_url` (text, nullable)
- `bio` (text, nullable, max 200 chars)
- `email` (text, not null)
- `created_at` (timestamptz)
- Writes: **the client UPDATE grant is `display_name`, `avatar_url`, `bio` only** (`20261113191544`). `email` is where the edition email goes, so no client can change it

### groups (group newsletters)
- `id` (uuid, PK)
- `name` (text, not null) — e.g. "The Williams Family Weekly"
- `description` (text, nullable)
- `cover_image_url` (text, nullable)
- `publish_day` (int, 0=Sunday..6=Saturday, default 0)
- `publish_time` (time, default '09:00')
- `timezone` (text, not null, default 'UTC') — IANA name; publish_day/time are evaluated in this zone. The `check_group_timezone` trigger rejects a name `pg_timezone_names` doesn't list (`invalid_timezone`); `createGroup` retries once on UTC
- `created_by` (uuid, FK → users.id, never cascades) — when its creator's account is deleted, passes to a remaining member: a moderator first, else the earliest to join (`hand_over_groups`)
- `invite_code` (text, unique, and unique ignoring case since `20261113191544`) — short code for invite links; joins and previews match it case-insensitively
- `created_at` (timestamptz)

### group_members
- `group_id` (uuid, FK → groups.id)
- `user_id` (uuid, FK → users.id)
- `role` (text, 'moderator' | 'contributor')
- `email_subscribed` (boolean, default true) — per-Group edition-email opt-out
- `unsubscribe_token` (uuid, unique) — sole identifier in unsubscribe links. Clients can't read it (column grants)
- `push_subscribed` (boolean, default true) — per-Group push opt-out
- `joined_at` (timestamptz)
- PK: (group_id, user_id)
- Writes: inserts are denied (joins go through `join_group_by_invite_code`), and DELETE is self-only (leave). **The client UPDATE grant is `role` only** (`20261101195502`), so the moderator policy can't reach anyone's delivery flags or token. A member changes their own `email_subscribed` / `push_subscribed` with `set_delivery_preferences` ("Your delivery" on the Group page); the unsubscribe link can only turn email off. A Group's last moderator can't be demoted (`prevent_last_moderator_demotion`) or removed

### group_bans (people removed from a Group)
- `group_id` (uuid, FK → groups.id, cascade delete)
- `user_id` (uuid, FK → users.id, cascade delete) — the removed person; `join_group_by_invite_code` refuses them
- `banned_by` (uuid, nullable, FK → users.id, set null on delete) — the moderator who removed them; null when an operator did
- `created_at` (timestamptz)
- PK: (group_id, user_id)
- RLS: SELECT for the Group's moderators only. No direct writes — `remove_group_member` / `operator_remove_group_member` add a row, `unban_group_member` deletes it

### posts
- `id` (uuid, PK)
- `group_id` (uuid, FK → groups.id)
- `author_id` (uuid, FK → users.id)
- `title` (text, nullable, max 80 chars) — optional headline; UI falls back to a "From {first name}" byline
- `blocks` (jsonb, nullable) — the post as one flow of text with up to 4 photos, in reading order: `{type:'text', text}` and `{type:'photo', id, path, display_path, width, height}` (design/MULTI_PHOTO_POSTS.md). Null on posts written before multi-photo (2026-10-03) or by builds that predate it — always read through `postBlocksOf()` (`lib/post-blocks.ts`), which turns those into `[photo?, text]`. The `posts_blocks_valid` CHECK enforces the shape, ≤ 4 photos, and that every photo path is a file in the author's own `<author_id>/posts/<post_id>/` folder
- `body` (text, not null) — derived from `blocks` on every save (`toPostFields`): the text pieces joined by a blank line. Still required non-empty to file
- `image_url` (text, nullable) — derived the same way: the first photo's print-master path. The only photo of a pre-multi-photo post
- `edition_id` (uuid, nullable, FK → editions.id) — null until compiled
- `filed_at` (timestamptz, nullable, default now()) — when the writer last pressed Done; null on a draft not filed or edited since (LOOP_SPEC §2). **The compiler ignores it** — drafts go to press too. It drives the reminder's cases and Home's bylines (filed stories only). The default means "filed" for builds that never send it, so the composer always sends it explicitly (`hooks/use-composer-draft.ts`)
- `created_at` (timestamptz)
- `updated_at` (timestamptz)
- RLS INSERT: a new post must be a draft — `edition_id is null` (`20261113191544`). Only the compile and publish RPCs attach a post to an edition
- RLS SELECT: members of the post's Group, **minus anyone the reader has blocked** (`is_blocked_by_caller(author_id)`). Every app read goes through it — front page, reader, Editions list, Home, this-week bylines, deep links — and so does the `post-images` read policy, so a blocked writer's photos can't be signed either. No screen filters blocks itself

### editions (compiled weekly newsletters)
- `id` (uuid, PK)
- `group_id` (uuid, FK → groups.id)
- `edition_number` (int, not null)
- `published_at` (timestamptz)
- `created_at` (timestamptz)
- Delivery tracking (server-only, not in `types/database.ts`): `emailed_at`, `email_attempts`, `email_claim_at` and `pushed_at`, `push_attempts`, `push_claim_at` — sent-marker, retry count, and worker-claim timestamp for email and push respectively
- Writes: none from a client (`20261113191544`). Only `compile_due_editions`, `publish_edition_now` and the service role write editions

### group_slot_notices (once-per-slot markers, 2026-12-01)
- `group_id` (uuid, FK → groups.id, cascade delete), `slot_at` (timestamptz — the publish slot), `kind` (`'reminder'` | `'empty_week'`), `sent_at`
- PK: (group_id, slot_at, kind) — a notice goes out at most once per Group, slot and kind however many cron ticks fall in its window
- Service-role only: RLS on, no policies, client grants revoked

### push_tokens
- `user_id` (uuid, FK → users.id, cascade delete)
- `token` (text, not null) — device push token
- `platform` (text, 'ios' | 'android' | 'web')
- `created_at` (timestamptz)
- PK: (user_id, token)

### user_blocks (one-way blocks, 2026-11-01)
- `blocker_id` (uuid, FK → users.id, cascade delete)
- `blocked_id` (uuid, FK → users.id, cascade delete)
- `created_at` (timestamptz)
- PK: (blocker_id, blocked_id); CHECK `blocker_id <> blocked_id`
- RLS: SELECT, INSERT and DELETE only where `blocker_id = auth.uid()`; no UPDATE (no grant either), nothing for anon. The blocked person can't read, forge or lift a row, so they can never tell they were blocked. Not tied to a Group: it hides the person's stories in every Group the two share. Exempt on purpose: the edition push (Group name only — a one-writer edition's push names its writer, so their blockers get the Group-name line instead), the roster (the blocker's view shows "Blocked" and "Unblock"), and emails already sent

### Notable RPCs
`compile_due_editions` (cron compilation, slot-scoped duplicate guard; skips and reports a Group with an invalid timezone), `due_publish_slot` (service-role helper: the slot a tick falls in, matched on timestamps so late slots don't wrap at midnight), `publish_edition_now` (moderator-only immediate publish, shares the compile lock), `join_group_by_invite_code` (refuses a removed person with `removed_from_group` — P0002 on purpose, so builds from before 2026-10-30 read it as an inactive invitation and drop the pending invite), `get_invite_preview` (anon-callable invite preview for the app's signed-out invitation and the web join page: name/description/cover/member count, and since `20261130120000` a member sample of first names and avatars only — empty for a signed-in removed caller), `get_invite_preview_details` (authenticated: adds cadence, is_member, is_removed, member sample — empty for a removed caller), `delete_group_as_moderator`, `remove_group_member` (moderator-only eject; also deletes the removed member's uncompiled posts and their photos, and bans them — delegates to `operator_remove_group_member`), `operator_remove_group_member` (service-role: the removal plus the ban, without the moderator checks — the operator's tool for acting on a report; also bans someone who already left), `unban_group_member` (moderator-only "Let back in": deletes the ban, re-adds no one), `set_delivery_preferences` (the caller's own email and push switches for one Group; a null flag is left as it is; `not_a_member` if they aren't in it), `take_down_post` (moderator-only "Take down this story": any post in their Group, published or not, with its photo files — emails already sent keep the words but their photos stop loading; delegates to `operator_take_down_post`), `operator_take_down_post` (service-role: the same without the moderator checks, returning what it deleted — the operator's tool for acting on a report; runbook in `docs/MODERATION.md`), `prepare_account_deletion` (service-role, called by `delete-account`; hands the leaver's Groups over through `hand_over_groups`, which the `on_user_deletion` trigger also runs on every `public.users` delete, dashboard included — so no deletion path takes a Group that still has members), `claim_due_reminders` (service-role, called by `compile-editions` every tick: claims the reminder in `group_slot_notices` for each Group whose next slot is 48h out and returns who to push — skips one-member Groups, push-off members, members with no device and members who have filed; each row carries their unfiled draft if any and the first names of who *has* filed, minus anyone they've blocked), `claim_empty_week_note` (service-role, called by `compile-editions` for each Group it just skipped for having no posts: claims the slot's `'empty_week'` notice and returns the moderators to push, unless the Group has one member, published already that week, or has a post now), `get_edition_email_payload` (service-role; feeds the email renderer, each post with its `blocks` and `author_id`, and each recipient with `hidden_author_ids` — the edition's writers they've blocked, whose stories the worker leaves out of their email), `is_blocked_by_caller` (the posts SELECT policy's block test; answers only for the caller, so nobody can ask who blocked whom). Full definitions in `supabase/migrations/`.

## Key Terminology

Use this language consistently in code, UI, and comments:
- **Group** — a group newsletter (not "column" or "channel")
- **Edition** — a compiled weekly issue of a Group
- **Contributor** — a member of a Group who writes posts
- **Moderator** — the Group creator/admin
- **Post** — a single written entry by one contributor for one edition

**Audience vocabulary.** The app serves friend groups and families equally, so
user-facing copy must not assume either:
- **"your people"** — the default. Warm, true for both, and already the house phrase
  (`web/index.html`, the edition-email footer).
- **"family and friends"** — when you need to be explicit.
- **"family"** — only when the sentence is literally about a family.
- **Never "loved ones"** — greeting-card register, wrong for someone writing to
  college friends.

The migration landed 2026-09-16 — app strings, the landing page, the store
listing, `design/BRAND.md` §8, and the `frontend-design` skill all follow this
now, so **match the surrounding code**. The remaining "family" hits in the tree
are deliberate: the rotating Group-name example
(`Strings.groupCreate.nameExamples`), and "family and friends" in the privacy
policy and terms, which is the sanctioned explicit form.

## MVP Features (in priority order)

1. **Auth** — Passwordless by default since 2026-09-16: sign-up and sign-in both send a 6-digit email code (`signInWithOtp` / `verifyOtp`, `hooks/use-email-code.ts`). Only sign-up can create an account, and its one button, "Agree and email me a code", is the agreement to the Terms. It records `terms_accepted_at` and `terms_version` (`TERMS_VERSION` in `lib/auth.ts`, bumped with the Terms) in the new user's metadata. Codes are valid 10 minutes. Since 2026-09-25 a password is an **optional** second way in, set from Profile (`setPassword` in `lib/auth.ts`, `app/(auth)/set-password.tsx`) and used behind "Use a password instead" — never in onboarding, never prompted. Every account already has a random password hash (GoTrue stores one for code sign-ups too), so never ask for the "current password"; an emailed reauthentication code proves identity when GoTrue asks for one. "Forgot your password?" is a code sign-in, then set-password — there is no reset link. Supabase renders sign-in from **Magic Link**, sign-up from **Confirm signup**, and the confirm-it's-you code from **Reauthentication** — all in `supabase/templates/`, all must carry `{{ .Token }}`. Code length, code lifetime and minimum password length are each one number shared by the app and the dashboard (docs/LAUNCH.md step 5). Keep onboarding to 3 screens max: create account → set display name & avatar → create or join a Group.
2. **Group creation & invites** — Moderator creates a Group, gets a shareable invite link/code. Others join via that link: `https://www.catchupcolumn.com/join/{code}` (`buildInviteLink`), a universal link that `app/+native-intent.tsx` maps to `app/group/join`, and without the app `web/join/` names the Group and hands over the code.
3. **Post composer** — One writing area, like Substack or Google Docs: an optional headline, then plain text with up to 4 photos (`MAX_POST_PHOTOS`) set into it — "Add a photo" inserts at the cursor, and the calendar button inserts today's date on its own line; no captions, no rich text in v1. Native blocks (`lib/composer-blocks.ts`, `hooks/use-composer-draft.ts`, `components/composer/`); every save writes `toPostFields` of the blocks, so `body`/`image_url` never drift from `blocks`. Autosaves (needs words — a post is writing first); it is a full-screen modal (`app/compose.tsx`) with "Close" at the top left (lands the last save and leaves) and "Done" at the top right, the one finishing action (files and closes; the FILED stamp only on the week's first Done). Photos upload as they're inserted, and a removed photo's files are deleted after the save that drops it. Posts are tied to the current (unpublished) edition window. The rules are BRAND §9 → "The composer".
4. **Weekly compilation** — A Supabase Edge Function runs on a cron schedule, groups all uncompiled posts for each Group into an Edition, and triggers delivery. The same tick sends the reminder two days before a Group's slot ("Two days to press", push only, one per member per cycle; `_shared/loop-notices.ts`), and when a slot is skipped for having nothing in it, one quiet push to the moderators only ("No paper this week"). A one-writer edition goes out as a letter in the email and push.
5. **Inbox / reading view** — Newspaper-styled layout showing the latest Edition. Each contributor's post is a "section." Prioritize readability and warmth.
6. **Email delivery** — When an Edition publishes, send an email to all Group members (via Resend) except those who turned that Group's email off — "Your delivery" on the Group page has a switch for the email and one for the notification. The email is a first-class design surface: full content including photos (signed URLs, 1-year TTL), brand-styled newspaper layout, content-led subject, and https links to `WEB_BASE_URL` (`https://www.catchupcolumn.com` — `www`, never the apex). Its colophon carries one way back in, "Next edition: Sunday. Write for it →" (`/write/{group_id}`: the composer in the app, `web/write/` without it — a signpost, not a web composer). See `supabase/functions/_shared/edition-email.ts` and the `edge-functions` skill.

## Non-features

Three lists that are often confused. The first is permanent; the second is waiting on evidence; the third is sequencing.

**Deliberately never.** Proposing these is a misread of the product:

- Likes, reactions, comments, follower/view counts, streaks, or any other engagement metric. (A letter to the editor is not a comment — see "To be tested" below.)
- A feed, an algorithm, or any reading surface that isn't a compiled Edition
- Public posts, discovery, stranger pairing, public Groups
- Ads, data sale, or engagement-based monetization — third-party advertising was
  costed and rejected on 2026-09-15 (it needs ~10x the users of the print path for
  the same money, and requires per-recipient tracking the privacy policy promises
  does not exist). The arithmetic is in [`docs/POSITIONING.md`](docs/POSITIONING.md)
  §5 so it doesn't get relitigated. The Volume offer in the edition email is a
  house ad for our own object, not an exception to this.
- Writing prompts **from the app** and timed exercises. A question posed by one of the Group's own people is content, not a prompt — see "To be tested" below. Home's rotating motto and "Write for this week" lines were removed on 2026-11-08 because they had drifted into prompts; Home's only invitation now is the plain "Write yours" link in the this-week strip
- AI "write for you" — the writing being yours is the entire point

**To be tested (reopened 2026-11-13 — do not build until the test Groups say so).** Reasoning in [`docs/POSITIONING.md`](docs/POSITIONING.md) §0:

- **Letters to the editor** — a short reply to a story that prints in the next Edition. Nothing is delivered before the paper is; the week's delay is the point. Built after the test Groups have run a few editions.
- **Sections of the paper** posed by members — a question of the week, an advice column, a survey, classifieds. Tried by hand first (the organizer files a story titled "Question of the week"); nothing is built until a Group picks one up unprompted.

**Not yet, but planned:**

- **The monthly print edition — the lead revenue path as of 2026-11-13.** A month of a Group's paper, printed and mailed to anyone the buyer names, paid monthly. Not yet costed. POSITIONING.md §0.
- Physical print — the Volume: the primary revenue path from 2026-09-14, now the yearly gift behind the monthly paper. A bound volume of ~12 editions, sold as an object for $89–99, never as access. Print-on-demand (Lulu's API: no setup fees, no inventory, dropship) removes the operational objection that briefly got this deferred. Nothing is ever withheld from a Group that doesn't buy. See [`docs/POSITIONING.md`](docs/POSITIONING.md) §5.
- **Friends distribute, families pay.** The revenue evidence in this category (Storyworth, Remento) is all family/gift purchase; no friend-group social app was found with meaningful direct revenue. This does **not** reverse the friends-first audience decision — friend groups are how users arrive, families are who buys the artifact, and the product already serves both first-class. POSITIONING.md §5.
- Subscriptions **for access** — ruled out, not deferred. (Amended 2026-11-13: recurring payment for a physical object, like the monthly print edition, is allowed; nothing is ever withheld from a Group that doesn't buy.) Freemium converts at 2–5%, and reaching the same revenue that way needs ~25x the user base. See POSITIONING.md §5.
- Web composer — write without installing the app, via magic link from the weekly email. Gated on evidence; §4.
- Templates for post layouts
- Personalized reading recommendations

## Design & UX Guidelines

The full visual system lives in `design/BRAND.md` (source of truth for design decisions — update it as decisions evolve), with token values in `constants/`. The `frontend-design` skill (`.claude/skills/frontend-design/`) catches a session up before UI work. Headlines:

- **Accessibility first.** Minimum 16px body text, 48px touch targets (rows ≥56px), high contrast. Vermilion text only in bold small-caps kicker/stamp roles, never body copy. Test with larger system font sizes.
- **Editorial aesthetic (v2, 2026-07-17).** "NYT structure, HeyTea charm": near-monochrome ink-on-paper, hairline rules, no cards or pills for content. Serif: Lora; UI sans: Jost (same on every platform). Warmth comes from a hand-drawn monoline illustration world (the paperboy and his dog) that lives in app chrome only — never inside editions. Since 2026-10-03 a commissioned artist is redrawing those illustrations in the newspaper's own terms, and HeyTea is now a "don't" for the drawings (BRAND §1/§4; scope in `design/ILLUSTRATION_REWORK.md`).
- **Near-monochrome palette.** Ink `#1A1A1A` on warm paper `paperWarm`, structure drawn with `hairline` rules, one scarce vermilion `#E8442E` accent (kickers, stamps, live moments — never fills or surfaces). Always use tokens from `constants/colors.ts` — never raw hex in components.
- **Minimal navigation.** Bottom bar: Home, Editions, raised ink-black "+" (an action, not a tab: opens the "Write for…" sheet, then the full-screen composer), Groups, Profile. The Group create/join/detail flow lives off-tab under `app/group/`, reached from the Groups tab and Home. No hamburger menus or deep nesting.
- **Language tone.** Friendly, clear, non-technical. "Your Group is ready!" not "Edition #4 has been published." Say "Write something for this week" not "Create a new post." Never assume the Group is a family — see Audience vocabulary under Key Terminology.

## Supabase Setup Notes

- Enable Row Level Security (RLS) on all tables.
- RLS policies: users can only read/write posts in Groups they belong to. Only moderators can edit Group settings. Users can only edit their own posts and profile.
- Use Supabase Storage for avatar and post images. Create two buckets: `avatars` (public) and `post-images` (authenticated access scoped to Group members).
- Use Supabase Edge Functions for the weekly cron compilation job.

## Commands

```bash
# Start dev server
npx expo start

# Run on iOS simulator
npx expo run:ios

# Run on Android emulator
npx expo run:android

# Supabase CLI v3 (since 2026-11-02): package.json pins supabase 3.0.0, so
# `npx supabase` runs it; bump it together with CI's setup-cli version. v3
# targets the LOCAL stack unless you pass --remote (keep it last). Anything that
# changes production asks first, default No: answer y, or pass --yes in a
# script (piping `echo y` no longer works).

# Create a new Supabase migration
npx supabase migration new <name>

# Apply migrations to production (asks first; add --dry-run to preview)
npx supabase db push --remote

# Deploy edge functions — by hand; merging deploys nothing. A change to _shared/
# must be deployed to every function that imports it. --use-api needs no Docker.
# Asks before deploying, like the push.
npx supabase functions deploy <function-name> --use-api --remote

# Database access tests (pgTAP, supabase/tests/database/) against the local stack
npx supabase test db

# Read-only SQL against production (no prompt)
npx supabase db query --read-only "<SQL>" --remote

# Type-check the app (strict, no emit; does not cover supabase/functions)
npm run typecheck

# Lint the app (eslint-config-expo; does not cover supabase/functions)
npm run lint

# Type-check the edge functions and the Group Zero operator script (Deno; not
# covered by npm run typecheck)
find supabase/functions scripts/group-zero -name '*.ts' -print0 | xargs -0 deno check

# Render the edition-email fixtures (fails if one would hit Gmail's clip limit)
deno run --allow-write=preview-out supabase/functions/_shared/preview/render-email-fixtures.ts preview-out
```

The checks above — typecheck, lint, `deno check`, the fixture render — run
automatically in CI (`.github/workflows/ci.yml`) on PRs, alongside a
two-platform Metro bundle, a runtime-fingerprint comparison that warns when a PR
would cut existing builds off from OTAs, and — when SQL changes — a from-scratch
migration apply followed by the pgTAP access tests. Each job runs only when its surface changed, so a docs-only PR
builds nothing. Checks that depend on the day rather than the diff (Expo patch
drift, npm advisories) run weekly in `dependency-health.yml`, and CodeQL runs in
`codeql.yml`. **CI deploys nothing:** migrations are pushed and edge functions deployed
by hand, and only the Vercel site ships on merge. (Production ran a 2026-07-11
function build until 2026-09-24 because of exactly this.) See the
`verify-changes` skill for what CI does and does not cover.

## Code Style

- Functional components with hooks only (no class components).
- Prefer `const` arrow functions for components: `const MyComponent = () => { ... }`
- Use TypeScript strict mode. Define types in `types/` and import them — avoid inline `any`.
- Colocate styles using StyleSheet.create() at the bottom of component files.
- Name files in kebab-case (`post-composer.tsx`), components in PascalCase (`PostComposer`).
- Keep components small. If a component exceeds ~150 lines, break it up.

## Working with the owner

How sessions here have worked since July 2026, kept in the repo so it carries
across machines and accounts:

- **Decisions are clickable questions.** Put open choices in `AskUserQuestion`:
  a one-line trade-off on each option, the recommended one first, and every
  option a real choice. The owner often picks a non-recommended option. Read a
  free-text answer literally and restate it before building. "Whatever the
  standard is" means pick the convention, say so in a line, and do it. Don't
  turn choices that don't need the owner into questions.
- **Never start Docker** or any other system app or daemon. Do every check that
  doesn't need Docker (typecheck, lint, `deno check`, the fixture render, CI's
  migration apply), and list the steps that need the local stack as pending.
- **Production reads go through the owner.** Auto mode denies every production
  `db query`, however harmless, so don't work around it. Give the owner
  `! npx supabase db query --read-only "<sql>" --remote` to run (`--remote`
  last). Other remote reads aren't blocked: `migration list --remote`,
  `db push --dry-run --remote`, `functions list`, `secrets list`.
- **Production writes ask first** (`db push`, `functions deploy`,
  `eas update`). After a function deploy, run `functions download --use-api`
  and diff the result against `main`.
- **Read long docs in full** (HANDOFF, LAUNCH, POSITIONING, bugs.md hold exact
  commands and dated decisions). If a read is capped, read it in offset/limit
  chunks; never hand it to a summarizer.
- **In the owner's checkout**, stage files by name and never `git commit -a`.
  Leave any local, uncommitted edits you didn't make out of commits. A fresh
  worktree needs
  `node_modules`: `ln -s <repo-root>/node_modules node_modules`.
- **Secrets can be checked without reading them.** `npx supabase secrets list`
  shows each value's SHA-256. Compare it with
  `printf '%s' '<expected>' | shasum -a 256` before asking the owner to re-set
  one.
- **The illustrator is unpaid** and works to no contract dates. Art is an ask
  the owner sizes by urgency, not a vendor deliverable. Say which pieces block
  1.0. Docs that mention a fee or "finals due" are out of date. The App Store's
  content-rights answer still needs her written OK.
- **Two traps:**
  - Old migrations use `errcode = 'PGRST301'`, which isn't a valid 5-character
    SQLSTATE. Never copy it; use `28000` or leave the errcode out. The live
    schema no longer raises it (`20261212000000` fixed the last two), and CI's
    schema lint fails on any new one.
  - In the browser pane, a hidden tab pauses `requestAnimationFrame`, so a
    Reanimated loop looks frozen. Before calling an animation broken, run a
    known-good one alongside it as a control (`PrintingPressLoading`'s wheels).

## Agent Skills

Reusable Claude Code skills live in `.claude/skills/`. Each auto-loads when a session touches its surface (via the skill's `description`) — read the matching `SKILL.md` before working in that area.

| Skill | Read it before touching… |
| --- | --- |
| `frontend-design` | Any UI: `components/`, `constants/`, screens in `app/`, styling, copy, icons, animation. |
| `data-layer` | App-side Supabase access: `lib/` data functions, queries, mutations, storage uploads, `types/database.ts`. |
| `db-migrations` | `supabase/migrations/` — tables, RLS, SECURITY DEFINER functions/RPCs, triggers, storage policies, cron. |
| `edge-functions` | `supabase/functions/` — the Deno cron compiler, manual publish, unsubscribe, delete-account, report-story (in-app story reports to support@), shared email/push dispatch. |
| `verify-changes` | Before declaring a change done — the typecheck + manual-QA checklist (there is no automated test suite yet). |

Skills are self-maintaining: when a convention changes, update the relevant `SKILL.md` and its source of truth (`design/BRAND.md`, `types/database.ts`, or this file) in the same change.