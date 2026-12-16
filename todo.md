# TODO.md — Catch Up Column

What's left. The spec is [CLAUDE.md](CLAUDE.md); the *why* is
[docs/POSITIONING.md](docs/POSITIONING.md) §0. **The order of work is one list:
[docs/HANDOFF.md](docs/HANDOFF.md) → Next steps** (since 2026-11-15), which
sequences [docs/LOOP_SPEC.md](docs/LOOP_SPEC.md) and
[docs/UI_PASS.md](docs/UI_PASS.md) with the launch.

**Phases 1–7 are complete** — project skeleton, auth & onboarding, Group creation
and invites, the post composer, weekly edition compilation, the inbox and reading
view, and email delivery all shipped. Their per-phase checklists were deleted
2026-09-16; the features are described in [README.md](README.md) → Status and
specified in CLAUDE.md. Git history has the detail if you need it.

---

## Phase 8: Polish & launch prep

- [x] Loading screen with newspaper-themed animation
- [x] Push notifications: "Your Group is ready!" on edition publish
- [x] Error states and empty states for every screen
- [x] App icon and splash screen
- [x] Performance pass: image optimization, lazy loading
- [x] Crash reporting (Sentry) + OTA updates (expo-updates) + print-resolution fix
      — landed 2026-09-14, [docs/POSITIONING.md](docs/POSITIONING.md) §11
- [~] Store metadata — [docs/STORE_LISTING.md](docs/STORE_LISTING.md) §13.
      **Entered in App Store Connect 2026-11-04**; the Review Notes are final
      (demo names filled in 2026-12-10). Left: the review sign-in and Notes on
      the version page, screenshots and the build (§13.5). The EU was dropped
      for 1.0 on 2026-11-05, so there's no DSA trader declaration.
- [ ] **Bring the EU back** (after 1.0) — needs the DSA trader declaration: a
      published address, phone and email (support@ chosen). STORE_LISTING §13.1
- [ ] Onboarding tested with a real non-technical user (folded into Group Zero
      — *skipped 2026-10-24*; covered again by the test Groups, POSITIONING §0)

---

## In front of launch, in order

HANDOFF → Next steps is the authoritative sequence. The short version:

