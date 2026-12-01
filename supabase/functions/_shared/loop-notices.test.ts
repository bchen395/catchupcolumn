// deno test --allow-env --allow-net=esm.sh supabase/functions/_shared/loop-notices.test.ts
//
// reminderCopy: the three cases of LOOP_SPEC §2, and the name list matching
// Home's (three named, then "N others").

const { emptyWeekCopy, reminderCopy } = await import('./loop-notices.ts');

const assertEquals = (actual: unknown, expected: unknown) => {
  if (actual !== expected) throw new Error(`expected ${String(expected)}, got ${String(actual)}`);
};

const base = {
  user_id: 'u',
  group_id: 'g',
  group_name: 'The Crew',
  slot_day: 'Sunday',
  draft_post_id: null,
  writer_names: [] as string[],
  tokens: ['t'],
};

Deno.test('a draft that is not filed: saved, and runs as it stands', () => {
  const copy = reminderCopy({ ...base, draft_post_id: 'p', writer_names: ['Ruth'] });
  assertEquals(copy.title, 'Two days to press');
  assertEquals(copy.body, 'Your story for Sunday is saved and will run as it stands. Open it if you’d like to finish.');
});

Deno.test('nothing written, nobody else either', () => {
  assertEquals(reminderCopy(base).body, 'No stories yet this week — yours could be the first.');
});

Deno.test('nothing written: who has, never who hasn’t', () => {
  assertEquals(
    reminderCopy({ ...base, writer_names: ['Ruth'] }).body,
    'Ruth has written this week — there’s still time to add yours.',
  );
  assertEquals(
    reminderCopy({ ...base, writer_names: ['Ruth', 'Sam'] }).body,
    'Ruth and Sam have written this week — there’s still time to add yours.',
  );
  assertEquals(
    reminderCopy({ ...base, writer_names: ['Ruth', 'Sam', 'Ana', 'Lee', 'Kim'] }).body,
    'Ruth, Sam, Ana, and 2 others have written this week — there’s still time to add yours.',
  );
});

Deno.test('the empty week: moderators hear it quietly, with the way back in', () => {
  const copy = emptyWeekCopy('The Crew', 'Sunday');
  assertEquals(copy.title, 'No paper this week');
  assertEquals(copy.body, 'Nothing was filed for The Crew. The press is open for next Sunday.');
});
