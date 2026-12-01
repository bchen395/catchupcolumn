import { resizeImageForUpload } from '@/lib/image';
import { supabase } from '@/lib/supabase';
import type {
    DeliveryPreferences,
    GroupBanWithUser,
    GroupInsert,
    GroupMembership,
    GroupRow,
    GroupUpdate,
    GroupWithMembers,
    InvitePreview,
    InvitePreviewDetails,
    InvitePreviewRpcRow,
    UserRow,
} from '@/types';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const normalizeInviteCode = (code: string) => code.trim();

// Shape of a `groups` row joined with `group_members(..., users(...))` —
// hand-written because supabase-js infers `Relationships: []` until
// `types/database.ts` is regenerated via `supabase gen types` (bug #29).
type GroupRowWithMembers = GroupRow & {
  group_members: (GroupMembership & { users: UserRow })[];
};

const toGroupWithMembers = (col: GroupRowWithMembers): GroupWithMembers => ({
  ...col,
  members: col.group_members.map((m) => ({
    group_id: m.group_id,
    user_id: m.user_id,
    role: m.role,
    joined_at: m.joined_at,
    user: m.users,
  })),
});

// ---------------------------------------------------------------------------
// Publish schedule
// ---------------------------------------------------------------------------

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const WEEKDAY_INDEX: Record<string, number> = {
  Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6,
};

// "9 AM" / "9:30 AM" — minutes drop when zero so datelines read like speech.
const formatClock = (hour24: number, minute: number): string => {
  const period = hour24 >= 12 ? 'PM' : 'AM';
  const h = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return minute === 0 ? `${h} ${period}` : `${h}:${String(minute).padStart(2, '0')} ${period}`;
};

export type NextPublish = {
  /** Whole days until the next publish moment: 0 = later today, 1 = tomorrow. */
  daysAway: number;
  /** "today", "tomorrow", or a weekday name — ready for warm copy. */
  dayLabel: string;
  /** "9 AM" / "9:30 AM" in the Group's timezone. */
  timeLabel: string;
  /**
   * Total minutes from `now` until the next publish moment, in the Group's
   * timezone. Ranking key for `soonestPublish` — two Groups publishing the
   * same day need the time-of-day to break the tie, which `daysAway` can't.
   */
  minutesUntil: number;
};

// `Number(x)` returns NaN for malformed segments, and destructuring defaults
// only fill `undefined` — not NaN — so a bad publish_time would silently break
// every comparison below (NaN < anything === false). Coerce explicitly.
const toMinuteOfDay = (value: string | undefined, fallback: number): number => {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
};

/**
 * When this Group's presses next roll, computed in the Group's own timezone
 * (publish_day/publish_time are defined there — see the schema). Display-only:
 * it answers "which day and how soon", not "the exact instant", so it never
 * has to wrestle with DST arithmetic.
 */
export const nextPublishForGroup = (
  group: Pick<GroupRow, 'publish_day' | 'publish_time' | 'timezone'>,
  now: Date = new Date(),
): NextPublish => {
  const [rawHour, rawMinute] = (group.publish_time ?? '09:00').split(':');
  const pubHour = toMinuteOfDay(rawHour, 9);
  const pubMinute = toMinuteOfDay(rawMinute, 0);

  // Read "now" as the Group's wall clock. An invalid IANA name throws — fall
  // back to the device clock rather than hiding the schedule.
  let parts: Intl.DateTimeFormatPart[];
  try {
    parts = new Intl.DateTimeFormat('en-US', {
      timeZone: group.timezone || 'UTC',
      weekday: 'short',
      hour: 'numeric',
      minute: 'numeric',
      hourCycle: 'h23',
    }).formatToParts(now);
  } catch {
    parts = new Intl.DateTimeFormat('en-US', {
      weekday: 'short',
      hour: 'numeric',
      minute: 'numeric',
      hourCycle: 'h23',
    }).formatToParts(now);
  }
  const get = (type: Intl.DateTimeFormatPart['type']) =>
    parts.find((p) => p.type === type)?.value ?? '';
  const nowDay = WEEKDAY_INDEX[get('weekday')] ?? now.getDay();
  const nowHour = toMinuteOfDay(get('hour'), now.getHours());
  const nowMinute = toMinuteOfDay(get('minute'), now.getMinutes());

  let daysAway = ((group.publish_day ?? 0) - nowDay + 7) % 7;
  // Publish time already passed today → the next edition is a week out.
  if (daysAway === 0 && (nowHour > pubHour || (nowHour === pubHour && nowMinute >= pubMinute))) {
    daysAway = 7;
  }

  const dayLabel =
    daysAway === 0 ? 'today' : daysAway === 1 ? 'tomorrow' : DAY_NAMES[group.publish_day ?? 0];

  const minutesUntil =
    daysAway * 24 * 60 + (pubHour * 60 + pubMinute) - (nowHour * 60 + nowMinute);

  return { daysAway, dayLabel, timeLabel: formatClock(pubHour, pubMinute), minutesUntil };
};

