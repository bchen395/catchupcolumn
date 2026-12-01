// Front-page layout for an edition.
//
// An edition has no human editor, so the front page is assembled by rule:
// MOST VISUAL WINS — a post with a photo leads; among several photo posts the
// longest one leads; with no photos at all, the longest post leads. The same
// rule then picks a SECONDARY story from the remainder (photo preferred,
// longest body wins), and everyone else becomes an "in brief" item in the
// order they were written. Pulling the most-visual second story up to
// position 2 means `ordered` can differ from written order — intentional:
// Next/Previous on the story reader follows the same visual priority the
// front page shows, so the two always agree on sequence.

import { photoBlocksOf, postBlocksOf } from '@/lib/post-blocks';
import type { PostBlock, PostPhotoBlock } from '@/types';

// Structural minimum the layout needs — satisfied by PostWithAuthor and by the
// trimmed post shape nested into the inbox query.
export type LeadPostLike = {
  title: string | null;
  body: string;
  // The first photo's print master — enough for the photo-leads rule below,
  // never for display (see coverPhotoFor).
  image_url: string | null;
  // Null on posts from before multi-photo; optional so a query that doesn't
  // need the photos can leave them out.
  blocks?: PostBlock[] | null;
  author: { display_name: string };
};

export type EditionOrder<T extends LeadPostLike> = {
  lead: T | null;
  // The second-most-visual story — gets its own prominent slot on the cover.
  secondary: T | null;
  briefs: T[];
  // Lead, then secondary, then briefs — the canonical reading sequence.
  ordered: T[];
};

// Most-visual-wins pick: prefer photo posts, fall back to the whole set when
// none have a photo. Within the pool, the longest body wins — the meatiest
// read. Strict `>` keeps the earlier-written post on ties.
const mostVisual = <T extends LeadPostLike>(posts: T[]): T => {
  const photoPosts = posts.filter((p) => !!p.image_url);
  const pool = photoPosts.length > 0 ? photoPosts : posts;
  return pool.reduce((best, p) => (p.body.length > best.body.length ? p : best), pool[0]);
};

export const orderEdition = <T extends LeadPostLike>(posts: T[]): EditionOrder<T> => {
  if (posts.length === 0) {
    return { lead: null, secondary: null, briefs: [], ordered: [] };
  }

  const lead = mostVisual(posts);
  const rest = posts.filter((p) => p !== lead);
  const secondary = rest.length > 0 ? mostVisual(rest) : null;

  const briefs = rest.filter((p) => p !== secondary);
  const ordered = secondary ? [lead, secondary, ...briefs] : [lead];
  return { lead, secondary, briefs, ordered };
};

// The photo a post shows wherever it's represented by one picture — the
// front-page slots, Home's hero, the Editions-list thumbnail: its first photo
// in reading order, or null for a text-only post. Display it through
// photoDisplayPath (the ~1280px copy), not `image_url` (the 2600px master).
export const coverPhotoFor = (post: LeadPostLike): PostPhotoBlock | null =>
  photoBlocksOf(postBlocksOf(post))[0] ?? null;

// First name only — warmer and fits a headline better than the full name.
export const firstName = (displayName: string): string => {
  const trimmed = displayName.trim();
  if (!trimmed) return 'a member';
  return trimmed.split(/\s+/)[0];
};

// The headline for a post: its title if the author wrote one, otherwise a warm
// byline-style fallback ("From Ruth").
export const headlineFor = (post: LeadPostLike): string => {
  const title = post.title?.trim();
  if (title) return title;
  return `From ${firstName(post.author.display_name)}`;
};

// How many opening words stand in for a missing title on the cover.
const OPENING_WORDS = 8;

// The headline a story wears on the front page and in the Editions list
// (UI_PASS §5): its title, or else its opening words — about eight, with "…"
// when it goes on — in place of "From Ruth". Those surfaces show no preview
// text, so the opening words never print twice. The reader and Home's hero,
// which do show the text, keep `headlineFor`.
export const coverHeadlineFor = (post: LeadPostLike): string => {
  const title = post.title?.trim();
  if (title) return title;
  const words = post.body.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  if (words.length === 0) return headlineFor(post);
  if (words.length <= OPENING_WORDS) return words.join(' ');
  // Drop trailing punctuation before the ellipsis: "the lake,…" reads wrong.
  return `${words.slice(0, OPENING_WORDS).join(' ').replace(/[\s.,;:!?—–-]+$/, '')}…`;
};

// A short deck/excerpt for the cover. Collapses whitespace, then trims to a
// word boundary near `maxChars` and adds an ellipsis when it had to cut.
export const deckFor = (post: LeadPostLike, maxChars = 140): string => {
  const text = post.body.replace(/\s+/g, ' ').trim();
  if (text.length <= maxChars) return text;
  const slice = text.slice(0, maxChars);
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > maxChars * 0.6 ? slice.slice(0, lastSpace) : slice;
  return `${cut.trimEnd()}…`;
};

// An Editions-list row's folio line, in the NYT metadata dress (BRAND §6/§8):
// `FEB 9 · 6 STORIES`. No writer count (UI_PASS §4): it always equals the
// story count. The meta variant does the uppercasing.
export const editionFolio = (item: {
  published_at: string;
  edition_number: number;
  group: { timezone?: string | null };
  posts?: unknown[] | null;
}): string => {
  const date = new Date(item.published_at).toLocaleDateString('en-US', {
    timeZone: item.group.timezone || undefined,
    month: 'short',
    day: 'numeric',
  });
  const count = item.posts?.length ?? 0;
  if (count === 0) return `${date} · Edition No. ${item.edition_number}`;
  return `${date} · ${count} ${count === 1 ? 'story' : 'stories'}`;
};

// The "week of" dateline for an edition — "February 3–9, 2026", or
// "January 28 – February 3, 2026" when the week straddles two months.
// Formatted in the Group's own timezone, since that is where publish_day and
// publish_time are defined (see the schema). Shared by the Editions list and
// the edition front page's masthead, which must never disagree.
export const formatWeekOf = (publishedAt: string, timezone?: string | null): string => {
  const tz = timezone || undefined;
  const end = new Date(publishedAt);
  const start = new Date(end);
  start.setDate(start.getDate() - 6);
  const startMonth = start.toLocaleDateString('en-US', { timeZone: tz, month: 'long' });
  const endMonth = end.toLocaleDateString('en-US', { timeZone: tz, month: 'long' });
  const startDay = start.toLocaleDateString('en-US', { timeZone: tz, day: 'numeric' });
  const endDay = end.toLocaleDateString('en-US', { timeZone: tz, day: 'numeric' });
  const year = end.toLocaleDateString('en-US', { timeZone: tz, year: 'numeric' });
  if (startMonth === endMonth) {
    return `${startMonth} ${startDay}–${endDay}, ${year}`;
  }
  return `${startMonth} ${startDay} – ${endMonth} ${endDay}, ${year}`;
};