- [x] **Guideline 1.2 work** (owner's decisions, 2026-10-30) — #64–#70 merged
      2026-10-31 to 2026-11-02: *Report this story* sends from inside the app
      (#64), a creator's Groups are handed over on account deletion (#65),
      removal is a ban with "Let back in" (#66), "Agree and email me a code" at
      sign-up and Help & support in Profile (#67), email and push switches for
      each Group (#68), a moderator's take-down plus `docs/MODERATION.md` (#69),
      and one-way block (#70). **Server half live 2026-11-02:** all 38
      migrations, `compile-editions` v21, `publish-edition-now` v10 and
      `report-story` v1, downloaded and diffed clean. Terms (effective
      2026-11-02), Support and Privacy updated; `TERMS_VERSION` matches. No word
      filter, by decision. Trade-offs: bugs.md G1–G4.
      [docs/LAUNCH.md](docs/LAUNCH.md) step 9
- [ ] **Phone checks for #64–#70** — on the final build:
      creator-account deletion with throwaway accounts (#65), one production
      take-down with photos using T1/T2 (#69), and the device scripts of #64,
      #66, #67, #68 and #70 (`gh pr view <n>`).
      [docs/PRESUBMISSION_CHECKLIST.md](docs/PRESUBMISSION_CHECKLIST.md) Gate 7.
      **One-account checks done on build 10, 2026-11-03 and 11-04:** sign-up
      and onboarding, the deep links, every Gate 7 Auth item, and #68's
      notifications-blocked note. The two security-notification switches were
      found off and turned back on (LAUNCH step 5, item 4). The Keychain gap
      got #77 (2026-11-05); re-checked 2026-11-30 after the OTA, still no
      Strong Password, accepted for 1.0 (bugs.md L6). The OTA, push arrival
      and push taps passed on build 10 the same day.
      The multi-account batch is left: HANDOFF Step 5.3
- [ ] **Release day: deploy `unsubscribe`** —
      `npx supabase functions deploy unsubscribe --use-api --remote` (asks
      first), when the App Store version is released and not before: #68's new
      unsubscribe page points at a switch only the new build has.
      [docs/PRESUBMISSION_CHECKLIST.md](docs/PRESUBMISSION_CHECKLIST.md) → After approval
- [x] **Supabase CLI 3.0.0** (2026-11-02) — **moved to v3 2026-11-02**
      (owner's call over pinning 2.x): pinned 3.0.0 in `package.json` and CI,
      `config.toml` updated. Production commands take `--remote` and ask before
      changing anything. [docs/LAUNCH.md](docs/LAUNCH.md) → Deploying edge functions
- [x] **Make CI's schema lint able to fail** (found 2026-11-02) — the
      Migrations job runs `supabase db lint --level error` without
      `--fail-on error`, so it reports and passes. Turning that on fails today
      on the two known `PGRST301` raises (an 8-character SQLSTATE in old
      migrations), so fix those first with a migration that recreates the two
      functions with a valid code. Not blocking launch.
      **2026-12-10:** CI now fails on any schema-lint error *except* those two
      (the `KNOWN` list in `ci.yml`), so new ones are gated. What's left: the
      migration that fixes the two, then empty `KNOWN`.
      **Done 2026-12-12:** `20261212000000_fix_invalid_errcodes.sql` re-creates
      `delete_group_as_moderator` and `find_group_by_invite_code` with
      errcode `28000` (nothing else changed), and `KNOWN` is empty, so any
      schema-lint error fails CI. Production gets the fix with the next
      `npx supabase db push --remote`.

- [x] **[owner] Make `support@catchupcolumn.com` receive mail** — found
      2026-10-03: the apex has no MX record, so *Report this story*, the
      privacy policy's deletion route and the TestFlight feedback address all
      bounce. Cloudflare Email Routing; before the external link goes out.
      **Done 2026-10-24** — Cloudflare Email Routing (MX records), plus a DMARC
      record (`p=none`). [docs/LAUNCH.md](docs/LAUNCH.md) step 4
- [x] **Multi-photo posts** (decided 2026-10-03: one writing area, up to 4
      photos). Data layer merged (#55) — ~~migration and function deploys not yet
      pushed; the composer (#56) and reading surfaces (#52) are gated on the
      owner's **2026-10-08 go/no-go**, tested first through the `staging`
      channel. Before edition 1, else after edition 4.~~ **Ships in v1** (owner,
      2026-10-24): #52 and #56 merged; migration `20261003154759_multi_photo_posts`
      pushed (production has all 33) and `compile-editions` v20 /
      `publish-edition-now` v9 deployed, all four functions diffed clean
      2026-10-24. [design/MULTI_PHOTO_POSTS.md](design/MULTI_PHOTO_POSTS.md)
- [x] **App fixes for the build** — 2026-10-03, #54: one shared back button
      (the off-center arrow), skeletons for invite-link arrival and the compose
      sheet, and bugs.md L3's retry screen. Then 2026-10-24: #58 (the photo
      library is the only iOS permission; Android `RECORD_AUDIO` gone), #59
      (back-button fallbacks, the invite skeleton), #60 (a tapped edition push
      opens the edition even from a cold start).

- [x] **Redeployed `compile-editions` and `publish-edition-now`** — 2026-09-24.
      They had been on a 2026-07-11 build sending the retired **v1 edition
      email**; the v2 email is now live. Merging deploys nothing to Supabase —
      redeploy after every function change.
      [docs/LAUNCH.md](docs/LAUNCH.md) → Deploying edge functions
- [x] **[owner] Apple Developer enrollment** — done 2026-09-22. Unblocks three
      things that were all waiting on it: the Apple Team ID (→ universal links,
      [docs/LAUNCH.md](docs/LAUNCH.md) step 2), the APNs push key (step 3), and
      the first TestFlight build, which Group Zero runs on (step 8).
- [x] **Apple Team ID pasted and bundle ID confirmed** — 2026-09-24. AASA appID
      `6RDS3S724Z.com.catchupcolumn.app`; `app.json` declares
      `applinks:www.catchupcolumn.com`; bundle ID `com.catchupcolumn.app` kept.
      Takes effect with the first native build. The original item, for context:
      replaces
      the literal `TEAMID` in `web/.well-known/apple-app-site-association` and adds
      `associatedDomains` to `app.json`. Until then every edition email's CTA opens
      Safari instead of the app. Cheapest of the three unblocked items, and the only
      one that fixes something already in front of users. **Confirm the bundle ID
      at the same time** — it is half of the AASA appID, and it locks for good on
      the first TestFlight upload, not at submission. (`WEB_BASE_URL`, the server
      half of this fix, was moved from the apex to `www` 2026-09-22.)
      [docs/LAUNCH.md](docs/LAUNCH.md) steps 2 and 7
- [x] ~~**[owner] Group Zero** — four consecutive editions across Groups A, B and the
      family Groups, before submitting anything. **On the app from edition 1,
      via a TestFlight public link** (decided 2026-09-29): organizers create
      their Groups in the app and people join by invite code; the script is for
      holdouts.~~ **Skipped** (owner, 2026-10-24): no external TestFlight, no
      Beta App Review. The app goes straight to App Store review once the
      illustration rework lands and the presubmission checks pass.
      [docs/POSITIONING.md](docs/POSITIONING.md) §6
- [x] **Group Zero tooling** — 2026-09-25. The operator script
      (`scripts/group-zero/`: `create-group`, `add-member`, `post-for`, `list`)
      is on `main` and was verified end to end against production with a
      throwaway Group, then cleaned up; the read-only readout queries are
      `scripts/group-zero/readout.sql`. Both Group Zero decisions are made
      (read by asking at week 4; Group B set up by the owner with the organizer
      as moderator — superseded 2026-09-29, the organizer now creates it in the
      app). [docs/POSITIONING.md](docs/POSITIONING.md) §6
- [x] **First production build** ~~**+ TestFlight external testing** — now: since
      2026-09-29 Group Zero's edition 1 waits on it. External testers need
      Apple's TestFlight App Review, which needs a demo account with a password
      and a Beta App Description.~~ — no external testing (Group Zero skipped
      2026-10-24); the build goes to App Store review, whose review account,
      demo Group and Review Notes are
      [docs/STORE_LISTING.md](docs/STORE_LISTING.md) §13. The Sentry source-map variables it needed
      are set (2026-10-03). The owner plans the build for 2026-10-04.
      **Done 2026-11-03:** build 10 (1.0.0, `7ba2ae35`, from `4392385`)
      built and submitted; App Store Connect app `6830424103` created.
      Runtime fingerprint `dd742296…`. **Not** recorded in `eas.json`: any
      edit to that file moves the fingerprint and cuts this build off from
      OTA updates (LAUNCH step 8).
      [docs/LAUNCH.md](docs/LAUNCH.md) steps 8 and 10.4. The review
      account is made on that build: code sign-in → Profile → Set a password.
      It's also the first build with the #44 auth change — device checks in
      PRESUBMISSION Gates 5 and 7
- [x] **~~After Group Zero is on that build:~~ two auth dashboard steps** — OTP
      expiry 3600 → 600 with the updated code templates pasted in the same
      sitting, then remove the `reset-password` redirect URL. **Done
      2026-10-30**, before the build: with Group Zero skipped, no older build
      is in anyone's hands.
      [docs/LAUNCH.md](docs/LAUNCH.md) step 5 items 5 and 7
- [x] **Optional passwords and auth tightened to the standards** — 2026-09-28,
      PR #44: a password is an optional second way in, set from Profile;
      "Forgot your password?" is a code sign-in; 8-character minimum plus a
      bundled common-password list (the project is on Supabase Free); sign-out
      is this device only. Dashboard items 1–4 done the same day.
      [docs/POSITIONING.md](docs/POSITIONING.md) §9,
      [docs/LAUNCH.md](docs/LAUNCH.md) step 5
- [x] **First EAS build** — 2026-09-24, `preview` (simulator). SDK 57 runs;
      post-sign-in screens and anything needing a phone are still unchecked.
      [docs/LAUNCH.md](docs/LAUNCH.md) step 8
- [x] ~~**[owner] Recruit two to three family Groups this month**~~ —
      superseded 2026-11-13 by the test Groups below (one of them a family);
      the December deadline it served is out of reach (POSITIONING §0).
- [x] **Friends-first copy pass** — landed 2026-09-16.
      [docs/POSITIONING.md](docs/POSITIONING.md) §2
- [x] **Sentry DSN in the EAS environment** — 2026-09-24, `production` and
      `preview`. The source-map variables followed 2026-10-03 (LAUNCH step
      10.4; the first production build proves them). Still open: the smoke
      test (10.3). The original item: the code is wired and inert until it's set. It goes
      in the **EAS environment**, not `.env.local`: that file is gitignored, so an
      EAS build never sees it and the TestFlight build would ship with Sentry off.
      [docs/LAUNCH.md](docs/LAUNCH.md) step 10
- [x] **Passwordless (email OTP) sign-in** — landed 2026-09-16; the default for
      both sign-in and sign-up. The Magic Link template carrying `{{ .Token }}`
      was pasted into the dashboard 2026-09-22, so codes now send.
- [x] **Email sign-in made to actually work** — 2026-09-22, three dashboard fixes,
      not one: `confirm-signup.html` pasted into the **Confirm signup** template
      (there are *two* templates — sign-in renders from Magic Link, sign-up from
      Confirm signup), OTP length corrected from 8 to **6** (the app hard-codes
      `CODE_LENGTH = 6` and silently truncates, so an 8-digit code could not be
      entered at all), and a plain subject line set on both.
      [docs/LAUNCH.md](docs/LAUNCH.md) step 5
- [x] **Sign-up verified with a never-used email address** — 2026-09-22. Sign-in
      and sign-up both work, and the account came out right in `auth.users`.
      [docs/LAUNCH.md](docs/LAUNCH.md) step 5
- [x] **Account deletion and moderator removal verified** — 2026-09-22, against
      production. Both go through the fix for Supabase's `storage.protect_delete`
      trigger (migration `20260923003208`), and neither had ever succeeded
      before. The removal took a member's unpublished post and its photo with it;
      the deletion left no auth user, profile or avatar. The release-build rerun
      is still `docs/PRESUBMISSION_CHECKLIST.md` Gate 7
- [x] **Auth email onto Resend SMTP** — done 2026-09-22. Auth email (the sign-in
      code, password reset) ran on Supabase's built-in sender, which is a testing
      facility with a low per-hour cap; edition email was always on the Resend
      API and was never affected. Sending limit set to **100/hour** — sized off
      peak concurrent onboarding, not total users, and re-derive it at launch.
      Two open sub-checks (per-address interval, Resend's daily cap) in
      [docs/LAUNCH.md](docs/LAUNCH.md) step 5. *(Both read since: 60s on
      2026-09-28; 100/day and 3,000/month on 2026-10-30. The Resend domain is
      `verified`, 2026-10-30.)*
- [x] **Close the loop's leaks before the test Groups** (re-keyed 2026-11-13):
      an https invite link with a web join page, the pre-publish reminder, a
      one-story edition that reads as a letter, a moderators-only note for an
      empty week, and "Write for it →" in the email. Built 2026-11-30 to
      12-03; server half live 2026-12-03; the app half went out in the second OTA, 2026-12-13
      (HANDOFF Steps 3–5). [docs/LOOP_SPEC.md](docs/LOOP_SPEC.md)
- [ ] **[owner] Start two or three test Groups when the art lands** — friends,
      partner's friends, one family. Needs external TestFlight.
      [docs/POSITIONING.md](docs/POSITIONING.md) §0
- [ ] **Letters to the editor** — after the test Groups have run a few
      editions. Sections (question of the week, advice column) are tried by
      hand first. [docs/POSITIONING.md](docs/POSITIONING.md) §0
- [ ] **Decide on write-by-web** from the editions 1–2 vs. 3–4 delta. *(That
      delta was Group Zero's, skipped 2026-10-24 — no trigger yet.)*
      [docs/POSITIONING.md](docs/POSITIONING.md) §4
- [ ] **Illustration rework — required before App Store submission** (owner,
      2026-09-25). Drawn by someone the owner knows: no fee, no fixed dates
      (2026-11-08); the owner asks when Steps 3–5 are close (HANDOFF Step 6).
      Round 1 = the redrawn set + a press pass replacing the invite ticket + the
      icon. Needs the artist's written OK on rights before submission.
      [design/ILLUSTRATION_REWORK.md](design/ILLUSTRATION_REWORK.md)
- [ ] **App Store submission** — [docs/PRESUBMISSION_CHECKLIST.md](docs/PRESUBMISSION_CHECKLIST.md).
      After the illustration rework, with the test Groups running before or
      alongside review (POSITIONING §0, 2026-11-13; HANDOFF Steps 6–7). The App Store Connect sheet is
      [docs/STORE_LISTING.md](docs/STORE_LISTING.md) §13 (2026-10-30).

---

## After launch (decided 2026-11-08, in docs/UI_PASS.md)

- [ ] **Sign in with Apple**: the first update after launch. Apple only;
      Google once there's Android. Needs the Hide My Email relay registered
      for Resend, revoke-on-delete in `delete-account`, and a design for
      duplicate accounts.
- [ ] **Dark mode**: needs dark versions of the drawings first, then a token
      pass (BRAND §2's "evening edition").
- [ ] **A dog for each Group**: an idea for the artist after the current set.
- [ ] **The paperboy riding in on Home**, once the new art's wheels are
      separate pieces. Optional.

---

## Revenue — the one item with a real deadline

- [ ] **[owner] Run Lulu's pricing calculator** against a real trim size and page
      count, **and order one book and one short colour paper** (Newspaper Club
      or Mixam). Nothing in the pricing ladder is costed until this happens.
- [ ] **[owner] The monthly print edition, by hand** — the lead revenue path as
      of 2026-11-13. In the family test Group's second month, print and mail a
      month, then ask them to pay for the next.
      [docs/POSITIONING.md](docs/POSITIONING.md) §0
- [ ] **[owner] The December test** — *not reachable in 2026: no Group has twelve
      editions (POSITIONING §0).* As written: hand-made volumes, uploaded to Lulu by hand,
      sold by Stripe Payment Link. No renderer, no API, no code. Q4 is 40–60% of
      annual revenue for gift products. [docs/POSITIONING.md](docs/POSITIONING.md) §5

---

## Not planned

CLAUDE.md → **Non-features** is the list, and it distinguishes *deliberately never*
(likes, reactions, comments, feeds, ads, app-written prompts, AI writing) from *not yet*
(physical print, web composer, post templates). Don't keep a second copy here.

Ads specifically were costed and rejected on 2026-09-15 — the arithmetic is in
[docs/POSITIONING.md](docs/POSITIONING.md) §5 so it doesn't get relitigated.
