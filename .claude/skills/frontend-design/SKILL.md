---
name: frontend-design
description: Use when making any UI, visual, or frontend change in the Catch Up Column app — new screens or components, restyling, typography, color, spacing, icons, animations, user-facing copy, or anything touching components/, constants/, or screen files in app/. Catches the session up on the design system and where it lives.
---

# Frontend design — Catch Up Column

You're working on the UI of a private group-newsletter app. **Audience (set 2026-09-14): post-grad friend groups first, families second, both first-class** — copy must not assume the Group is a family (CLAUDE.md → Audience vocabulary), and the accessibility floor holds for everyone, not just grandparents. The identity (v2, 2026-07-17): *"The New York Times' structure with HeyTea's charm"* — a near-monochrome, hairline-ruled editorial frame (ink on warm paper, Lora + Jost, one scarce vermilion accent), warmed exclusively by a hand-drawn monoline illustration world (the paperboy and his dog) that lives in app chrome only. Since 2026-10-03 a commissioned artist is redrawing that world in the newspaper's own terms; HeyTea is named only as what the drawings stay away from (BRAND §1/§4, `design/ILLUSTRATION_REWORK.md`). Warmth and accessibility beat polish and density every time.

**Migration state:** the v2 reskin has reached **every screen**, illustration phase included (BRAND §14 lists what landed). All v1 color tokens are deleted — there is no orange/peach/yellow/green anywhere. The monoline SVG set lives under `components/illustrations/` (one file per asset, `Colors.illustrationInk` strokes, `aria-hidden` wrapper Views); the splash/app-icon PNGs are generated from the same rider geometry as `paperboy-mark.tsx` — regenerate them together if the mark changes. The one remaining v2 loose end: redefining `caption` to the 12px spec once the last v1 caption usages migrate.

## Read first (sources of truth, in order)

