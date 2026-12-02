// Builds the subject, HTML body, and plain-text body for an Edition email.
//
// This is the most-seen surface in the product: every member gets it weekly,
// including readers who never open the app — so the email carries the full
// edition (every post, full text, every photo) styled as the group's own
// newspaper. A post is one flow of text with up to four photos set into it
// (`posts.blocks`, read through postBlocksOf — design/MULTI_PHOTO_POSTS.md),
// and the email prints its pieces in that reading order. Photos come from the
// private `post-images` bucket: the dispatch worker signs each one's display
// copy (`signed_photo_urls`) before rendering, and a photo that can't be
// signed is simply left out.
//
// Visual system: v2 editorial (design/BRAND.md) — "NYT structure, HeyTea
// charm". Near-monochrome ink on warm paper, hairline rules, Lora serif over
// Jost sans, one scarce vermilion accent (the masthead kicker + links; never
// a button fill, never a surface tint). The v1 dress — orange, peach wash,
// Roboto Slab, the taped polaroid — is fully retired; photos print flat and
// square with a hairline edge, exactly as they do on the edition front page.
//
// Email-client ground rules baked in here:
//   • Table layout + inline styles; the <style> block is progressive
//     enhancement only (webfonts + color-scheme) — Gmail strips it.
//   • All links are https (Gmail blocks custom-scheme deep links); the web
//     targets come from the dispatch layer via `edition_web_url` /
//     `start_your_own_url`.
//   • Light scheme declared explicitly so Apple Mail keeps the warm paper.
//   • Total HTML must stay well under ~102KB or Gmail clips the message.

import { postBlocksOf } from './post-blocks.ts';
import type { PostBlock } from './post-blocks.ts';

export type EditionEmailPost = {
  id: string;
  author_id: string;
  title: string | null;
  // Every text piece joined by a blank line (derived from blocks on save).
  body: string;
  // Raw value from `posts.image_url` (storage path or legacy public URL) —
  // the only photo of a post from before multi-photo.
  image_url: string | null;
  // `posts.blocks`: the post's pieces in reading order. Null on posts from
  // before multi-photo; always read through postBlocksOf().
  blocks: PostBlock[] | null;
  // Signed, directly-renderable URLs attached by the dispatch worker, keyed by
  // photo block id (a legacy photo's id is 'legacy'). A photo with no entry
  // couldn't be signed, and the email leaves it out.
  signed_photo_urls?: Record<string, string>;
  author_name: string;
  author_avatar_url: string | null;
  created_at: string;
};

export type EditionEmailPayload = {
  edition_id: string;
  edition_number: number;
  published_at: string;
  group_id: string;
  group_name: string;
  posts: EditionEmailPost[];
  recipient_display_name: string;
  // Who this copy is for. Optional so an older caller still renders; it only
  // changes a letter's greeting when the reader is the letter's writer.
  recipient_user_id?: string;
  unsubscribe_url: string;
  // Web (https) link targets — see WEB_BASE_URL in edition-dispatch.ts.
  edition_web_url: string;
  start_your_own_url: string;
  // "Next edition: Sunday. Write for it →" (LOOP_SPEC §4): the weekday the
  // Group's next paper goes to press (groups.publish_day, read in the Group's
  // own timezone, so a plain weekday name) and the /write/{group_id} link that
  // opens the composer. The line is left out unless both are set, so an older
  // caller still renders.
  next_edition_day?: string | null;
  write_url?: string;
};

// ---------------------------------------------------------------------------
// Brand tokens (mirrors design/BRAND.md §2 + constants/colors.ts — the email
// must read as the app. Values are flattened to solids: email needs opaque
// hex, so the ink-alpha tokens are pre-composited onto paperWarm.)
// ---------------------------------------------------------------------------

const INK = '#1A1A1A'; // soft black — matches Colors.ink
const INK_SOFT = '#706F6D'; // ink @ 62% on paperWarm — secondary text, decks, bylines (AA for body)
const INK_MUTED = '#A6A4A1'; // ink @ 38% on paperWarm — footer / unsubscribe
const VERMILION = '#E8442E'; // THE accent — kickers + links only, never a fill
const PAPER = '#FFFFFF';
const PAPER_WARM = '#FBF9F4'; // the sheet — same warm paper as the app background
const HAIRLINE = '#DCDAD5'; // ink @ 14% on paperWarm — rules, dividers, photo edges
const RULE = INK; // structural masthead/section rules (2–3px), full-strength ink

