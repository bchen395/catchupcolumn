// compile-editions/index.ts
//
// Supabase Edge Function that:
//   1. Compiles unassigned posts into a new Edition for every Group whose
//      publish window falls within the current rolling window.
//   2. Emails the resulting Edition (and any prior Editions whose send
//      failed and still have retry budget) to all subscribed members.
//   3. Sends Expo push notifications for any Edition still pending push.
//   4. Sends the reminder before the deadline to Groups whose next slot is
//      two days out (docs/LOOP_SPEC.md §2, _shared/loop-notices.ts).
//   5. Sends a Group's moderators a quiet note when its slot was skipped for
//      having nothing in it (LOOP_SPEC §3b).
//
// Invocation:
//   • Automatic — Supabase Cron invokes this HTTP endpoint every 15 minutes.
//   • Manual    — HTTP POST with `Authorization: Bearer <CRON_SECRET>` header.
//
// Required environment variables:
//   SUPABASE_URL              — injected automatically by Supabase
//   SUPABASE_SERVICE_ROLE_KEY — injected automatically by Supabase
//   CRON_SECRET               — shared secret for authenticating manual HTTP calls
//   RESEND_API_KEY            — Resend API key for transactional email
//   FUNCTIONS_PUBLIC_URL      — public base URL of the functions host
//                               (e.g. https://<ref>.supabase.co/functions/v1).

import { createClient, SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.102.1';
import {
  dispatchPendingEmails,
  dispatchPendingPushes,
} from '../_shared/edition-dispatch.ts';
import {
  sendDueReminders,
  sendEmptyWeekNotes,
  type EmptyWeekResult,
  type ReminderResult,
} from '../_shared/loop-notices.ts';

type CompileResult = {
  compiled: number;
  skipped_no_posts: number;
  details: Array<
    | { group_id: string; group_name: string; edition_number: number; post_count: number; edition_id?: string }
    // reason 'no posts', or 'invalid timezone' (with the zone the database
    // doesn't know) for a Group compile_due_editions can't schedule.
    | { group_id: string; group_name: string; skipped: true; reason: string; timezone?: string }
  >;
};

async function compileEditions(client: SupabaseClient): Promise<CompileResult> {
  const { data, error } = await client.rpc('compile_due_editions', {
    // Two cron ticks' worth: a 30-minute window always holds exactly two of
    // the 15-minute ticks, whatever the slot's minute, so a tick that is lost
    // (bugs.md H2) leaves another inside the window. At 20, slots whose
    // minute is 1-10 past a quarter hour (Friday 12:37) got only one. The
    // second tick is a no-op once the first has compiled:
    // compile_due_editions' slot guard skips a Group that already has an
    // edition at or after this slot, and its per-group advisory lock covers
    // two runs at once. scripts/group-zero/ mirrors this value.
    p_tolerance_minutes: 30,
  });

  if (error) {
    throw new Error(`Failed to compile due editions: ${error.message}`);
  }

  return (data ?? { compiled: 0, skipped_no_posts: 0, details: [] }) as CompileResult;
}

// The platform answers 504 at 150 s and stops the run (bugs.md H2). The email
// and push sweeps stop claiming new editions after this long, so a busy tick
// ends between editions, not halfway through one; the next tick, 15 minutes
// on, takes the rest. The headroom covers the edition already in hand.
const DISPATCH_BUDGET_MS = 100_000;

// Compares the bearer token with CRON_SECRET in constant time. Hashing both
// first gives two equal-length digests, so neither the length nor the first
// differing byte of the secret shows up in the response time.
const secretsMatch = async (given: string, expected: string): Promise<boolean> => {
  const encoder = new TextEncoder();
  const [a, b] = await Promise.all([
    crypto.subtle.digest('SHA-256', encoder.encode(given)),
    crypto.subtle.digest('SHA-256', encoder.encode(expected)),
  ]);
  const x = new Uint8Array(a);
  const y = new Uint8Array(b);
  let diff = 0;
  for (let i = 0; i < x.length; i++) diff |= x[i] ^ y[i];
  return diff === 0;
};

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const json = (status: number, body: unknown): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return json(405, { error: 'Method not allowed' });
  }

  const cronSecret = Deno.env.get('CRON_SECRET');
  if (!cronSecret) {
    return json(500, { error: 'CRON_SECRET is not configured on this function.' });
  }

  const authHeader = req.headers.get('Authorization');
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : null;
  if (!token || !(await secretsMatch(token, cronSecret))) {
    return json(401, { error: 'Unauthorized' });
  }
  const deadline = Date.now() + DISPATCH_BUDGET_MS;

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  const resendApiKey = Deno.env.get('RESEND_API_KEY');
  const functionsBaseUrl =
    Deno.env.get('FUNCTIONS_PUBLIC_URL') ?? (supabaseUrl ? `${supabaseUrl}/functions/v1` : null);

  if (!supabaseUrl || !serviceKey) {
    return json(500, { error: 'Missing Supabase env vars.' });
  }
  if (!resendApiKey) {
    return json(500, { error: 'RESEND_API_KEY is not configured on this function.' });
  }
  if (!functionsBaseUrl) {
    return json(500, { error: 'Could not derive functions base URL.' });
  }

  const adminClient = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  try {
    const compileResult = await compileEditions(adminClient);
    // Before the sweeps, which can run out the time budget. Its own failure
    // is reported, never allowed to stop an edition going out.
    let reminderResult: ReminderResult | { error: string };
    try {
      reminderResult = await sendDueReminders(adminClient);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('Reminders failed:', message);
      reminderResult = { error: message };
    }
    let emptyWeekResult: EmptyWeekResult | { error: string };
    try {
      const skipped = compileResult.details
        .filter((d) => 'skipped' in d && d.reason === 'no posts')
        .map((d) => d.group_id);
      emptyWeekResult = await sendEmptyWeekNotes(adminClient, skipped);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      console.error('Empty-week notes failed:', message);
      emptyWeekResult = { error: message };
    }
    const emailResult = await dispatchPendingEmails(adminClient, resendApiKey, functionsBaseUrl, deadline);
    const pushResult = await dispatchPendingPushes(adminClient, deadline);
    return json(200, {
      compile: compileResult,
      reminders: reminderResult,
      empty_week: emptyWeekResult,
      email: emailResult,
      push: pushResult,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error('compile-editions failed:', message);
    return json(500, { error: message });
  }
});
