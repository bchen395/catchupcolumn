# The weekly loop — pre-test-Group build spec

**Working document, written 2026-11-13. Delete each section when it ships.**

The app has one push ("Your Group is ready!"), sent after the deadline, and an
invite link that does nothing for someone without the app. This spec closes the
leaks a first real Group would hit in its first two weeks. It is meant to be
built while the illustration rework is in progress, so the test Groups (owner's
friends, partner's friends, one family) start on a loop that works.

Build order is the section order. Sections 1–3 are the core; section 4 is small
and rides along; section 5 lists what is deliberately left out. Sections 1–4
are built; what's left is deploys and phone checks, tracked in HANDOFF.

Read the matching skill before each part: `db-migrations`, `edge-functions`,
`frontend-design`, `data-layer`, and `verify-changes` before calling any of it
done.

---

## 1. An invite link that works without the app — built 2026-11-30

Built in Lane A with UI_PASS §9: the https link, `web/join/`, `/join/*` in the
AASA, `app/+native-intent.tsx`, the link-first share message. What's left lives
in HANDOFF (the deploy in Step 3c, the phone checks in Steps 4–5). Numbering
kept so §2–§5 references stay valid.

---

## 2. The reminder before the deadline — built 2026-12-01

Shipped: `posts.filed_at` (set by Done), `group_slot_notices`,
`claim_due_reminders`, `_shared/loop-notices.ts` wired into
`compile-editions`, Home's bylines counting filed stories, the tap opening the
composer. NUDGE_SPEC is deleted; its binding rules sit at the top of
`loop-notices.ts`. Deploys with Step 3c (HANDOFF).

---

## 3. Thin weeks and empty weeks — built 2026-12-01

Shipped: a one-writer edition arrives as a letter in the email and the push
(`isLetter`, `editionPushCopy`; BRAND §8), and the reader's masthead keeps only
the edition number (Lane C, UI_PASS §5). An empty slot sends one push to the
moderators only (`claim_empty_week_note`, `sendEmptyWeekNotes`), guarded by
`group_slot_notices`. Deploys with Step 3c (HANDOFF).

---

## 4. Small things that ride along — built 2026-12-01

Built in Step 3b (HANDOFF). Numbering kept so §5 references stay valid.

- **A way to write from the email.** The colophon's line `Next edition:
  Sunday. Write for it →` links to `/write/{group_id}` (`edition-email.ts`;
  the day is `groups.publish_day`, read by the worker, so no migration).
  `/write` and `/write/*` are in the AASA, `app/+native-intent.tsx` sends them
  to the composer, and `web/write/` is the no-app page. Deploys with the next
  `compile-editions` / `publish-edition-now` deploy (HANDOFF 3b).
- **A readout for any Group.** `scripts/group-zero/readout.sql` takes Group ids
  on the command line; its `editions` query gives writers, stories, members
  at the time, and started/filed hours before the slot, for every edition.
- **Resend's paid plan** before the store release: the line is in
  `docs/LAUNCH.md` step 5.
- **Push permission is asked once** — already true since #68: asked at sign-in
  only, never re-prompted (iOS shows its prompt once), and "Your delivery"
  says when the phone blocks notifications, with Open Settings
  (`components/delivery-settings.tsx`).

---

## 5. Deliberately not in this spec

These wait for what the test Groups show. Reasoning and status go in
POSITIONING.md once agreed.

- Letters to the editor (a reply that prints in next week's Edition).
- Sections of the paper: a Group's question of the week, an advice column,
  surveys, classifieds.
- The monthly print edition and the Volume: costing, test prints, payment.
- Archive features: "a year ago", search, export, the 60-edition list cap.
- The web composer.
- Android links.
