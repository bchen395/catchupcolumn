-- Post photos in storage (the post-images bucket).
--
-- Run: `npx supabase test db` against the local stack (CI's Migrations job
-- runs it after applying every migration). One transaction, rolled back.
-- Conventions as in access.test.sql.
--
-- An upload here is an insert into storage.objects as the uploader, which is
-- what the Storage API itself does (it runs the insert as the caller's role),
-- so the bucket's RLS policies decide exactly as they do for the app. Reads
-- are selects as the reader. Nothing here deletes from storage.objects
-- directly (storage.protect_delete refuses that); the one delete is
-- operator_take_down_post's own, which opts in the way production does.
--
-- Cast, one Group ("The Photo Weekly", invite code photocode001):
--   Uma   moderator (created the Group)
--   Tess  contributor, the writer whose photos these are
--   Wes   contributor who blocks Tess
--   Vic   outsider
--
-- Sources: "Authenticated users can upload post images"
-- (20260506000000: [1] = auth.uid(), [2] = 'posts'), "Group members can read
-- post images" (20260430000000: looks the post up by [3] as the reader, so the
-- posts SELECT policy and its block test apply, 20261101204252), and
-- operator_take_down_post (20261101195755).

begin;
create extension if not exists pgtap with schema extensions;

select plan(9);

-- ---------------------------------------------------------------------------
-- Setup (as the setup role)
-- ---------------------------------------------------------------------------

insert into auth.users (id, email, raw_user_meta_data, aud, role) values
  ('a3000000-0000-0000-0000-000000000001', 'uma@example.test',  '{"display_name":"Uma"}',  'authenticated', 'authenticated'),
  ('a3000000-0000-0000-0000-000000000002', 'tess@example.test', '{"display_name":"Tess"}', 'authenticated', 'authenticated'),
  ('a3000000-0000-0000-0000-000000000003', 'wes@example.test',  '{"display_name":"Wes"}',  'authenticated', 'authenticated'),
  ('a3000000-0000-0000-0000-000000000004', 'vic@example.test',  '{"display_name":"Vic"}',  'authenticated', 'authenticated');

insert into public.groups (id, name, created_by, invite_code) values
  ('a3aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'The Photo Weekly',
   'a3000000-0000-0000-0000-000000000001', 'photocode001');

insert into public.group_members (group_id, user_id, role) values
  ('a3aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a3000000-0000-0000-0000-000000000002', 'contributor'),
  ('a3aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'a3000000-0000-0000-0000-000000000003', 'contributor');

-- Tess's draft. Its photo files go in a3000000-...-02/posts/a3b00000-...-01/.
insert into public.posts (id, group_id, author_id, body) values
  ('a3b00000-0000-0000-0000-000000000001', 'a3aaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
   'a3000000-0000-0000-0000-000000000002', 'Tess''s week, with a photo.');

-- ---------------------------------------------------------------------------
-- Uploads, as Tess
-- ---------------------------------------------------------------------------

set local role authenticated;
set local request.jwt.claims to '{"sub":"a3000000-0000-0000-0000-000000000002","role":"authenticated"}';

select lives_ok(
  $$ insert into storage.objects (bucket_id, name, owner) values
       ('post-images', 'a3000000-0000-0000-0000-000000000002/posts/a3b00000-0000-0000-0000-000000000001/p1.jpg',
        'a3000000-0000-0000-0000-000000000002'),
       ('post-images', 'a3000000-0000-0000-0000-000000000002/posts/a3b00000-0000-0000-0000-000000000001/p1-display.jpg',
        'a3000000-0000-0000-0000-000000000002') $$,
  'A writer uploads photos into their own folder for the post'
);

select throws_ok(
  $$ insert into storage.objects (bucket_id, name, owner) values
       ('post-images', 'a3000000-0000-0000-0000-000000000001/posts/a3b00000-0000-0000-0000-000000000001/p2.jpg',
        'a3000000-0000-0000-0000-000000000002') $$,
  '42501', null,
  'A writer cannot upload into someone else''s folder'
);

select throws_ok(
  $$ insert into storage.objects (bucket_id, name, owner) values
       ('post-images', 'a3000000-0000-0000-0000-000000000002/elsewhere/p3.jpg',
        'a3000000-0000-0000-0000-000000000002') $$,
  '42501', null,
  'A writer cannot upload outside a posts folder'
);

-- ---------------------------------------------------------------------------
-- Reads
-- ---------------------------------------------------------------------------

-- Uma, a member of the post's Group.
set local request.jwt.claims to '{"sub":"a3000000-0000-0000-0000-000000000001","role":"authenticated"}';

select is(
  (select count(*) from storage.objects
    where bucket_id = 'post-images'
      and name like 'a3000000-0000-0000-0000-000000000002/posts/a3b00000-0000-0000-0000-000000000001/%'),
  2::bigint,
  'A member of the post''s Group can read its photos'
);

-- Vic, outside the Group.
set local request.jwt.claims to '{"sub":"a3000000-0000-0000-0000-000000000004","role":"authenticated"}';

select is(
  (select count(*) from storage.objects
    where bucket_id = 'post-images'
      and name like 'a3000000-0000-0000-0000-000000000002/posts/a3b00000-0000-0000-0000-000000000001/%'),
  0::bigint,
  'Someone outside the Group cannot read its photos'
);

-- Wes blocks Tess.
set local request.jwt.claims to '{"sub":"a3000000-0000-0000-0000-000000000003","role":"authenticated"}';
do $$ begin
  insert into public.user_blocks (blocker_id, blocked_id)
    values ('a3000000-0000-0000-0000-000000000003', 'a3000000-0000-0000-0000-000000000002');
end $$;

select is(
  (select count(*) from storage.objects
    where bucket_id = 'post-images'
      and name like 'a3000000-0000-0000-0000-000000000002/posts/a3b00000-0000-0000-0000-000000000001/%'),
  0::bigint,
  'Someone who blocked the writer cannot read their photos, though they share the Group'
);

-- Tess herself.
set local request.jwt.claims to '{"sub":"a3000000-0000-0000-0000-000000000002","role":"authenticated"}';

select is(
  (select count(*) from storage.objects
    where bucket_id = 'post-images'
      and name like 'a3000000-0000-0000-0000-000000000002/posts/a3b00000-0000-0000-0000-000000000001/%'),
  2::bigint,
  'The writer reads their own photos'
);

-- ---------------------------------------------------------------------------
-- Taking the story down takes its photos with it
-- ---------------------------------------------------------------------------

reset role;

-- Checked first so the "gone" check below can't pass by not seeing them.
select is(
  (select count(*) from storage.objects
    where bucket_id = 'post-images'
      and name like 'a3000000-0000-0000-0000-000000000002/posts/a3b00000-0000-0000-0000-000000000001/%'),
  2::bigint,
  'Behind the scenes, both photo files are stored'
);

-- Uma, the moderator, takes it down.
set local role authenticated;
set local request.jwt.claims to '{"sub":"a3000000-0000-0000-0000-000000000001","role":"authenticated"}';
do $$ begin
  perform public.take_down_post('a3b00000-0000-0000-0000-000000000001');
end $$;

reset role;

select is(
  (select count(*) from storage.objects
    where bucket_id = 'post-images'
      and name like 'a3000000-0000-0000-0000-000000000002/posts/a3b00000-0000-0000-0000-000000000001/%'),
  0::bigint,
  'Taking a story down deletes its photo files'
);

reset role;
select * from finish();
rollback;