// Lora + Jost, the app's two families (BRAND §3), both embeddable via Google
// Fonts (@import for clients that honor <style>; Georgia/Arial otherwise).
const SERIF = `'Lora', Georgia, 'Times New Roman', serif`;
const SANS = `'Jost', 'Helvetica Neue', Arial, sans-serif`;

const escape = (s: string): string =>
  s.replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

const formatPublishedDate = (iso: string): string => {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
};

const firstName = (displayName: string): string =>
  displayName.trim().split(/\s+/)[0] || displayName;

// Unique contributor first names, in the order they first appear (posts are
// already chronological from the payload RPC).
const contributorFirstNames = (posts: EditionEmailPost[]): string[] => {
  const seen = new Set<string>();
  const names: string[] = [];
  for (const post of posts) {
    const name = firstName(post.author_name);
    const key = name.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      names.push(name);
    }
  }
  return names;
};

// "Ruth", "Ruth and Sam", "Ruth, Sam, and Mae", "Ruth, Sam, and 2 others"
const namesPhrase = (names: string[]): string => {
  if (names.length === 0) return 'your group';
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  if (names.length === 3) return `${names[0]}, ${names[1]}, and ${names[2]}`;
  return `${names[0]}, ${names[1]}, and ${names.length - 2} others`;
};

// A one-writer edition reads as a letter, not a thin edition (LOOP_SPEC §3a,
// POSITIONING §3): the kicker, greeting, subject and preheader say "letter",
// and the masthead line keeps only the edition number. Counted per recipient,
// after the worker leaves out writers they've blocked, so what they're told
// matches what they get. One story per person per week, so one writer is
// almost always one story.
export const isLetter = (posts: EditionEmailPost[]): boolean =>
  posts.length > 0 && new Set(posts.map((p) => p.author_id)).size === 1;

const truncateOnWord = (s: string, max: number): string => {
  if (s.length <= max) return s;
  const cut = s.slice(0, max + 1);
  const lastSpace = cut.lastIndexOf(' ');
  return `${cut.slice(0, lastSpace > max * 0.6 ? lastSpace : max).trimEnd()}…`;
};

// ---------------------------------------------------------------------------
// Subject + preheader
// ---------------------------------------------------------------------------

// Content-led subject with a designed fallback chain:
//   1. A letter, titled:   “{title}” — a letter from Ruth
//   2. A letter, untitled: A letter from Ruth — {group}
//   3. First titled post:  “{title}” — and N more stories in {group}
//   4. No titles:          Stories from Ruth and Sam — {group}
export const renderEditionEmailSubject = (
  payload: Pick<EditionEmailPayload, 'group_name' | 'posts'>,
): string => {
  const titled = payload.posts.find((p) => p.title?.trim());
  if (isLetter(payload.posts)) {
    const writer = firstName(payload.posts[0].author_name);
    if (titled?.title) return `“${truncateOnWord(titled.title.trim(), 45)}” — a letter from ${writer}`;
    return `A letter from ${writer} — ${payload.group_name}`;
  }
  if (titled?.title) {
    const hook = truncateOnWord(titled.title.trim(), 45);
    const others = payload.posts.length - 1;
    const stories = others === 1 ? '1 more story' : `${others} more stories`;
    return `“${hook}” — and ${stories} in ${payload.group_name}`;
  }

  const names = contributorFirstNames(payload.posts);
  return `Stories from ${namesPhrase(names)} — ${payload.group_name}`;
};

// Hidden inbox-preview line: "Edition No. 12 · Sunday, July 5, 2026 · stories
// from Ruth, Sam, and 2 others" (a letter: "· a letter from Ruth").
const renderPreheader = (payload: EditionEmailPayload): string => {
  const names = namesPhrase(contributorFirstNames(payload.posts));
  const from = isLetter(payload.posts) ? `a letter from ${names}` : `stories from ${names}`;
  return `Edition No. ${payload.edition_number} · ${formatPublishedDate(payload.published_at)} · ${from}`;
};

// The line under the masthead. A letter names its writer (or, in the writer's
// own copy, says it's theirs); an edition speaks for the Group.
const greetingOf = (payload: EditionEmailPayload): string => {
  const hello = `Hello ${payload.recipient_display_name}`;
  if (!isLetter(payload.posts)) return `${hello} — here's what your group wrote this week.`;
  const writer = payload.posts[0];
  if (payload.recipient_user_id && payload.recipient_user_id === writer.author_id) {
    return `${hello} — your letter to ${payload.group_name} went out this week.`;
  }
  return `${hello} — ${firstName(writer.author_name)} wrote to ${payload.group_name} this week.`;
};

