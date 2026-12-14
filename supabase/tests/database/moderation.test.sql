-- Moderation: taking a story down, and letting a removed person back in.
--
-- Run: `npx supabase test db` against the local stack (CI's Migrations job
-- runs it after applying every migration). One transaction, rolled back.
-- Conventions as in access.test.sql: people are switched with
-- `set local role authenticated` plus the JWT claims auth.uid() reads, setup
-- steps are `set local` and DO blocks so only TAP lines reach pg_prove, and
-- `reset role` returns to the setup role, which bypasses RLS.
--
-- Cast, one Group ("The Moderation Weekly", invite code modcode00001):
--   Mia  moderator (created the Group)
--   Ned  contributor
--   Ola  outsider, never in the Group
--   Pip  contributor who gets removed, then let back in
--
-- Sources: take_down_post / operator_take_down_post (20261101195755),
-- group_bans, remove_group_member, unban_group_member and
-- join_group_by_invite_code (20261030172102).

begin;
create extension if not exists pgtap with schema extensions;

select plan(19);

-- ---------------------------------------------------------------------------
-- Setup (as the setup role)
-- ---------------------------------------------------------------------------

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a1000000-0000-0000-0000-000000000001', 'mia@example.test', '{"display_name":"Mia"}', 'authenticated', 'authenticated'),
  ('a1000000-0000-0000-0000-000000000002', 'ned@example.test', '{"display_name":"Ned"}', 'authenticated', 'authenticated'),
  ('a1000000-0000-0000-0000-000000000003', 'ola@example.test', '{"display_name":"Ola"}', 'authenticated', 'authenticated'),
  ('a1000000-0000-0000-0000-000000000004', 'pip@example.test', '{"display_name":"Pip"}', 'authenticated', 'authenticated');

-- handle_new_group makes Mia its moderator.
insert into public.groups (id, name, created_by, invite_code) values
  ('a1aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'The Moderation Weekly',
   'a1000000-0000-0000-0000-000000000001', 'modcode00001');

insert into public.group_members (group_id, user_id, role) values
  ('a1aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a1000000-0000-0000-0000-000000000002', 'contributor'),
  ('a1aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a1000000-0000-0000-0000-000000000004', 'contributor');

insert into public.editions (id, group_id, edition_number, published_at) values
  ('a1eeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'a1aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 1, now());

