// edition-dispatch.ts
//
// Shared helpers for sending an Edition's email + push to all subscribed
// members. Used by:
//   • compile-editions   — sweeps every unsent/unpushed edition on a cron
//   • publish-edition-now — moderator-triggered immediate publish for one
//     specific edition.
//
// All helpers require a service-role Supabase client because they call
// RPCs (claim_edition_for_email, mark_edition_pushed, …) that are granted
// only to service_role.

import { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.102.1';
import {
  EditionEmailPayload,
  EditionEmailPost,
  renderEditionEmailHtml,
  renderEditionEmailSubject,
  renderEditionEmailText,
} from './edition-email.ts';
import { photoBlocksOf, photoDisplayPath, postBlocksOf } from './post-blocks.ts';

export const MAX_PUSH_ATTEMPTS = 3;
export const EMAIL_FROM =
  Deno.env.get('EMAIL_FROM') ?? 'Catch Up Column <onboarding@resend.dev>';

// Base for every link in the email. Custom-scheme deep links are blocked by
// Gmail, so the email points at the web domain; the pages there hand off to
// the app (or the store) and can be upgraded to universal links without
// touching sent-email code.
// The www host is canonical — the apex 308-redirects to it on Vercel.
const WEB_BASE_URL =
  (Deno.env.get('WEB_BASE_URL') ?? 'https://www.catchupcolumn.com').replace(/\/+$/, '');

// Every outbound call gets a deadline. A provider that hangs would otherwise
// hold the run until the platform kills it, mid-send and before
// mark_edition_emailed — which is exactly the double-send window the claim
// lease reopens 5 minutes later.
const RESEND_TIMEOUT_MS = 15_000;
const EXPO_TIMEOUT_MS = 20_000;

// ---------------------------------------------------------------------------
// Email — avatars
// ---------------------------------------------------------------------------

// `users.avatar_url` is whatever its owner last wrote: the users UPDATE policy
// doesn't constrain the column, so a member can point it at any server. The
// email loads it in every co-member's mail client, which would make it a
// tracking pixel (open time and IP, per reader) in an email whose privacy
// promise is that there is no tracking. The app only ever stores a public URL
// from this project's `avatars` bucket (lib/auth.ts getPublicAvatarUrl), so
// that's the only kind the email prints; anything else prints no avatar,
// exactly as a member without one.
const AVATAR_URL_PREFIX = (() => {
  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  if (!supabaseUrl) return null;
  try {
    return `${new URL(supabaseUrl).origin}/storage/v1/object/public/avatars/`;
  } catch {
    return null;
  }
})();

export const safeAvatarUrl = (raw: string | null): string | null => {
  if (!raw || !AVATAR_URL_PREFIX) return null;
  let normalized: string;
  try {
    // Normalizes `..` segments, so a path can't climb out of the bucket.
    normalized = new URL(raw).href;
  } catch {
    return null;
  }
  return normalized.startsWith(AVATAR_URL_PREFIX) ? raw : null;
};

type EmailRecipient = {
  user_id: string;
  email: string;
  display_name: string;
  unsubscribe_token: string;
  // Authors in this edition whose stories this recipient has blocked
  // (user_blocks, 20261101204252); their stories are left out of this
  // recipient's email. Absent from a payload built before that migration,
  // which means nothing is hidden.
  hidden_author_ids?: string[];
};

type EmailPayloadRow = {
  edition_id: string;
  edition_number: number;
  published_at: string;
  emailed_at: string | null;
  email_attempts: number;
  group_id: string;
  group_name: string;
  posts: EditionEmailPost[];
  recipients: EmailRecipient[];
};

type PushTarget = {
  user_id: string;
  token: string;
  platform: 'ios' | 'android' | 'web';
  group_id: string;
  group_name: string;
  edition_id: string;
};

export type EmailResult = {
  attempted_editions: number;
  fully_sent: number;
  partial_or_failed: number;
  recipients_sent: number;
  recipients_failed: number;
};

export type PushResult = {
  attempted_editions: number;
  pushes_sent: number;
  pushes_failed: number;
};

// ---------------------------------------------------------------------------
// Email — photo signing
// ---------------------------------------------------------------------------

const POST_IMAGE_BUCKET = 'post-images';
// Emails are re-read for a long time (and forwarded); photos stay live for a
// year, then degrade to alt text. Chosen deliberately — see design/BRAND.md
// audience notes: the email is the whole product for some members.
const PHOTO_URL_TTL_SECONDS = 60 * 60 * 24 * 365;

// Legacy rows stored the full public URL; extract the storage path so we can
// sign it. Mirrors lib/posts.ts (edge functions can't import app code).
const LEGACY_PUBLIC_URL_RE = /\/storage\/v1\/object\/public\/post-images\/(.+)$/;

const toStoragePath = (raw: string): string | null => {
  if (!/^https?:/i.test(raw)) return raw;
  const match = raw.match(LEGACY_PUBLIC_URL_RE);
  return match ? match[1] : null;
};

// One file name directly inside a post's folder — the same test the database
// applies to block paths (post_blocks_valid, 20261003154759): a single dot, no
// slash, so nothing can climb out of the folder.
const FILE_NAME_RE = /^[A-Za-z0-9][A-Za-z0-9_-]*\.[A-Za-z0-9]+$/;

// This worker signs with the service role, which bypasses storage RLS, so it
// only ever signs a file in the post author's own folder for that post. The
// database already holds blocks to this; checking here as well covers
// `image_url`, which it leaves unconstrained for old builds — without this, a
// legacy post could name another member's file and have it signed into this
// Group's email.
const isInPostFolder = (path: string, post: EditionEmailPost): boolean => {
  const folder = `${post.author_id}/posts/${post.id}/`;
  return path.startsWith(folder) && FILE_NAME_RE.test(path.slice(folder.length));
};

// Attach `signed_photo_urls` to every post: every photo of every post, signed
// in one createSignedUrls batch. Each is signed from its display copy
// (photoDisplayPath, falling back to the master for legacy photos), so a
// recipient downloads ~1280px, not the 2600px print master. A photo that
// can't be signed is logged and left out — a send never fails over a photo.
async function attachSignedPhotoUrls(
  client: SupabaseClient,
  posts: EditionEmailPost[],
): Promise<EditionEmailPost[]> {
  // A payload without author_id comes from get_edition_email_payload as it was
  // before 20261003154759 (functions deployed ahead of `db push`). It can't
  // carry blocks either, so each post's only photo is its legacy image_url,
  // which is then signed unchecked — exactly what the previous worker did —
  // rather than dropping every photo from an email that is sent only once.
  const canCheckFolder = posts.every((post) => typeof post.author_id === 'string');
  if (!canCheckFolder) {
    console.error('Email payload has no author_id: the 20261003154759 migration has not been applied.');
  }

  // post id → photo block id → storage path to sign
  const pathsByPost = new Map<string, Map<string, string>>();
  for (const post of posts) {
    const byPhoto = new Map<string, string>();
    for (const photo of photoBlocksOf(postBlocksOf(post))) {
      const path = toStoragePath(photoDisplayPath(photo));
      if (!path) continue;
      if (canCheckFolder && !isInPostFolder(path, post)) {
        console.error(`Skipping photo ${photo.id} of post ${post.id}: not a file in its author's post folder.`);
        continue;
      }
      byPhoto.set(photo.id, path);
    }
    if (byPhoto.size > 0) pathsByPost.set(post.id, byPhoto);
  }
  if (pathsByPost.size === 0) return posts;

  const uniquePaths = [...new Set([...pathsByPost.values()].flatMap((m) => [...m.values()]))];
  const { data, error } = await client.storage
    .from(POST_IMAGE_BUCKET)
    .createSignedUrls(uniquePaths, PHOTO_URL_TTL_SECONDS);

  if (error || !data) {
    console.error(`createSignedUrls failed for edition photos: ${error?.message ?? 'no data'}`);
    return posts;
  }

  const signedByPath = new Map<string, string>();
  for (const item of data) {
    if (item.path && item.signedUrl && !item.error) {
      signedByPath.set(item.path, item.signedUrl);
    } else {
      console.error(`Could not sign edition photo ${item.path ?? '(no path)'}: ${item.error ?? 'no URL'}`);
    }
  }

  return posts.map((post) => {
    const byPhoto = pathsByPost.get(post.id);
    if (!byPhoto) return post;
    const signed: Record<string, string> = {};
    for (const [photoId, path] of byPhoto) {
      const url = signedByPath.get(path);
      if (url) signed[photoId] = url;
    }
    return { ...post, signed_photo_urls: signed };
  });
}

// ---------------------------------------------------------------------------
// Email — single edition
// ---------------------------------------------------------------------------

// A 429 means Resend sent nothing, so one retry can't duplicate. Only a
// short wait is worth it inside a cron tick; a longer Retry-After (the daily
// quota, say) is left to fail as before.
const RESEND_MAX_RETRY_AFTER_SECONDS = 2;

async function sendOneEmail(
  apiKey: string,
  to: string,
  subject: string,
  html: string,
  text: string,
  unsubscribeUrl: string,
  idempotencyKey: string,
): Promise<{ ok: true; duplicate: boolean } | { ok: false; error: string }> {
  const request = () =>
    fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        // Resend keeps a key for 24 hours and won't send the same one twice.
        // The claim lease can hand a half-sent edition to a second run (a
        // worker killed mid-loop, or mark_edition_emailed failing); with the
        // key, that run's sends to people already mailed are refused instead
        // of delivered again.
        'Idempotency-Key': idempotencyKey,
      },
      body: JSON.stringify({
        from: EMAIL_FROM,
        to: [to],
        subject,
        html,
        text,
        headers: {
          'List-Unsubscribe': `<${unsubscribeUrl}>`,
          'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
        },
      }),
      signal: AbortSignal.timeout(RESEND_TIMEOUT_MS),
    });

  let res: Response;
  try {
    res = await request();
    if (res.status === 429) {
      const retryAfter = Number(res.headers.get('retry-after') ?? '1');
      await res.body?.cancel();
      if (!(retryAfter >= 0 && retryAfter <= RESEND_MAX_RETRY_AFTER_SECONDS)) {
        return { ok: false, error: `Resend 429 (retry-after ${retryAfter}s)` };
      }
      await new Promise((resolve) => setTimeout(resolve, Math.max(retryAfter, 0.5) * 1000));
      res = await request();
    }
  } catch (err) {
    // Timed out or the network failed. Thrown, not counted as one recipient's
    // failure: the sweep releases the claim and the next tick sends the
    // edition again, which is what an outage needs — counting it would mark
    // the edition emailed with nobody mailed. The idempotency key is what
    // makes that second run safe for the people this run already reached.
    throw new Error(`Resend request failed: ${err instanceof Error ? err.message : String(err)}`);
  }

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    // This key is only ever used for this edition and recipient, so a 409
    // about it means an earlier run already sent (or is sending) this email.
    if (
      res.status === 409 &&
      (body.includes('invalid_idempotent_request') || body.includes('concurrent_idempotent_requests'))
    ) {
      return { ok: true, duplicate: true };
    }
    return { ok: false, error: `Resend ${res.status}: ${body.slice(0, 300)}` };
  }
  await res.body?.cancel();
  return { ok: true, duplicate: false };
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