// ---------------------------------------------------------------------------
// HTML pieces
// ---------------------------------------------------------------------------

// Short hairline rules flanking centered text — the app masthead's folio band.
const flankedRow = (inner: string, ruleWidth = 56): string => `
  <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center">
    <tr>
      <td width="${ruleWidth}" style="border-top: 1px solid ${HAIRLINE}; font-size: 0; line-height: 0;">&nbsp;</td>
      <td style="padding: 0 12px;">${inner}</td>
      <td width="${ruleWidth}" style="border-top: 1px solid ${HAIRLINE}; font-size: 0; line-height: 0;">&nbsp;</td>
    </tr>
  </table>`;

// The folio line is "EDITION NO. 12 · 6 STORIES", matching the app's front
// page (UI_PASS §5): no writer count, which always equalled the story count.
// A letter keeps only "EDITION NO. 12" — "1 story" reads as a score
// (LOOP_SPEC §3a).
const renderMasthead = (payload: EditionEmailPayload): string => {
  const letter = isLetter(payload.posts);
  const storyCount = payload.posts.length;
  const folio = letter
    ? `Edition No. ${payload.edition_number}`
    : `Edition No. ${payload.edition_number} &nbsp;·&nbsp; ${storyCount === 1 ? '1 story' : `${storyCount} stories`}`;
  const kicker = letter ? `A letter from ${escape(firstName(payload.posts[0].author_name))}` : 'New Edition';
  const dateline = `<span style="font-family: ${SERIF}; font-size: 14px; font-style: italic; color: ${INK_SOFT}; white-space: nowrap;">${escape(formatPublishedDate(payload.published_at))}</span>`;

  // The email's "new moment" — the app's DELIVERED stamp equivalent. A single
  // vermilion small-caps kicker (BRAND §8); the masthead's one accent. A
  // letter's kicker names its writer.
  return `
    <td align="center" style="padding: 40px 36px 0 36px;">
      <p style="margin: 0 0 12px 0; font-family: ${SANS}; font-size: 12px; font-weight: 600; letter-spacing: 2.4px; text-transform: uppercase; color: ${VERMILION};">${kicker}</p>
      <h1 style="margin: 0 0 12px 0; font-family: ${SERIF}; font-size: 36px; line-height: 1.14; font-weight: 700; letter-spacing: -0.5px; color: ${INK};">${escape(payload.group_name)}</h1>
      ${flankedRow(dateline)}
      <p style="margin: 12px 0 0 0; font-family: ${SANS}; font-size: 12px; font-weight: 600; letter-spacing: 1.8px; text-transform: uppercase; color: ${INK_SOFT};">${folio}</p>
      <div style="margin: 18px 0 0 0; border-top: 3px solid ${RULE}; font-size: 0; line-height: 0;">&nbsp;</div>
    </td>`;
};

// A post's pieces as the email prints them: its blocks in reading order, minus
// empty text and any photo the worker couldn't sign. Legacy posts come out of
// postBlocksOf as [photo?, text] — the photo-above-text order they always had.
type EmailPiece = { type: 'text'; text: string } | { type: 'photo'; src: string };

const emailPiecesOf = (post: EditionEmailPost): EmailPiece[] =>
  postBlocksOf(post).flatMap((block): EmailPiece[] => {
    if (block.type === 'text') {
      return block.text.trim() ? [{ type: 'text', text: block.text }] : [];
    }
    const src = post.signed_photo_urls?.[block.id];
    return src ? [{ type: 'photo', src }] : [];
  });

// Flat editorial photo (BRAND §5): square corners, no rotation, no frame, no
// shadow — just a hairline edge (newsprint photos have edges). No credit line:
// the byline names the writer and every photo is theirs (#81). The alt text
// still says whose it is. The taped polaroid is retired.
const renderPhoto = (src: string, alt: string): string => `
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin: 4px 0 18px 0;">
    <tr>
      <td style="font-size: 0; line-height: 0;">
        <img src="${escape(src)}" alt="${escape(alt)}" width="100%" style="display: block; width: 100%; height: auto; border: 1px solid ${HAIRLINE};">
      </td>
    </tr>
  </table>`;

// One text piece: paragraphs split on blank lines, single newlines kept.
const renderParagraphs = (text: string): string =>
  text
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map((p) => `<p style="margin: 0 0 16px 0; font-family: ${SERIF}; font-size: 17px; line-height: 26px; color: ${INK};">${escape(p).replace(/\n/g, '<br>')}</p>`)
    .join('');

