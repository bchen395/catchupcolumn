---
name: data-layer
description: Use when reading or writing app-side Supabase data — anything in `lib/` (data-access functions, queries, mutations, storage uploads, signed URLs) or `types/database.ts`. Catches the session up on the client idiom, when to use an RPC vs a table query, the nested-select cast convention, the manual type-sync rule, and storage path conventions.
---

# Data layer — Catch Up Column

This is the app-side data layer: the `supabase-js` client, the `lib/` functions that wrap it, and the hand-written types they return. It's the backend counterpart to `frontend-design`. Everything *server-side* (SQL, RLS, RPC bodies, cron) lives in the **`db-migrations`** skill; anything running on Deno with the service role lives in **`edge-functions`**. This skill is the seam between the UI and Supabase.

## Read first (sources of truth, in order)

1. **`lib/supabase.ts`** — the single client. Anon key, session-aware, platform storage adapter (SecureStore native / localStorage web). There is exactly one client; never construct another.
2. **`types/database.ts`** — the hand-written type mirror. `Row` / `Insert` / `Update` per table, derived join types (`GroupWithMembers`, `EditionWithPosts`, `PostWithAuthor`), and the `Database['public']['Functions']` RPC signatures. Read the type you're about to use before guessing its shape.
3. **CLAUDE.md → Database Schema** — the prose summary of tables, columns, and notable RPCs. Quick orientation only; migrations are the real source of truth.
4. **The `db-migrations` skill** — read it before assuming a table/column/RPC exists or that a mutation is allowed by RLS.

## Hard rules

- **One client.** Import `{ supabase }` from `@/lib/supabase`. Never call `createClient` anywhere else in app code — it's anon-key + session-bound on purpose. Service-role work does not belong in `lib/`; it belongs in an edge function.
- **All Supabase access goes through `lib/`.** Components, screens, and hooks call a `lib/<entity>.ts` function — never `supabase.from(...)` inline. Data functions are `const` arrow exports, `async`, and typed with `Row`/`Insert`/`Update` imported from `@/types`.
- **The canonical idiom.** Destructure `{ data, error }`, `if (error) throw error;`, return `data`. Throw — don't swallow or return error objects. Use `.single()` when a row must exist (returns `T`), `.maybeSingle()` when it legitimately may not (return `T | null`).
  ```ts
  const { data, error } = await supabase.from('posts').select('*').eq('id', postId).maybeSingle();
  if (error) throw error;
  return data; // PostRow | null
  ```