1. **`design/BRAND.md`** — the design system: brand, palette, typography, component idioms, screen-level intent. *Decisions* live here. Read the section(s) relevant to the surface you're touching before changing it.
2. **`constants/`** — token *values* live in code, never in docs:
   - `colors.ts` — v2 palette (ink/vermilion/paper/hairline) — the v1 tokens are deleted. Never write a raw hex in a component.
   - `typography.ts` — Lora + Jost (identical on all platforms) and the v2 `scale` (exposed as ThemedText variants); legacy `sizes`/`lineHeights` linger where no scale token fits yet.
   - `layout.ts` — spacing, radii (read the Shape Consistency Lock comment), rule weights (`Layout.rule`), row/button heights, input metrics, shadows.
   - `icons.ts` — semantic icon registry. Add glyphs there, reference by key.
   - `strings.ts` — reusable, tone-sensitive user-facing copy (incl. `Strings.thisWeek`, the weekly-ritual voice; Home's rotating daily lines were removed 2026-11-08, and `dailyPick` now only rotates the Group-name placeholder).
   - `loading.ts` — printing-press loader knobs (`LoadingConfig`) and skeleton knobs (`SkeletonConfig`).
   - `motion.ts` — animation durations + easing, and the house motion style comment (BRAND §11).
3. **`lib/haptics.ts`** — the three haptic verbs (`tap`/`select`/`confirm`) and when each fires (BRAND §11).

**Conflict rule:** CLAUDE.md carries only a headline summary of the design system (synced 2026-07-17). If it ever disagrees with BRAND.md or `constants/`, those win — they're updated most often. Re-sync CLAUDE.md's summary when the drift is user-visible (fonts, palette, navigation).

## Hard rules

- All text renders through `ThemedText`; pick a v2 variant (`meta`, `kicker`, `ui`, `uiStrong`, `deck`, `read`, `rowTitle`, `title`, `headline`, `display`) before reaching for inline font styles. Legacy variants (`subheadline`, `body`, `serifBody`, `caption`, `label`) survive where no v2 token fits yet — shrink their use, don't grow it.
- Tokens only: no raw hex, no hardcoded radii (use `Layout.borderRadius` — `full`, not 999), no ad-hoc rules or shadows (`Layout.rule`, `Layout.shadow.*`; elevation only for true overlays — content never floats).
- **The vermilion budget (BRAND §2):** vermilion is for kickers, stamps, live/new moments, and links. It never fills a button, never tints a surface, never colors an icon set, never enters the tab bar; max ~2 appearances per screen. Vermilion *type* (kickers, NEW, links, codes) uses `Colors.vermilionText` for contrast; `vermilion` is for stamps and strokes. Body/UI text is `ink`/`inkSoft` only; placeholders are `inkPlaceholder`.
- Accessibility floors: 16px minimum body text, `Layout.touchTargetMin` (48px) tap targets and `Layout.rowMinHeight` (56px) rows.
- Surfaces: `paperWarm` app background everywhere; pure `paper` only for true overlays (sheets, modals) and the tab bar. No cards, pills, or tinted slabs for content — structure is drawn with hairlines.
- Photos are flat editorial (BRAND §5): square corners, no rotation, `hairline` edge on `paperWarm`; avatars are the only round photos. Illustration is chrome-only — never on edition surfaces, always decorative/hidden from screen readers.
- Pressed states: 92% opacity on filled controls, ~0.7 opacity on content blocks and bare glyph buttons like `back-button` (a 92% dip is invisible without a fill) — never new colors.
- Styles in `StyleSheet.create()` at the bottom of the file; break up components past ~150 lines.
- Tone: warm and plain-spoken ("Write something for this week"), never technical or apologetic.
- Motion: durations from `Motion.duration`, never hardcoded ms; ease-out timing, no springs (sole exception: the compose sheet); every animation respects Reduce Motion. Loader and skeleton knobs stay in `loading.ts` (they're ambient loops, not UI transitions).
- **Loading: pick the affordance by the wait, not by habit** (BRAND §10). A screen whose layout you know gets a **skeleton** from `components/skeletons/` — not `PrintingPressLoading`, which is now only for cold boot, auto-join, and publish-now (invite arrival moved to a skeleton 2026-10-03). Never show a loading state over content already on screen: gate on a monotonic first-load flag, and let focus refetches revalidate silently. Reach for `FormButton loading` for button-scoped work.
- Haptics only through `lib/haptics.ts`'s three verbs — `tap` for key actions, `select` for value changes (never on re-selecting the same value), `confirm` reserved for save/publish moments. When in doubt, no haptic.
- Engagement = ritual devices (datelines, stamps, bylines), never gamification — no streaks, badges, counters, or confetti (BRAND §10, rejected on principle).

## Component inventory — check here before building anything new

| Component | Reach for it when |
| --- | --- |
| `themed-text` | Any text, anywhere. Pass `heading` on screen titles, mastheads, story headlines and section labels (not inside a button) so VoiceOver's rotor can move by heading. |
| `themed-view` | A `paperWarm` surface; `card` = paper + hairline edge, for boxed overlay content only. |
| `app-image` | Any image — expo-image wrapper with fade-in, caching, quiet ink-wash placeholder. |
| `icon` | Rendering an `IconDescriptor` from `constants/icons.ts`. |
| `editorial-photo` | Any user photo (BRAND §5): flat, square, hairline edge, no credit line (#81). Replaces the deleted polaroid. For a post photo pass `photoDisplayPath(photo)` — never `image_url`, the print master; a surface that shows a post as one picture takes `coverPhotoFor(post)`. |
| `illustrations/rolled-paper-glyph` | The colophon/masthead dingbat — the one sanctioned inked mark on editorial surfaces. |
| `illustrations/paperboy-mark` | The brand mark: paperboy on his bike (vermilion cap). Exports wheel geometry + `WheelSpokes` so the loader can spin the wheels. |
| `illustrations/paperboy-mailbox-scene` | Empty-editions doodle: the paperboy waiting at a flag-down mailbox. |
| `illustrations/dog-with-paper-scene` | No-groups doodle: the dog holding a rolled paper (vermilion wrap band). |
| `illustrations/printing-press-scene` | The long-wait scene (vermilion lever knob). Exports `FlywheelSpokes`/`PressSheet` for the loader's animation. |
| `illustrations/invite-ticket` | The §11 perforated ticket: drawn frame + dog stub, live-text code (Jost Bold, vermilion). Lives inside `invite-card`. Being replaced by a drawn press pass (BRAND §11, decided 2026-10-03); it stays until the artist's drawing lands. |
| `illustrations/sleeping-dog-doodle` / `mug-doodle` | §11 hidden corner doodles (editions-list end, profile footer). ≤48px tall, never animated. |
| `edition-lead` | The front-page lead story block (vermilion kicker — the cover's one accent, headline, byline, photo, read cue; no preview text). |
| `edition-secondary` | The cover's second story — mid-weight: optional photo, `title` headline, byline, read cue. |
| `edition-brief-column` | One cell of the "IN BRIEF" grid (optional thumb, `rowTitle` headline, byline). |
| `edition-briefs-grid` | The "IN BRIEF" section: labeled rule header + two-column rows with hairline rules; odd last brief runs full-width. Reports tapped-cell frames for the enlarge overlay. |
| `story-article` | One full post in the reader: headline, avatar byline, its pieces via `story-blocks`, then `story-foot-actions`. |
| `story-blocks` | A post's text and photos in reading order (BRAND §5): text in the `read` voice with the lettrine on the first piece, photos flat in their orientation buckets. No photo credit (#81). Always fed `postBlocksOf(post)`. |
| `story-reader` | Host-agnostic reader body + Next/Previous paging; rendered by both the `[postId]` route and the enlarge overlay. |
| `story-foot-actions` | The foot of a story (BRAND §9 → Moderation affordances): a hairline rule over one line per action this reader has — `report-story-link` and `block-author-link` unless it's their story, `take-down-story-link` if they moderate the Group. Add a new story action as one more line here, gated the same way; don't give it its own rule or layout. Renders nothing when there's nothing to offer. |
| `story-foot-link` | One quiet line in that foot: `ui` text in `inkSoft` (`destructive` → `error`), centered, 48px target, `busy` swaps the label for a spinner. Every story action draws through it. |
| `report-story-link` | The BRAND §9 report affordance, a line in `story-foot-actions`. Renders nothing on your own post; opens `report-story-sheet`. Public props are just `{ post }` — keep them stable. |
| `take-down-story-link` | "Take down this story", moderators only: a system-alert confirmation, then `takeDownPost`; on success it calls the screen's `onStoryRemoved`, on failure it shows an error band under itself. |
| `block-author-link` | "Block {first}", for anyone reading someone else's story: quiet `inkSoft` (it hides, it doesn't destroy), a system-alert confirmation that says they won't be told, then `blockMember`; on success the screen's `onAuthorBlocked` drops every story of theirs, on failure an error band under the line. Renders nothing outside an edition screen. |
| `edition-viewer-context` | `EditionViewerProvider` / `useEditionViewer`: who is reading an edition (`viewerId`, `isModerator` — it looks the role up itself), the Group's name, `onStoryRemoved` (one story went) and `onAuthorBlocked` (every story by one writer went). Both edition screens provide it, so a story's foot works inside the enlarge overlay's Modal without props threaded through the reader. Outside a provider nobody is a moderator. |
| `report-story-sheet` | The report form on a `form-sheet`: optional note, "Send report" (sends in-app through `lib/report.ts`), thanks / failure states, "Email us instead" (the mailto fallback) on failure. |
| `form-sheet` | A short form on a bottom sheet (BRAND §9): `paper`, top-rounded, hairline header rule, scrolling body, footer pinned above the keyboard (`use-keyboard-inset`), footer labels capped at `SHEET_ACTION_TEXT_CAP` (1.6×). Fades in; no grab handle (it doesn't drag); `dismissible={false}` while work is in flight. |
| `story-reader-overlay` | The enlarge transition: tapped cover section grows into the full-screen reader (Modal + reanimated); reverse-shrinks on close. |
| `edition-row` | One row of the Editions list: headline, folio line (with `new-flag` when unread), and the lead story's first photo as its display copy (which it signs itself — a storage path, never a URL). Memoised. `EditionListRow` builds one from a list-query edition. |
| `new-flag` | The outlined vermilion NEW pill on an unread edition (Editions rows; Home's hero draws the same). |
| `custom-tab-bar` | Four tabs (role `tab` in a `tablist`; a re-tap scrolls to top via each screen's `useScrollToTop`; labels capped at 1.3×) with the raised ink-black "+" drawn between Editions and Groups — an action, not a tab route. |
| `compose-sheet-provider` / `app/compose-picker.tsx` | The provider wraps the root stack and shares the Groups list; `openComposeSheet` goes straight to `/compose` for one Group, else pushes the "Write for…" picker — a native `formSheet` route (system grabber, swipe-down). The picker's choice `dismissTo`s `/compose`, so it also switches the Group of an open composer. |
| `composer/*` | The composer (BRAND §9 → "The composer"), a full-screen modal route at `app/compose.tsx` since 2026-12-12: `composer-page` (the sheet — headline, rule, the flow of `composer-text-piece` fields and `composer-photo`s), `compose-action-bar` (pinned tools bar: icon-only photo button with its n/4 count, icon-only today's-date button, the soft-grey status; labels capped at 1.6×), `composer-done-button` (the header's "Done", the one finishing action: files and closes the page) and `composer-close-button` ("Close" at the top left: lands the last save and leaves), `composer-masthead` (Group name/switcher + dateline), `composer-status` (the status line's ranking). Editing rules live in `lib/composer-blocks.ts`; draft/autosave/uploads in `hooks/use-composer-draft.ts`; cursor and backspace behaviour in `hooks/use-block-editor.ts`. |
| `empty-state` / `error-state` | Lora Bold headline + Jost body + ink-pill CTA. `EmptyState` takes a §4 doodle `scene` (falls back to a plain ink icon); error states keep the quiet `error`-color icon. `ErrorState` also takes `busy` (spinner in the CTA while a retry runs) and an optional bare-text second action. Copy from `Strings`. |
| `back-button` | Every back affordance — native `headerLeft` or a custom top bar. 48×48, optically centered SVG chevron (BRAND §9). Never hand-roll one; pass `accessibilityLabel` only when back isn't obvious. |
| `profile-setup-error` | The root layout's stand-in for the app when a new account's profile row couldn't be created (bugs.md L3): retry, sign out, support address. |
| `status-banner` | Text-first hairline band (BRAND §9): kicker voice + one Jost line. Success wears the info dress. |
| `ink-stamp` | The §11 stamp system — one recipe, faces by props: FILED (tilt −4, 'moment'), JOINED (tilt +3, 'record'). Never two stamps on one screen. |
| `printing-press-loading` | Branded loading screen: `ride` (paperboy, wheels spin — default) and `press` (flywheel + sheets, for compile/publish waits). **Only for cold boot, auto-join, and publish-now** — everything else uses a skeleton. Static under Reduce Motion; retune via `constants/loading.ts`, not the component. |
| `skeleton` | Skeleton primitives: `Skeleton` (wrapper — owns the one shared pulse and the single screen-reader announcement), `SkeletonBar`/`SkeletonLines` (type-shaped, sized from a `Typography.scale` variant so nothing shifts on arrival), `SkeletonBlock` (photos; `outlined` for chips), `SkeletonCircle`, `SkeletonRule` (a real rule — structure never pulses). |
| `skeletons/*` | One per screen, mirroring its real geometry: `editions-list`, `groups-list`, `edition-page`, `story`, `group-detail`, `invite` (deep-link arrival), plus the partial `home-hero`, `profile-hero`, `composer`, and `compose-sheet` (the "Write for…" rows). Match the screen's own style values when you touch either side. |
| `form-field` / `form-button` | Inputs and buttons in auth, group, and settings forms. |
| `ghost-label` | The ghost button's underlined label (BRAND §9): ink, Medium, a hairline rule set just below the letters; switches to a per-line text underline when the label wraps. Drawn by `form-button` `variant="ghost"` — reach for that, not this. Any tertiary text action, including a link out (`accessibilityRole="link"`), is a ghost `form-button`; don't hand-roll a `Pressable` + text. |
| `lead-in-action` | A grey lead-in and its action on one line ("Already have an account? **Sign in**"): only the action is a button. Wraps at large text sizes. |
| `auth-screen-shell` | Shared chrome for auth/onboarding screens. |
| `terms-agreement` | Sign-up's Terms note and its "Terms · Privacy Policy" links (BRAND §9), set between the email field and the Agree button. The button is the agreement, so sign-up's return key only closes the keyboard. |
| `action-pair` | Two ghost actions on one line with a middle dot ("Terms · Privacy Policy", "Send a new code · Use a different email"). Each keeps its own 48pt box; wraps at large text. |
| `code-field` | The 6-digit emailed-code input (digits only, OS autofill, wide tracking). Every screen that takes a code uses it — sign-in, sign-up, set-password. |
| `password-setting` | Profile's one sign-in setting: "Set a password" / "Change your password" plus the note that it's optional. A password is never offered anywhere else — not in onboarding, never prompted. |
| `group-card` | A Group's row on the Groups tab: name, description, up to five member faces then "+N", and the next-edition line. |
| `member-row` | One person on the Group page: `Avatar`, name (+ " (you)"), §9 outlined chips (`tags`; `roleTag(role)` for the role), and quiet text actions at the right edge (`actions`; `destructive` for `error`). Add a new member state as another tag and a new moderation verb as another action — don't fork the row. |
| `group-members` | The Group page's "Members · {n}" section: a `member-row` per person with their role chip, Remove for moderators (the screen confirms and runs it), and — only for the person who blocked them — a "Blocked" chip and "Unblock" (ink, confirmed with an Alert). The blocks come from `hooks/use-my-blocks`, which re-reads on focus. |
| `removed-members` | The moderator-only "Removed · {n}" section on the Group page, one `member-row` per ban with "Let back in" (confirmed with an Alert). Renders nothing when there are no bans. |
| `switch-row` | Any on/off setting (BRAND §9 → Switches): `ui` label, `ui` `inkSoft` helper, RN `Switch` in ink / hairline / paper. The whole ≥56px row is the target and the one accessible switch; `select()` on change; no confirm. `busy` ignores taps while a change saves, without dimming. Never a bare `Switch`, never vermilion or the platform green. |
| `delivery-settings` | "Your delivery" on the Group page, for every member: email and notification `switch-row`s, the "notifications are off on this phone" note with Open Settings, the failed-save banner (inline, where the tap was), and the footnote that every edition is still in the app. Data and saving live in `hooks/use-delivery-settings` (optimistic; flips back on failure; re-reads on return to the app). |
| `avatar-picker` | Profile avatar selection. |
| `day-selector` | The 7-day publish-day picker (create-group and settings share it). |
| `time-picker-modal` / `snap-column` | Scroll-wheel time picker (`snap-column` is its internal wheel). |
| `home-hero` | Home's hero slot (BRAND §8 "Home is a front page"): the latest edition as a story-led miniature front (lead photo → cover → type-only fallbacks), plus the `FirstEditionHero` coming-soon variant for week one. |
| `this-week-strip` | Home's rule-framed dateline: next publish moment, decorative face row of this week's writers, the rule-riding paperboy (Home's one doodle), the bylines sentence (never who hasn't written), and a ghost "Write yours" until you've written. |
| `also-new-editions` | Under Home's hero: one "Also new: {Group} →" line per other Group's recent unread edition. |
| `invite-hero` | The invitation as a one-page special edition (vermilion kicker, `display` masthead, flat cover photo, member faces and first names — signed in or out, UI_PASS §9 — and the cadence dateline, signed in only). `web/join/` draws the same page for the browser. |
| `avatar-stack` | Overlapping member faces for the invitation byline; decorative (hidden from screen readers). |
| `pending-invite-banner` | The hairline-band "Joining {name}" strip on auth screens while an invite is pending. |
| `invite-card` | The group screen's sender-side invite card: tap-to-copy code, link-first share (the https `/join/{code}` link, then the code), QR of the same link on a hard-white paper card. Its copy says what the code is for, never that "anyone" can join with it — a removed person can't. |

## Decisions newer than BRAND.md (drift notes)

The implementation has evolved past `design/BRAND.md` in these places. **Treat the code as correct**; fold a note into BRAND.md when you touch its section, then delete it here.

- **Tab icons bypass `constants/icons.ts`.** `custom-tab-bar.tsx` keeps its own outline glyphs in a local `TAB_META`. Known inconsistency with the registry — if you consolidate, registry wins. The registry's duplicate `tab*` tokens were deleted in the 2026-09-10 audit (they were dead), so `TAB_META` is now the only definition.
- **`illustrations/sketch-border` was deleted** in the 2026-09-10 audit — the §11 announcement frame was never wired to a screen. BRAND §11 still describes it; re-create it from that section if a surface ever needs it.
- **The Inbox tab is labeled "Editions."**
- **`caption` is still the v1 16px variant.** Most v1 caption usages become `meta` under v2; once they've migrated, redefine `caption` to `Typography.scale.caption` (Jost 12) per BRAND §3.

## Workflow for a UI change

1. Read the relevant BRAND.md section(s) and check the drift notes above.
2. Find precedent: an existing screen or component solving a similar problem; match its idiom.
3. Compose from the inventory before writing new primitives.
4. New reusable copy → `constants/strings.ts`. New glyphs → `constants/icons.ts`. New tokens → the right `constants/` file, with a comment explaining the *why* (this codebase documents rationale in token comments — keep that up).
5. Sanity-check at larger system font sizes; dynamic type must keep the 16px floor.

## Keep this skill alive (self-maintenance)

Before finishing any session that established, reversed, or refined a design decision — without being asked:

- Put the **decision and its rationale** in `design/BRAND.md`, in the relevant section.
- Update **this file** only if the inventory, hard rules, or drift notes changed.
- **Clear a drift note** once it's folded into BRAND.md.
- If a direction was tried and rejected, record that in BRAND.md too — rejected paths are decisions.