const renderByline = (post: EditionEmailPost): string => {
  const hasTitle = Boolean(post.title?.trim());
  const avatar = post.author_avatar_url
    ? `<img src="${escape(post.author_avatar_url)}" alt="" width="40" height="40" style="display: block; border-radius: 20px; border: 1px solid ${HAIRLINE};">`
    : '';
  const name = hasTitle
    ? `<span style="font-family: ${SERIF}; font-size: 15px; font-style: italic; color: ${INK_SOFT};">By ${escape(post.author_name)}</span>`
    : `<span style="font-family: ${SERIF}; font-size: 19px; font-weight: 600; color: ${INK};">${escape(post.author_name)}</span>`;

  return `
    <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin: 0 0 14px 0;">
      <tr>
        ${avatar ? `<td style="padding-right: 10px;" valign="middle">${avatar}</td>` : ''}
        <td valign="middle">${name}</td>
      </tr>
    </table>`;
};

const renderPost = (post: EditionEmailPost, isLast: boolean): string => {
  const title = post.title?.trim();
  const headline = title
    ? `<h2 style="margin: 0 0 8px 0; font-family: ${SERIF}; font-size: 26px; line-height: 1.25; font-weight: 700; color: ${INK};">${escape(title)}</h2>`
    : '';

  const pieces = emailPiecesOf(post);
  const photoCount = pieces.filter((p) => p.type === 'photo').length;
  let photoIndex = 0;
  const body = pieces
    .map((piece) => {
      if (piece.type === 'text') return renderParagraphs(piece.text);
      photoIndex += 1;
      const alt = photoCount === 1
        ? `Photo by ${post.author_name}`
        : `Photo ${photoIndex} of ${photoCount} by ${post.author_name}`;
      return renderPhoto(piece.src, alt);
    })
    .join('');

  const divider = isLast ? '' : `border-bottom: 1px solid ${HAIRLINE};`;

  return `
    <tr>
      <td style="padding: 28px 36px 20px 36px; ${divider}">
        ${headline}
        ${renderByline(post)}
        ${body}
      </td>
    </tr>`;
};

// Primary button (BRAND §9): ink fill, paper label, full-round pill. Vermilion
// never fills a button — the accent lives in the masthead kicker and links.
const renderCta = (payload: EditionEmailPayload): string => `
  <tr>
    <td align="center" style="padding: 16px 36px 8px 36px;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0">
        <tr>
          <td align="center" style="background-color: ${INK}; border-radius: 28px;">
            <a href="${escape(payload.edition_web_url)}" style="display: inline-block; padding: 16px 34px; font-family: ${SANS}; font-size: 17px; font-weight: 600; color: ${PAPER}; text-decoration: none; border-radius: 28px; white-space: nowrap;">Open in Catch Up Column</a>
          </td>
        </tr>
      </table>
    </td>
  </tr>`;

// The signpost back to the composer (LOOP_SPEC §4): one line, above the
// colophon's other link. It names the day and nothing more — no prompt, no
// count of who has written. Not the web composer: /write hands over to the
// app, or says how to get it.
const writeLineOf = (payload: EditionEmailPayload): { day: string; url: string } | null =>
  payload.next_edition_day && payload.write_url
    ? { day: payload.next_edition_day, url: payload.write_url }
    : null;

const renderWriteLine = (payload: EditionEmailPayload): string => {
  const line = writeLineOf(payload);
  if (!line) return '';
  return `
      <p style="margin: 14px 0 0 0; font-family: ${SANS}; font-size: 16px; line-height: 24px; color: ${INK_SOFT};">Next edition: ${escape(line.day)}. <a href="${escape(line.url)}" style="color: ${VERMILION}; font-weight: 600; text-decoration: none; white-space: nowrap;">Write for it &rarr;</a></p>`;
};

// The printer's mark: reads as a colophon to members, as an invitation to a
// forwarded reader. Deliberately quiet — it must never shout over your people.
const renderColophon = (payload: EditionEmailPayload): string => {
  const ornament = `<span style="font-family: ${SERIF}; font-size: 16px; color: ${INK_SOFT};">&#10086;</span>`;
  return `
  <tr>
    <td align="center" style="padding: 28px 36px 34px 36px;">
      ${flankedRow(ornament, 72)}
      <p style="margin: 12px 0 0 0; font-family: ${SANS}; font-size: 11px; letter-spacing: 2px; text-transform: uppercase; color: ${INK_SOFT};">Catch Up Column &nbsp;·&nbsp; No. ${payload.edition_number}</p>
      <p style="margin: 14px 0 0 0; font-family: ${SERIF}; font-size: 14px; line-height: 22px; font-style: italic; color: ${INK_SOFT};">This newspaper was written by ${escape(payload.group_name)}<br>and printed by Catch Up Column.</p>${renderWriteLine(payload)}
      <p style="margin: 10px 0 0 0; font-family: ${SANS}; font-size: 16px; font-weight: 600;"><a href="${escape(payload.start_your_own_url)}" style="color: ${VERMILION}; text-decoration: none;">Start one for your people &rarr;</a></p>
    </td>
  </tr>`;
};

