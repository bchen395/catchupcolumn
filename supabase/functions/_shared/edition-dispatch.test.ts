// deno test --allow-env --allow-net=esm.sh supabase/functions/_shared/edition-dispatch.test.ts
//
// safeAvatarUrl: the edition email prints only avatars from this project's
// public `avatars` bucket. SUPABASE_URL is read when the module loads, so it
// is set before the dynamic import.

Deno.env.set('SUPABASE_URL', 'https://abc.supabase.co');
const { editionPushCopy, safeAvatarUrl } = await import('./edition-dispatch.ts');
const { isLetter, renderEditionEmailSubject, renderEditionEmailText } = await import('./edition-email.ts');

const assertEquals = (actual: unknown, expected: unknown) => {
  if (actual !== expected) throw new Error(`expected ${String(expected)}, got ${String(actual)}`);
};

const BUCKET = 'https://abc.supabase.co/storage/v1/object/public/avatars/';

Deno.test('keeps an avatar from the project bucket, unchanged', () => {
  const url = `${BUCKET}0b6f2c1e-0000-4000-8000-000000000000/avatar-1730000000000.jpg`;
  assertEquals(safeAvatarUrl(url), url);
});

Deno.test('drops null, empty and unparseable values', () => {
  assertEquals(safeAvatarUrl(null), null);
  assertEquals(safeAvatarUrl(''), null);
  assertEquals(safeAvatarUrl('not a url'), null);
});

Deno.test('drops another host, even one that starts like ours', () => {
  assertEquals(safeAvatarUrl('https://tracker.example/pixel.gif'), null);
  assertEquals(safeAvatarUrl('https://abc.supabase.co.tracker.example/storage/v1/object/public/avatars/x.jpg'), null);
  assertEquals(safeAvatarUrl('https://evil.supabase.co/storage/v1/object/public/avatars/x.jpg'), null);
  assertEquals(safeAvatarUrl('http://abc.supabase.co/storage/v1/object/public/avatars/x.jpg'), null);
  assertEquals(safeAvatarUrl('https://abc.supabase.co@tracker.example/storage/v1/object/public/avatars/x.jpg'), null);
});

Deno.test('drops another bucket or a path that climbs out of avatars', () => {
  assertEquals(safeAvatarUrl('https://abc.supabase.co/storage/v1/object/public/group-covers/x.jpg'), null);
  assertEquals(safeAvatarUrl(`${BUCKET}../post-images/x.jpg`), null);
  assertEquals(safeAvatarUrl(`${BUCKET}%2e%2e/post-images/x.jpg`), null);
});

// editionPushCopy: a one-writer edition is a letter (LOOP_SPEC §3a), except to
// its writer and to anyone who has blocked them.
const ruth = { id: 'ruth', firstName: 'Ruth' };

Deno.test('a letter names its writer', () => {
  const copy = editionPushCopy('The Crew', ruth, 'sam', false);
  assertEquals(copy.title, 'A letter from Ruth');
  assertEquals(copy.body, 'Ruth wrote to The Crew this week.');
});

Deno.test('the writer and their blockers get the edition line', () => {
  assertEquals(editionPushCopy('The Crew', ruth, 'ruth', false).title, 'Your Group is ready!');
  assertEquals(editionPushCopy('The Crew', ruth, 'sam', true).title, 'Your Group is ready!');
  assertEquals(editionPushCopy('The Crew', null, 'sam', false).title, 'Your Group is ready!');
});

const emailPost = (author_id: string, author_name: string, title: string | null = null) => ({
  id: `${author_id}-post`, author_id, author_name, title, body: 'Hello.', image_url: null,
  blocks: null, author_avatar_url: null, created_at: '2026-07-01T09:00:00Z',
});

Deno.test('the email subject says letter for one writer', () => {
  assertEquals(isLetter([emailPost('r', 'Ruth Williams')]), true);
  assertEquals(isLetter([emailPost('r', 'Ruth Williams'), emailPost('s', 'Sam Williams')]), false);
  assertEquals(
    renderEditionEmailSubject({ group_name: 'The Crew', posts: [emailPost('r', 'Ruth Williams')] }),
    'A letter from Ruth — The Crew',
  );
  assertEquals(
    renderEditionEmailSubject({ group_name: 'The Crew', posts: [emailPost('r', 'Ruth Williams', 'We moved')] }),
    '“We moved” — a letter from Ruth',
  );
});

Deno.test('a letter greets its writer differently', () => {
  const base = {
    edition_id: 'e', edition_number: 3, published_at: '2026-07-05T09:00:00Z', group_id: 'g',
    group_name: 'The Crew', posts: [emailPost('r', 'Ruth Williams')], recipient_display_name: 'Sam',
    unsubscribe_url: 'u', edition_web_url: 'w', start_your_own_url: 's',
  };
  const line = (text: string) => text.split('\n').find((l) => l.startsWith('Hello'));
  assertEquals(line(renderEditionEmailText({ ...base, recipient_user_id: 's' })), 'Hello Sam — Ruth wrote to The Crew this week.');
  assertEquals(
    line(renderEditionEmailText({ ...base, recipient_display_name: 'Ruth', recipient_user_id: 'r' })),
    'Hello Ruth — your letter to The Crew went out this week.',
  );
});
