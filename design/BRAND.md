# BRAND.md — Catch Up Column visual system (v2, 2026-07-17)

This doc is the source of truth for the app's visual language. **v2 is a full redesign**, decided 2026-07-17: the direction is *"The New York Times' structure with HeyTea's charm"* — a serious, monochrome, hairline-ruled editorial frame, warmed exclusively by a hand-drawn monoline illustration world and one vermilion accent. Reference screenshots live in `screenshots/NYT/` and `screenshots/HeyTea/`.

The v2 migration has reached every screen, including the illustration phase (paperboy/dog/press set, doodle empty states, monoline loaders, the §11 ticket, splash/app icon). §14 maps what landed, what survives, and the remaining loose ends.

## 1. The idea

Two references, one split of responsibilities. This is how v2 began (2026-07-17):

- **NYT owns structure.** Hierarchy, hairline rules, kickers, decks, small-caps metadata, edge-to-edge content columns, restraint. The edition — real stories from your people, real photos — is treated with the dignity of photojournalism.
- **HeyTea owns charm.** A recurring hand-drawn monoline character and his world carry all the warmth. Illustration lives in the app's *chrome* (splash, loading, empty states, celebrations, invites) and never competes with members' content.

The two registers are kept deliberately separate. When they blur — doodles in the edition, bouncy buttons, colored surfaces — the design fails in both directions at once.

**The drawings move away from HeyTea (2026-10-03).** The split above is v2's history. NYT still owns structure, and the illustrations still carry the warmth and stay in chrome. But a commissioned artist is redrawing the illustrations (§4), and the redraw deliberately leaves HeyTea behind. The drawing style is now described in our own terms: the newspaper's world, drawn in the artist's own hand. HeyTea is named only as what to stay away from. The local `screenshots/HeyTea/` references record where v2 started. They are not a reference for the drawings and don't go to the artist. Nothing else in the app changes for this reason: the stamps, the small caps and the raised "+" all stay.

## 2. Color

Near-monochrome: black ink on warm paper, structure drawn with hairlines, **one accent**. Peach, yellow, and the v1 orange are fully retired.

| Token        | Value             | Use                                                        |
| ------------ | ----------------- | ---------------------------------------------------------- |
| `ink`        | `#1A1A1A`         | Headlines, body, primary buttons, icons. (Soft black — pure `#000` only inside illustration strokes.) |
| `inkSoft`    | `ink` @ 62%       | Secondary text, decks, metadata, inactive tabs             |
| `inkMuted`   | `ink` @ 38%       | Disabled text, placeholder                                 |
| `vermilion`  | `#E8442E`         | THE accent. Kickers, stamps, live moments, hand-lettered bits inside illustrations. See usage budget below. |
| `paper`      | `#FFFFFF`         | Elevated cards, modals, sheets                             |
| `paperWarm`  | `#FBF9F4`         | App background everywhere. A whisper of warmth — flatters members' photos where clinical white doesn't. |
| `hairline`   | `ink` @ 14%       | Rules, dividers, outlined buttons, photo edges             |
| `rule`       | `ink` @ 100%, 2–3px | Masthead rules, section-opening rules (structural, not decorative) |
| `error`      | `#B3261E`         | Errors only. Deliberately darker/deader than vermilion so the two never read as the same voice. |

**The vermilion budget.** Vermilion is a rubber stamp, not a paint bucket — it works because it's scarce. Sanctioned uses: small-caps kickers, the stamp system (§11), hand-lettering inside illustrations, live/new moments (the NEW pill, "arriving Sunday" dateline accents), and links. It never fills a button, never tints a surface, never colors an icon set, and never appears in the tab bar. If a screen shows vermilion in more than ~2 places, remove one.

**Contrast.** `ink` on `paperWarm` is ~15:1. Vermilion on `paperWarm` is ~4.0:1 — passes AA for large/bold text only; fine for its sanctioned uses (kickers are small-caps bold + tracked, stamps are decorative), never body copy. `inkSoft` passes AA for body.

**Dark mode: out of scope for the redesign** (decided 2026-07-17). The paper-and-doodle language is inherently light; we design it once, well. Tokens stay semantic so a future "evening edition" is a token pass, not a redesign.

## 3. Typography

Two families, loaded via `@expo-google-fonts`, identical on every platform (the v1 iOS-Futura/Android-Jost split is retired — one metric reality).

- **Serif: Lora** — every serif role. Headlines at 600–700, reading body at 400, true italics for decks, datelines, and bylines. Chosen over Superclarendon (too jolly — with doodles carrying warmth, cute-on-cute had nothing carrying the editorial register) and over Domine (no italics). Lora Bold has Cheltenham-adjacent authority; Lora italic is the deck voice.
- **Sans: Jost** — all UI chrome: tabs, buttons, metadata, captions, form labels. Jost is already HeyTea's register, including wide-tracked small-caps (`PICK UP`) and friendly lowercase.
- **Hand-lettering is not a font.** HeyTea-style handwriting appears only *baked into illustration assets* (ticket lettering, doodle captions, stamp faces). Never applied to live text — handwriting fonts on real copy read as cheap and hurt legibility.

Type scale:

| Token      | Spec                        | Use                                            |
| ---------- | --------------------------- | ---------------------------------------------- |
| `caption`  | Jost 12, +0.4 tracking      | Photo credits, microcopy, timestamps           |
| `meta`     | Jost 12 SemiBold, small caps, +1.2 tracking | `2 MIN READ`, folios, datelines — the NYT dress code |
| `kicker`   | Jost 13 SemiBold, small caps, +1.5 tracking, vermilion or ink | Section labels, `THIS WEEK`, `YOU'RE INVITED` |
| `ui`       | Jost 16                     | Default UI body, form fields                   |
| `uiStrong` | Jost 16 SemiBold            | Buttons, tab labels, row actions               |
| `deck`     | Lora 16 italic, `inkSoft`   | Decks under headlines, empty-state body. (16, not 15 — decks are sentence-length copy, so the reading floor applies; decided 2026-07-17.) |
| `read`     | Lora 17 / 26                | Edition story body (the reading floor)         |
| `rowTitle` | Lora 19 SemiBold            | List-row headlines (editions, groups)          |
| `title`    | Lora 24 Bold                | Screen titles, secondary story headlines       |
| `headline` | Lora 32 Bold, −0.5 tracking | Lead story headlines, mastheads                |
| `display`  | Lora 40 Bold                | Edition masthead, splash wordmark              |

