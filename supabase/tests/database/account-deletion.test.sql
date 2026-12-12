-- Deleting a person never deletes a Group that still has members.
--
-- Run: `npx supabase test db` against the local stack (CI's Migrations job
-- runs it after applying every migration). One transaction, rolled back.
-- Conventions as in access.test.sql.
--
-- The delete here is `delete from auth.users`, the dashboard's path: it
-- cascades to public.users, whose BEFORE DELETE trigger on_user_deletion runs
-- hand_over_groups (20261030172045). The app's delete-account function calls
-- prepare_account_deletion first, which runs the same hand-over; that function
-- is service-role only, so here it is only checked that no client can call it.
--
-- Cast:
--   Xan   the leaver: created every Group below except G5
--   Yara  joins each Group a minute before Zed does
--   Zed   joins after Yara, and has the lower user id, so a tie broken by id
--         would pick him: G2 shows the earliest joiner wins
--
-- Groups:
--   G1  Xan (moderator), Yara (contributor), Zed (moderator)
--         -> passes to Zed, the other moderator, though Yara joined first
--   G2  Xan (moderator), Yara and Zed (contributors)
--         -> passes to Yara, the earliest to join, who becomes moderator
--   G3  Xan alone
--         -> deleted
--   G4  created by Xan, who has since left; Zed is its moderator
--         -> created_by passes to Zed
--   G5  created by Yara; Xan is a contributor
--         -> carries on as it was
--
-- Every joined_at is set by hand: in one transaction now() is one instant, so
-- the defaults would tie.

begin;
create extension if not exists pgtap with schema extensions;

select plan(12);

-- ---------------------------------------------------------------------------
-- Setup (as the setup role)
-- ---------------------------------------------------------------------------

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a4000000-0000-0000-0000-00000000000a', 'xan@example.test',  '{"display_name":"Xan"}',  'authenticated', 'authenticated'),
  ('a4000000-0000-0000-0000-00000000000b', 'yara@example.test', '{"display_name":"Yara"}', 'authenticated', 'authenticated'),
  ('a4000000-0000-0000-0000-000000000001', 'zed@example.test',  '{"display_name":"Zed"}',  'authenticated', 'authenticated');

-- handle_new_group makes each creator the moderator.
insert into public.groups (id, name, created_by, invite_code) values
  ('a4aaaaaa-0000-0000-0000-000000000001', 'G1', 'a4000000-0000-0000-0000-00000000000a', 'delgroup0001'),
  ('a4aaaaaa-0000-0000-0000-000000000002', 'G2', 'a4000000-0000-0000-0000-00000000000a', 'delgroup0002'),
  ('a4aaaaaa-0000-0000-0000-000000000003', 'G3', 'a4000000-0000-0000-0000-00000000000a', 'delgroup0003'),
  ('a4aaaaaa-0000-0000-0000-000000000004', 'G4', 'a4000000-0000-0000-0000-00000000000a', 'delgroup0004'),
  ('a4aaaaaa-0000-0000-0000-000000000005', 'G5', 'a4000000-0000-0000-0000-00000000000b', 'delgroup0005');

insert into public.group_members (group_id, user_id, role, joined_at) values
  ('a4aaaaaa-0000-0000-0000-000000000001', 'a4000000-0000-0000-0000-00000000000b', 'contributor', now() + interval '1 minute'),
  ('a4aaaaaa-0000-0000-0000-000000000001', 'a4000000-0000-0000-0000-000000000001', 'moderator',   now() + interval '2 minutes'),
  ('a4aaaaaa-0000-0000-0000-000000000002', 'a4000000-0000-0000-0000-00000000000b', 'contributor', now() + interval '1 minute'),
  ('a4aaaaaa-0000-0000-0000-000000000002', 'a4000000-0000-0000-0000-000000000001', 'contributor', now() + interval '2 minutes'),
  ('a4aaaaaa-0000-0000-0000-000000000004', 'a4000000-0000-0000-0000-000000000001', 'moderator',   now() + interval '2 minutes'),
  ('a4aaaaaa-0000-0000-0000-000000000005', 'a4000000-0000-0000-0000-00000000000a', 'contributor', now() + interval '1 minute');

-- Xan leaves G4 (Zed remains its moderator, so the last-moderator guard
-- allows it). He is still its creator.
delete from public.group_members
where group_id = 'a4aaaaaa-0000-0000-0000-000000000004'
  and user_id = 'a4000000-0000-0000-0000-00000000000a';

-- ---------------------------------------------------------------------------
-- Nobody can run the hand-over or the deletion prep from the app
-- ---------------------------------------------------------------------------

set local role authenticated;
set local request.jwt.claims to '{"sub":"a4000000-0000-0000-0000-00000000000b","role":"authenticated"}';

select throws_ok(
  $$ select public.hand_over_groups('a4000000-0000-0000-0000-00000000000a') $$,
  '42501', null,
  'No client can hand over someone''s Groups'
);

select throws_ok(
  $$ select public.prepare_account_deletion('a4000000-0000-0000-0000-00000000000b') $$,
  '42501', null,
  'No client can run the account-deletion prep, even for their own account'
);

-- ---------------------------------------------------------------------------
-- Xan's account is deleted
-- ---------------------------------------------------------------------------

reset role;

select lives_ok(
  $$ delete from auth.users where id = 'a4000000-0000-0000-0000-00000000000a' $$,
  'Deleting the account of a Group''s creator goes through'
);

select is(
  (select created_by from public.groups where id = 'a4aaaaaa-0000-0000-0000-000000000001'),
  'a4000000-0000-0000-0000-000000000001'::uuid,
  'A Group passes to another moderator first, even one who joined later'
);

select is(
  (select role from public.group_members
    where group_id = 'a4aaaaaa-0000-0000-0000-000000000001'
      and user_id = 'a4000000-0000-0000-0000-00000000000b'),
  'contributor',
  '... and with a moderator still there, nobody is promoted'
);

select is(
  (select created_by from public.groups where id = 'a4aaaaaa-0000-0000-0000-000000000002'),
  'a4000000-0000-0000-0000-00000000000b'::uuid,
  'With no other moderator, a Group passes to the earliest member to join'
);

select is(
  (select role from public.group_members
    where group_id = 'a4aaaaaa-0000-0000-0000-000000000002'
      and user_id = 'a4000000-0000-0000-0000-00000000000b'),
  'moderator',
  '... who becomes its moderator'
);

select is(
  (select role from public.group_members
    where group_id = 'a4aaaaaa-0000-0000-0000-000000000002'
      and user_id = 'a4000000-0000-0000-0000-000000000001'),
  'contributor',
  '... and nobody else is promoted'
);

select is(
  (select count(*) from public.groups where id = 'a4aaaaaa-0000-0000-0000-000000000003'),
  0::bigint,
  'A Group with nobody else in it is deleted'
);

select is(
  (select created_by from public.groups where id = 'a4aaaaaa-0000-0000-0000-000000000004'),
  'a4000000-0000-0000-0000-000000000001'::uuid,
  'A Group they created and had already left passes on too'
);

select is(
  (select created_by from public.groups where id = 'a4aaaaaa-0000-0000-0000-000000000005'),
  'a4000000-0000-0000-0000-00000000000b'::uuid,
  'A Group they only belonged to carries on, its creator unchanged'
);

select is(
  (select count(*) from public.group_members where user_id = 'a4000000-0000-0000-0000-00000000000a'),
  0::bigint,
  'The deleted person is in no Group afterwards'
);

reset role;
select * from finish();
rollback;
