-- Delivery settings: "Your delivery" on the Group page, and the unsubscribe
-- token nobody may read.
--
-- Run: `npx supabase test db` against the local stack (CI's Migrations job
-- runs it after applying every migration). One transaction, rolled back.
-- Conventions as in access.test.sql.
--
-- Cast:
--   Quinn  moderator of "The Delivery Weekly" (delcode00001)
--   Rae    contributor there, and moderator of a second Group of her own
--   Sol    outsider
--
-- Sources: set_delivery_preferences and the role-only UPDATE grant on
-- group_members (20261101195502); the column SELECT grant that leaves out
-- unsubscribe_token (20260703000000).

begin;
create extension if not exists pgtap with schema extensions;

select plan(10);

-- ---------------------------------------------------------------------------
-- Setup (as the setup role)
-- ---------------------------------------------------------------------------

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a2000000-0000-0000-0000-000000000001', 'quinn@example.test', '{"display_name":"Quinn"}', 'authenticated', 'authenticated'),
  ('a2000000-0000-0000-0000-000000000002', 'rae@example.test',   '{"display_name":"Rae"}',   'authenticated', 'authenticated'),
  ('a2000000-0000-0000-0000-000000000003', 'sol@example.test',   '{"display_name":"Sol"}',   'authenticated', 'authenticated');

-- handle_new_group makes each creator the moderator.
insert into public.groups (id, name, created_by, invite_code) values
  ('a2aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'The Delivery Weekly',
   'a2000000-0000-0000-0000-000000000001', 'delcode00001'),
  ('a2bbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Rae''s Other Paper',
   'a2000000-0000-0000-0000-000000000002', 'delcode00002');

insert into public.group_members (group_id, user_id, role) values
  ('a2aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a2000000-0000-0000-0000-000000000002', 'contributor');

-- ---------------------------------------------------------------------------
-- A member's own switches
-- ---------------------------------------------------------------------------

set local role authenticated;
set local request.jwt.claims to '{"sub":"a2000000-0000-0000-0000-000000000002","role":"authenticated"}';

select results_eq(
  $$ select * from public.set_delivery_preferences('a2aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', false, null) $$,
  $$ values (false, true) $$,
  'A member turns their edition email off; the notification, left null, stays on'
);

select results_eq(
  $$ select * from public.set_delivery_preferences('a2aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', null, false) $$,
  $$ values (false, false) $$,
  'A null flag is left as it is: turning the notification off keeps the email off'
);

select throws_ok(
  $$ update public.group_members set push_subscribed = true
     where group_id = 'a2aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
       and user_id = 'a2000000-0000-0000-0000-000000000002' $$,
  '42501', null,
  'A member cannot change their switches by writing the table directly'
);

select throws_ok(
  $$ select unsubscribe_token from public.group_members
     where user_id = 'a2000000-0000-0000-0000-000000000002' $$,
  '42501', null,
  'A member cannot read their own unsubscribe token'
);

-- Quinn, the moderator.
set local request.jwt.claims to '{"sub":"a2000000-0000-0000-0000-000000000001","role":"authenticated"}';

select throws_ok(
  $$ select unsubscribe_token from public.group_members
     where group_id = 'a2aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa' $$,
  '42501', null,
  'A moderator cannot read anyone''s unsubscribe token'
);

-- Sol, outside the Group.
set local request.jwt.claims to '{"sub":"a2000000-0000-0000-0000-000000000003","role":"authenticated"}';

select throws_ok(
  $$ select * from public.set_delivery_preferences('a2aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', false, false) $$,
  'P0001', 'not_a_member',
  'Someone outside the Group gets not_a_member'
);

reset role;
set local role anon;
set local request.jwt.claims to '{"role":"anon"}';

select throws_ok(
  $$ select * from public.set_delivery_preferences('a2aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', false, false) $$,
  '42501', null,
  'Signed out, nobody can change delivery settings'
);

-- ---------------------------------------------------------------------------
-- Behind the scenes: what was saved, and what wasn't touched
-- ---------------------------------------------------------------------------

reset role;

select results_eq(
  $$ select email_subscribed, push_subscribed from public.group_members
     where group_id = 'a2aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
       and user_id = 'a2000000-0000-0000-0000-000000000002' $$,
  $$ values (false, false) $$,
  'The member''s switches are saved as the function reported them'
);

select results_eq(
  $$ select email_subscribed, push_subscribed from public.group_members
     where group_id = 'a2aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
       and user_id = 'a2000000-0000-0000-0000-000000000001' $$,
  $$ values (true, true) $$,
  'Another member''s switches are untouched'
);

select results_eq(
  $$ select email_subscribed, push_subscribed from public.group_members
     where group_id = 'a2bbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb'
       and user_id = 'a2000000-0000-0000-0000-000000000002' $$,
  $$ values (true, true) $$,
  'The switches are per Group: the member''s other Group is untouched'
);

reset role;
select * from finish();
rollback;
