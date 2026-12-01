-- ============================================================
-- 20261201032953_filed_at_and_reminder.sql
--
-- The reminder before the deadline (docs/LOOP_SPEC.md §2, built from
-- docs/NUDGE_SPEC.md with §2's changes; both sections deleted as this
-- shipped, and _shared/loop-notices.ts keeps the binding rules).
--
--   1. posts.filed_at — when the writer last pressed Done in the composer
--      (UI_PASS §6; the specs' "File my story"). Null on a draft that hasn't
--      been filed, or was edited after it was. The compiler ignores it:
--      anything written goes to press at the deadline, filed or not. It
--      tells the reminder which of its three cases a member is in, and
--      Home's bylines count filed stories only.
--   2. group_slot_notices — one row per Group, publish slot and kind of
--      notice, so a notice goes out at most once per slot however many
--      cron ticks land in its window. 'reminder' is used here; 'empty_week'
--      is reserved for LOOP_SPEC §3b (the note to moderators when a slot is
--      skipped). Service-role only.
--   3. claim_due_reminders — called by compile-editions every tick. Claims
--      the reminder for each Group whose next slot is p_lead_hours away and
--      returns who to push and what to say.
--
-- Old builds and filed_at. A build from before this column never sends it.
-- The column's default is now(), so a post such a build creates counts as
-- filed, and its later updates leave the value alone — LOOP_SPEC: "Posts
-- saved by builds without filed_at count as filed." New builds always send
-- it: null on an autosave after an edit, the time on Done. Existing posts
-- count as filed.
--
-- ORDER: push this migration BEFORE any app JS that writes filed_at ships
-- (the OTA), and before compile-editions is redeployed. PostgREST rejects an
-- update naming a column it doesn't know, so the new composer can't save
-- against a database without it.
-- ============================================================

-- ------------------------------------------------------------
-- 1. posts.filed_at
-- ------------------------------------------------------------
alter table public.posts
  add column if not exists filed_at timestamptz default now();

-- The add fills every existing row with this transaction's now(), which is
-- the backfill: they count as filed. Nothing reads the time itself, only
-- whether it's set, and copying updated_at across would fire posts_updated_at
-- and restamp every row.

comment on column public.posts.filed_at is
  'When the writer last pressed Done (composer). Null: a draft not filed, or edited since. '
  'Defaults to now() so posts from builds that predate it count as filed. The compiler ignores it.';

-- ------------------------------------------------------------
-- 2. group_slot_notices
-- ------------------------------------------------------------
create table if not exists public.group_slot_notices (
  group_id uuid not null references public.groups (id) on delete cascade,
  -- The publish slot the notice is about, as an instant.
  slot_at timestamptz not null,
  kind text not null check (kind in ('reminder', 'empty_week')),
  sent_at timestamptz not null default now(),
  primary key (group_id, slot_at, kind)
);

-- Service-role only: RLS on with no policies, and the default grants taken
-- back so a client fails at the privilege layer before RLS is consulted.
alter table public.group_slot_notices enable row level security;
revoke all on table public.group_slot_notices from anon, authenticated;

-- ------------------------------------------------------------
-- 3. claim_due_reminders
-- ------------------------------------------------------------
-- For each Group whose next publish slot is p_lead_hours from now (inside a
-- p_tolerance_minutes window, evaluated in the Group's own timezone by
-- due_publish_slot, the compile's own definition of a slot), claim the
-- reminder in group_slot_notices and return its recipients. A Group already
-- claimed for that slot returns nothing, so two ticks in one window send one
-- reminder. The claim is made before anything is sent: a push that then
-- fails is lost for that week rather than ever sent twice (one per member
-- per cycle is a hard cap, NUDGE_SPEC).
--
-- Skipped: Groups with one member (nothing social about reminding yourself),
-- members who turned the Group's notifications off, members with no device,
-- and members who have filed a story for this cycle. Every other member gets
-- one row:
--   draft_post_id — their unfiled draft for this cycle, or null if they
--                   haven't written;
--   writer_names  — first names of the others who have FILED, in the order
--                   they first wrote, leaving out anyone this member has
--                   blocked. Never who hasn't written.
--   slot_day      — the slot's weekday in the Group's zone ("Sunday").
--   tokens        — the member's Expo push tokens.
--
-- The lead time is a parameter on purpose (LOOP_SPEC §2): 48 hours until the
-- test Groups' posts.created_at say otherwise. The push copy ("Two days to
-- press") lives in _shared/loop-notices.ts and assumes 48.
create or replace function public.claim_due_reminders(
  p_lead_hours int default 48,
  p_tolerance_minutes int default 30
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_group record;
  v_out jsonb := '[]'::jsonb;
begin
  if p_lead_hours is null or p_lead_hours < 1 or p_lead_hours > 24 * 6 then
    raise exception 'invalid_lead_hours' using errcode = 'P0001';
  end if;

  for v_group in
    select g.id, g.name, tz.name as timezone, s.local_slot
    from public.groups g
    -- Only zones the database lists, read from the joined row, as in
    -- compile_due_editions: an unknown zone never reaches a conversion.
    join pg_timezone_names tz
      on tz.name = g.timezone
    cross join lateral (
      select public.due_publish_slot(
               g.publish_day, g.publish_time, tz.name,
               now() + make_interval(hours => p_lead_hours),
               p_tolerance_minutes
             ) as local_slot
    ) s
    where s.local_slot is not null
      and (select count(*) from public.group_members gm where gm.group_id = g.id) >= 2
    order by g.id
  loop
    insert into public.group_slot_notices (group_id, slot_at, kind)
    values (v_group.id, v_group.local_slot at time zone v_group.timezone, 'reminder')
    on conflict do nothing;

    -- Another tick already claimed this slot's reminder.
    if not found then
      continue;
    end if;

    v_out := v_out || coalesce((
      select jsonb_agg(
               jsonb_build_object(
                 'user_id', m.user_id,
                 'group_id', v_group.id,
                 'group_name', v_group.name,
                 'slot_day', to_char(v_group.local_slot, 'FMDay'),
                 'draft_post_id', (
                   select p.id
                   from public.posts p
                   where p.group_id = v_group.id
                     and p.author_id = m.user_id
                     and p.edition_id is null
                   order by p.created_at desc
                   limit 1
                 ),
                 'writer_names', coalesce((
                   select jsonb_agg(w.first_name order by w.first_at)
                   from (
                     select
                       coalesce(nullif(split_part(btrim(u.display_name), ' ', 1), ''), 'Someone')
                         as first_name,
                       min(p.created_at) as first_at
                     from public.posts p
                     join public.users u on u.id = p.author_id
                     where p.group_id = v_group.id
                       and p.edition_id is null
                       and p.filed_at is not null
                       and p.author_id <> m.user_id
                       and not exists (
                         select 1
                         from public.user_blocks b
                         where b.blocker_id = m.user_id
                           and b.blocked_id = p.author_id
                       )
                     group by p.author_id, u.display_name
                   ) w
                 ), '[]'::jsonb),
                 'tokens', (
                   select jsonb_agg(t.token)
                   from public.push_tokens t
                   where t.user_id = m.user_id
                 )
               )
             )
      from public.group_members m
      where m.group_id = v_group.id
        and m.push_subscribed
        and exists (select 1 from public.push_tokens t where t.user_id = m.user_id)
        and not exists (
          select 1
          from public.posts p
          where p.group_id = v_group.id
            and p.author_id = m.user_id
            and p.edition_id is null
            and p.filed_at is not null
        )
    ), '[]'::jsonb);
  end loop;

  return v_out;
end;
$$;

revoke all on function public.claim_due_reminders(int, int) from public, anon, authenticated;
grant execute on function public.claim_due_reminders(int, int) to service_role;
