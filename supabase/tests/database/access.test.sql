-- Access rules, exercised as the people they protect.
--
-- Run: `npx supabase test db` against the local stack (CI's Migrations job
-- runs it after applying every migration). Everything happens in one
-- transaction that is rolled back, so nothing persists.
--
-- Cast, one Group ("The Test Weekly", invite code testcode0001):
--   Alice  moderator (created the Group)
--   Bea    contributor (joined with the code)
--   Cal    outsider until near the end, when he joins
--   Dee    contributor who gets removed
--
-- Switching people: `set local role authenticated` plus the JWT claims that
-- auth.uid() reads. Setup steps are `set local` and DO blocks rather than bare
-- selects, so nothing but TAP lines reaches pg_prove. `reset role` returns to the setup role, which bypasses RLS
-- and is used only to arrange data and to look behind the scenes.
--
-- What this file is for: the rules in CLAUDE.md → Database Schema that only
-- RLS, grants and the SECURITY DEFINER RPCs enforce. A UI that hides a button
-- proves nothing; these prove the database says no.

begin;
create extension if not exists pgtap with schema extensions;

select plan(31);

-- ---------------------------------------------------------------------------
-- Setup (as the setup role)
-- ---------------------------------------------------------------------------

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('11111111-1111-1111-1111-111111111111', 'alice@example.test', '{"display_name":"Alice"}', 'authenticated', 'authenticated'),
  ('22222222-2222-2222-2222-222222222222', 'bea@example.test',   '{"display_name":"Bea"}',   'authenticated', 'authenticated'),
  ('33333333-3333-3333-3333-333333333333', 'cal@example.test',   '{"display_name":"Cal"}',   'authenticated', 'authenticated'),
  ('44444444-4444-4444-4444-444444444444', 'dee@example.test',   '{"display_name":"Dee"}',   'authenticated', 'authenticated');

-- handle_new_group makes the creator its moderator.
insert into public.groups (id, name, created_by, invite_code) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'The Test Weekly',
   '11111111-1111-1111-1111-111111111111', 'testcode0001');

-- A published edition, for the "a new post can't claim one" check.
insert into public.editions (id, group_id, edition_number, published_at) values
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 1, now());

insert into public.posts (id, group_id, author_id, body) values
  ('a0000000-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   '11111111-1111-1111-1111-111111111111', 'Alice''s week.');

select is(
  (select role from public.group_members
    where group_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
      and user_id = '11111111-1111-1111-1111-111111111111'),
  'moderator',
  'Creating a Group makes its creator the moderator'
);

-- ---------------------------------------------------------------------------
-- Joining
-- ---------------------------------------------------------------------------

-- Bea joins, typing the code in capitals: codes match ignoring case.
set local role authenticated;
set local request.jwt.claims to '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';

select is(
  public.join_group_by_invite_code('  TESTCODE0001 '),
  'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'::uuid,
  'A member joins with the invite code, ignoring case and spaces'
);

select throws_ok(
  $$ insert into public.group_members (group_id, user_id, role)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333', 'contributor') $$,
  '42501', null,
  'A member cannot add someone else to the Group directly'
);

select throws_ok(
  $$ insert into public.group_members (group_id, user_id, role)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'moderator') $$,
  '42501', null,
  'A member cannot insert their own membership (joins go through the RPC)'
);

select throws_ok(
  $$ select public.join_group_by_invite_code('not-a-code') $$,
  'P0002', 'invalid_invite_code',
  'An unknown invite code is refused as invalid_invite_code'
);

-- ---------------------------------------------------------------------------
-- Posts, as a contributor
-- ---------------------------------------------------------------------------

select is(
  (select count(*) from public.posts where group_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  1::bigint,
  'A member reads the Group''s posts'
);

select lives_ok(
  $$ insert into public.posts (id, group_id, author_id, body)
     values ('b0000000-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
             '22222222-2222-2222-2222-222222222222', 'Bea''s week.') $$,
  'A member writes a draft in their Group'
);

select throws_ok(
  $$ insert into public.posts (group_id, author_id, body)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '11111111-1111-1111-1111-111111111111', 'Forged.') $$,
  '42501', null,
  'A member cannot write a post under someone else''s name'
);

select throws_ok(
  $$ insert into public.posts (group_id, author_id, body, edition_id)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '22222222-2222-2222-2222-222222222222', 'Sneaked in.',
             'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee') $$,
  '42501', null,
  'A new post cannot attach itself to an edition'
);

select lives_ok(
  $$ update public.posts set body = 'Not Alice''s words.'
     where id = 'a0000000-0000-0000-0000-000000000001' $$,
  'Editing someone else''s post runs ...'
);

-- ---------------------------------------------------------------------------
-- Group settings, editions, profile, as a contributor
-- ---------------------------------------------------------------------------

select lives_ok(
  $$ update public.groups set name = 'Bea''s Paper now'
     where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  'A contributor''s update to Group settings runs ...'
);

select lives_ok(
  $$ delete from public.groups where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '... and so does a contributor''s delete of the Group'
);

select throws_ok(
  $$ insert into public.editions (group_id, edition_number)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 99) $$,
  '42501', null,
  'No client can create an edition directly'
);

