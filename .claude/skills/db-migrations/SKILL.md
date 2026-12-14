---
name: db-migrations
description: Use when writing or editing anything in `supabase/migrations/` — new tables, columns, RLS policies, SECURITY DEFINER functions/RPCs, triggers, storage policies, or cron. This is the highest-risk surface in the repo (RLS and security-definer functions gate all data access); follow these invariants exactly.
---

# Database migrations & RLS — Catch Up Column

Migrations are the **source of truth** for the schema, RLS, and every RPC. The app-side types in `types/database.ts` and the schema summary in CLAUDE.md are mirrors that *you* keep in sync. Getting RLS or a `security definer` function wrong is a security bug, not a cosmetic one — this surface has already had a dedicated security-fix sweep (`20260505000000_critical_security_fixes.sql`). Treat every rule below as load-bearing.

## Read first (sources of truth, in order)

1. **The latest few migrations in `supabase/migrations/`** — sorted lexically by timestamp. Read 2–3 recent ones to match current style before writing. Good exemplars:
   - `20260505000000_critical_security_fixes.sql` — RLS helpers, deny-direct-insert policy, atomic join RPC.
   - `20260525000000_manual_publish.sql` — the `publish_edition_now` / `compile_due_editions` RPC pattern (advisory lock, `for update`, slot guard).
   - `20260506000000_storage_path_hardening.sql` — storage `foldername` path gating.
2. **`001_initial_schema.sql`** — base tables, the first RLS policies, and `handle_new_group` / membership triggers.
3. **CLAUDE.md → Database Schema & Notable RPCs** — the prose contract you must keep true.
4. **The `data-layer` skill** — how the app calls what you write (and why direct writes to some tables must fail).

## Hard rules (invariants)

- **Migrations are append-only and immutable.** Never edit a migration that has shipped. Fix forward with a new file: `npx supabase migration new <name>` → `YYYYMMDDHHMMSS_<name>.sql`. The timestamp ordering *is* the dependency order.
- **RLS on every table.** New table → `alter table public.<t> enable row level security;` plus explicit policies. A table with RLS on and no policy denies everything; a table with RLS *off* exposes everything. Never leave it ambiguous.
- **`set search_path = public` on EVERY `security definer` function.** This is the #1 footgun and the reason for the `20260505000000` sweep — without it a hostile client `search_path` can shadow `public.is_group_member` etc. and bypass authorization. No exceptions.
  ```sql
  create or replace function public.is_group_moderator(p_group_id uuid, p_user_id uuid)
  returns boolean language sql security definer stable
  set search_path = public
  as $$ select exists (
    select 1 from public.group_members
    where group_id = p_group_id and user_id = p_user_id and role = 'moderator'
  ); $$;
  ```
