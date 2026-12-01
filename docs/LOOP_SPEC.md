# The weekly loop — pre-test-Group build spec

**Working document, written 2026-11-13. Delete each section when it ships.**

The app has one push ("Your Group is ready!"), sent after the deadline, and an
invite link that does nothing for someone without the app. This spec closes the
leaks a first real Group would hit in its first two weeks. It is meant to be
built while the illustration rework is in progress, so the test Groups (owner's
friends, partner's friends, one family) start on a loop that works.

Build order is the section order. Sections 1–3 are the core; section 4 is small
and rides along; section 5 lists what is deliberately left out.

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

## 4. Small things that ride along

- **A way to write from the email.** The edition email footer gains one line
  above the existing links: `Next edition: {day}. Write for it →`, linking to
  `https://www.catchupcolumn.com/write`. That path is added to the association
  file and opens the composer; without the app it shows the same get-the-app
  block as the join page. This is a signpost, not the web composer
  (POSITIONING §4), which stays gated. Check the fixtures still clear Gmail's
  clip limit.
- **A readout for any Group.** `scripts/group-zero/readout.sql` is hard-coded
  to named Groups. Generalize it to take a Group id and return, per edition:
  writers, stories, members at the time, and when in the week each post was
  written relative to the slot. This is the only measurement the test Groups
  will have; reading is still measured by asking.
- **Resend's free plan** (100 a day, shared with sign-in codes) holds for three
  test Groups. Move to a paid plan before the store release. No build work;
  add the line to `docs/LAUNCH.md`.
- **Push permission is asked once**, at sign-in, and never again. With the
  reminder shipping, a denial costs more. In "Your delivery" on the Group
  page, when the system permission is off, say so and link to Settings. No
  repeated prompts.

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