// The weekday of the Group's next paper, for the email's "Next edition:
// Sunday. Write for it →" (LOOP_SPEC §4). publish_day is already in the
// Group's own timezone, so the name needs no date arithmetic, and a weekday
// stays true however late the email is read. A read that fails leaves the line
// out; it never stops a send.
async function nextEditionDayOf(client: SupabaseClient, groupId: string): Promise<string | null> {
  const { data, error } = await client
    .from('groups')
    .select('publish_day')
    .eq('id', groupId)
    .maybeSingle();
  if (error || !data) {
    console.error(`Group ${groupId}: couldn't read publish_day for the write line: ${error?.message ?? 'no row'}`);
    return null;
  }
  return DAY_NAMES[(data as { publish_day: number | null }).publish_day ?? 0] ?? null;
}

// mark_edition_emailed is what stops the next sweep sending the edition
// again, so a failure to record it must at least be visible.
async function markEditionEmailed(client: SupabaseClient, editionId: string): Promise<void> {
  const { error } = await client.rpc('mark_edition_emailed', { p_edition_id: editionId });
  if (error) {
    console.error(`mark_edition_emailed failed for ${editionId}: ${error.message}`);
  }
}

export async function sendEditionEmail(
  client: SupabaseClient,
  resendApiKey: string,
  functionsBaseUrl: string,
  editionId: string,
): Promise<{ recipientsSent: number; recipientsFailed: number; allSucceeded: boolean }> {
  const { data, error } = await client.rpc('get_edition_email_payload', {
    p_edition_id: editionId,
  });

  if (error) {
    throw new Error(`get_edition_email_payload failed for ${editionId}: ${error.message}`);
  }

  const payload = data as EmailPayloadRow | null;
  if (!payload) {
    return { recipientsSent: 0, recipientsFailed: 0, allSucceeded: true };
  }

  if (payload.emailed_at) {
    return { recipientsSent: 0, recipientsFailed: 0, allSucceeded: true };
  }

  // Every story in it has gone since it published — taken down
  // (take_down_post), or deleted with its writer's account — before this
  // send. A retry after a failed attempt can come that late. An email with no
  // stories is no use to anyone, so the edition is recorded as emailed, which
  // also stops the sweep picking it up again.
  if (payload.posts.length === 0) {
    console.log(`Edition ${editionId} has no stories left; marking it emailed without sending.`);
    await markEditionEmailed(client, editionId);
    return { recipientsSent: 0, recipientsFailed: 0, allSucceeded: true };
  }

  if (payload.recipients.length === 0) {
    await markEditionEmailed(client, editionId);
    return { recipientsSent: 0, recipientsFailed: 0, allSucceeded: true };
  }

  // Signed once for the whole edition; each recipient's email uses the posts
  // they haven't hidden.
  const allPosts = (await attachSignedPhotoUrls(client, payload.posts)).map((post) => {
    const avatar = safeAvatarUrl(post.author_avatar_url);
    if (post.author_avatar_url && !avatar) {
      console.error(`Edition ${editionId}: leaving out author ${post.author_id}'s avatar: not in this project's avatars bucket.`);
    }
    return avatar === post.author_avatar_url ? post : { ...post, author_avatar_url: avatar };
  });
  const editionWebUrl = `${WEB_BASE_URL}/edition/${payload.edition_id}`;
  const startYourOwnUrl = `${WEB_BASE_URL}/start`;
  // Opens the composer for this Group in the app (app/+native-intent.tsx);
  // without the app, web/write says how to get it.
  const writeUrl = `${WEB_BASE_URL}/write/${payload.group_id}`;
  const nextEditionDay = await nextEditionDayOf(client, payload.group_id);

  let sent = 0;
  let failed = 0;

  for (const recipient of payload.recipients) {
    // One-way block: this recipient blocked these authors, so their stories
    // stay out of this email — the subject, masthead counts and names too,
    // which all come from `posts`. Nobody else's email changes.
    const hidden = new Set(recipient.hidden_author_ids ?? []);
    const posts = hidden.size === 0 ? allPosts : allPosts.filter((p) => !hidden.has(p.author_id));
    if (posts.length === 0) {
      console.log(`Edition ${editionId}: nothing left to send recipient=${recipient.user_id}; skipped.`);
      continue;
    }

    const subject = renderEditionEmailSubject({ group_name: payload.group_name, posts });
    const unsubscribeUrl = `${functionsBaseUrl}/unsubscribe?token=${recipient.unsubscribe_token}`;
    const emailPayload: EditionEmailPayload = {
      edition_id: payload.edition_id,
      edition_number: payload.edition_number,
      published_at: payload.published_at,
      group_id: payload.group_id,
      group_name: payload.group_name,
      posts,
      recipient_display_name: recipient.display_name,
      recipient_user_id: recipient.user_id,
      unsubscribe_url: unsubscribeUrl,
      edition_web_url: editionWebUrl,
      start_your_own_url: startYourOwnUrl,
      next_edition_day: nextEditionDay,
      write_url: writeUrl,
    };
    const html = renderEditionEmailHtml(emailPayload);
    const text = renderEditionEmailText(emailPayload);

    const result = await sendOneEmail(
      resendApiKey,
      recipient.email,
      subject,
      html,
      text,
      unsubscribeUrl,
      `edition-email/${editionId}/${recipient.user_id}`,
    );
    if (result.ok) {
      sent++;
      if (result.duplicate) {
        console.log(`Edition ${editionId}: recipient=${recipient.user_id} was already sent this email; not sent again.`);
      }
    } else {
      failed++;
      console.error(`Email failed for edition=${editionId} recipient=${recipient.user_id}: ${result.error}`);
    }
  }

  // An Edition is emailed at most once. Mark after the first attempt;
  // per-recipient failures are logged for visibility but not retried.
  await markEditionEmailed(client, editionId);

  if (failed > 0) {
    console.error(
      `Edition ${editionId}: ${failed} of ${payload.recipients.length} recipient(s) failed; not retrying to avoid duplicate sends.`,
    );
  }

  return { recipientsSent: sent, recipientsFailed: failed, allSucceeded: failed === 0 };
}