/**
 * The publish rhythm as speech — "Sunday" + "morning" — for the invitation
 * screen's cadence line (Strings.invite.cadence). Cadence describes the
 * ritual, not the next instant, so it always uses the weekday name (never
 * "today"/"tomorrow" — that's nextPublishForGroup's job).
 */
export const publishCadenceParts = (
  group: Pick<GroupRow, 'publish_day' | 'publish_time'>,
): { dayName: string; daypart: string } => {
  const hour = toMinuteOfDay((group.publish_time ?? '09:00').split(':')[0], 9);
  const daypart =
    hour >= 5 && hour < 12
      ? 'morning'
      : hour >= 12 && hour < 17
        ? 'afternoon'
        : hour >= 17 && hour < 21
          ? 'evening'
          : 'night';
  return { dayName: DAY_NAMES[group.publish_day ?? 0] ?? 'Sunday', daypart };
};

/** The Group whose presses roll soonest — what Home's dateline announces. */
export const soonestPublish = (
  groups: Pick<GroupRow, 'id' | 'name' | 'publish_day' | 'publish_time' | 'timezone'>[],
  now: Date = new Date(),
): { group: (typeof groups)[number]; next: NextPublish } | null => {
  let best: { group: (typeof groups)[number]; next: NextPublish } | null = null;
  for (const group of groups) {
    const next = nextPublishForGroup(group, now);
    // Rank by the actual next-publish instant, not whole days — two Groups that
    // both publish "today" must be ordered by time-of-day, not array position.
    if (!best || next.minutesUntil < best.next.minutesUntil) {
      best = { group, next };
    }
  }
  return best;
};

/**
 * A Group's schedule read as UTC, and the same moment on this phone's clock,
 * both as a weekly rhythm ("Sundays at 9 AM"). Only for a Group created on UTC
 * because the database didn't know the phone's zone (createGroup), so the
 * notice can say what the hour means here. The phone still knows its own
 * zone; the database is what's behind.
 */
export const describeUtcSchedule = (
  group: Pick<GroupRow, 'publish_day' | 'publish_time'>,
  now: Date = new Date(),
): { utc: string; local: string } => {
  const [rawHour, rawMinute] = (group.publish_time ?? '09:00').split(':');
  const hour = toMinuteOfDay(rawHour, 9);
  const minute = toMinuteOfDay(rawMinute, 0);
  const day = group.publish_day ?? 0;

  // This coming week's slot as an instant, so the local reading uses the
  // offset in force then (daylight saving can shift it by an hour).
  const daysAhead = (day - now.getUTCDay() + 7) % 7;
  const slot = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + daysAhead, hour, minute),
  );

  const rhythm = (weekday: number, h: number, m: number) =>
    `${DAY_NAMES[weekday]}s at ${formatClock(h, m)}`;
  return {
    utc: rhythm(day, hour, minute),
    local: rhythm(slot.getDay(), slot.getHours(), slot.getMinutes()),
  };
};

// ---------------------------------------------------------------------------
// Queries
// ---------------------------------------------------------------------------

export const fetchUserGroups = async (userId: string): Promise<GroupWithMembers[]> => {
  const { data, error } = await supabase
    .from('group_members')
    .select(
      `group_id, groups!inner(
        id, name, description, cover_image_url, publish_day, publish_time,
        timezone, created_by, invite_code, created_at,
        group_members(group_id, user_id, role, joined_at, users(id, display_name, avatar_url, bio, created_at))
      )`
    )
    .eq('user_id', userId);

  if (error) {
    throw error;
  }

  return (data ?? []).map((row) =>
    toGroupWithMembers(row.groups as unknown as GroupRowWithMembers),
  );
};