select throws_ok(
  $$ select public.publish_edition_now('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa') $$,
  '42501', 'not_moderator',
  'A contributor cannot publish the edition'
);

select throws_ok(
  $$ update public.users set email = 'attacker@example.test'
     where id = '22222222-2222-2222-2222-222222222222' $$,
  '42501', null,
  'A member cannot change their own email (where editions are sent)'
);

select lives_ok(
  $$ update public.users set display_name = 'Bea B.'
     where id = '22222222-2222-2222-2222-222222222222' $$,
  'A member can change their own display name'
);

-- Behind the scenes: none of the contributor's attempts above took effect.
reset role;

select is(
  (select body from public.posts where id = 'a0000000-0000-0000-0000-000000000001'),
  'Alice''s week.',
  '... but someone else''s post is unchanged'
);

select is(
  (select name from public.groups where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  'The Test Weekly',
  '... and the Group still exists, its name unchanged'
);

-- ---------------------------------------------------------------------------
-- Outsiders
-- ---------------------------------------------------------------------------

set local role authenticated;
set local request.jwt.claims to '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';

select is(
  (select count(*) from public.posts where group_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  0::bigint,
  'Someone outside the Group reads none of its posts'
);

select is(
  (select count(*) from public.group_members where group_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  0::bigint,
  'Someone outside the Group cannot see who is in it'
);

select throws_ok(
  $$ insert into public.posts (group_id, author_id, body)
     values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '33333333-3333-3333-3333-333333333333', 'Let me in.') $$,
  '42501', null,
  'Someone outside the Group cannot post to it'
);

reset role;
set local role anon;
set local request.jwt.claims to '{"role":"anon"}';

select throws_ok(
  $$ select public.join_group_by_invite_code('testcode0001') $$,
  '42501', null,
  'Signed out, nobody can join a Group'
);

-- ---------------------------------------------------------------------------
-- Moderator limits
-- ---------------------------------------------------------------------------

reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select throws_ok(
  $$ update public.group_members set email_subscribed = false
     where group_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
       and user_id = '22222222-2222-2222-2222-222222222222' $$,
  '42501', null,
  'A moderator cannot turn off a member''s edition email'
);

select throws_ok(
  $$ update public.group_members set role = 'contributor'
     where group_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
       and user_id = '11111111-1111-1111-1111-111111111111' $$,
  'P0001', null,
  'The last moderator cannot step down'
);

-- ---------------------------------------------------------------------------
-- Blocking (one-way, invisible to the blocked person)
-- ---------------------------------------------------------------------------

-- Bea blocks Alice.
set local request.jwt.claims to '{"sub":"22222222-2222-2222-2222-222222222222","role":"authenticated"}';
do $$ begin
  insert into public.user_blocks (blocker_id, blocked_id)
    values ('22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111');
end $$;

select is(
  (select count(*) from public.posts
    where group_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
      and author_id = '11111111-1111-1111-1111-111111111111'),
  0::bigint,
  'A blocked writer''s posts disappear for the person who blocked them'
);

-- Alice, the blocked one.
set local request.jwt.claims to '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select is(
  (select count(*) from public.user_blocks),
  0::bigint,
  'The blocked person cannot see that they were blocked'
);

select is(
  (select count(*) from public.posts where group_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  2::bigint,
  'Blocking is one-way: the blocked person still reads the blocker''s posts'
);

-- ---------------------------------------------------------------------------
-- Removal and the ban
-- ---------------------------------------------------------------------------

-- Dee joins and writes a draft.
set local request.jwt.claims to '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}';
do $$ begin
  perform public.join_group_by_invite_code('testcode0001');
  insert into public.posts (id, group_id, author_id, body)
    values ('d0000000-0000-0000-0000-000000000001', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
            '44444444-4444-4444-4444-444444444444', 'Dee''s week.');
end $$;

-- Alice removes her.
set local request.jwt.claims to '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';
do $$ begin
  perform public.remove_group_member('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', '44444444-4444-4444-4444-444444444444');
end $$;

-- Dee, removed.
set local request.jwt.claims to '{"sub":"44444444-4444-4444-4444-444444444444","role":"authenticated"}';

select throws_ok(
  $$ select public.join_group_by_invite_code('testcode0001') $$,
  'P0002', 'removed_from_group',
  'A removed member cannot rejoin with the invite code'
);

select is(
  (select count(*) from public.posts where group_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  0::bigint,
  'A removed member reads none of the Group''s posts'
);

reset role;

select is(
  (select count(*) from public.posts where id = 'd0000000-0000-0000-0000-000000000001'),
  0::bigint,
  'Removing a member deletes their unpublished drafts'
);

-- Cal, who was never removed, joins with the same code and can read.
set local role authenticated;
set local request.jwt.claims to '{"sub":"33333333-3333-3333-3333-333333333333","role":"authenticated"}';
do $$ begin perform public.join_group_by_invite_code('testcode0001'); end $$;

select is(
  (select count(*) from public.posts where group_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  2::bigint,
  'A new member reads the Group''s posts once they join'
);

reset role;
select * from finish();
rollback;