// ---------------------------------------------------------------------------
// Email — sweep unsent editions
// ---------------------------------------------------------------------------

// A sweep stops claiming new editions once `deadline` (epoch ms) has passed,
// so a busy tick ends between editions rather than being killed by the
// platform in the middle of one. What's left is still unsent and unclaimed,
// and the next tick picks it up.
const pastDeadline = (deadline: number | undefined, what: string, remaining: number): boolean => {
  if (deadline === undefined || Date.now() < deadline) return false;
  console.log(`${what}: time budget used up; leaving ${remaining} edition(s) for the next tick.`);
  return true;
};

export async function dispatchPendingEmails(
  client: SupabaseClient,
  resendApiKey: string,
  functionsBaseUrl: string,
  deadline?: number,
): Promise<EmailResult> {
  const { data: pending, error } = await client
    .from('editions')
    .select('id')
    .is('emailed_at', null)
    .order('published_at', { ascending: true })
    .limit(50);

  if (error) {
    throw new Error(`Failed to load pending editions: ${error.message}`);
  }

  let fullySent = 0;
  let partialOrFailed = 0;
  let recipientsSent = 0;
  let recipientsFailed = 0;

  for (const [i, row] of (pending ?? []).entries()) {
    if (pastDeadline(deadline, 'Email sweep', (pending?.length ?? 0) - i)) break;
    const { data: claimed, error: claimErr } = await client.rpc(
      'claim_edition_for_email',
      { p_edition_id: row.id },
    );
    if (claimErr) {
      console.error(`claim_edition_for_email failed for ${row.id}: ${claimErr.message}`);
      continue;
    }
    if (!claimed) continue;

    try {
      const r = await sendEditionEmail(client, resendApiKey, functionsBaseUrl, row.id);
      recipientsSent += r.recipientsSent;
      recipientsFailed += r.recipientsFailed;
      if (r.allSucceeded) fullySent++;
      else partialOrFailed++;
    } catch (err) {
      partialOrFailed++;
      const message = err instanceof Error ? err.message : String(err);
      console.error(`sendEditionEmail threw for ${row.id}: ${message}`);
      await client.rpc('release_edition_email_claim', { p_edition_id: row.id });
    }
  }

  return {
    attempted_editions: pending?.length ?? 0,
    fully_sent: fullySent,
    partial_or_failed: partialOrFailed,
    recipients_sent: recipientsSent,
    recipients_failed: recipientsFailed,
  };
}