-- Ned: one story in the published edition, one draft. Mia: one draft.
insert into public.posts (id, group_id, author_id, body, edition_id) values
  ('a1b00000-0000-0000-0000-000000000001', 'a1aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   'a1000000-0000-0000-0000-000000000002', 'Ned''s published story.', 'a1eeeeee-eeee-eeee-eeee-eeeeeeeeeeee'),
  ('a1b00000-0000-0000-0000-000000000002', 'a1aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   'a1000000-0000-0000-0000-000000000002', 'Ned''s draft.', null),
  ('a1b00000-0000-0000-0000-000000000003', 'a1aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   'a1000000-0000-0000-0000-000000000001', 'Mia''s draft.', null);

-- ---------------------------------------------------------------------------
-- Taking a story down
-- ---------------------------------------------------------------------------

-- Ned, a contributor.
set local role authenticated;
set local request.jwt.claims to '{"sub":"a1000000-0000-0000-0000-000000000002","role":"authenticated"}';

select throws_ok(
  $$ select public.take_down_post('a1b00000-0000-0000-0000-000000000003') $$,
  'P0001', 'not_moderator',
  'A contributor cannot take down a story'
);

select throws_ok(
  $$ select public.operator_take_down_post('a1b00000-0000-0000-0000-000000000003') $$,
  '42501', null,
  'No client can call the operator''s take-down, which checks nothing'
);

-- Ola, outside the Group.
set local request.jwt.claims to '{"sub":"a1000000-0000-0000-0000-000000000003","role":"authenticated"}';

select throws_ok(
  $$ select public.take_down_post('a1b00000-0000-0000-0000-000000000001') $$,
  'P0001', 'post_not_found',
  'Someone outside the Group is told the story doesn''t exist, not that they can''t take it down'
);

select throws_ok(
  $$ select public.take_down_post('a1b00000-0000-0000-0000-0000000000ff') $$,
  'P0001', 'post_not_found',
  '... the same answer as for a story that really doesn''t exist'
);

-- Mia, the moderator.
set local request.jwt.claims to '{"sub":"a1000000-0000-0000-0000-000000000001","role":"authenticated"}';

select lives_ok(
  $$ select public.take_down_post('a1b00000-0000-0000-0000-000000000001') $$,
  'A moderator takes down a story in a published edition'
);

select lives_ok(
  $$ select public.take_down_post('a1b00000-0000-0000-0000-000000000002') $$,
  'A moderator takes down a draft'
);

reset role;

select is(
  (select count(*) from public.posts
    where id in ('a1b00000-0000-0000-0000-000000000001', 'a1b00000-0000-0000-0000-000000000002')),
  0::bigint,
  'A story taken down is gone'
);

select is(
  (select count(*) from public.editions where id = 'a1eeeeee-eeee-eeee-eeee-eeeeeeeeeeee'),
  1::bigint,
  '... and its edition stays, as part of the Group''s record'
);

select is(
  (select count(*) from public.posts where id = 'a1b00000-0000-0000-0000-000000000003'),
  1::bigint,
  'A refused take-down leaves the story in place'
);

-- ---------------------------------------------------------------------------
-- Removal records a ban; only moderators see it
-- ---------------------------------------------------------------------------

set local role authenticated;
set local request.jwt.claims to '{"sub":"a1000000-0000-0000-0000-000000000001","role":"authenticated"}';
do $$ begin
  perform public.remove_group_member('a1aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a1000000-0000-0000-0000-000000000004');
end $$;

select is(
  (select count(*) from public.group_bans where group_id = 'a1aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  1::bigint,
  'A moderator sees who was removed from their Group'
);

-- Ned, a contributor.
set local request.jwt.claims to '{"sub":"a1000000-0000-0000-0000-000000000002","role":"authenticated"}';

select is(
  (select count(*) from public.group_bans),
  0::bigint,
  'A contributor cannot see who was removed'
);

select throws_ok(
  $$ select public.unban_group_member('a1aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a1000000-0000-0000-0000-000000000004') $$,
  'P0001', 'not_moderator',
  'A contributor cannot let a removed person back in'
);

select throws_ok(
  $$ insert into public.group_bans (group_id, user_id)
     values ('a1aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a1000000-0000-0000-0000-000000000003') $$,
  '42501', null,
  'Nobody can write a ban directly'
);

select throws_ok(
  $$ delete from public.group_bans
     where group_id = 'a1aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '42501', null,
  'Nobody can lift a ban directly'
);

-- Pip, removed.
set local request.jwt.claims to '{"sub":"a1000000-0000-0000-0000-000000000004","role":"authenticated"}';

select is(
  (select count(*) from public.group_bans),
  0::bigint,
  'The removed person cannot read the list of removals'
);

-- ---------------------------------------------------------------------------
-- "Let back in"
-- ---------------------------------------------------------------------------

set local request.jwt.claims to '{"sub":"a1000000-0000-0000-0000-000000000001","role":"authenticated"}';

select lives_ok(
  $$ select public.unban_group_member('a1aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a1000000-0000-0000-0000-000000000004') $$,
  'A moderator lets a removed person back in'
);

reset role;

select is(
  (select count(*) from public.group_bans
    where group_id = 'a1aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
      and user_id = 'a1000000-0000-0000-0000-000000000004'),
  0::bigint,
  'Letting someone back in lifts their ban'
);

select is(
  (select count(*) from public.group_members
    where group_id = 'a1aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
      and user_id = 'a1000000-0000-0000-0000-000000000004'),
  0::bigint,
  '... but does not put them back in the Group'
);

set local role authenticated;
set local request.jwt.claims to '{"sub":"a1000000-0000-0000-0000-000000000004","role":"authenticated"}';

select is(
  public.join_group_by_invite_code('modcode00001'),
  'a1aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid,
  'Once let back in, they can rejoin with the invite code'
);

reset role;
select * from finish();
rollback;
