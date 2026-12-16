// unsubscribe/index.ts
//
// Public (unauthenticated) endpoint hit from a per-recipient link in an
// Edition email. Identifies the group_members row by an opaque uuid token
// and flips email_subscribed=false.
//
// GET  — a human clicking the footer link. Changes nothing: it redirects to
//        the confirm page on the site (web/unsubscribe/), which has the
//        button. Supabase serves a GET's HTML as text/plain on its own domain,
//        so the page can't live here, and a link that acted on GET let mail
//        scanners unsubscribe people just by opening it (bugs.md).
// POST — the confirm page's button (`?format=json`, read with CORS from the
//        site), or RFC 8058 one-click: mail providers POST to the same URL
//        from the List-Unsubscribe header, and only the status code matters.
//
// Deploy with (verify_jwt = false comes from config.toml; it asks first):
//   npx supabase functions deploy unsubscribe --use-api --remote
//
// Required env vars:
//   SUPABASE_URL              — injected automatically by Supabase
//   SUPABASE_SERVICE_ROLE_KEY — injected automatically by Supabase
// Optional:
//   WEB_BASE_URL              — the site, default https://www.catchupcolumn.com

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.102.1';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The site's origin, for the redirect and for CORS on the page's POST. Always
// the www host (CLAUDE.md, edition email): the apex only redirects.
const webBaseUrl = (): string =>
  (Deno.env.get('WEB_BASE_URL') ?? 'https://www.catchupcolumn.com').replace(/\/+$/, '');

// One answer in two shapes: JSON for the confirm page (`reason` is 'invalid',
// 'not_found' or 'error', and the page words each), plain text for a mail
// provider's one-click POST, where only the status code matters.
const reply = (
  fromPage: boolean,
  status: number,
  body: Record<string, unknown>,
  plain: string,
): Response =>
  fromPage
    ? new Response(JSON.stringify(body), {
        status,
        headers: {
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': webBaseUrl(),
          Vary: 'Origin',
        },
      })
    : new Response(plain, {
        status,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });

Deno.serve(async (req: Request) => {
  const url = new URL(req.url);
  const token = url.searchParams.get('token')?.trim();

  // The footer link: send them to the confirm page, token and all. Emails
  // already sent point here, so this keeps every old link working.
  if (req.method === 'GET') {
    const target = new URL(`${webBaseUrl()}/unsubscribe`);
    if (token) target.searchParams.set('token', token);
    return Response.redirect(target.toString(), 303);
  }
  if (req.method !== 'POST') {
    return new Response('Method Not Allowed', { status: 405, headers: { Allow: 'GET, POST' } });
  }
  // The page asks with ?format=json and no custom headers, so the browser
  // sends it without a CORS preflight.
  const fromPage = url.searchParams.get('format') === 'json';

  if (!token || !UUID_REGEX.test(token)) {
    return reply(fromPage, 400, { ok: false, reason: 'invalid' }, 'invalid token');
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceKey) {
    return reply(fromPage, 500, { ok: false, reason: 'error' }, 'service unavailable');
  }

  const adminClient = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data, error } = await adminClient.rpc('unsubscribe_by_token', { p_token: token });

  if (error) {
    console.error('unsubscribe_by_token failed:', error.message);
    return reply(fromPage, 500, { ok: false, reason: 'error' }, 'error');
  }

  const result = data as { ok: boolean; reason?: string; group_name?: string; already_unsubscribed?: boolean };

  if (!result?.ok) {
    return reply(fromPage, 404, { ok: false, reason: 'not_found' }, 'not found');
  }

  return reply(
    fromPage,
    200,
    {
      ok: true,
      group_name: result.group_name ?? null,
      already_unsubscribed: Boolean(result.already_unsubscribed),
    },
    'unsubscribed',
  );
});