// ---------------------------------------------------------------------------
// Push — single edition
// ---------------------------------------------------------------------------

const EXPO_PUSH_ENDPOINT = 'https://exp.host/--/api/v2/push/send';
export const EXPO_PUSH_BATCH_SIZE = 100;

// Also used by loop-notices.ts (the reminder), whose data carries a
// compose_group_id instead of an edition_id: the app routes on which key is
// there (app/_layout.tsx).
export type ExpoPushMessage = {
  to: string;
  title: string;
  body: string;
  data: Record<string, string>;
  sound?: 'default';
  channelId?: string;
};

export async function sendExpoPushBatch(messages: ExpoPushMessage[]): Promise<{
  sent: number;
  failed: number;
  /**
   * Tokens Expo reported as `DeviceNotRegistered` — the app was uninstalled,
   * the notification permission was revoked, or the token was reissued. Expo
   * requires that these stop being used; left in place they fail forever,
   * burning the edition's three push attempts every week and slowly filling
   * `push_tokens` with garbage.
   */
  deadTokens: string[];
}> {
  if (messages.length === 0) return { sent: 0, failed: 0, deadTokens: [] };

  let res: Response;
  try {
    res = await fetch(EXPO_PUSH_ENDPOINT, {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Accept-encoding': 'gzip, deflate',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(messages),
      signal: AbortSignal.timeout(EXPO_TIMEOUT_MS),
    });
  } catch (err) {
    // Timed out or the network failed: a retriable failure for the whole
    // batch, like a non-2xx below.
    console.error(`Expo push batch failed: ${err instanceof Error ? err.message : String(err)}`);
    return { sent: 0, failed: messages.length, deadTokens: [] };
  }

  if (!res.ok) {
    const body = await res.text().catch(() => '');
    console.error(`Expo push batch failed: ${res.status}: ${body.slice(0, 300)}`);
    return { sent: 0, failed: messages.length, deadTokens: [] };
  }

  const json = (await res.json().catch(() => null)) as
    | {
        data?: {
          status: 'ok' | 'error';
          message?: string;
          details?: { error?: string };
        }[];
      }
    | null;

  if (!json?.data) {
    return { sent: 0, failed: messages.length, deadTokens: [] };
  }

  let sent = 0;
  let failed = 0;
  const deadTokens: string[] = [];
  // Tickets come back in request order, so the index identifies the token.
  json.data.forEach((ticket, i) => {
    if (ticket.status === 'ok') {
      sent++;
      return;
    }
    failed++;
    if (ticket.details?.error === 'DeviceNotRegistered' && messages[i]) {
      deadTokens.push(messages[i].to);
    }
  });
  return { sent, failed, deadTokens };
}