export const fetchGroupDetails = async (groupId: string): Promise<GroupWithMembers> => {
  const { data, error } = await supabase
    .from('groups')
    .select(
      `id, name, description, cover_image_url, publish_day, publish_time,
       timezone, created_by, invite_code, created_at,
       group_members(group_id, user_id, role, joined_at, users(id, display_name, avatar_url, bio, created_at))`
    )
    .eq('id', groupId)
    .single();

  if (error) {
    throw error;
  }

  return toGroupWithMembers(data as unknown as GroupRowWithMembers);
};

// ---------------------------------------------------------------------------
// Create / Update
// ---------------------------------------------------------------------------

// check_group_timezone raises the stable code 'invalid_timezone' (P0001).
const isInvalidTimezoneError = (error: { message?: string }): boolean =>
  (error.message ?? '').includes('invalid_timezone');

export const createGroup = async (
  input: Pick<GroupInsert, 'name' | 'description' | 'publish_day' | 'publish_time' | 'timezone' | 'created_by'>,
): Promise<GroupRow> => {
  // Guard: a DB trigger derives the moderator from `created_by`, so passing
  // a different UUID would make someone else the moderator. Caller must own
  // the row they're creating.
  const {
    data: { session },
    error: sessionError,
  } = await supabase.auth.getSession();
  if (sessionError) throw sessionError;
  if (session?.user?.id && session.user.id !== input.created_by) {
    throw new Error('createGroup: created_by must match the signed-in user');
  }

  const insertGroup = (row: typeof input) =>
    supabase.from('groups').insert(row).select('*').single();

  // The database refuses a timezone it doesn't know (check_group_timezone,
  // 20260928155710) rather than store a Group the weekly compile could never
  // schedule. A phone can know a zone the database doesn't yet, because its
  // time-zone data is newer, so creating a Group must not fail over it: make
  // the Group on UTC instead. The caller sees `timezone: 'UTC'` on the row it
  // gets back and tells the person (app/group/create.tsx).
  const first = await insertGroup(input);
  const result =
    first.error && isInvalidTimezoneError(first.error) && input.timezone !== 'UTC'
      ? await insertGroup({ ...input, timezone: 'UTC' })
      : first;

  const { data, error } = result;
  if (error) {
    throw error;
  }

  return data;
};

export const updateGroupSettings = async (
  groupId: string,
  updates: GroupUpdate
): Promise<GroupRow> => {
  const { data, error } = await supabase
    .from('groups')
    .update(updates)
    .eq('id', groupId)
    .select('*')
    .single();

  if (error) {
    throw error;
  }

  return data;
};

// ---------------------------------------------------------------------------
// Cover image
// ---------------------------------------------------------------------------

export type GroupCoverUpload = {
  publicUrl: string;
  storagePath: string;
};

export const uploadGroupCover = async (
  groupId: string,
  imageUri: string,
): Promise<GroupCoverUpload> => {
  const resizedUri = await resizeImageForUpload(imageUri);
  const imageResponse = await fetch(resizedUri);
  if (!imageResponse.ok) {
    throw new Error(`Failed to read image for upload (${imageResponse.status})`);
  }
  const imageBuffer = await imageResponse.arrayBuffer();
  // Bucket RLS uses the first path segment as the group_id to gate writes
  // against `is_group_moderator`. See 20260505000020_group_covers_bucket.sql.
  const storagePath = `${groupId}/cover.jpg`;

  const { error } = await supabase.storage.from('group-covers').upload(storagePath, imageBuffer, {
    contentType: 'image/jpeg',
    upsert: true,
  });

  if (error) {
    throw error;
  }

  return {
    publicUrl: supabase.storage.from('group-covers').getPublicUrl(storagePath).data.publicUrl,
    storagePath,
  };
};

export const removeGroupCover = async (storagePath: string): Promise<void> => {
  await supabase.storage.from('group-covers').remove([storagePath]);
};

// ---------------------------------------------------------------------------
// Invite / Join
// ---------------------------------------------------------------------------