export const renderEditionEmailHtml = (payload: EditionEmailPayload): string => {
  const postsHtml = payload.posts
    .map((post, i) => renderPost(post, i === payload.posts.length - 1))
    .join('');

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light">
    <meta name="supported-color-schemes" content="light">
    <title>${escape(payload.group_name)} — Edition No. ${payload.edition_number}</title>
    <style>
      @import url('https://fonts.googleapis.com/css2?family=Lora:ital,wght@0,400;0,600;0,700;1,400&family=Jost:wght@400;500;600&display=swap');
      :root { color-scheme: light; supported-color-schemes: light; }
    </style>
  </head>
  <body style="margin: 0; padding: 0; background-color: ${PAPER_WARM};">
    <div style="display: none; max-height: 0; overflow: hidden; mso-hide: all;">${escape(renderPreheader(payload))}&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;&zwnj;&nbsp;</div>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color: ${PAPER_WARM};">
      <tr>
        <td align="center" style="padding: 28px 12px;">
          <table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0" style="width: 100%; max-width: 600px; background-color: ${PAPER_WARM}; border: 1px solid ${HAIRLINE};">
            <tr>
              ${renderMasthead(payload)}
            </tr>
            <tr>
              <td style="padding: 22px 36px 0 36px;">
                <p style="margin: 0; font-family: ${SERIF}; font-size: 16px; line-height: 24px; font-style: italic; color: ${INK_SOFT};">${escape(greetingOf(payload))}</p>
              </td>
            </tr>
            ${postsHtml}
            ${renderCta(payload)}
            ${renderColophon(payload)}
          </table>
          <p style="margin: 18px 0 0 0; font-family: ${SANS}; font-size: 12px; line-height: 19px; color: ${INK_MUTED};">
            You&#39;re receiving this because you&#39;re a member of ${escape(payload.group_name)}.<br>
            <a href="${escape(payload.unsubscribe_url)}" style="color: ${INK_MUTED}; text-decoration: underline;">Unsubscribe from this group&#39;s emails</a>
          </p>
        </td>
      </tr>
    </table>
  </body>
</html>`;
};

// ---------------------------------------------------------------------------
// Plain-text alternative (deliverability + screen-reader/text-client fallback)
// ---------------------------------------------------------------------------

const writeTextLines = (payload: EditionEmailPayload): string[] => {
  const line = writeLineOf(payload);
  return line ? [`Next edition: ${line.day}. Write for it: ${line.url}`] : [];
};

export const renderEditionEmailText = (payload: EditionEmailPayload): string => {
  const rule = '─'.repeat(40);
  const sections = payload.posts.map((post) => {
    const title = post.title?.trim();
    const heading = title ? `${title}\nBy ${post.author_name}` : post.author_name;
    // Same reading order as the HTML, each photo marked where it sits. The
    // first note says where to see them; the rest just keep count.
    const pieces = emailPiecesOf(post);
    const photoCount = pieces.filter((p) => p.type === 'photo').length;
    let photoIndex = 0;
    const parts = pieces.map((piece) => {
      if (piece.type === 'text') return piece.text.trim();
      photoIndex += 1;
      if (photoCount === 1) return '[Photo — view it in the app or the web edition]';
      return photoIndex === 1
        ? `[Photo 1 of ${photoCount} — view them in the app or the web edition]`
        : `[Photo ${photoIndex} of ${photoCount}]`;
    });
    return `${heading}\n\n${parts.join('\n\n')}`;
  });

  return [
    payload.group_name.toUpperCase(),
    `Edition No. ${payload.edition_number} · ${formatPublishedDate(payload.published_at)}`,
    rule,
    greetingOf(payload),
    '',
    sections.join(`\n\n${rule}\n\n`),
    '',
    rule,
    `Open this edition: ${payload.edition_web_url}`,
    '',
    `This newspaper was written by ${payload.group_name} and printed by Catch Up Column.`,
    ...writeTextLines(payload),
    `Start one for your people: ${payload.start_your_own_url}`,
    '',
    `Unsubscribe from this group's emails: ${payload.unsubscribe_url}`,
  ].join('\n');
};