// Forget tokens Expo says are gone. Best-effort: a failure here is logged and
// swallowed, since it must never turn a delivered push into a failed one.
export async function pruneDeadPushTokens(
  client: SupabaseClient,
  tokens: string[],
): Promise<void> {
  if (tokens.length === 0) return;
  const { error } = await client.from('push_tokens').delete().in('token', tokens);
  if (error) {
    console.error(`Failed to prune ${tokens.length} dead push token(s): ${error.message}`);
    return;
  }
  console.log(`Pruned ${tokens.length} dead push token(s) (DeviceNotRegistered).`);
}

// The push's words. An edition is "Your Group is ready!"; a one-writer
// edition is a letter and says whose (LOOP_SPEC §3a). Two people get the
// edition line on a letter: the writer (a letter from yourself is odd), and
// anyone who has blocked them, who would otherwise be shown the name of
// someone they chose not to see — the edition push carries only the Group's
// name for exactly that reason (CLAUDE.md → user_blocks).
export const editionPushCopy = (
  groupName: string,
  letterWriter: { id: string; firstName: string } | null,
  recipientId: string,
  blockedWriter: boolean,
): { title: string; body: string } => {
  if (letterWriter && letterWriter.id !== recipientId && !blockedWriter) {
    return {
      title: `A letter from ${letterWriter.firstName}`,
      body: `${letterWriter.firstName} wrote to ${groupName} this week.`,
    };
  }
  return {
    title: 'Your Group is ready!',
    body: `This week's ${groupName} edition just came off the press.`,
  };
};