Body text never below 16px; `meta`/`caption`/`kicker` are the only sub-16 sizes and are never sentence-length reading copy. Dynamic Type scales everything; only cover excerpts carry a scale cap (see v1 §6 rationale — decision survives), and the composer's pinned action bar caps its labels at 1.6× (§9).

**The lettrine** (the story's raised first letter, Lora Bold 36 in ink) sits on the reading line's 26pt line height, never its own, with 12pt of headroom above the paragraph (scaled with Dynamic Type) so the letter isn't clipped. Decided by the owner 2026-11-30 (#82): iOS takes a paragraph's line spacing from its first character, so the old 40pt lettrine line set the whole opening paragraph 40pt apart while every later paragraph read at 26. Now only the first line stands a few points taller.

## 4. Illustration system — the paperboy's world

The warmth engine, and the only place the app is allowed to be cute.

**Cast.** A **paperboy** — cap, bike, canvas bag of rolled papers. His **dog** runs alongside and catches the paper. Supporting objects: rolled newspapers, the **printing press**, a mailbox, a coffee mug, reading glasses, the press pass and the stamp (§11). One world, one hand. The cast is fixed; the redraw changes how they're drawn, not who they are.

**The style, in our own terms** (rewritten 2026-10-03; it used to be defined as HeyTea's, see §1). These are the paper's own spot drawings: the small inked drawings a newspaper runs in its margins and at the end of a column. They are economical, confident and a little funny, and made to print small in black ink plus one spot color. Inside that frame, the goal is the commissioned artist's own hand. **HeyTea is a "don't."** The v2 drafts leaned on it, and the redraw should not look like it. If a sketch reads as HeyTea, it's off-brief.

**Style spec (binding for every asset):**
- **A monoline ink line.** Each line holds an even weight along its length. No brush swell, no taper, no hatching, and no mechanical "sketchy" filter. Lines are drawn by hand, or convincingly so. Strokes are `#000`.
- **Line weight is the artist's call** (decided 2026-10-03). There is no rule up front. In the sketch round the artist proposes the line treatment: one weight or a contour/detail pair, plus how lines end and join. Once agreed, it is fixed for the whole set and written here. The one hard requirement is legibility at each drawing's rendered size: the mug renders at 40pt, the sleeping dog at 84 × 38.5pt, the Home rider at 48pt tall, the colophon glyph at 14pt. *(Retired: "uniform weight, ~2.5% of the asset's height." No draft met it, and at doodle sizes it would have made the lines vanish. The record is in `ILLUSTRATION_REWORK.md`.)*
- **Flat color only.** Use flat `#000` for ink masses (hair, a dog's ears), paper-white (`paper`) inside closed shapes, and the one vermilion spot. No gradients, no gray shading or tints, no texture, no outlines-around-fills.
- **At most one vermilion spot per scene.** It is the paper's single spot ink: the paperboy's cap, the wrap band on a rolled paper, the press lever's knob. The press pass spends its spot on the live invite code (§11), so the drawing itself has none.
- **Proportions, faces and poses are the artist's.** The test is that each one reads at the size it's rendered.
- Every asset sits directly on `paperWarm`/`paper` — never in a colored container, never with a drop shadow.

**Where doodles live (and don't).** Chrome only; **editions stay editorial** (decided 2026-07-17):
- **Splash/loading:** the paperboy rides; wheels spin (§10). Long waits (compile, publish) get the printing press running. **Narrowed 2026-08-22:** the rider now covers cold boot and invite arrival only — ordinary in-app navigation gets a skeleton instead (§9/§10). **Narrowed again 2026-10-03:** invite arrival moved to a skeleton too, so the rider is cold boot and auto-join.
- **Empty states:** scene + Lora Bold headline + Jost body, warm and never apologetic. (Empty editions list: paperboy waiting at a mailbox. No groups: dog holding a rolled paper, "Start your group's paper.")
- **Onboarding, invite, welcome:** the press pass carries the invite (§11; the ticket does until the pass is drawn). The dog catching the paper on the welcome screen was promised here but never built. It is round-2 work (see "The commissioned redraw" below).
- **Profile/settings flourishes and hidden corners:** small easter-egg doodles in quiet corners — the dog asleep under the final hairline of the editions list, a mug by the settings footer. Delight, zero function.
- **The edition front page and story reader get none of this.** Members' photos never share a page with cartoons. The single sanctioned mark: a tiny inked ornament (rolled-paper glyph) in the masthead/colophon where v1 used ◆.

**Pipeline.** `react-native-svg` components, one file per asset, strokes/fills bound to tokens. Motion (wheel spin, press cycle, dog leap) is Reanimated transforms on SVG groups — no Lottie dependency. (Decided 2026-07-17: the full set, characters included, shipped as in-house drafts, with commissioning left as a later, optional upgrade. That is now superseded, below.)

**The commissioned redraw** (decided 2026-09-25 and 2026-10-03). An outside artist is redrawing the set. The App Store release waits for it; TestFlight doesn't.
- *Round 1:* the 8 existing drawings, the press pass (replacing the ticket, §11), the app icon and the splash (§12).
- *Round 2, after Group Zero:* new moments, chosen from what testers show. Those are the dog catching the paper on the welcome screen, art for the sign-in screen, and art for error states.
- *Deliverable:* vector SVG plus source files, with the animated parts as named groups placed on the full artboard. The full file spec, the export contracts and the rendered sizes are in `ILLUSTRATION_REWORK.md`, which folds into this section when the art lands.
- *Integration is agent work:* each SVG goes into its existing component file and keeps that file's export contract, so call sites don't change. The animation geometry is re-measured in the same commit. The SVGs reach installed builds by OTA update; the icon and splash need a new build.
- The owner negotiates rights, fee and dates; they aren't recorded here.

## 5. Photography

Flat editorial. **The polaroid (tape, tilt, white frame) is fully retired** — with doodles carrying warmth, photos get to be dignified.

- Square corners, no rotation, no frames. A `hairline` edge on photos that touch `paperWarm` (newsprint photos have edges).
- Sizes: full-measure or column-width per layout — orientation buckets from v1 (`use-image-orientation`: 4:3 / 4:5 / 1:1, portrait holds a text-wrapped column) survive unchanged; only the skin changes.
- Captions/credits: `caption` Jost in `inkSoft` below the photo, left-aligned, NYT-style ("Photo by Ruth").
- **Photos set into a post** (decided 2026-10-03, `design/MULTI_PHOTO_POSTS.md`): a post can set up to four photos into its writing, and the story reader shows them in place, in reading order, each in its own orientation bucket (`story-blocks`). The credit runs **once per post, under its first photo** — every photo in a post is its author's, so a line under each would be noise. A photo set into text gets a 32px gap above and below (a little more than a paragraph break); consecutive photos close to a 16px gutter so a run reads as one set. Anywhere a post is shown as one picture — the front-page slots, Home's hero, the Editions-list thumbnail — it's the post's first photo; the rest wait in the reader. Screens load each photo's ~1280px display copy, never the 2600px print master, and a photo that carries its size reserves its exact plate from the first frame (older photos are measured as they load).
- Avatars stay round (bylines, member stacks) — the one curved photo shape, and it reads as a byline convention, not a card.

## 6. Layout & density

**NYT structure at comfortable scale.** The idiom is the newspaper section front: one content column, edge-to-edge, structure drawn with rules — **no cards, no pills, no floating containers** for content. Elevation exists only for true overlays (sheets, modals).

- **Grouped-list section fronts** (decided 2026-07-17, set by the Editions list): a `rule`-weight ink rule, then the group's name as a Lora Bold `title` with its square hairline-edged cover thumb — never a small-caps kicker (uppercasing long Group names hurts warmth), never placeholder art when there's no cover.
- **Lists (editions, groups, drafts):** hairline-separated rows. Headline in `rowTitle` left, square thumbnail (56–64px, hairline edge) right, `meta` line below the headline (`FEB 9 · 6 STORIES · 4 WRITERS`, `2 MIN READ`). Row vertical padding 16–20px; whole row is the target (≥56px); no chevrons.
- **Scale floor (the grandparent clause):** base sizes one notch above NYT's — 19px row headlines, 16px UI body, ≥56px targets. Density comes from removing chrome, not shrinking type.
- **Section tabs:** where a screen needs horizontal sections (e.g. Groups filter), the NYT device: Jost labels in a row, active = ink + 2px ink underline, inactive = `inkSoft`. No segmented-control capsules.
- **Screen headers:** quiet — screen title or masthead, no bottom border, no shadow. Content rules do the separating.
- **Spacing rhythm:** 4px base grid; section gaps 32–40; the page should feel *set*, not padded. Hairlines close ranks — a rule always has content within 16–20px on both sides.

## 7. Navigation

5-slot bottom bar, structure unchanged from v1, re-inked (HeyTea's bar validated the layout):

- `paper` background, `hairline` top rule, no shadow.
- Center slot: **ink-black raised circle** (~64px, overlapping ~24px above the bar) with a white `+`. It is the only black-filled object on most screens — THE button. Vermilion stays out of the bar entirely.
- Tabs: Home, Editions, +, Groups, Profile. Active = `ink` icon + SemiBold label; inactive = `inkSoft`. Icons: simple outline set, consistent stroke weight with the illustration world.

## 8. Editorial conventions & voice

**NYT dressing, warm words.** The metadata dress code is adopted wholesale; the language inside it stays the kitchen-table register (CLAUDE.md's tone rule stands).

- **Kickers:** small-caps vermilion above headlines — `THIS WEEK`, `FROM YOUR PEOPLE`, `YOU'RE INVITED`, `NEW EDITION`. Warm words in newspaper dress; never `BREAKING`, never urgency.
- **Metadata:** `meta` small caps in `inkSoft` — `2 MIN READ` on stories, `EDITION NO. 12 · 6 STORIES · 4 WRITERS` folios, `SUNDAY AT 9 AM` datelines.
- **Decks:** Lora italic `deck` under headlines — one warm sentence, not a summary.
- **Greeting:** Home opens `Good morning, Ruth` (Lora, time-aware) over a `deck`-style line — NYT's "You" hub warmth, no engagement mechanics.
- **Home is a front page** (decided 2026-07-18, "make it pop" pass): the masthead prints today's date as a `meta` folio over the greeting, and the hero block (`home-hero`) treats the latest edition as a miniature section front where the **lead story leads** — its photo is the hero image (fresh weekly; the static group cover went invisible), its headline is the headline, and the group name demotes to a folio line (`GROUP · WEEK OF · N STORIES`). Fallback chain: lead photo → group cover → type-only front. Landscape keeps the 4:3 plate; portrait/square crops to 1:1 so the hero never becomes a poster. Pre-first-edition, the slot shows a coming-soon front (`YOUR FIRST EDITION` + the mailbox scene — sanctioned illustration: no member photos exist yet). The dateline strip gains a decorative face row of this week's writers (avatar-stack idiom; the names sentence still carries the meaning and still never names who hasn't written) and the paperboy riding its top rule — Home's one doodle.
- **Rotating editorial copy** (decided 2026-07-18): Home's greeting deck and the write block's subline rotate daily through small curated sets (`Strings.home`, day-seeded via `dailyPick` — deterministic per calendar day, never random per render). This is the paper's own voice staying freshly typeset; it is **not** a writing-prompts feature (still out of scope): the CTA text never changes, only the warmth around it.
- **Audience vocabulary** (added 2026-09-16): copy must not assume the Group is a
  family. Default to **"your people"**; use **"family and friends"** when you need
  to be explicit; use **"family"** only when the sentence is literally about one;
  never **"loved ones"**. CLAUDE.md → Key Terminology is the binding version.
  Examples that pass: *"Invite your people"*, *"Everything your people write this
  week becomes your first edition."* The Group-name placeholder rotates a friend
  example and a family example by day (`Strings.groupCreate.nameExamples`) so
  neither audience reads as the afterthought.
- **No gamification** — v1's rule survives verbatim: no streaks, badges, counters, confetti. The ritual devices (dateline strip, NEW pill, stamps) express the weekly rhythm; presence is celebrated, absence is invisible.

## 9. Components

- **Buttons:** Primary = ink fill, `paper` Jost SemiBold label, full-round pill, ≥52px tall. Secondary = `hairline`-outlined pill, ink label (HeyTea's `Get`). Tertiary (the ghost button) = ink text, Jost Medium, with a thin underline: a hairline ink rule set a little below the letters, the way a typeset underline clears the descenders — not a web-blue link and never vermilion; the underline, not a colour, says it's tappable (decided 2026-11-08, replacing bare SemiBold text, which didn't read as tappable). When the label wraps at large text sizes the underline follows each line instead, so it never turns into a rule under a block. Where a line pairs a lead-in with its action ("Already have an account? **Sign in**"), the lead-in is plain `ui` in `inkSoft`, regular weight, and only the action is the button (`components/lead-in-action.tsx`); never set both halves as one button. The padded box is the ≥48px target; pressed = ~0.7 opacity, like any bare text control. Destructive = the secondary shape with the label in `error` — danger reads in words, not a slab (decided 2026-07-17). Vermilion never fills a button. Pressed = 92% opacity on filled and outlined buttons, no motion.
- **Forms:** fields as ruled lines on the page (hairline underline, Jost 16) rather than boxed inputs where possible; boxed only in sheets/modals on `paper`.
  - *Short multi-line fields close the keyboard* (owner, 2026-11-03): a Group description or a bio wraps onto several lines but takes no line breaks — its return key reads **Done** and closes the keyboard (`returnKeyType="done"`, `submitBehavior="blurAndSubmit"`), and dragging a form closes it too (`keyboardDismissMode="on-drag"`). Return means a new line only where line breaks are part of the writing: a story, a report's note.
- **Chips/tags:** outlined hairline pills, Jost `meta`, ink text. No filled chips.
- **Switches** (added 2026-11-01, for "Your delivery"; decided by the owner 2026-10-30): an on/off setting is one row, `switch-row`. The control is the platform's own switch, so it moves the way people expect, with the track in `ink` when on and `hairline` when off and a `paper` thumb. It is never vermilion: a setting isn't a live moment, and the budget can't carry two of them on a screen. It is never the platform green either, because there is no success color (§2). The label is `ui`, with one helper sentence under it in `ui` `inkSoft`, so quiet by color and never below 16px.
  - *The whole row is the target* (≥56px). The switch itself takes no touches and is hidden from screen readers, which hear the row as one switch with its state and the helper as the hint. `select()` fires on each change (§10).
  - *No confirm dialog.* Flipping it back is the undo. The change shows at once and saves behind it. If the save fails, the switch flips back, and an error banner appears inside that section, where the tap was rather than at the top of the page, and is announced. Taps are ignored while a change saves, without dimming the switch, because a save is a blink and a grey flash would read as broken.
  - *No nudges.* The copy says what "on" does and nothing about what you'd miss. "Your delivery" ends with a footnote that the edition is in the app whatever you choose, so turning something off never reads as dropping out. When the notification switch is on but the phone blocks the app's notifications, one `inkSoft` line says so, with a tertiary "Open Settings".
- **Status/banners:** text-first on a hairline-ruled band: `kicker` + one Jost line. Info = ink kicker; warning = vermilion kicker; error = `error` kicker. No tinted background slabs. **There is no success color** (v1 green retired, decided 2026-07-17): success banners use the info voice — the warm words carry it — and true celebration moments belong to the stamp system (§11).
- **Sheets/modals:** `paper`, top-rounded 20, grab handle, hairline header rule. The compose sheet keeps its sanctioned spring (§10).
- **Back button** (added 2026-10-03): one component, `back-button`, on every screen that has one. A 48×48 square (the touch floor) with no margins, an ink chevron at 24, drawn as an SVG of Ionicons' `chevron-back` rather than set from the icon font, nudged 1px toward its point so it reads as centered. Pressed = ~0.7 opacity: the 92% dip is for filled buttons and is invisible on a bare glyph. Why it exists: on iOS 26 the header draws a Liquid Glass circle around any custom back view, centered on that view's frame, and six hand-rolled buttons with their own margins, sizes, and stretched text boxes each sat off-center in that circle. A font glyph also lands wherever the platform's line metrics put it, which a path doesn't. Screens say where back goes only when it isn't obvious ("Back to the front page").
  - *Back never dead-ends* (decided 2026-10-24). A link can open a screen with nothing beneath it: an invite's auto-join replaces the sign-in screens with the Group, and an edition email's link can open the app cold on the edition. There a plain `router.back()` does nothing. So back goes where it would have led instead — the tab the screen belongs to (Groups, Editions), or a story's front page — through one helper, `goBackOr` (`lib/navigation.ts`). Those screens also show the button while they load and when they fail, so a slow or failed load from a link still has a way out.
- **Empty states:** doodle scene (§4) + Lora Bold headline + Jost body + one primary action.
- **The composer** (designed 2026-07-18 against are.na and Substack Notes; built 2026-10-03 together with multi-photo posts): the full-screen "page on the desk" stays — the white sheet with headline rule and serif writing IS the product's writing metaphor; a sheet composer (are.na) and a full-bleed feed composer (Substack) were both considered and rejected as off-voice. Law for this screen:
  - **One writing area, like Substack or Google Docs** (owner, 2026-10-03): an optional headline, then one flow of plain text with up to four photos (`MAX_POST_PHOTOS`) set into it. No caption or text box belongs to a photo; no bold or italic. Built as native blocks — borderless multiline fields in the writing serif (Lora 18/30) with the photos between them, drawn without seams so the sheet reads as one page. There is always a place to type above, between and below photos (`lib/composer-blocks.ts` holds the rules). Rejected: a WebView rich-text editor — a native dependency before the 2026-10-04 build, plus hand-bridged fonts and Dynamic Type.
  - **Photos run on the page exactly as they'll print** — flat §5 (square, hairline edge), full measure, cropped to the reader's orientation buckets. **"Add a photo" inserts at the cursor:** the text splits there, the photo(s) go in (multi-select, in the order picked), and the cursor moves to the start of the text below the last one; with nothing focused they go at the end. Once there's a photo, "1/4" sits beside the button (spoken "1 of 4 used"); at 4/4 it dims, and a tap says "Up to 4 photos in a story" in the status line for a few seconds (and to VoiceOver).
  - **Removing a photo is always explicit.** Tapping a photo selects it (an ink ring) and puts a "Remove photo" control on it (≥48px; also a screen-reader action — no gesture-only path, §13). Backspace at the very start of the text under a photo first *selects* the photo, announced; a fresh second press removes it — a held key's auto-repeat never does. The text on either side then joins with a paragraph break (what the photo stood for), cursor at the join.
  - **Photos upload as they go in** — shown at once from the phone, quietly lighter until saved — as soon as the draft exists; the first autosave creates it and still needs words (a story is writing first). A failed upload says so under the photo with *Try again* / *Remove photo*. A save only ever references photos whose upload finished.
  - **Tools at the thumbs, Done at the top** (owner, 2026-11-08; built 2026-11-30). A pinned bar (`composer/compose-action-bar`: `paper`, hairline top rule) carries tools only: on the left an icon-only photo button and an icon-only calendar, each a ≥48pt target with a spoken label ("Add a photo", "Insert today's date"); on the right the save status, soft grey (`inkSoft` `meta`), no box. This reverses the 2026-10-03 rule that the photo button is never icon-only (Substack's icon toolbar was then thought too opaque): two well-known glyphs with spoken labels read fine, and the bar stops competing with the page. The finishing action moved to the header (below).
    - *Today's date* inserts the date in the phone's own format and language (`Wednesday, Nov 11`; a UK phone gets `Wednesday 11 Nov`) on a line of its own: a line break first if the cursor is mid-line, and the cursor on the line below. With nothing focused it goes at the end of the writing.
    - *The keyboard and the tab bar* (decided 2026-10-03): while the keyboard is up the bar rides directly on it, and the keyboard covers the tab bar and its raised "+" — the bar never stacks on the tab bar. With the keyboard down the bar rests on the tab bar and keeps the "+"'s 24px lift clear at its foot. The screen measures its own place in the window (`hooks/use-keyboard-inset`) instead of guessing a header offset, and scrolls to keep the cursor clear of the bar.
    - *Save status never leaves the screen* (decided 2026-10-03): the bar is pinned in both keyboard states and never hides on scroll, so its status line is the screen's only save status. It ranks a failed save, a photo that didn't upload, the photo-limit note, photos waiting for words, uploads, "Saving…", then "Saved". It never adds "· in Sunday's edition": the masthead already says when the story runs.
    - *Its labels stop growing at 1.6× Dynamic Type* (decided 2026-10-03): it's chrome pinned over the writing, and uncapped at the largest sizes it would cover the page it serves — the reason the system's own bars don't scale freely. The writing itself scales without limit.
  - **One finishing action: a small "Done" at the top right, like Notes** (owner, 2026-11-08; replaced "File my story" / "Update my story" and any Save button). Ink `uiStrong` in the header, never vermilion (it's a control, not a live moment), ≥48pt, capped at 1.6× like the bar. Done saves at once, drops the keyboard, and the status line shows the save, and it files the story (`posts.filed_at`, which a later edit clears; Home's bylines and the reminder count filed stories). Autosave (1.2s) stays the silent safety net, and an autosaved draft still runs at the deadline: the masthead's "Your story will run in {day}'s edition." is the composer's one line saying so (LOOP_SPEC §2 asked for it "near the save status"; UI_PASS keeps the bar to tools and the status, so the masthead carries it). On a blank page Done just closes the keyboard; with a headline or photos but no words it says "Write a few words before filing your story." Done never waits on photo uploads — they've been going since each photo went in, and join the post as they land. No auto-navigation afterward.
    - *The FILED stamp lands on the first Done of each week only*, pressed onto the page just above the bar (in view however far you've scrolled) with `confirm()`; later Dones are silent, just "Saving…" → "Saved". Under Reduce Motion the stamp holds still (§11) and the haptic still fires — Reduce Motion mutes movement, not meaning.
  - **The headline stays but never blocks writing:** placeholder "Add a headline", and the cursor lands in the writing on a fresh page (tapping blank paper puts it at the end of the writing). An existing story opens with no keyboard.
  - **Deleting is demoted** to a quiet `error`-colored text line below the page ("Remove this week's post"), only once a post exists; removing it removes its photos' files too.
- **Skeletons** (added 2026-08-22): the affordance for ordinary in-app waits — see §10 for which wait gets which. Placeholder type is drawn as `hairline` bars at `borderRadius.sm`, sized from the real variant (`fontSize × 0.62`) inside a box of its real `lineHeight` and scaled by `PixelRatio.getFontScale()`, so content lands with **no layout shift**. Photos and covers become hairline-edged blocks (the fill `AppImage` already shows for an unloaded photo); avatars become circles; role chips keep their outline and stay unfilled (§9's no-filled-chips rule holds even in a placeholder). **Structure is drawn for real** — rules, gaps, and section bands don't depend on the fetch, so they render at full strength and only the data-shaped slots breathe. Primitives live in `components/skeleton.tsx`; per-screen compositions in `components/skeletons/`, each mirroring one screen's real geometry. Never a card, never a tinted slab, never vermilion.
  - *Not to be confused with greeked lines* (§14): those are 7px `full`-radius pills, static, dissolving down a column, and they mean "the story continues" inside real content. Skeleton bars are taller, squared, and breathing. The two never appear on screen at the same time.
- **Moderation affordances** (added 2026-08-05, for App Review Guideline 1.2): these are rare, sober actions and must never compete with the page's real work, so all of them are **quiet text, not buttons** — quiet by *color and placement*, never by shrinking below the reading floor.
  - *Report this story* sits at the foot of every story in the reader, under a hairline rule: `ui` (Jost 16) in `inkSoft`, centered, 48px target. Hidden on your own post. It spends no accent — reporting is not a live moment, so vermilion stays out of it (§2).
    - *It sends from inside the app* (owner, 2026-10-30): the link opens a report sheet (`report-story-sheet` on `form-sheet`) — an optional note ("What's wrong? (optional)"), *Send report*, *Cancel* — and the report goes to support through the `report-story` function. Replaced a confirm-then-`mailto:`, which on a phone with no Mail account (a review device) landed on Mail's setup screen. Sending shows the button's busy state; success says "Thanks. We read every report within 24 hours." with *Done*; failure keeps the note, offers *Try again*, and "Email us instead" opens the old drafted email with the note in it. Closing keeps the note until a report goes.
    - *The form sheet* (decided 2026-10-30): a §9 sheet without the grab handle, because it doesn't drag — a swipe shouldn't be able to throw away what someone is writing; it fades in with its scrim like the time picker. Its actions are pinned to its foot and ride the keyboard, so the finishing button is never under it, and their labels stop growing at 1.6× for the composer bar's reason; the form above scrolls and scales freely.
  - *The story's foot* (decided 2026-11-01): one hairline rule, then one centered line per thing this reader may do about the story, stacked (`story-foot-actions`, each line a `story-foot-link`): Report, Block, Take down, in that order. A new action is one more line in the same voice, not a new layout. With nothing to offer — your own story, in a Group you don't run — there is no rule either.
  - *Take down this story* (added 2026-11-01): moderator-only, on any story in their Group, their own and past editions' included, under Report. The same quiet `ui` line, in `error` because it destroys something — Remove's destructive voice, never vermilion. Its confirmation is a system alert that says what can't be undone: "Take down this story?" / "It comes out of the edition for everyone in {group}, and its photos are deleted. Emails that already went out can't be unsent, though the story's photos will stop showing in them. This can't be undone." — *Take it down* (destructive) / *Keep it*. While it runs, the line's own spinner stands in for its label. Once it's done the reader closes onto the front page, which no longer has the story — the overlay closes at once rather than shrinking back into a section that's gone — and a screen reader hears "The story was taken down." A failure keeps the reader open with an error band under the line ("We couldn't take this story down just now. Please try again."). An edition whose last story is taken down stays, and reads as the empty-edition page.
  - *Block {first}* (added 2026-11-01; one-way, decided by the owner 2026-10-30): on anyone else's story, between Report and Take down. The same quiet `ui` line in `inkSoft`, not `error` — it hides that person's stories from you and Unblock brings them back, so nothing is destroyed. Hint: "Hides their stories from you". Its confirmation is a system alert that says all of what it does, including that the other person isn't told: "Block {first}?" / "You won't see {first}'s stories in the app anymore, even in past editions, and they'll be left out of your edition emails from now on. {first} won't be told. You can unblock them from the Group's page." — *Block* (the default style, for the same reason as the line's color) / *Cancel*. While it saves, the line's spinner stands in for its label. Then the reader closes onto the front page with every story of theirs gone, not only the one you were reading, and a screen reader hears "You've blocked {first}. Their stories are hidden from you." A failure keeps the reader open with an error band under the line ("We couldn't do that just now. Please try again."). A block is between two people, not a Group: it hides their stories in every Group you share.
    - *One-way*: they still see your stories, nothing in the app or its API tells them, and nothing changes for anyone else. An edition where they wrote everything reads as the empty-edition page for you, and you get no email for it.
  - *Blocked and Unblock* (added 2026-11-01): on the Group page, the row of anyone you've blocked carries a "Blocked" chip (the quiet outlined chip, like Contributor) and an "Unblock" action at its right edge, in ink like "Let back in", because it undoes something. Only you see them. "Unblock {first}?" / "{first}'s stories will show up for you again, past editions included." — *Unblock* / *Cancel*. A moderator's Remove sits under it on the same row. Block is offered only at the foot of a story, never on the roster: you block someone over something they wrote.
  - *Remove* sits at the right edge of a member's row on the group screen, moderator-only and never on your own row: `caption` in `error`, matching the destructive voice above. Confirmation names what else goes (the member's unpublished writing) so removal is never a surprise. Since 2026-10-30 removal is also a ban — the invite code won't let them back in — and the confirmation says so, then says how to undo it ("You can let them back in later from this page").
  - *Let back in* (added 2026-10-30): moderators see a "Removed · {n}" section under Members, absent while nobody has been removed, with one row per removed person in the member row's shape (`member-row`, shared). The action is the same quiet text, in ink rather than `error`, because it undoes a removal and doesn't destroy anything. Its confirmation says it only lifts the ban: "They won't be added back on their own." A removed person who tries the code is told plainly, in the join screen's field-error voice, that they were removed and to talk to the person who runs the Group. The screen never shows them an invitation whose Join would only refuse them.
  - *The Terms agreement* (added 2026-10-30) lives on sign-up's email step, with no screen of its own, so onboarding stays at three screens. Apple wants an affirmative act, and a passive "by signing up you agree" line has been rejected, so the primary button carries the agreement: **"Agree and email me a code"**. It sits under a note in `ui` `inkSoft` ("By tapping Agree, you accept our Terms of Service. The short version: …") and a tertiary "Read the Terms of Service" link (48px) that opens the in-app browser over the still-filled form. The note, link and button are read in that order. The return key only closes the keyboard there, so tapping Agree is the only way to create an account (`components/terms-agreement.tsx`). Profile carries "Help & support" on its own line above Privacy · Terms, so contact details are inside the app.

## 10. Motion & interaction feel

**Two registers, strictly separated** (decided 2026-07-17):

1. **UI motion is editorial.** v1's system survives verbatim: durations `quick` 160 / `settle` 220 / `enlarge` 260 / `exit` 200, ease-out cubic, no bounces or physics — "a broadsheet being handled." The enlarge-to-read transition and the reader's page turn survive as-is. Sanctioned exception: the compose sheet's gentle spring. Reduce Motion always respected.
2. **Playfulness is licensed only inside illustrations.** The paperboy's wheels spin while loading; the press cycles during compile waits; the dog leaps once on the welcome screen. Illustration motion is ambient — it never delays, blocks, or decorates a functional interaction, and it parks (static pose) under Reduce Motion.

**Which affordance covers which wait** (decided 2026-08-22). Loading used to have one answer — the full-screen illustrated loader — which meant routine navigation blanked the screen and, on the tabs, re-blanked it on every visit. Now:

| Wait | Affordance |
| --- | --- |
| Cold boot (fonts + auth), auto-join | the paperboy rides — no layout to preview, and it continues the splash (§12) |
| Compile + deliver an edition (publish now) | the printing press runs — the one multi-second job |
| Navigating to a screen whose layout we know — including an invite deep link's arrival and the compose sheet's first open | a **skeleton** of that screen (§9) |
| Revalidating with content already on screen | **nothing** — never flash over what someone is reading |
| A button-scoped action | the button's own spinner |

**Moved 2026-10-03** (owner decision): invite deep-link arrival left the rider for a skeleton of the invitation page (`skeletons/invite-skeleton`), since the invitation's layout is known and the row above says a known layout gets a skeleton. The compose sheet's first open, which had a bare system spinner, now shows skeleton Group rows. The rider keeps cold boot and auto-join, where there is still no page to preview.

**Trimmed 2026-10-24:** the invite skeleton now draws only the kicker band and the masthead. Below the masthead every slot depends on the Group (a cover is a 16:9 plate but no cover is a thin ornament row; a description runs from none to four lines), so no one placeholder fits every Group. The first version guessed a cover, and a Group without one rose about 180pt when its page landed. The rule: a skeleton draws only what lands where it was drawn, and the rest arrives below it. Two other ways were weighed. Guessing "no cover" instead moves every Group that has one down by the same distance. Always reserving the cover's 16:9 space removes the shift but puts a placeholder where there is no photo, which §6 ("never placeholder art when there's no cover") and §8's type-only fallback rule out. The invitation fades in over the skeleton without the rise it uses after code entry, so the band and masthead stay put too.

The skeleton's breath is a **third motion register**, licensed here and nowhere else: a slow opacity pulse (~1100ms, trough 0.6) on placeholder fills only. It is ambient like illustration motion — it never blocks or delays, and it parks static under Reduce Motion — but it is allowed outside an illustration because it *is* the loading affordance rather than decoration on one. Nothing else in the UI may pulse or breathe.

**Haptics:** v1 system survives verbatim — `tap()` / `select()` / `confirm()`, sparse on purpose, secondary buttons silent.

## 11. Artifacts — the paper's own objects

Physical-print objects rendered as monoline drawings, each with a strict scope. (This section was called "the HeyTea devices" until 2026-10-03; renamed with §1's move away from HeyTea.)

- **The press pass** (decided 2026-10-03). It replaces the ticket below once the artist's drawing lands. The invite becomes a drawn newspaper staff card: the Group's name is its masthead, and the invite code is the credential number. The framing is *you're joining the staff*: everyone in a Group writes, so an invitation is a press credential, not an admission ticket. The masthead and the code are both **live text**, because both are different for every Group and §3 keeps changing text out of drawn art. The name is set as a masthead in Lora Bold. The code is Jost Bold, tracked, in vermilion, which is the pass's one accent, so the drawing carries no vermilion. The artist leaves a defined rectangle for each; the spec is in `ILLUSTRATION_REWORK.md`. The pass goes on the sender's invite card (`invite-card`) and is still the whole tap-to-copy target there. The QR variant keeps its true-`paper` quiet zone.
- **The ticket** (`invite-ticket`; in the app until the press pass lands): invite codes render as a hand-drawn perforated ticket — wobbly outline, dashed tear line, the dog on the stub. **The code is live text** (Jost Bold, tracked, vermilion — the ticket's one accent), not the baked hand-lettering originally sketched here: codes are per-Group dynamic, so hand-lettering can't carry them (decided 2026-07-17; §3's rule stands — hand-lettering remains for static words baked into art only). Used for the sender's invite card. Replaces the plain code chip. The QR variant keeps a true-`paper` quiet zone (nothing may texture the code).
- **The stamp system** (`ink-stamp`): one recipe, a family of faces — `FILED` (compose save, −4°), `JOINED · {date}` (welcome, +3°), `DELIVERED` (edition email/push moments). Vermilion ink, small caps, slight tilt, 350ms press-in + `confirm()` haptic, screen-reader announced. The sanctioned use of vermilion-as-celebration; never two stamps on one screen.
- **The hand-drawn border** — ~~`sketch-border`~~, **deleted 2026-09-10**. A wobbly hand-drawn rectangle, one SVG component: it framed *special announcements only* — a new edition banner, a birthday-adjacent moment; never regular list content, never twice on a screen. It shipped in the 2026-07-17 illustration phase but was never imported by any screen, and `ILLUSTRATION_REWORK.md` ("Adjacent gaps") called for either wiring it or deleting it rather than leaving it undecided. Deleted in the 2026-09-10 audit. **The rule above still stands** — recreate the component from this paragraph if an announcement moment ever earns it; recover the original with `git show 5c44dd9:components/illustrations/sketch-border.tsx`.
- **Hidden corner doodles:** tiny, functionless, tucked into quiet corners (list ends, settings footer, error screens). The rule: below the fold of function, small (≤48px), and never animated.

## 12. Brand & identity

- **Wordmark:** "Catch Up Column" set as a masthead in Lora Bold, ink on paper. No container, no yellow, no outline.
- **Mark:** the paperboy-on-bike monoline doodle — the app's anchor character (§4).
- **Splash:** NYT-style — masthead wordmark with the paperboy riding beneath; his wheels are the loading spinner. **The dateline renders live in the loading screen** (the splash's animated twin — still the cold-boot screen after the 2026-08-22 narrowing, so the pairing holds), not in the splash PNG — a baked image can't know today's date (decided 2026-07-17). The splash/icon PNGs are generated from the same rider geometry as `paperboy-mark.tsx` — keep them in lockstep when the mark changes.
- **App icon:** paperboy mark, ink on `paperWarm`, vermilion cap — the icon's single accent.
- The v1 brandmark (cardboard box + paper bag + peach/yellow discs) and the yellow logotype **retired**; `assets/brand/` was removed with the splash/icon regeneration (2026-07-17).

## 13. Accessibility

- Body ≥16px; reading body 17/26; `meta`/`caption`/`kicker` are the only smaller styles and never carry sentences.
- All body/UI text is `ink` or `inkSoft` on `paper`/`paperWarm` — AA everywhere. Vermilion text only in bold small-caps ≥12px kicker/stamp roles, never body.
- Targets ≥44pt (rows ≥56px); whole rows tappable; no gesture-only paths (explicit buttons survive from v1).
- Illustration is always decorative: hidden from screen readers, meaning carried by adjacent real text. Illustration motion parks under Reduce Motion.
- Dynamic Type scales freely. Two exceptions: the cover-excerpt cap (inherited from v1), and the composer's pinned action bar, whose labels stop at 1.6× so the bar can't cover the page (§9).

## 14. Migration map (v1 → v2)

Screen-by-screen mapping is in progress; this table is the contract for it.

**Landed (2026-07-17): every screen.** Tokens/fonts/ThemedText, tab bar, buttons, Editions list, the full edition surface (masthead in `display` title case, vermilion lead kicker as the cover's single accent, credited flat photos via `editorial-photo`, ink lettrine and nav, rolled-paper colophon glyph), Home (time-aware greeting replaces the v1 brandmark; section-front latest-edition block; vermilion NEW pill + dateline accent), Groups + rows, compose (ruled §9 forms, vermilion caret, stamp system), profile, auth shell (wordmark masthead, no card box), group detail (outlined role chips), invite hero (flat cover, vermilion YOU'RE INVITED), join/welcome. The stamp system (§11) is one `ink-stamp` component (FILED −4° moment / JOINED +3° record). **Deleted:** all v1 color tokens (orange/peach/yellow/washes/green/borderSoft), `serifBlack`, `polaroid-photo`, `paper-grain`, `filed-stamp`/`joined-stamp`, Roboto Slab.

**Landed (illustration phase, 2026-07-17):** the monoline SVG set under `components/illustrations/` — the paperboy mark (rider), mailbox and dog-with-paper empty-state scenes (wired via `EmptyState`'s `scene` prop; error states keep the quiet icon), the press scene, the §11 ticket (live-text code) in the invite card, the sketch-border (since deleted — see §11), and the sleeping-dog/mug corner doodles (editions-list end, profile footer). The loader is monoline with two variants: `ride` (wheels spin; default) and `press` (flywheel + sheets; wired to publish-now — the one true compile wait). Splash + app icon regenerated from the rider (assets/brand/ removed); `Colors.illustrationInk` (#000) added for illustration strokes.

**Landed (Home front-page pass, 2026-07-18):** the §8 "Home is a front page" set — `home-hero` (story-led hero + first-edition variant), masthead date folio, rotating `Strings.home` copy via `dailyPick`, face row + rule-riding paperboy on the dateline strip, `WeeklyByline` extended with avatars.

**Landed (edition-email pass, 2026-07-21):** the weekly edition email (`supabase/functions/_shared/edition-email.ts`) reskinned to v2 — ink `#1A1A1A` on `paperWarm`, hairline rules, Lora + Jost webfonts (Roboto Slab retired), title-case Lora masthead under a single vermilion `NEW EDITION` kicker, flat §5 photos with a "Photo by {name}" credit (the taped-polaroid stand-in + peach wash + warm shadow retired), and an ink-fill pill CTA (vermilion left to the kicker and the two links, never the button). Alpha tokens are pre-composited to opaque hex since email needs solids. Preview via the fixtures harness (edge-functions skill).

**Landed (loading pass, 2026-08-22):** skeleton placeholders (§9) replace the illustrated loader on the five in-app waits whose layout is knowable — Editions, Groups, the edition front page, the story reader, and group detail — and fill three screens that previously showed *nothing* while loading (Home's hero slot, the profile byline hero, the composer's page). `PrintingPressLoading` goes from 9 call sites to 4: cold boot and auto-join (`app/_layout.tsx`), invite deep-link arrival (`app/group/join.tsx`), and publish-now, which keeps the `press` variant. New: `components/skeleton.tsx` + `components/skeletons/`, `SkeletonConfig` in `constants/loading.ts`, `Strings.loading.*` a11y lines.

Two behaviours changed alongside the visuals, because the swap is worthless without them: (1) the tab screens re-entered their loading state inside `useFocusEffect`, so the loader fired on **every** visit to Editions or Groups — the flag is now monotonic per account, and focus refetches revalidate silently behind the content; (2) the edition front page ran three sequential round trips before first paint, and the last two now go together (`Promise.all`), shortening the app's longest wait.

**Landed (back button + loaders, 2026-10-03):** the shared `back-button` (§9) replaces six hand-rolled ones. Invite deep-link arrival and the compose sheet's first open get skeletons (§10), which leaves `PrintingPressLoading` with three call sites: cold boot and auto-join (`app/_layout.tsx`, the rider) and publish-now (`app/group/[id].tsx`, the press).

**Still pending:** redefining `caption` to the 12px spec once the last v1 caption usages migrate.

**Survives unchanged (logic and largely skin):** edition slot rules (`lib/edition-layout.ts`), thin-edition composition, orientation buckets, publish math + dateline strip concept, seen-tracking/NEW moment, haptics, motion tokens, enlarge/page-turn transitions, join-flow architecture (pending invite, two-mode screen, anonymous preview), no-gamification principle, warm copy in `Strings`.

**Reskinned (same bones, new dress):** every screen — colors → §2, type → §3 (Superclarendon/Futura → Lora/Jost), list rows → §6, buttons → §9, tab bar → §7, edition masthead/kickers/folios keep their structure in the new tokens, invite hero keeps its "special edition" concept minus polaroid/tape, filed/joined stamps fold into the §11 system.

**Retired:** peach/yellow/orange (#FF7237) everywhere, polaroid/tape/tilt photo treatment, paper-grain texture, peach pill list rows, box-and-bag brandmark + yellow logotype, iOS Futura / Superclarendon platform fonts, greeked lines' 16%-black bars get re-derived from `hairline` (device survives, value re-tokened).

**New builds:** paperboy/dog/press SVG asset set + style spec (§4), `react-native-svg` install, spinning-wheel loader + press-wait animation, ticket / sketch-border components, Lora + Jost font loading, token rewrite in `constants/`.

**Doc debts during mapping:** update CLAUDE.md's design bullets, the `frontend-design` skill, and `constants/` in the same change that migrates the first screen — this file leads, those follow.