- **Authorize inside the function, against `auth.uid()`.** RPCs that mutate on behalf of a role check membership/moderator status explicitly and `raise exception` with a **stable, parseable code** (the app matches on the message string): `not_authenticated`, `not_moderator`, `no_posts_to_publish`, `publish_in_progress`, `invalid_invite_code`, `removed_from_group`, `cannot_remove_self`, `not_a_member`, `post_not_found` (`take_down_post` — also what a non-member gets, so the RPC never confirms a post they can't read exists), `invalid_timezone` (the `check_group_timezone` trigger on `groups`). Reuse existing codes; don't invent synonyms.

  An installed build reads an error by its SQLSTATE as well as its message, so a new code on an existing RPC has to land in the branch older builds already handle correctly. `removed_from_group` (the join's ban check, `20261030172102`) is raised with **P0002**, the same SQLSTATE as `invalid_invite_code`. Builds from before it map any P0002 from the join to "That invitation isn't active anymore" and drop the pending invite. Under any other code, the auto-join would keep the invite and retry it on every cold start. New builds check the message first.

  Raise them with a **valid 5-character SQLSTATE** — `P0001` unless you have a
  reason. Several pre-2026-07 migrations use `errcode = 'PGRST301'`, which is 8
  characters and therefore not a legal SQLSTATE (the raise itself fails with
  42704); don't copy that from the migration you're reading next to. Every
  function that used it has since been redefined — the last two,
  `delete_group_as_moderator` and `find_group_by_invite_code`, in
  `20261212000000_fix_invalid_errcodes.sql` (now `28000`) — and CI's schema lint
  (`db lint --level error`, empty `KNOWN` list) fails on any new one.
- **Lock down privileged tables; route writes through RPCs.** Direct client inserts that could escalate privilege are denied with `with check (false)` (see `group_members`), and the only legitimate writers are a `security definer` trigger or RPC. If you add a table where the client shouldn't write directly, do the same. `group_bans` (`20261030172102`) is the newer form: RLS on with a moderator-only SELECT policy and no write policies, plus `revoke insert, update, delete … from authenticated` and `revoke all … from anon`, so a direct write fails at the privilege layer (42501) before RLS is even consulted.
- **Revoke what a table's clients never do.** Supabase grants `anon` and `authenticated` every privilege on a new table, and an old policy can outlive the code that needed it. `editions` kept a moderator INSERT policy and the INSERT grant until `20261113191544`, which let anyone with a Group of their own insert rows with the server-only delivery columns set. When only RPCs write a table, drop the write policies **and** revoke the write grants. `users` is `grant update (display_name, avatar_url, bio)` only for the same reason: `email` is where editions are sent. An INSERT policy must also pin the columns a client mustn't choose (posts: `edition_id is null`).
- **A policy can't pick columns, so the grant must.** An UPDATE policy lets its user write *every* column the role may update, and Supabase grants all of them by default. When a policy exists for one column's sake, narrow the grant to that column, as SELECT on `users` and `group_members` already is (`20260703000000`). `group_members` is `grant update (role)` only (`20261101195502`): the "Moderators can manage members" policy is there for the role, and with the table-wide grant it also let a moderator PATCH any member's `email_subscribed`, `push_subscribed` or `unsubscribe_token`. A member's own delivery choices go through `set_delivery_preferences`, which updates only the caller's row. A new client-writable column on `group_members` needs either its own column grant (and a reason the moderator policy may write it) or an RPC.
- **Moderator RPC → service-role core.** When an operator needs the same action a moderator has (acting on a report), put the body in an `operator_*` function granted to `service_role` only, and have the moderator RPC keep its `auth.uid()` checks and then `perform` it. The moderator RPC runs as the owner, so it can call the core without the core ever being granted to `authenticated`. Pattern: `remove_group_member` → `operator_remove_group_member`, and `take_down_post` → `operator_take_down_post` (`20261101195755`, which returns what it deleted as jsonb so an operator in the SQL editor can see it worked). `docs/MODERATION.md` is the runbook that calls them.
- **A subquery in a policy runs as the caller, under the other table's RLS.** `using (… and not exists (select 1 from public.group_bans …))` looks like a ban check but is always true for the banned person: `group_bans` is readable only by moderators, so they never see their own row. Put the lookup in a `security definer` helper and call that from the policy — `is_caller_banned(group_id)` in "Creators can read their own groups" (`20261101195755`). Scope such a helper to `auth.uid()` when it reads a table RLS hides from the caller: a two-argument `is_banned(group, user)` granted to `authenticated` would let any member ask who was removed. Grant it to `authenticated` (policies run their functions as the querying role). `is_blocked_by_caller(author_id)` in the posts SELECT policy (`20261101204252`) is the same shape for the same reason: a planned `has_blocked(blocker, blocked)` would have let a blocked person call `has_blocked(<them>, <me>)` and find out.
- **Blocking lives in the posts SELECT policy, so a definer that hands posts to a person must apply it itself.** `user_blocks` (`20261101204252`) is one-way: "Members can read posts in their groups" is `is_group_member(group_id, auth.uid()) and not is_blocked_by_caller(author_id)`, and that one policy covers every app read and the `post-images` read policy (which looks the post up as the caller). A `security definer` function bypasses it. That's right for bookkeeping that shows nobody a post (compile, publish, `take_down_post`), and wrong for anything that returns post content to a user: add `and not public.is_blocked_by_caller(p.author_id)` there, or for a service-role payload that serves many people, compute it per person, as `get_edition_email_payload` does with `hidden_author_ids`. `user_blocks` itself is written directly by the client — its policies are all `blocker_id = auth.uid()` (select, insert, delete; no update grant), so there's nothing to route through an RPC, and the blocked person matches no policy and can never see a row.
- **"Creators can read their own groups" exists for `insert … returning`.** `createGroup` is `insert().select()`; Postgres checks the new row against the SELECT policies before the AFTER INSERT trigger `handle_new_group` makes the creator a member, so without this policy the insert fails with "new row violates row-level security policy". Any change to the groups SELECT policies must keep that moment readable — replay `insert … returning` as `authenticated` to check.
- **`grant execute` deliberately.** Caller-facing RPCs → `to authenticated`. Worker/dispatch RPCs called only by edge functions with the service role → `to service_role` (e.g. `compile_due_editions`). Don't over-grant.
- **Storage policies gate on path segments.** Buckets are private; policies parse the object path with `(storage.foldername(name))[n]`. Match the app's path conventions exactly:
  - `avatars` → `[1] = auth.uid()::text`
  - `post-images` → `[1] = auth.uid()::text and [2] = 'posts'`; reads, member removal and account deletion key on `[3]` (the post id) / `[1]`. Files: `<photo_id>.jpg` + `<photo_id>-display.jpg`; legacy `image.jpg`
  - `group-covers` → `((storage.foldername(name))[1])::uuid` checked via `is_group_moderator`
  If a write policy and the app's upload path disagree, the upload "succeeds" but the read policy can't find it — silent breakage. Keep this skill's list and the `data-layer` list in sync.
- **A path the service role will sign must be pinned to its owner's folder.** The email worker signs post photos with the service role (no storage RLS), so `posts.blocks` carries a CHECK, `posts_blocks_valid` → `post_blocks_valid(blocks, author_id, id)` (`20261003154759`): shape, ≤ 4 photos, and every photo path a plain file name inside `<author_id>/posts/<post_id>/`. Any new column that stores a storage path the worker reads needs the same. A CHECK runs its function as the **writing role**, so such a function must stay `grant execute … to authenticated, service_role`.
- **Direct deletes from `storage.objects` need an opt-in.** Supabase added `storage.protect_delete`, a **statement-level** trigger that rejects any direct `DELETE` on `storage.objects` — it fires even when the statement matches zero rows. It broke account deletion and moderator eject until `20260923003208_storage_delete_guard.sql`. Any SQL function that deletes objects must first run, in the same transaction:
  ```sql
  perform set_config('storage.allow_delete_query', 'true', true);  -- true = transaction-local
  ```
  CI catches this only for what `supabase/tests/database/` executes, and only as far as the local stack's storage schema carries the trigger: `remove_group_member` → `operator_remove_group_member` (with no files, which still fires the statement-level trigger), `take_down_post` → `operator_take_down_post` (with no files in `moderation.test.sql`, and deleting two real rows in `storage.test.sql`), and `hand_over_groups` through `on_user_deletion` (`account-deletion.test.sql`, deleting an empty Group, so its cover `DELETE` runs over no files). `prepare_account_deletion` is never executed in CI, and the trigger only fires when the `DELETE` actually runs. Exercise the delete against production (or a fresh Supabase project) before calling it done. The functions that delete objects today: `prepare_account_deletion`, `operator_remove_group_member`, `operator_take_down_post`, `hand_over_groups` (covers).
- **Deleting a person never deletes a Group that still has members.** Since `20261030172045`, `groups.created_by` is `on delete no action`, and the `on_user_deletion` BEFORE DELETE trigger on `public.users` runs `hand_over_groups` on every path: the app's `delete-account`, the dashboard's "Delete user", and raw SQL. That function is the one rule. A Group with nobody else in it goes (cover too). A departing last moderator is replaced by the earliest contributor. `created_by` passes to a moderator, else the earliest member by `joined_at`. `prepare_account_deletion` calls the same function, so change the rule there, once. It raises `hand_over_failed` instead of leaving a Group without a moderator when the chosen member leaves mid-hand-over. A new foreign key to `users` from a table other members read must not `on delete cascade` until someone has decided what those members lose. `posts.author_id` still cascades, so deleting an account removes its published stories.
- **Concurrency: lock before compile.** Edition-creating RPCs take a per-group advisory lock (`pg_try_advisory_xact_lock(hashtextextended('compile_due_editions:' || group_id, 0))`), select uncompiled posts `for update`, and re-check the slot guard after acquiring the lock. Copy that pattern for anything that compiles/claims; don't roll your own.
- **Delivery uses claim/lease idempotency.** The `editions` delivery columns (`emailed_at`/`email_claim_at`/`email_attempts`, `pushed_at`/`push_claim_at`/`push_attempts`) are driven by RPCs (`claim_edition_for_email`, `mark_edition_emailed`, `release_*`, `increment_edition_push_attempts`, …) with a 5-minute stale-claim window. These columns are **server-only** — they are intentionally absent from `types/database.ts`. Don't expose them to the client.
- **Idempotent joins / case-insensitive codes.** Membership inserts use `on conflict (group_id, user_id) do nothing`. Invite codes are matched `lower(invite_code) = lower(trim(p_invite_code))` — codes are lowercase hex; an `upper(...)` comparison silently never matches (a real past regression).
- **Naming.** Tables plural snake_case; columns snake_case; functions `verb_noun` or `is_noun`; RPC params `p_*`; triggers `handle_*` / `prevent_*` / `check_*`.

## The cross-file sync obligation (do this in the same change)

A migration is not done until its mirrors match:

1. **`types/database.ts`** — add/update the table `Row`/`Insert`/`Update` and any `Database['public']['Functions']` signature. (Hand-written; bug #29. See `data-layer`.) Remember: server-only delivery columns stay *out* of the types.
2. **CLAUDE.md → Database Schema** — update the table/column list and the "Notable RPCs" line if you added or changed an RPC.

## Workflow for a migration

1. Read the 2–3 most recent migrations and the closest existing analogue (an RLS policy or RPC like the one you're writing).
2. `npx supabase migration new <name>`.
3. Write it: enable RLS, explicit policies, `set search_path = public` on every definer function, stable error codes, deliberate grants, advisory-lock/claim patterns where relevant.
4. Apply locally: `npx supabase db push` — since CLI v3 (2026-11-02) it targets the local `supabase start` stack unless you pass `--remote`. Production is `npx supabase db push --remote`, by hand after merge; it asks first (default No).
5. Sync `types/database.ts` and CLAUDE.md.
6. Sanity-check authorization: "Could a non-member / non-moderator call this and succeed? Could a client write this table directly?" If yes and it shouldn't, you're missing a policy or a check. Then write that answer down as a pgTAP check in `supabase/tests/database/` (switch people with `set local role authenticated` and `set local request.jwt.claims`; see `access.test.sql`). One file per area — `access`, `moderation`, `delivery`, `storage`, `account-deletion`, `invite-preview` — each its own rolled-back transaction with its own `plan(N)`; add to the matching file, or start a new one. Storage uploads are tested as an insert into `storage.objects` as the uploader (what the Storage API does); never a direct `DELETE` there. CI runs them; locally, `npx supabase test db` against `supabase start`.

## Keep this skill alive (self-maintenance)

Before finishing a session that established or changed a backend invariant — without being asked:

- Record new conventions (a new claim pattern, a new storage bucket + its path gate, a new stable error code) here **and** in CLAUDE.md's schema summary.
- If a security rule is tightened (as in `20260505000000`/`20260506000000`), capture the rule and its rationale here so it isn't re-introduced as a regression.
- Keep the storage path-segment list identical to the one in the `data-layer` skill.