// The edition's sole writer, or null when it has more than one (or none).
async function letterWriterOf(
  client: SupabaseClient,
  editionId: string,
): Promise<{ id: string; firstName: string } | null> {
  const { data, error } = await client
    .from('posts')
    .select('author_id, author:users(display_name)')
    .eq('edition_id', editionId);
  if (error) {
    // The edition line is always true; never fail a push over the letter's.
    console.error(`Could not read ${editionId}'s writers for the push: ${error.message}`);
    return null;
  }
  const rows = (data ?? []) as unknown as { author_id: string; author: { display_name: string } | null }[];
  const ids = new Set(rows.map((r) => r.author_id));
  if (ids.size !== 1) return null;
  const name = (rows[0].author?.display_name ?? '').trim().split(/\s+/)[0];
  return name ? { id: rows[0].author_id, firstName: name } : null;
}

// Who among these recipients has blocked the writer.
async function blockersOf(
  client: SupabaseClient,
  writerId: string,
  recipientIds: string[],
): Promise<Set<string>> {
  if (recipientIds.length === 0) return new Set();
  const { data, error } = await client
    .from('user_blocks')
    .select('blocker_id')
    .eq('blocked_id', writerId)
    .in('blocker_id', recipientIds);
  if (error) {
    // Unknown, so treat everyone as a blocker: they all get the edition line.
    console.error(`Could not read blocks for the letter push: ${error.message}`);
    return new Set(recipientIds);
  }
  return new Set((data ?? []).map((r: { blocker_id: string }) => r.blocker_id));
}