export const isGroupMember = async (
  groupId: string,
  userId: string
): Promise<boolean> => {
  const { data, error } = await supabase
    .from('group_members')
    .select('user_id')
    .eq('group_id', groupId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data !== null;
};

// The caller's role in a Group, or null when they aren't in it. The edition
// reader asks, to offer a moderator "Take down this story". RLS only lets
// members read group_members, so null also covers a Group they can't see.
export const fetchMyRole = async (
  groupId: string,
  userId: string,
): Promise<GroupMembership['role'] | null> => {
  const { data, error } = await supabase
    .from('group_members')
    .select('role')
    .eq('group_id', groupId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data?.role ?? null;
};

// Minimal preview — works without a session so an invite link can show a
// logged-out invitee what they're joining before asking them to sign up:
// name, description, cover, count, and the first names and faces of up to six
// members (UI_PASS §9). The web join page calls the same RPC.
export const fetchInvitePreview = async (
  inviteCode: string
): Promise<InvitePreview | null> => {
  const { data, error } = await supabase
    .rpc('get_invite_preview', { p_invite_code: normalizeInviteCode(inviteCode) });

  if (error) {
    throw error;
  }

  const row = (data as InvitePreviewRpcRow[] | null)?.[0];
  if (!row) return null;
  // First names only from this tier. `?? []` covers a server that predates
  // 20261130120000: the invitation then falls back to the count-only line.
  const { member_sample: faces, ...rest } = row;
  return {
    ...rest,
    member_sample: (faces ?? []).map((f) => ({
      display_name: f.first_name,
      avatar_url: f.avatar_url,
    })),
  };
};

// Rich preview for signed-in invitees: cadence, is_member, member sample.
export const fetchInvitePreviewDetails = async (
  inviteCode: string
): Promise<InvitePreviewDetails | null> => {
  const { data, error } = await supabase
    .rpc('get_invite_preview_details', { p_invite_code: normalizeInviteCode(inviteCode) });

  if (error) {
    throw error;
  }

  const rows = data as InvitePreviewDetails[] | null;
  return rows?.[0] ?? null;
};

// The single seam for the invite-link format (LOOP_SPEC §1): an https link,
// tappable in iMessage and anywhere else. With the app installed it's a
// universal link (/join/* in web/.well-known/apple-app-site-association), and
// app/+native-intent.tsx turns it into /group/join?code=…. Without the app it
// opens web/join, which names the Group and hands over the code. `www`, never
// the apex: universal links don't follow the apex's redirect. Never
// Linking.createURL, which yields an exp:// URL in dev.
export const INVITE_LINK_BASE = 'https://www.catchupcolumn.com/join/';

export const buildInviteLink = (inviteCode: string): string =>
  `${INVITE_LINK_BASE}${encodeURIComponent(normalizeInviteCode(inviteCode))}`;

export const joinGroupByInviteCode = async (
  inviteCode: string
): Promise<string> => {
  const { data, error } = await supabase.rpc('join_group_by_invite_code', {
    p_invite_code: normalizeInviteCode(inviteCode),
  });

  if (error) {
    // Read the message before the code. removed_from_group shares P0002 with
    // invalid_invite_code on purpose: builds that predate it map any P0002 to
    // "That invitation isn't active anymore" and drop the pending invite,
    // where another code would have them retry the join on every cold start
    // (see 20261030172102_removal_bans.sql).
    if (error.message.includes('removed_from_group')) {
      throw new Error('removed_from_group');
    }
    if (error.code === 'P0002') {
      throw new Error('invalid_invite_code');
    }
    // Anything else — 'not_authenticated' (P0001) included — is thrown as
    // is. Callers treat it as a passing failure: the join screen offers a
    // retry, and the auto-join keeps the pending invite for the next start.
    throw error;
  }

  return data;
};

// ---------------------------------------------------------------------------
// Leave
// ---------------------------------------------------------------------------

export const leaveGroup = async (groupId: string, userId: string): Promise<void> => {
  const { error } = await supabase
    .from('group_members')
    .delete()
    .eq('group_id', groupId)
    .eq('user_id', userId);

  if (error) {
    throw error;
  }
};

// ---------------------------------------------------------------------------
// Your delivery (each member's own email and push choices for a Group)
// ---------------------------------------------------------------------------

/**
 * The signed-in member's delivery choices for one Group, or null if they
 * aren't in it. The unsubscribe link in an edition email turns email off
 * server-side, so read this fresh each time the Group page loads.
 */
export const fetchMyDelivery = async (
  groupId: string,
  userId: string,
): Promise<DeliveryPreferences | null> => {
  const { data, error } = await supabase
    .from('group_members')
    .select('email_subscribed, push_subscribed')
    .eq('group_id', groupId)
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    throw error;
  }

  return data;
};

/**
 * Turn this Group's edition email and/or notification on or off for the
 * signed-in member. Leave a key out to keep it as it is. Returns the row as
 * saved. Goes through set_delivery_preferences: a direct UPDATE of these
 * columns is refused (20261101195502). Throws Error('not_a_member') or
 * Error('save_failed').
 */
export const setDeliveryPreferences = async (
  groupId: string,
  changes: { email?: boolean; push?: boolean },
): Promise<DeliveryPreferences> => {
  const { data, error } = await supabase
    .rpc('set_delivery_preferences', {
      p_group_id: groupId,
      p_email_subscribed: changes.email ?? null,
      p_push_subscribed: changes.push ?? null,
    })
    .single();

  if (error) {
    throw new Error(error.message.includes('not_a_member') ? 'not_a_member' : 'save_failed');
  }

  return data;
};

// ---------------------------------------------------------------------------
// Remove a member (moderator only)
// ---------------------------------------------------------------------------

export type RemoveMemberErrorCode =
  | 'not_authenticated'
  | 'not_moderator'
  | 'cannot_remove_self'
  | 'not_a_member'
  | 'last_moderator'
  | 'remove_failed';

export class RemoveMemberError extends Error {
  code: RemoveMemberErrorCode;
  constructor(code: RemoveMemberErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

// `remove_group_member` raises its stable codes as the exception *message*
// (the house convention — see the RPCs in supabase/migrations/), while the
// older prevent_last_moderator_removal trigger predates it and raises a
// sentence. Match both.
const parseRemoveMemberError = (message: string): RemoveMemberErrorCode => {
  if (message.includes('last moderator')) return 'last_moderator';
  if (message.includes('not_authenticated')) return 'not_authenticated';
  if (message.includes('not_moderator')) return 'not_moderator';
  if (message.includes('cannot_remove_self')) return 'cannot_remove_self';
  if (message.includes('not_a_member')) return 'not_a_member';
  return 'remove_failed';
};

/**
 * Eject a member from a Group. Moderator-only. It also deletes the removed
 * member's *uncompiled* posts so nothing they wrote is still queued for the
 * next edition — published editions are left untouched — and records a ban,
 * so the invite code won't let them back in until a moderator does
 * (unbanGroupMember). See 20261030172102_removal_bans.sql.
 */
export const removeGroupMember = async (
  groupId: string,
  userId: string,
): Promise<void> => {
  const { error } = await supabase.rpc('remove_group_member', {
    p_group_id: groupId,
    p_user_id: userId,
  });

  if (error) {
    throw new RemoveMemberError(parseRemoveMemberError(error.message), error.message);
  }
};

// ---------------------------------------------------------------------------
// Removed members (moderator only)
// ---------------------------------------------------------------------------

/**
 * The people removed from a Group, newest first, with their names and faces
 * for the Group page's "Removed" list. RLS shows group_bans only to the
 * Group's moderators, so anyone else gets an empty list.
 *
 * A plain embed is enough for the names: users' SELECT policy is open to
 * every signed-in person (display_name and avatar_url only — the column
 * grants in 20260703000000), so a moderator can still read someone who is no
 * longer a co-member. Two keys point at users (user_id, banned_by), so the
 * embed names the one it means.
 */
export const fetchGroupBans = async (groupId: string): Promise<GroupBanWithUser[]> => {
  const { data, error } = await supabase
    .from('group_bans')
    .select(
      'group_id, user_id, banned_by, created_at, user:users!group_bans_user_id_fkey(id, display_name, avatar_url)',
    )
    .eq('group_id', groupId)
    .order('created_at', { ascending: false });

  if (error) {
    throw error;
  }

  return (data ?? []) as unknown as GroupBanWithUser[];
};

/**
 * "Let back in": lift a removal so the person can join again with the invite
 * code. It doesn't add them back — they choose whether to rejoin.
 * Moderator-only, and safe to repeat. Throws Error('not_moderator') or
 * Error('unban_failed').
 */
export const unbanGroupMember = async (groupId: string, userId: string): Promise<void> => {
  const { error } = await supabase.rpc('unban_group_member', {
    p_group_id: groupId,
    p_user_id: userId,
  });

  if (error) {
    throw new Error(error.message.includes('not_moderator') ? 'not_moderator' : 'unban_failed');
  }
};

// ---------------------------------------------------------------------------
// Delete (moderator only)
// ---------------------------------------------------------------------------

export const deleteGroup = async (groupId: string): Promise<void> => {
  const { error } = await supabase.rpc('delete_group_as_moderator', {
    p_group_id: groupId,
  });

  if (error) {
    throw error;
  }
};