- **RPC vs table query.** A mutation that is role-gated (moderator-only), atomic/transactional, or blocked by RLS goes through `supabase.rpc('fn', { p_x: value })` — not a direct write. Direct inserts to `group_members` fail by design (`with check (false)`), and its DELETE policy is self-only — a moderator ejecting someone else goes through `remove_group_member`, which also bans them. Its UPDATE grant is the `role` column only, so a member's delivery switches go through `set_delivery_preferences` (`setDeliveryPreferences`); a PATCH of `email_subscribed` / `push_subscribed` fails with 42501. The roster (`GroupWithMembers`) carries `GroupMembership`, which leaves the delivery flags out: they're each member's own, read with `fetchMyDelivery`. `group_bans` is the other way round: moderators read it directly (`fetchGroupBans`, embedding `users!group_bans_user_id_fkey` because two keys point at `users`), and only RPCs write it (`remove_group_member` adds, `unban_group_member` deletes). Joins/publishes/deletes are RPCs (`join_group_by_invite_code`, `delete_group_as_moderator`, `take_down_post`, and `publish_edition_now` via the edge function). `user_blocks` is written directly (`lib/blocks.ts`): every policy on it is the caller's own rows, so `blockMember`/`unblockMember` pass the signed-in user as `blocker_id` and a forged one fails the insert check. The posts DELETE policy is the author's own and never touches storage, so a moderator taking a story down — anyone's, published or not, photos included — goes through `take_down_post`. When in doubt, check the RLS policy in `db-migrations` — if the policy forbids the direct write, there's an RPC for it.
- **Nested selects need a cast.** `Relationships: []` is intentionally hardcoded in `types/database.ts` (Supabase `gen types` bug **#29**), so `supabase-js` can't infer joined/embedded shapes. Cast the result to a derived type: `data as unknown as GroupRowWithMembers` (see `lib/groups.ts`, `lib/editions.ts`). Don't fight the inference or invent inline shapes — add the derived type to `types/database.ts` and cast to it.
- **Blocking is enforced by RLS, not by screens.** (People blocking people — not a post's `blocks`.) The posts SELECT policy drops the posts of anyone the reader has blocked (`is_blocked_by_caller`, 20261101204252), so every `posts` read and embed — the front page, the reader, `fetchEditionsForUser`, Home, `fetchThisWeeksBylines`, a deep link — and every photo signature already leaves them out. Don't filter blocked writers in a component, and don't read posts through a new SECURITY DEFINER RPC without applying the same test (see `db-migrations`). An edition can come back with no posts for one reader: every surface already reads that as the empty-edition page.
- **A post is blocks — read it through `postBlocksOf`, write it through `toPostFields`** (`lib/post-blocks.ts`, since 2026-10-03; design/MULTI_PHOTO_POSTS.md). `posts.blocks` holds the post's text pieces and up to 4 photos (`MAX_POST_PHOTOS`) in reading order. It is **null on legacy posts**, and `postBlocksOf(post)` turns those into `[photo?, text]` — never read `post.blocks`, `post.body` or `post.image_url` directly to lay a post out. Every save writes `toPostFields(blocks)` → `{ blocks, body, image_url }`, so `body` (text pieces joined by a blank line — excerpts, push copy, the "longest wins" lead rule) and `image_url` (first photo's master) can never drift from `blocks`. The database checks the shape, the photo count, and that every photo path is a file in the author's own post folder (`posts_blocks_valid`); a save that breaks any of that fails with SQLSTATE 23514.
- **`posts.filed_at` is always sent explicitly** (LOOP_SPEC §2, 2026-12-01). Done in the composer sets it to now, an autosave after an edit sets it to null, and an autosave with no edit since Done (an upload landing) leaves it out. The column defaults to now() so builds that never heard of it count as filed — which means a create that omits it is marked filed. `hooks/use-composer-draft.ts` (`Filing`) owns this; any new writer of posts must send it too. Reads that mean "has written" (`fetchThisWeeksBylines`) filter `filed_at is not null`; the compiler ignores it.
- **Storage stores paths, not URLs.** `posts.image_url` and each photo block's `path`/`display_path` hold **storage paths**, never a signed or public URL. Buckets are private — sign at read time with `createSignedUrl(path, ttl)`. Uploads use `{ upsert: true }`.
- **Post photos are two files: a print master and a display copy.** `uploadPostPhoto(authorId, postId, photoId, uri)` (`lib/posts.ts`) writes `<author_id>/posts/<post_id>/<photo_id>.jpg` (2600px, q0.9 — only print reads it) and `<photo_id>-display.jpg` (1280px, q0.8 — what screens and the email show), and returns the `PostPhotoBlock`. Build paths with `postPhotoPaths`, ids with `newPhotoId` (lowercase alphanumerics; a new photo always gets a new id, so a file never changes under its name). Upload once the draft row exists; after the save that drops a photo succeeds, delete its files with `deletePostPhotoFiles` (it skips legacy photos). A failed display upload leaves `display_path: null`, and screens fall back to the master.
- **Show `photoDisplayPath(photo)`, never `photo.path`.** The master is ~1.5 MB per view; on the Free plan's 5 GB/month egress that is the budget.
- **Never hand a stored path to an `<Image>`.** It's a path, so the image silently renders as an empty box. Go through `EditorialPhoto`, or call `usePostImageUrl` yourself. (This was a live bug in the Editions list until 2026-09-10 — it's an easy one to reintroduce.)
- **Check the error of every write, and know the table's policies before choosing upsert.** An upsert that updates needs an UPDATE policy and grant; without one it fails RLS only when the row already exists, which is easy to miss. Since `20261113191544` the client can update only `display_name`, `avatar_url` and `bio` on `users`, and can't write `editions` at all.
- **Only storage paths are shown.** `getPostImageDisplayUrl` returns null for a stored `https://` value unless it's one of our own legacy public URLs, which it re-signs from the path. The app never loads an outside image URL: one would tell its server who opened the edition and when.
- **Signed URLs are cached** per storage path for the session in `lib/posts.ts` (`getPostImageDisplayUrl`), so an edition page doesn't re-sign every photo on every mount. `clearPostImageUrlCache()` runs on sign-out; call it from any new path that ends a session. On disk, `AppImage` keys expo-image's cache by the signed URL **minus its query string**, so a photo downloads once per device rather than once per session (the token changes every session). The legacy `image.<ext>` name keeps the per-URL key, because the single-photo composer overwrites it in place. Show photos through `AppImage`, not expo-image's `Image`, or the key is lost.
- **Bound list queries.** `fetchEditionsForUser` takes a `limit` (default 60) because it embeds every post's full body for the lead picker. Callers that need one row pass `{ limit: 1 }` — Home does.
- **The first path segment(s) gate RLS — get them wrong and the upload silently becomes unreadable.** Conventions enforced by storage policies (see `db-migrations`):
  - `avatars` → `<userId>/...`
  - `post-images` → `<userId>/posts/<postId>/...` (both the `<uid>` *and* the `posts` segment are checked; the read policy, member removal and account deletion all find a post's files by that folder). Files: `<photo_id>.jpg` + `<photo_id>-display.jpg`; legacy single photos are `image.jpg`
  - `group-covers` → `<groupId>/cover.jpg`
- **Map errors to warm copy.** When surfacing an RPC/edge error to the UI, match on the stable code string (see the `mapRpcError`-style parsing in `lib/editions.ts` and `lib/auth.ts`) and render copy from `constants/strings.ts`. Never show a raw Postgres message to a user — the audience is grandparents, not engineers.
- **Match the message before the SQLSTATE.** Two codes can share a SQLSTATE so older builds handle the newer one well. `joinGroupByInviteCode` checks for `removed_from_group` before mapping any other P0002 to `invalid_invite_code`; reverse that order and a removed person sees "isn't active anymore" instead of being told they were removed. Callers treat both as final: they clear the pending invite and send the code back to the join screen, whose lookup explains which one it was (`is_removed` on `get_invite_preview_details`).
- **Refresh the session after changing auth metadata** (`lib/auth.ts`), or the JWT keeps carrying stale claims.

## `lib/` inventory — check here before adding a function

| File | Owns |
| --- | --- |
| `supabase.ts` | The client singleton + platform storage adapters. |
| `auth.ts` | Sign-up/in/out (sign-out is this device only; a new account's metadata records `terms_accepted_at` and `TERMS_VERSION`), optional passwords (`setPassword`, `sendReauthenticationCode`, `PASSWORD_MIN_LENGTH`), profile sync (`ensureUserProfile`), avatar upload, auth error mapping. Every account has a random password hash, so never ask for a current password. |
| `groups.ts` | Group CRUD, membership and your role in a Group (`fetchMyRole`), invite-code join/lookup (RPCs), moderator member-removal (a ban too), the Removed list and "Let back in" (`fetchGroupBans`, `unbanGroupMember`), your own delivery switches (`fetchMyDelivery`, `setDeliveryPreferences`), cover upload. |
| `common-passwords.ts` | Generated blocklist of the 3,000 most common 8+ character passwords, checked by `validateNewPassword`. Not Supabase — it stands in for leaked-password protection, which needs Pro. Regenerate from its header rule; never hand-edit. |
| `names.ts` | Display-name formatting (`getInitials`). Not Supabase — it exists because three components had drifting copies. |
| `blocks.ts` | One-way blocking (people, not a post's `blocks`): `fetchMyBlockedIds` (the Group page's "Blocked" chips), `blockMember` (a 23505 means already blocked, which counts as done), `unblockMember`. Direct table access under self-only RLS; hiding the stories is the posts policy's job, not this file's. |
| `report.ts` | Content reporting: `sendStoryReport` invokes the `report-story` edge function, which emails support@ (throws `StoryReportError` carrying the function's code); `openPostReport` drafts the support mailto, now only the "Email us instead" fallback. No reports table — the support inbox is the record. |
| `posts.ts` | Post CRUD, photo upload (`uploadPostPhoto`: master + display copy) and deletion (`deletePostPhotoFiles`), signed display URLs, current-post lookup, and the moderator's `takeDownPost` (the `take_down_post` RPC: the post and its photo files, published or not; throws `Error(code)`, and `post_not_found` means it's already gone). `uploadPostImage` is the single-photo upload, kept until the block composer replaces its last caller. |
| `post-blocks.ts` | Not Supabase — the one place a post's blocks are shaped and read: `MAX_POST_PHOTOS`, `postBlocksOf`, `photoBlocksOf`, `photoDisplayPath`, `normalizeBlocks`, `toPostFields`, `postPhotoPaths`, `newPhotoId`. Mirrored for Deno in `supabase/functions/_shared/post-blocks.ts` (read side) and `scripts/group-zero/blocks.ts`; change them together. |
| `editions.ts` | Edition list/detail queries, publish-now invoke, edition error parsing. |
| `edition-seen.ts` | Local per-device "seen" state (AsyncStorage) — not Supabase. |
| `notifications.ts` | Push token registration + Expo project id resolution, and `getPushPermissionStatus` (reads, never asks). `registerForPushAsync` registers silently when already granted; only `askForPushAsync` shows the system prompt, and only in context — the welcome screen, Group creation, "Your delivery" — never at sign-in (HIG → Privacy). The token save is an upsert with `ignoreDuplicates: true`: `push_tokens` has no UPDATE policy, so an updating upsert fails RLS for a token that's already stored. |
| `image.ts` | `resizeImage` (returns the result's pixel size, which photo blocks store) / `resizeImageForUpload`, used before upload. |
| `haptics.ts` | Haptic feedback wrappers. |
| `edition-layout.ts` | Front-page layout computation for the reader. |
| `composer-blocks.ts` | The composer's working copy of a post (pure, not Supabase): inserting photos at the cursor, removing one and joining the text, backspace-select, and `blocksToSave` — the only bridge into `post-blocks.ts`'s `toPostFields`. |

Group a new data function with its entity's file; create a new `lib/<entity>.ts` only for a genuinely new noun.

## Type-sync obligation

`types/database.ts` is **hand-written, not generated** — there is no `supabase gen types` in the pipeline yet (bug #29). Whenever a migration changes the schema, update this file *in the same change*:

- New/changed column → update the table's `Row`, and its `Insert`/`Update` if the column is writable.
- New RPC or changed signature → update `Database['public']['Functions']`.
- New join query shape → add a derived type (`XWithY`) to cast to.
- Conventions: `Insert = Omit<Row, server-defaulted keys> & { ...?: optional }`; `Update = Partial<Omit<Row, immutable keys>>` (omit `id`, FKs, and `created_at`).

## Workflow for a data change

1. Read the relevant `lib/<entity>.ts` for the existing idiom, and the type in `types/database.ts`.
2. If it's server-side (new table/column/RPC/policy), do that in a migration first — see **`db-migrations`** — then sync `types/database.ts`.
3. Write the `lib/` function in the canonical idiom; pick `.single()` vs `.maybeSingle()` deliberately.
4. For nested data, add/return a derived type and cast `as unknown as`.
5. For uploads, follow the bucket path convention exactly and store the path, not a URL.
6. Surface failures as mapped codes → `Strings`, never raw errors.
7. Typecheck: `npm run typecheck` (it covers `lib/` and `types/`; it does **not** cover `supabase/functions/`).

## Keep this skill alive (self-maintenance)

Before finishing a session that changed a data-layer convention — without being asked:

- Update the `lib/` inventory or hard rules here if the idiom, file layout, or storage conventions changed.
- **When bug #29 is resolved** (types become generated), delete the nested-select cast rule and the hand-sync obligation, and update `lib/supabase.ts`/`types/database.ts` notes accordingly.
- If a new bucket or path convention is introduced, record it both here and in the `db-migrations` storage-RLS section.