export async function pushEdition(
  client: SupabaseClient,
  editionId: string,
): Promise<{ sent: number; failed: number; allSucceeded: boolean }> {
  const { data, error } = await client.rpc('get_edition_push_targets', {
    p_edition_id: editionId,
  });
  if (error) {
    throw new Error(`get_edition_push_targets failed for ${editionId}: ${error.message}`);
  }

  const targets = (data ?? []) as PushTarget[];
  if (targets.length === 0) {
    await client.rpc('mark_edition_pushed', { p_edition_id: editionId });
    return { sent: 0, failed: 0, allSucceeded: true };
  }

  const writer = await letterWriterOf(client, editionId);
  const blockers = writer
    ? await blockersOf(client, writer.id, [...new Set(targets.map((t) => t.user_id))])
    : new Set<string>();
  const messages: ExpoPushMessage[] = targets.map((t) => ({
    to: t.token,
    ...editionPushCopy(t.group_name, writer, t.user_id, blockers.has(t.user_id)),
    data: { edition_id: t.edition_id, group_id: t.group_id },
    sound: 'default',
    channelId: 'default',
  }));

  let sent = 0;
  let failed = 0;
  const deadTokens: string[] = [];
  for (let i = 0; i < messages.length; i += EXPO_PUSH_BATCH_SIZE) {
    const batch = messages.slice(i, i + EXPO_PUSH_BATCH_SIZE);
    const result = await sendExpoPushBatch(batch);
    sent += result.sent;
    failed += result.failed;
    deadTokens.push(...result.deadTokens);
  }

  await pruneDeadPushTokens(client, deadTokens);

  // A dead token is a permanent failure, not a transient one: retrying it
  // next tick can only fail again. So it doesn't count against the retry
  // budget — an edition whose *only* failures were dead devices is done.
  const retriableFailures = failed - deadTokens.length;

  if (retriableFailures <= 0) {
    await client.rpc('mark_edition_pushed', { p_edition_id: editionId });
    return { sent, failed, allSucceeded: true };
  }

  const { data: attemptsData, error: attemptsErr } = await client.rpc(
    'increment_edition_push_attempts',
    { p_edition_id: editionId },
  );
  if (attemptsErr) {
    console.error(`increment_edition_push_attempts failed for ${editionId}: ${attemptsErr.message}`);
  } else if (typeof attemptsData === 'number' && attemptsData >= MAX_PUSH_ATTEMPTS) {
    console.error(`Edition ${editionId} hit push retry cap (${attemptsData}); marking pushed despite failures.`);
    await client.rpc('mark_edition_pushed', { p_edition_id: editionId });
  }

  return { sent, failed, allSucceeded: false };
}

// ---------------------------------------------------------------------------
// Push — sweep pending editions
// ---------------------------------------------------------------------------

