-- ============================================================
-- 20261201033948_empty_week_note.sql
--
-- A week with nothing (docs/LOOP_SPEC.md §3b). compile_due_editions already
-- skips a Group with no posts at its slot and reports it ('no posts'); that
-- stays. Now its moderators get one quiet push — "No paper this week" — and
-- nobody else does: a broadcast that nobody wrote is the signal that ends a
-- friend Group, and the organizer is the one who can act on it.
--
-- claim_empty_week_note(group) is called by compile-editions for each Group
-- the compile just skipped for 'no posts'. It claims the slot's 'empty_week'
-- row in group_slot_notices (20261201032953) and returns the moderators to
-- push, or null when there's nothing to send:
--   • the Group isn't at a slot right now (the skip came from another tick);
--   • it has one member (they know);
--   • an edition already went out since the last slot — a moderator's
--     Publish now earlier in the week means there WAS a paper this week, and
--     the cron run that follows it finds nothing new;
--   • a post has arrived since the skip (the next tick in the window will
--     compile it);
--   • the slot is already claimed (a second tick).
-- Moderators who turned the Group's notifications off, or have no device,
-- are left out of the recipients but the slot is still claimed.
--
-- Unchanged: compile_due_editions, group_slot_notices.
-- ============================================================

create or replace function public.claim_empty_week_note(
  p_group_id uuid,
  p_tolerance_minutes int default 30
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_group record;
  v_slot timestamp;
  v_slot_at timestamptz;
  v_recipients jsonb;
begin
  select g.id, g.name, tz.name as timezone, g.publish_day, g.publish_time
  into v_group
  from public.groups g
  -- An unknown zone never reaches a conversion (see compile_due_editions).
  join pg_timezone_names tz
    on tz.name = g.timezone
  where g.id = p_group_id;

  if v_group.id is null then
    return null;
  end if;

  v_slot := public.due_publish_slot(
    v_group.publish_day, v_group.publish_time, v_group.timezone, now(), p_tolerance_minutes
  );
  if v_slot is null then
    return null;
  end if;
  v_slot_at := v_slot at time zone v_group.timezone;

  if (select count(*) from public.group_members gm where gm.group_id = p_group_id) < 2 then
    return null;
  end if;

  -- A paper did go out this week (Publish now), or one is about to.
  if exists (
    select 1
    from public.editions e
    where e.group_id = p_group_id
      and e.created_at > v_slot_at - interval '7 days'
  ) or exists (
    select 1
    from public.posts p
    where p.group_id = p_group_id
      and p.edition_id is null
  ) then
    return null;
  end if;

  insert into public.group_slot_notices (group_id, slot_at, kind)
  values (p_group_id, v_slot_at, 'empty_week')
  on conflict do nothing;

  if not found then
    return null;
  end if;

  select coalesce(
           jsonb_agg(
             jsonb_build_object(
               'user_id', m.user_id,
               'tokens', (
                 select jsonb_agg(t.token)
                 from public.push_tokens t
                 where t.user_id = m.user_id
               )
             )
           ),
           '[]'::jsonb
         )
  into v_recipients
  from public.group_members m
  where m.group_id = p_group_id
    and m.role = 'moderator'
    and m.push_subscribed
    and exists (select 1 from public.push_tokens t where t.user_id = m.user_id);

  return jsonb_build_object(
    'group_id', p_group_id,
    'group_name', v_group.name,
    -- The next slot falls on the same weekday ("Sunday").
    'slot_day', to_char(v_slot, 'FMDay'),
    'recipients', v_recipients
  );
end;
$$;

revoke all on function public.claim_empty_week_note(uuid, int) from public, anon, authenticated;
grant execute on function public.claim_empty_week_note(uuid, int) to service_role;
