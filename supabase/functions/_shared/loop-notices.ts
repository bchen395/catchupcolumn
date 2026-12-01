// loop-notices.ts
//
// The weekly loop's pushes other than "Your Group is ready!" (docs/LOOP_SPEC.md):
//   • the reminder before the deadline (§2) — sendDueReminders
//   • the note to moderators when a week had nothing (§3b) — sendEmptyWeekNotes
//
// Called from compile-editions on every cron tick, with the service-role
// client (claim_due_reminders is granted to service_role only). Push only,
// never email: email is the edition's channel (NUDGE_SPEC).
//
// Binding, from the deleted NUDGE_SPEC (positive social proof only; this
// community uninstalls over an engagement-mechanic smell):
//   • who *has* written, never who hasn't; no counts of missing people, no
//     streaks, no guilt, no urgency language;
//   • push only — a second weekly email cheapens the one that matters and
//     invites unsubscribes that also stop the edition;
//   • one per member per cycle, hard cap: group_slot_notices claims the slot
//     before anything is sent;
//   • a member with no push token gets nothing that cycle (accepted);
//   • the tap opens the composer, not Home — its only job is one story.
//
// The copy is duplicated here because Deno can't import constants/strings.ts;
// strings.ts points back at this file. It matches Strings.thisWeek's register
// and Home's name list (components/this-week-strip.tsx → joinNames).

import { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.102.1';
import {
  EXPO_PUSH_BATCH_SIZE,
  ExpoPushMessage,
  pruneDeadPushTokens,
  sendExpoPushBatch,
} from './edition-dispatch.ts';

// LOOP_SPEC §2: a parameter, tuned from posts.created_at once the test Groups
// have run three or four editions. The title below says "two days"; change it
// with this.
export const REMINDER_LEAD_HOURS = 48;
// Two 15-minute cron ticks inside the window, like compile_due_editions; the
// second finds the slot already claimed.
const REMINDER_TOLERANCE_MINUTES = 30;
// Home names three, then "2 others".
const MAX_NAMED = 3;

export type ReminderRecipient = {
  user_id: string;
  group_id: string;
  group_name: string;
  slot_day: string;
  draft_post_id: string | null;
  writer_names: string[];
  tokens: string[] | null;
};

const joinNames = (names: string[]): string => {
  if (names.length <= 2) return names.join(' and ');
  return `${names.slice(0, -1).join(', ')}, and ${names[names.length - 1]}`;
};

// Three cases (LOOP_SPEC §2); a member who has filed isn't a recipient at all.
export const reminderCopy = (r: ReminderRecipient): { title: string; body: string } => {
  const title = 'Two days to press';
  if (r.draft_post_id) {
    return {
      title,
      body: `Your story for ${r.slot_day} is saved and will run as it stands. Open it if you’d like to finish.`,
    };
  }
  if (r.writer_names.length === 0) {
    return { title, body: 'No stories yet this week — yours could be the first.' };
  }
  const named = r.writer_names.slice(0, MAX_NAMED);
  const extra = r.writer_names.length - named.length;
  const parts = [...named, ...(extra > 0 ? [`${extra} ${extra === 1 ? 'other' : 'others'}`] : [])];
  const plural = parts.length > 1;
  return {
    title,
    body: `${joinNames(parts)} ${plural ? 'have' : 'has'} written this week — there’s still time to add yours.`,
  };
};

export type ReminderResult = {
  recipients: number;
  pushes_sent: number;
  pushes_failed: number;
};

// Claims every reminder due this tick and sends it. The claim comes first and
// isn't released on failure: a reminder that fails to send is skipped for the
// week rather than risk a second one. A failure here never stops the edition
// sweeps that follow it in compile-editions.
export async function sendDueReminders(client: SupabaseClient): Promise<ReminderResult> {
  const { data, error } = await client.rpc('claim_due_reminders', {
    p_lead_hours: REMINDER_LEAD_HOURS,
    p_tolerance_minutes: REMINDER_TOLERANCE_MINUTES,
  });
  if (error) {
    throw new Error(`claim_due_reminders failed: ${error.message}`);
  }

  const recipients = (data ?? []) as ReminderRecipient[];
  const messages: ExpoPushMessage[] = recipients.flatMap((r) => {
    const { title, body } = reminderCopy(r);
    // The tap opens the composer for this Group, which loads their draft if
    // there is one (app/_layout.tsx routes on compose_group_id).
    return (r.tokens ?? []).map((to) => ({
      to,
      title,
      body,
      data: { compose_group_id: r.group_id },
      sound: 'default' as const,
      channelId: 'default',
    }));
  });

  let sent = 0;
  let failed = 0;
  const deadTokens: string[] = [];
  for (let i = 0; i < messages.length; i += EXPO_PUSH_BATCH_SIZE) {
    const result = await sendExpoPushBatch(messages.slice(i, i + EXPO_PUSH_BATCH_SIZE));
    sent += result.sent;
    failed += result.failed;
    deadTokens.push(...result.deadTokens);
  }
  await pruneDeadPushTokens(client, deadTokens);

  if (recipients.length > 0) {
    console.log(`Reminders: ${recipients.length} member(s), ${sent} push(es) sent, ${failed} failed.`);
  }
  return { recipients: recipients.length, pushes_sent: sent, pushes_failed: failed };
}

// ---------------------------------------------------------------------------
// The empty week (LOOP_SPEC §3b)
// ---------------------------------------------------------------------------

// Mirrors compile-editions' tolerance: the note is claimed in the same window
// the compile just skipped.
const EMPTY_WEEK_TOLERANCE_MINUTES = 30;

type EmptyWeekNote = {
  group_id: string;
  group_name: string;
  slot_day: string;
  recipients: { user_id: string; tokens: string[] | null }[];
};

// To the moderators only, never the Group. Quiet: no blame, no count, and the
// way back in is the next line.
export const emptyWeekCopy = (groupName: string, slotDay: string): { title: string; body: string } => ({
  title: 'No paper this week',
  body: `Nothing was filed for ${groupName}. The press is open for next ${slotDay}.`,
});

export type EmptyWeekResult = { groups: number; pushes_sent: number; pushes_failed: number };

// For each Group the compile just skipped for having no posts, claim the
// slot's note (claim_empty_week_note decides whether there is one) and push
// it. Claimed before sending, never released, like the reminder.
export async function sendEmptyWeekNotes(
  client: SupabaseClient,
  skippedGroupIds: string[],
): Promise<EmptyWeekResult> {
  const messages: ExpoPushMessage[] = [];
  let groups = 0;
  for (const groupId of skippedGroupIds) {
    const { data, error } = await client.rpc('claim_empty_week_note', {
      p_group_id: groupId,
      p_tolerance_minutes: EMPTY_WEEK_TOLERANCE_MINUTES,
    });
    if (error) {
      console.error(`claim_empty_week_note failed for ${groupId}: ${error.message}`);
      continue;
    }
    const note = data as EmptyWeekNote | null;
    if (!note) continue;
    groups += 1;
    const { title, body } = emptyWeekCopy(note.group_name, note.slot_day);
    for (const r of note.recipients) {
      for (const to of r.tokens ?? []) {
        messages.push({
          to,
          title,
          body,
          // Opens the composer for the Group: the press is open.
          data: { compose_group_id: note.group_id },
          sound: 'default',
          channelId: 'default',
        });
      }
    }
  }

  let sent = 0;
  let failed = 0;
  const deadTokens: string[] = [];
  for (let i = 0; i < messages.length; i += EXPO_PUSH_BATCH_SIZE) {
    const result = await sendExpoPushBatch(messages.slice(i, i + EXPO_PUSH_BATCH_SIZE));
    sent += result.sent;
    failed += result.failed;
    deadTokens.push(...result.deadTokens);
  }
  await pruneDeadPushTokens(client, deadTokens);

  if (groups > 0) {
    console.log(`Empty-week notes: ${groups} Group(s), ${sent} push(es) sent, ${failed} failed.`);
  }
  return { groups, pushes_sent: sent, pushes_failed: failed };
}