export async function dispatchPendingPushes(
  client: SupabaseClient,
  deadline?: number,
): Promise<PushResult> {
  const { data: pending, error } = await client
    .from('editions')
    .select('id')
    .is('pushed_at', null)
    .lt('push_attempts', MAX_PUSH_ATTEMPTS)
    .order('published_at', { ascending: true })
    .limit(50);

  if (error) {
    throw new Error(`Failed to load editions pending push: ${error.message}`);
  }

  let pushesSent = 0;
  let pushesFailed = 0;

  for (const [i, row] of (pending ?? []).entries()) {
    if (pastDeadline(deadline, 'Push sweep', (pending?.length ?? 0) - i)) break;
    const { data: claimed, error: claimErr } = await client.rpc(
      'claim_edition_for_push',
      { p_edition_id: row.id },
    );
    if (claimErr) {
      console.error(`claim_edition_for_push failed for ${row.id}: ${claimErr.message}`);
      continue;
    }
    if (!claimed) continue;

    try {
      const r = await pushEdition(client, row.id);
      pushesSent += r.sent;
      pushesFailed += r.failed;
      if (!r.allSucceeded) {
        await client.rpc('release_edition_push_claim', { p_edition_id: row.id });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`pushEdition threw for ${row.id}: ${message}`);
      await client.rpc('release_edition_push_claim', { p_edition_id: row.id });
    }
  }

  return {
    attempted_editions: pending?.length ?? 0,
    pushes_sent: pushesSent,
    pushes_failed: pushesFailed,
  };
}

// ---------------------------------------------------------------------------
// Single-edition dispatch (used by manual publish)
// ---------------------------------------------------------------------------

export type SingleEditionDispatchResult = {
  email: { attempted: boolean; sent: number; failed: number; allSucceeded: boolean };
  push: { attempted: boolean; sent: number; failed: number; allSucceeded: boolean };
};

// Email + push one specific edition, using the same claim/lease pattern as
// the sweep so a concurrent cron run can't double-send.
export async function dispatchSingleEdition(
  client: SupabaseClient,
  resendApiKey: string,
  functionsBaseUrl: string,
  editionId: string,
): Promise<SingleEditionDispatchResult> {
  const result: SingleEditionDispatchResult = {
    email: { attempted: false, sent: 0, failed: 0, allSucceeded: true },
    push: { attempted: false, sent: 0, failed: 0, allSucceeded: true },
  };

  // Email
  const { data: emailClaim, error: emailClaimErr } = await client.rpc(
    'claim_edition_for_email',
    { p_edition_id: editionId },
  );
  if (emailClaimErr) {
    console.error(`claim_edition_for_email failed for ${editionId}: ${emailClaimErr.message}`);
  } else if (emailClaim) {
    result.email.attempted = true;
    try {
      const r = await sendEditionEmail(client, resendApiKey, functionsBaseUrl, editionId);
      result.email.sent = r.recipientsSent;
      result.email.failed = r.recipientsFailed;
      result.email.allSucceeded = r.allSucceeded;
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`sendEditionEmail threw for ${editionId}: ${message}`);
      await client.rpc('release_edition_email_claim', { p_edition_id: editionId });
      result.email.allSucceeded = false;
    }
  }

  // Push
  const { data: pushClaim, error: pushClaimErr } = await client.rpc(
    'claim_edition_for_push',
    { p_edition_id: editionId },
  );
  if (pushClaimErr) {
    console.error(`claim_edition_for_push failed for ${editionId}: ${pushClaimErr.message}`);
  } else if (pushClaim) {
    result.push.attempted = true;
    try {
      const r = await pushEdition(client, editionId);
      result.push.sent = r.sent;
      result.push.failed = r.failed;
      result.push.allSucceeded = r.allSucceeded;
      if (!r.allSucceeded) {
        await client.rpc('release_edition_push_claim', { p_edition_id: editionId });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error(`pushEdition threw for ${editionId}: ${message}`);
      await client.rpc('release_edition_push_claim', { p_edition_id: editionId });
      result.push.allSucceeded = false;
    }
  }

  return result;
}
