-- ============================================================
-- 20261130120000_invite_preview_faces.sql
--
-- UI_PASS §9 (owner, 2026-11-08; web page confirmed 2026-11-30): a signed-out
-- invitee sees who is already in the Group — first names and faces, "Henry and
-- Maya are already here" — on the app's invite page and on the public web join
-- page (www.catchupcolumn.com/join/{code}, LOOP_SPEC §1), which both call this
-- RPC without a session.
--
-- This widens the anon tier ON PURPOSE. 20260710000000 kept get_invite_preview
-- free of member identities and said widening it must touch this function
-- deliberately; this is that change. What it adds, and nothing more:
--
--   member_sample jsonb — the Group's first 6 members by joined_at (so the
--   moderator leads), each { first_name, avatar_url }. FIRST NAME ONLY: the
--   first word of display_name, cut here on the server so a full name never
--   leaves the database for a caller without a session. Last names stay in the
--   signed-in tier (get_invite_preview_details). No user ids, no emails.
--
-- The capability is still the code itself (12 hex characters). Anyone holding
-- it — the people it was sent to, and anyone they forward it to — can now see
-- those first names and photos, in the app or a browser. The web page is
-- noindex. The privacy policy (web/privacy.html, docs/PRIVACY.md) says so in
-- the same change.
--
-- A removed person who is signed in and calls this tier gets an empty sample,
-- matching get_invite_preview_details (20261030172102): someone the Group
-- removed shouldn't keep watching who is in it through the code they still
-- hold. is_caller_banned is false for anon (auth.uid() is null).
--
-- A new output column changes the return type, which `create or replace`
-- can't do, so drop and recreate (one transaction), then restore the grants.
-- Builds that predate member_sample ignore the extra key.
-- ============================================================

drop function if exists public.get_invite_preview(text);

create function public.get_invite_preview(p_invite_code text)
returns table (
  group_id        uuid,
  name            text,
  description     text,
  cover_image_url text,
  member_count    int,
  member_sample   jsonb
)
language sql
security definer
stable
set search_path = public
as $$
  select g.id,
         g.name,
         g.description,
         g.cover_image_url,
         (select count(*)::int
          from public.group_members gm
          where gm.group_id = g.id),
         case
           when public.is_caller_banned(g.id) then '[]'::jsonb
           else coalesce((
             select jsonb_agg(
                      jsonb_build_object(
                        'first_name',
                        (regexp_split_to_array(btrim(u.display_name), '\s+'))[1],
                        'avatar_url', u.avatar_url
                      )
                      order by sample.joined_at asc)
             from (
               select gm2.user_id, gm2.joined_at
               from public.group_members gm2
               where gm2.group_id = g.id
               order by gm2.joined_at asc
               limit 6
             ) sample
             join public.users u on u.id = sample.user_id
           ), '[]'::jsonb)
         end
  from public.groups g
  where p_invite_code is not null
    and length(trim(p_invite_code)) between 4 and 64
    and lower(g.invite_code) = lower(trim(p_invite_code))
  limit 1;
$$;

revoke all on function public.get_invite_preview(text) from public;
grant execute on function public.get_invite_preview(text) to anon, authenticated;
