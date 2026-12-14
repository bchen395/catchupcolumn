-- ============================================================
-- 20261212000000_fix_invalid_errcodes.sql
--
-- The last two `errcode = 'PGRST301'` raises in the live schema. PGRST301 is
-- eight characters, not a SQLSTATE, so plpgsql can't raise it: the raise
-- itself fails with 42704 'unrecognized exception condition "PGRST301"', and
-- the caller never sees the intended message. CI's schema lint
-- (`supabase db lint --level error`) reports exactly these two, and they are
-- the two entries in the "Lint the schema" step's KNOWN list, which this
-- change empties.
--   • delete_group_as_moderator (live since 20260426000005) — the
--     not-a-moderator refusal;
--   • find_group_by_invite_code (live since 20260505000000) — the
--     signed-out refusal.
-- Every other PGRST301 in older migrations belongs to a definition that a
-- later migration has since replaced.
--
-- Both now raise 28000 (invalid_authorization_specification), as the
-- signed-out guards of get_invite_preview_details (20260710000000) and the
-- removal-era RPCs (20261030172102) do. PostgREST answers 28000 with HTTP 403
-- (42704 is a 400), which is what an authorization refusal should be. Messages
-- are unchanged.
--
-- Installed builds are unaffected:
--   • deleteGroup (lib/groups.ts) throws whatever error comes back, and the
--     Group screen shows "Could not delete the Group right now" for any of
--     them — it read 42704 that way, and reads 28000 the same.
--   • find_group_by_invite_code has no caller: the app moved to
--     get_invite_preview / get_invite_preview_details in 20260710000000. It
--     stays for now; dropping it is its own change.
--
-- Nothing else changes: signatures, return types, `security definer`,
-- `stable`, search_path and bodies are copied verbatim. `create or replace`
-- keeps a function's grants. delete_group_as_moderator's single grant is
-- restated below; find_group_by_invite_code has had no explicit grant or
-- revoke since 20260505000000 dropped and re-created it, so it keeps the
-- default privileges it has now and none is written here.
-- ============================================================

-- --------------------------------------------------------
-- 1. delete_group_as_moderator — copied from 20260426000005
-- --------------------------------------------------------
create or replace function public.delete_group_as_moderator(p_group_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  -- Verify the caller is a moderator of this group
  if not public.is_group_moderator(p_group_id, auth.uid()) then
    raise exception 'Not authorized to delete this Group' using errcode = '28000';
  end if;

  -- Set transaction-local flag so the trigger allows the cascade
  perform set_config('app.deleting_group', 'true', true);

  delete from public.groups where id = p_group_id;
end;
$$;

grant execute on function public.delete_group_as_moderator(uuid) to authenticated;

-- --------------------------------------------------------
-- 2. find_group_by_invite_code — copied from 20260505000000
-- --------------------------------------------------------
create or replace function public.find_group_by_invite_code(p_invite_code text)
returns table (
  id              uuid,
  name            text,
  description     text,
  cover_image_url text,
  publish_day     int,
  publish_time    time,
  timezone        text,
  created_by      uuid,
  invite_code     text,
  created_at      timestamptz
)
language plpgsql
security definer
stable
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Not authenticated' using errcode = '28000';
  end if;

  return query
    select g.id, g.name, g.description, g.cover_image_url, g.publish_day,
           g.publish_time, g.timezone, g.created_by, g.invite_code, g.created_at
    from public.groups g
    where lower(g.invite_code) = lower(trim(p_invite_code))
    limit 1;
end;
$$;
