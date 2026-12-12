-- The invite previews: what holding an invite code shows, signed out and in.
--
-- Run: `npx supabase test db` against the local stack (CI's Migrations job
-- runs it after applying every migration). One transaction, rolled back.
-- Conventions as in access.test.sql.
--
-- Cast, one Group ("The Preview Weekly", invite code previewcode1):
--   Abe Lincoln  moderator (created the Group), has a photo
--   Bo Diddley   contributor, no photo
--   Cy Young     contributor who gets removed
--   Dot          signed in, not in the Group
--
-- Sources: get_invite_preview (20261130120000: anon-callable; name,
-- description, cover, member count, and a sample of first names and photos;
-- empty sample for a signed-in removed caller) and get_invite_preview_details
-- (20261030172102: authenticated only; is_member, is_removed, and an empty
-- sample for a removed caller).

begin;
create extension if not exists pgtap with schema extensions;

select plan(8);

-- ---------------------------------------------------------------------------
-- Setup (as the setup role)
-- ---------------------------------------------------------------------------

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a5000000-0000-0000-0000-000000000001', 'abe@example.test', '{"display_name":"Abe Lincoln"}', 'authenticated', 'authenticated'),
  ('a5000000-0000-0000-0000-000000000002', 'bo@example.test',  '{"display_name":"Bo Diddley"}',  'authenticated', 'authenticated'),
  ('a5000000-0000-0000-0000-000000000003', 'cy@example.test',  '{"display_name":"Cy Young"}',    'authenticated', 'authenticated'),
  ('a5000000-0000-0000-0000-000000000004', 'dot@example.test', '{"display_name":"Dot"}',         'authenticated', 'authenticated');

update public.users set avatar_url = 'https://example.test/abe.jpg'
where id = 'a5000000-0000-0000-0000-000000000001';

-- handle_new_group makes Abe its moderator, joined now().
insert into public.groups (id, name, description, cover_image_url, created_by, invite_code) values
  ('a5aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'The Preview Weekly', 'Six friends, five states.',
   'https://example.test/cover.jpg', 'a5000000-0000-0000-0000-000000000001', 'previewcode1');

-- Joined later than Abe, so the sample's order (by joined_at) is fixed.
insert into public.group_members (group_id, user_id, role, joined_at) values
  ('a5aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a5000000-0000-0000-0000-000000000002', 'contributor', now() + interval '1 minute'),
  ('a5aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a5000000-0000-0000-0000-000000000003', 'contributor', now() + interval '2 minutes');

-- Abe removes Cy.
set local role authenticated;
set local request.jwt.claims to '{"sub":"a5000000-0000-0000-0000-000000000001","role":"authenticated"}';
do $$ begin
  perform public.remove_group_member('a5aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a5000000-0000-0000-0000-000000000003');
end $$;

-- ---------------------------------------------------------------------------
-- Signed out
-- ---------------------------------------------------------------------------

reset role;
set local role anon;
set local request.jwt.claims to '{"role":"anon"}';

select results_eq(
  $$ select name, description, cover_image_url, member_count
     from public.get_invite_preview('previewcode1') $$,
  $$ values ('The Preview Weekly'::text, 'Six friends, five states.'::text,
             'https://example.test/cover.jpg'::text, 2) $$,
  'Signed out, the invite preview shows the Group''s name, description, cover and member count'
);

select is(
  (select member_sample from public.get_invite_preview('previewcode1')),
  '[{"first_name":"Abe","avatar_url":"https://example.test/abe.jpg"},
    {"first_name":"Bo","avatar_url":null}]'::jsonb,
  '... and its members by first name and photo only, in the order they joined'
);

select is(
  (select position('@' in p::text) from public.get_invite_preview('previewcode1') p),
  0,
  'Nothing in the signed-out preview is an email address'
);

select is(
  (select count(*) from public.get_invite_preview('notacode9999')),
  0::bigint,
  'An unknown code previews nothing'
);

select throws_ok(
  $$ select * from public.get_invite_preview_details('previewcode1') $$,
  '42501', null,
  'Signed out, the detailed preview is refused'
);

-- ---------------------------------------------------------------------------
-- Signed in
-- ---------------------------------------------------------------------------

-- Cy, removed.
reset role;
set local role authenticated;
set local request.jwt.claims to '{"sub":"a5000000-0000-0000-0000-000000000003","role":"authenticated"}';

select results_eq(
  $$ select is_member, is_removed, member_sample
     from public.get_invite_preview_details('previewcode1') $$,
  $$ values (false, true, '[]'::jsonb) $$,
  'A removed person''s detailed preview says they were removed and shows nobody'
);

select is(
  (select member_sample from public.get_invite_preview('previewcode1')),
  '[]'::jsonb,
  '... and the signed-out preview, called signed in, shows them nobody either'
);

-- Dot, not in the Group.
set local request.jwt.claims to '{"sub":"a5000000-0000-0000-0000-000000000004","role":"authenticated"}';

select results_eq(
  $$ select is_member, is_removed, jsonb_array_length(member_sample)
     from public.get_invite_preview_details('previewcode1') $$,
  $$ values (false, false, 2) $$,
  'Someone invited but not yet in the Group sees who is in it'
);

reset role;
select * from finish();
rollback;
