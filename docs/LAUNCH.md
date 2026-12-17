# Launch Runbook — Catch Up Column

Everything left to take Catch Up Column from "code-complete" to "live in the App
Store." Steps marked **[owner]** need your accounts/logins and can't be automated
from the repo.

**Scope decision (2026-08-22): iOS first, Android later.** Every step below is
iOS-only unless it says otherwise. Play Console, the FCM service account, and
`assetlinks.json` are out of scope for this launch — see
[Android — deferred](#android--deferred) at the bottom.

## Where this fits

- **[HANDOFF.md](./HANDOFF.md) → Next steps is the order of work**, and its
  Live state is the current snapshot of production, the build and App Store
  Connect. [POSITIONING.md](./POSITIONING.md) §0 has the why (real test Groups
  on external TestFlight before or alongside App Store review, after the
  illustration rework).
- **[PRESUBMISSION_CHECKLIST.md](./PRESUBMISSION_CHECKLIST.md)** is the flat,
  tickable list for submission day, including the on-device smoke test. This doc
  is the narrative — what happened, what's left, and why. **Where the two
  overlap, the checklist is authoritative and this file points at it.**
- **[STORE_LISTING.md](./STORE_LISTING.md)** — metadata, descriptions, and the
  exact privacy/data-safety answers. ~~POSITIONING §2's copy pass rewrites it
  before anything gets pasted into App Store Connect.~~ The copy pass landed
  2026-09-16; its §13 is the App Store Connect sheet for 1.0 (2026-10-30).

Project ref: `wvaxfyhihcfilewygtzp` · Bundle ID: `com.catchupcolumn.app`

## Current state

**See [HANDOFF.md](./HANDOFF.md) → Live state.** This file used to keep its own
snapshot (last written 2026-11-02) and drifted from it; the dated changelog
below and each step's own status line are the record here. In short, as of
2026-12-14: build 10 is in TestFlight and passed Beta App Review (2026-12-03);
production has all 42 migrations and the functions match `main` except
`unsubscribe` (release day); the second OTA is out (2026-12-13); what's left is the phone checks, a third OTA,
the art and the final build, the test Groups, and submission.

---

## ✅ Already done

A changelog, not a procedure — the numbered steps below carry anything still
actionable. Verified against production on the dates shown, not assumed.

**2026-07-03 — pre-launch security pass.** Migration `20260703000000` applied to
prod, closing the cross-group post-injection hole, the `users.email` leak, and the
`unsubscribe_token` leak; client code updated to match the new column grants.
Icons regenerated in the brand palette, iPad support dropped, `eas.json` created,
legal/support docs written under `docs/`. PR #8.

**2026-07-17/18 — web, legal hosting, and the redesign.** Legal/support pages
built as styled static HTML in `web/` and deployed to Vercel (`web/vercel.json`
holds all routing); `.well-known/` universal-link files added with placeholder
Team ID and SHA-256. `eas init` run — `owner` and `extra.eas.projectId` are
committed to `app.json`. **The full v2 editorial redesign reached every screen
(step 6)**, which also closed the orange-as-text contrast question: body and UI
text are now ink/inkSoft (AA everywhere) and vermilion is confined to bold
small-caps kicker/stamp roles (BRAND.md §2). PRs #9, #10.

**2026-08-04 — verification pass against production.** All 27 migrations applied,
all 4 edge functions deployed, EAS production env vars present, all
four function secrets set, the site live on Vercel with **`www` canonical** (the
apex 308-redirects). *(Corrected 2026-09-24: this entry originally said the
functions were "deployed and current". They were not — the v2 email restyle of
2026-07-21 had already landed and was never deployed. `updated_at` was telling
the truth; see [Deploying edge functions](#deploying-edge-functions).)* Three
things were fixed rather than confirmed:

- **Edition permalinks were 404ing in production** — `vercel.json` rewrote
  `/edition/:path*` to `/edition/index.html`, but under `cleanUrls: true` that
  `.html` route 308s, and a rewrite landing on a redirect resolves to a 404.
  Every edition email's primary CTA was dead. Destination is now the clean
  `/edition` path. **This is the easiest thing in the project to regress
  silently** — re-verify with the curl in step 2 after any `vercel.json` change.
- **The bogus `RECORD_AUDIO` Android permission** was dropped from `app.json`.
  The app has no audio code; it was scaffolding that would have forced a
  microphone disclosure in Play data safety. Verify it hasn't come back.
- **Canonicalized on `www`** throughout `Strings.legal.*` and the `WEB_BASE_URL`
  fallback. `web/README.md`'s universal-links snippet previously claimed the
  apex, which **cannot work** — Apple and Google don't follow redirects when
  fetching `.well-known/` files.

**2026-08-05 — UGC moderation shipped (step 9).** PR #14.

**2026-08-22 — Vercel redeployed** to pick up the permalink fix (verified 200),
and the Supabase Auth dashboard settings were set (step 5).

**2026-09-10/14 — SDK 57, CI, and Group Zero tooling.** Expo SDK 54 → 57,
`eslint-config-expo` wired, CI added (`.github/workflows/ci.yml`), then Sentry,
`expo-updates`, and the print-resolution fix (POSITIONING §11).

**2026-09-16 — email code sign-in** became the default for sign-in and sign-up
(PR #27), and the friends-first copy pass landed.

**2026-09-22 — the auth day.** Apple Developer enrollment completed; auth email
moved onto Resend SMTP; code sign-in made to actually work (two templates, OTP
length 6, subject lines — step 5); account deletion fixed for Supabase's new
`storage.protect_delete` trigger (migration `20260923003208`); `WEB_BASE_URL`
moved from the apex to `www`. Then sign-up, moderator removal and account
deletion were each verified against production. PRs #28–#32.

**2026-09-24 — function drift found and fixed.** Deployed source for
`compile-editions` and `publish-edition-now` downloaded and diffed against
`main`: two months behind. Redeployed the same morning; the v2 edition email is
live.

**2026-10-24 — Group Zero skipped; production brought up to `main`.** Owner
decisions: no Group Zero, so no external TestFlight or Beta App Review; and
multi-photo posts ship in v1 (#52, #56). `support@` receives mail through
Cloudflare Email Routing, and DMARC `p=none` was added (step 4). Migration
`20261003154759_multi_photo_posts` pushed (33 of 33); `compile-editions` v20 and
`publish-edition-now` v9 deployed, and all four live functions diffed clean.
#58, #59 and #60 merged.

**2026-10-31 to 2026-11-02 — the Guideline 1.2 work (step 9).** #64–#70 merged.
Five migrations pushed (38 of 38, through `20261101204252_user_blocks`).
`report-story` v1 (new), `compile-editions` v21 and `publish-edition-now` v10
deployed, and all three diffed clean against `main`. `unsubscribe` waits for
release day. The Terms, Support and Privacy pages followed in the docs PR, with
the Terms effective 2026-11-02.

---

## 1. Merge the web & legal-hosting PR — ✅ done (2026-07-18, PR #9)

Landed the legal/support pages, the Vercel config, and the `.well-known` files on
`main`. (Universal-links placeholders in `.well-known/` remain — see step 2.)

## 2. Site on Vercel + domain — ✅ done (edition permalinks verified 2026-08-22)

The site is what `WEB_BASE_URL` and every email/edition link resolve to. It is live:
`/privacy`, `/terms`, `/support`, `/delete-account` all return 200, and the
`.well-known/` files serve with `content-type: application/json`.

**`www` is canonical** — the apex 308-redirects to it. All in-app and email links now
target `www` directly.

✅ **Redeployed 2026-08-22 to pick up the `/edition/*` rewrite fix** — the permalink
now returns 200 where it previously 404'd, so every edition email's primary CTA works.
Re-run this after any `web/vercel.json` change; it is the easiest thing in the project
to regress silently:

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://www.catchupcolumn.com/edition/00000000-0000-0000-0000-000000000000
# → 200. A 404 means the rewrite is broken and every edition email's CTA is dead.
```

✅ **`WEB_BASE_URL` points at `www`** — set 2026-09-22. It had been the **apex**
(`https://catchupcolumn.com`, since 2026-07-11), overriding the code's `www`
default, so every edition email linked to a host that 308s to `www`. Browsers
follow that; universal links don't — the app can only claim `www` (below), so a
tap on an apex link opens Safari however the Team ID is set.

**Hashed secrets can still be checked.** `secrets list` can't show a value, but
the digest it prints is the SHA-256 of the raw string, so compare instead of
re-setting blind:

```bash
npx supabase secrets list --remote                         # note WEB_BASE_URL's digest
printf '%s' 'https://www.catchupcolumn.com' | shasum -a 256  # → 2539b7ec69c3…
# To re-set (asks first): npx supabase secrets set WEB_BASE_URL='https://www.catchupcolumn.com' --remote
```

◐ **Universal links — iOS half in place 2026-09-24, dormant until the first native
build.** The AASA appID is now `6RDS3S724Z.com.catchupcolumn.app` and `app.json`
declares `applinks:www.catchupcolumn.com`. `associatedDomains` is an entitlement,
so it reaches phones only with the first native build (never by OTA) — until then
the email CTA still opens Safari. Android is untouched (deferred). The original
steps, for Android and for reference: (a) replace `TEAMID` in
`web/.well-known/apple-app-site-association` with your Apple Team ID and the Android
SHA-256 in `assetlinks.json`, and (b) add `associatedDomains`/`intentFilters` to
`app.json` (snippet in `web/README.md`). **Declare `www.catchupcolumn.com`, not the
apex** — Apple and Google don't follow the 308.

The Team ID half is now available and was the only blocker; the Android SHA-256
still waits on a signed Android build, which is deferred. iOS can go alone —
the two files are independent. Until this lands, every edition email's "read the
edition" button opens Safari rather than the app, which is the difference between
the email working and half-working (`bugs.md` top-priority #5). Re-deploy Vercel
after editing `.well-known/`, and re-run the permalink curl above. The AASA appID
is `<TeamID>.com.catchupcolumn.app`, so settle the bundle ID (step 7) at the same
time.

## 3. EAS project setup **[owner]** — ✅ done

- ✅ **`eas init` done** — `owner` (`bchen395`) + `extra.eas.projectId`
  (`c9be4074-4916-4e94-9276-811bbe8a05dc`) are committed to `app.json`.
- ✅ **Supabase env vars on EAS** — `production` (2026-08-04) and `preview`
  (2026-09-24).
- ✅ **APNs push key** — created by EAS during build 10 (2026-11-03); build 10
  received pushes on 2026-11-30. To inspect or rotate:
  `npx eas-cli credentials`.

## 4. Email deliverability — Resend **[owner]** — DNS verified, ~~two checks left~~ DMARC ✅ 2026-10-24, domain `verified` ✅ 2026-10-30

**DNS is correctly provisioned** (checked 2026-08-22). The records match Resend's
standard layout for the **root** domain `catchupcolumn.com`:

| Record | Value | Purpose |
| --- | --- | --- |
| `resend._domainkey.catchupcolumn.com` TXT | DKIM public key | message signing |
| `send.catchupcolumn.com` TXT | `v=spf1 include:amazonses.com ~all` | SPF on the envelope domain |
| `send.catchupcolumn.com` MX | `feedback-smtp.us-east-1.amazonses.com` | bounce handling |

> **The missing SPF record on the root is correct, not a bug.** SPF is evaluated
> against the envelope sender (`send.catchupcolumn.com`), which has it. Don't "fix"
> this by adding an SPF record to the apex. Because DKIM sits on the root, `EMAIL_FROM`
> must use the root domain (`@catchupcolumn.com`), not `@send.catchupcolumn.com`.
>
> *2026-10-24: the root now has an SPF record — Cloudflare Email Routing's
> `v=spf1 include:_spf.mx.cloudflare.net ~all` (read 2026-10-30), which came
> with `support@`'s MX records below. It doesn't touch Resend, whose SPF is
> checked on `send.`; the warning above still holds for Resend's records.*

✅ **`support@catchupcolumn.com` receives mail — 2026-10-24.** Cloudflare Email
Routing; the apex MX records are Cloudflare's `route1`–`route3.mx.cloudflare.net`
(read with `dig` 2026-10-30). It is the DMARC `rua` below, the *Report this
story* address and the published support address.

✅ **DMARC record added 2026-10-24** (`p=none`, as below; read back with `dig`
2026-10-30). ~~☐ **Add a DMARC record.** There is none at `_dmarc.catchupcolumn.com`.~~ Resend doesn't
require it to verify, but Gmail's and Yahoo's bulk-sender rules lean on it, and this
app mails newsletters to family inboxes. `p=none` is monitor-only and cannot break
delivery:

```
_dmarc.catchupcolumn.com  TXT  "v=DMARC1; p=none; rua=mailto:support@catchupcolumn.com"
```

✅ **Resend shows the domain `verified`** — read from the Resend dashboard by the
owner, 2026-10-30. ~~☐ **Confirm Resend flipped the domain to `verified`.**~~ Correct DNS is not the same as
Resend having confirmed it:

```bash
curl -s https://api.resend.com/domains -H "Authorization: Bearer $RESEND_API_KEY"
# look for "status": "verified" on catchupcolumn.com
```

The editions already marked emailed don't prove it: `mark_edition_emailed` runs
after the first attempt even if every recipient failed (`bugs.md` M1).

✅ **`EMAIL_FROM` is set correctly** — verified 2026-09-22 by digest (step 2 shows
how): it matches `Catch Up Column <hello@catchupcolumn.com>` exactly, and has
since 2026-07-17. If it were ever unset, `_shared/edition-dispatch.ts` would
silently fall back to `onboarding@resend.dev`. To re-set:

```bash
npx supabase secrets set EMAIL_FROM='Catch Up Column <hello@catchupcolumn.com>' --remote
```

(It asks first. No function redeploy needed — secrets are read at runtime.)

## 5. Supabase Auth dashboard settings **[owner]** — ✅ set (2026-09-22, 2026-09-28; the last two items 2026-10-30)

These are **not** in `config.toml` (that governs local dev only) — they were set in the
Supabase dashboard → Authentication. `config.toml` mirrors the production *decisions*
(`minimum_password_length = 8`, `secure_password_change = true`, `otp_expiry = 600`
as of 2026-09-25), but it is not a record of what production holds — only the
dashboard is.

### Passwords and code lifetime — items 1–4 ✅ 2026-09-28; 5 and 7 ✅ 2026-10-30

The 2026-09-25 change made a password an optional second way in, set from
Profile, and turned "Forgot your password?" into a code sign-in followed by
choosing a new one. Decisions and the standards behind them: POSITIONING §9.
**Order matters:** items 1–4 were safe before the change merged, and were done
then. Item 5 waits until the new "expires in 10 minutes" copy is what people
are running, or the app will tell them a code lasts longer than it does. That
copy can't arrive by OTA: the same change edits `app.json` (webcredentials),
which moves the `fingerprint` runtime version, so it ships with the next native
build. *(2026-10-30: with Group Zero skipped, no build without that copy was
ever in anyone's hands, so 5 and 7 were done before the first release build.)*

1. ✅ **Providers → Email → Minimum password length: 8** *(read 2026-09-28: it
   was already 8 — the 2026-08-22 record was right and `bugs.md` D2 was wrong)*.
   It must equal `PASSWORD_MIN_LENGTH` in `lib/auth.ts`. **Password
   requirements: "No required characters".** Supabase labels the strictest
   option "recommended"; NIST 800-63B-4 says verifiers SHALL NOT impose
   composition rules.
2. ✅ **Providers → Email → Secure password change: on** *(2026-09-28)*. Without
   it, anyone holding an unlocked phone can set a password on the account, and
   the app never asks for a code (it asks only when GoTrue refuses). **"Require
   current password when updating" stays off**: every account carries a random
   password its owner has never seen, so a code-only person could never
   satisfy it.
3. ✅ **Email Templates → Reauthentication** *(2026-09-28)*:
   `supabase/templates/reauthentication.html`, subject *"Your Catch Up Column
   code"*. The default template works, but it puts the code in the subject line.
4. ✅ **Security notifications → Password changed: on** *(2026-09-28)*, with
   `supabase/templates/password-changed.html`, subject *"Your Catch Up Column
   password was changed"*. GoTrue ships every notification off. **Email address
   changed** is on too, on Supabase's default template — it goes to the *old*
   address and covers dashboard-side changes. **Both were found off on
   2026-11-04** (the Gate 7 phone check got no password-changed email) and
   turned back on that day; the template had survived. Cause unknown. Both are
   now declared in `supabase/config.toml`, so `npx supabase config diff
   --remote` (read-only) shows it if they drift again. Run it before
   submitting.
5. ✅ **Providers → Email → Email OTP Expiration: 600 seconds** *(2026-10-30,
   was 3600)*, with the updated `magic-link.html` and `confirm-signup.html`
   ("expires in 10 minutes") pasted in the same sitting — from
   `<!doctype html>` down:
   `sed -n '/<!doctype html>/,$p' supabase/templates/magic-link.html | pbcopy`.
   The setting also governs reauthentication codes. It must equal
   `CODE_EXPIRY_MINUTES` in `hooks/use-email-code.ts`. The "PENDING" notes this
   step left in the templates, the hook and CLAUDE.md were removed the same
   day.
6. ✗ **Leaked password protection — not available: the project is on Free**
   (checked 2026-09-28; the toggle needs Pro). The substitute is
   `lib/common-passwords.ts`, the 3,000 most common passwords that pass the
   length rule, checked in the app by `validateNewPassword` (OWASP ASVS 5.0
   6.2.4, L1). App-side only, so it can be skipped by calling the API directly
   — which weakens only the caller's own account. **If the project moves to
   Pro, turn this on** and keep the list.
7. ✅ **URL Configuration → Redirect URLs:** `catchupcolumn://(auth)/reset-password`
   removed *(2026-10-30)* — only builds older than the 2026-09-25 change sent
   reset links to it, and none was ever released. `catchupcolumn://` stays.

- ~~**Redirect URLs:** `catchupcolumn://` and `catchupcolumn://(auth)/reset-password`
  allowlisted, so password-reset deep links work in release builds.~~ The reset
  link is gone (2026-09-25); item 7 above.
- ~~**Minimum password length** raised from 6 — recorded 2026-08-22, disputed
  by `bugs.md` D2.~~ Confirmed 8 on 2026-09-28; item 1 above.
- ✅ **Email confirmation** decision made.
- ✅ **Custom SMTP → Resend, sending limit 100/hour** (2026-09-22). Auth email no
  longer goes through Supabase's built-in sender. Detail below — it is the one
  setting here that has a capacity number attached, and the number was reasoned
  about rather than defaulted.

✅ **`{{ .Token }}` is in the Magic Link email template** — `supabase/templates/magic-link.html`
pasted into Dashboard → Authentication → Email Templates → **Magic Link** on
2026-09-22. The repo file stays the source of truth; if you edit one, edit the
other. Why it mattered: Supabase sends magic links and one-time codes through the
same call and the same template, and the stock template contains
`{{ .ConfirmationURL }}`, so people would have received a *link* — which cannot
hand back to the app until universal links are configured (step 2). The 6-digit
code needs none of that.

✅ **`confirm-signup.html` is in the "Confirm signup" template** (pasted
2026-09-22). **There are two templates, not one** — confirmed by testing on
2026-09-22, when sign-up with a fresh address still arrived as the stock
*"Confirm your signup / Follow this link to confirm your user"* even though Magic
Link had already been fixed.

Both entry points go through the same call, but GoTrue routes them to different
templates:

| Entry point | `lib/auth.ts` | Template |
| --- | --- | --- |
| Sign in, existing account | `sendEmailCode(…, { allowNewUser: false })` | **Magic Link** — ✅ done |
| Sign up, new address | `sendEmailCode(…, { allowNewUser: true })` | **Confirm signup** — ✅ done |
| Confirm it's you, before setting a password (2026-09-25) | `sendReauthenticationCode()` → `reauthenticate()` | **Reauthentication** — ☐ item 3 above |

"Forgot your password?" sends a Magic Link code — it is an ordinary sign-in —
so the **Reset Password** template is no longer used by anything.

Fixing only one leaves the other mailing a dead link, and the half that breaks is
**sign-up** — nearly all of Group Zero. The app's signup screen asks for six
digits and has no way to receive a link, so the person is simply stuck.

✅ **Email OTP length set to 6** (2026-09-22). Dashboard → Authentication → the
email provider's **OTP Length**. It had been sending **8** digits, which
does not just look wrong — it makes sign-in *impossible*:
`hooks/use-email-code.ts` hard-codes `CODE_LENGTH = 6`, the input carries
`maxLength={6}`, and `setCode` slices to 6. An 8-digit code is silently truncated
as the person types, then rejected. There is no error that explains it.

**6 is the number to standardize on**, not 8: it matches `config.toml`'s
`otp_length = 6` for local dev, every piece of UI copy derives from
`CODE_LENGTH`, and fewer digits is the accessible choice for the audience the
floor exists for. Changing the dashboard is one field; changing the app is a
release. **If the app ever wants a different length, `CODE_LENGTH` and this
setting have to move together** — they are two halves of one number.

✅ **Both templates' subject lines set** (2026-09-22). A separate dashboard field
the repo files do not cover. They had held Supabase's defaults — the code email
arrived subject-lined *"Your Magic Link"* over a body reading "here is your
code", which is most of why the implementation looked like a mix of magic links
and codes. It is not: the app sends codes only, and "Magic Link" is merely
Supabase's name for the template slot. Both templates carry a hidden preheader
that surfaces the code in the inbox preview line.

✅ **Sign-up verified with a never-used address** (2026-09-22) — the last open
item in step 5. The account was created by the test itself: the only mail
GoTrue recorded sending it was the sign-up one (`confirmation_sent_at` at the
instant of creation, `recovery_sent_at` empty, so no sign-in mail), and the code
verified two minutes later. That rules out both failures this step fixed — the
stock template carries no code at all, and an 8-digit code can't be typed — and
onboarding then completed. Sign-in was verified the same day. The test account
was then removed by the account-deletion test.

For any re-test: a previous failed attempt **creates the user** — GoTrue makes
the row when it sends that first mail, and `on_auth_user_created` mirrors it
into `public.users` — so re-running with the same address exercises sign-in, not
sign-up. Use a fresh address (a `+alias` is cheapest). The two timestamps above
tell you afterwards which path actually ran.

> **Don't "fix" this by turning email confirmation off instead.** Fixing the
> template is idempotent and holds regardless of that setting; flipping a setting
> to dodge a template is the kind of thing that silently reverts and takes
> sign-up with it.

✅ **Email confirmation left off** — the decision in the checked list above. The
code flow *is* confirmation —
nobody completes sign-up without receiving mail at that address — and there is no
longer a password-signup path that could create an unverified account. This
closes the open question in `bugs.md` D2.

### Auth email goes through Resend SMTP — ✅ set 2026-09-22

**Two email systems, and they are easy to confuse.** Only the second one is
governed by anything on this page:

- **Edition email** — the Resend **API**, called from
  `supabase/functions/_shared/edition-dispatch.ts`. Configured by the
  `RESEND_API_KEY` / `EMAIL_FROM` function secrets (step 4). Never touches
  Supabase Auth, and is **not** subject to the Auth rate limit below.
- **Auth email** — the 6-digit sign-in code (`lib/auth.ts` → `signInWithOtp`),
  the confirm-it's-you code (`reauthenticate`), and the password-changed notice.
  (Password reset by link, `resetPasswordForEmail`, was removed 2026-09-25.) These go through Supabase Auth,
  which until 2026-09-22 used Supabase's **built-in sender** — a testing
  facility with a low per-hour cap, on a shared IP, not intended for production.

Dashboard → Authentication → SMTP Settings, pointed at Resend: host
`smtp.resend.com`, user `resend`, password = the same `RESEND_API_KEY`, sender on
the **root** domain (`@catchupcolumn.com`) for the DKIM reason in step 4.

`supabase/templates/magic-link.html` is unaffected — SMTP is transport only, and
the template still has to carry `{{ .Token }}` per the item above.

#### Rate limit for sending emails: **100/hour**

Set 2026-09-22. Supabase defaults this to 30 once custom SMTP is enabled, and 30
is roughly the burst Group Zero itself creates — the worst possible place to sit.

The sizing quantity is peak concurrent onboarding, not total users. The realistic
spike is an organizer walking one whole Group through TestFlight install in a
single sitting: 6–10 people, at **1.5–2 emails each** once mistyped addresses,
codes landing in spam, and "resend code" taps are counted. That is 15–20 emails
for one Group; two Groups on the same evening, or one Group plus ordinary
sign-backs-in, clears 30.

Why the headroom is worth it: **the cap is project-wide, not per-user.** When it
is hit, the next person to open the app gets a hard error — including someone
signing back in who had nothing to do with the burst. During Group Zero that
reads as "the app is broken," or worse as "they lost interest," which is exactly
the signal corruption Sentry was wired to prevent
([POSITIONING.md](./POSITIONING.md) §11). You would be measuring retention
through a broken sign-in.

Why not higher: with custom SMTP the sender reputation on the line is **ours** —
our DKIM, our Resend account, `catchupcolumn.com`'s standing with Gmail. Someone
hammering the OTP endpoint against random addresses generates bounces and
complaints against our domain, not Supabase's. 100/hour keeps the blast radius
small enough to notice in Resend's dashboard before Gmail does.

Two companion checks, neither of which this setting covers:

✅ **Per-address minimum interval: 60s** *(confirmed 2026-09-28)* (Authentication → Emails → **SMTP
Settings** → "Minimum interval between emails being sent" — it is *not* on the
Rate Limits page, which is where this item used to send people; Supabase
defaults it to 60s, and the app's "Send a new code in Ns" countdown assumes 60). That is what actually stops one address being
spammed, and it is what makes a 100/hour ceiling safe rather than reckless.
`config.toml:223` shows `max_frequency = "1s"`, which is **local dev only** and
says nothing about production — same caveat as the rest of this step.

✅ **Resend plan's caps: 100/day and 3,000/month** — read from the Resend
dashboard by the owner, 2026-10-30: the free-tier numbers below, now confirmed.
Since 2026-10-31 story reports draw on the same cap, one send each, and a run
of reports could use up a day's sends (bugs.md G1, accepted for 1.0).
~~☐ **Check the Resend plan's daily cap.**~~ On the free tier (100/day, 3,000/month —
verify in the Resend dashboard) a 100/hour Auth ceiling is notional, because Auth
email now shares that daily budget with edition email. Note the collision:
`groups.publish_day` defaults to 0 (Sunday) and `publish_time` to 09:00, so
unless a Group changed it, every Group Zero edition mails in one burst — 5 Groups
× 8 members ≈ 40 emails at 09:00 Sunday. Onboarding a new Group that same morning
stacks an auth burst on top of it.

**Re-derive this number at App Store launch.** It should track peak signups per
hour, which is a different quantity from anything Group Zero will show.

☐ **Move to a paid Resend plan before the store release** (LOOP_SPEC §4,
2026-12-01). The free plan's 100 a day, shared by sign-in codes, edition email
and story reports, holds for the three test Groups on TestFlight. It doesn't
hold for strangers arriving from the store: one Sunday burst of editions plus a
morning of sign-ups can use up the day, and a sign-in code that never arrives
looks like a broken app. No build work: the plan changes in the Resend
dashboard, `RESEND_API_KEY` and the SMTP settings stay as they are. Then re-read
the caps here, and raise Supabase's Auth email ceiling (100/hour, step 5) only if
the new plan allows it.

Re-confirm the redirect allowlist after the first release build — it is the one
setting whose breakage only shows up on a signed binary.

## 6. Redesign the UI — ✅ done (2026-07-18)

The v2 editorial system ("NYT structure, HeyTea charm") reached every screen. The
orange-as-text contrast question is resolved: body/UI text is all ink/inkSoft (AA
everywhere) and vermilion is confined to bold small-caps kicker/stamp roles
(BRAND.md §2). Store screenshots (step 7) are now unblocked.

If you revisit the UI further, run the `verify-changes` checklist first — `npm run
typecheck` plus manual QA of every screen (auth, onboarding, group create/join,
composer, editions list, edition reader, profile) at large system font sizes.

## 6b. Illustration rework — ☐ required before submission

**2026-09-25, owner:** the app does not ship to the App Store without the redrawn
illustrations. Since 2026-11-08 they're drawn by someone the owner knows, with
no fee and no fixed dates (HANDOFF Step 6). It doesn't block the TestFlight build — the SVGs reach testers by OTA (`fingerprint`
runtime policy); only the icon and splash need a new build.

Reworking the hand-drawn illustration world (the paperboy and his dog). Scope is in
[`design/ILLUSTRATION_REWORK.md`](../design/ILLUSTRATION_REWORK.md).

**Where it sits now:** after Steps 3–5, before the final build, the test
Groups and submission (HANDOFF Step 6). The icon and splash need that build;
the SVGs could ride an OTA.

**What exists today** — 8 components in `components/illustrations/`:
`paperboy-mark`, `paperboy-mailbox-scene`, `dog-with-paper-scene`,
`sleeping-dog-doodle`, `printing-press-scene`, `mug-doodle`, `rolled-paper-glyph`,
`invite-ticket`. All 8 are wired: the inbox empty state, the groups and post
screens, the profile footer, the group welcome screen, and the loading screen
(`printing-press-loading.tsx`, `ride` / `press` variants). (A 9th,
`sketch-border`, was listed here but had never been imported by any screen;
deleted 2026-09-10 — see BRAND §11.)

**Scope: to be defined.** Nail down which illustrations change before starting so it
doesn't sprawl — this is chrome, not a re-architecture.

**Constraints from `design/BRAND.md` (§3, §4, §12, §13) — don't break these:**

- Illustrations live in **app chrome only, never inside editions**.
- Monoline strokes draw in `illustrationInk` (true `#000`), not text `ink`.
- Hand-lettering is for **static words baked into art only** — never dynamic text
  (that's why invite codes are live vermilion `Jost`, not lettering).
- **Reduce Motion:** every animated illustration must park in a static pose (the
  spinning wheels, the press flywheel, the welcome-screen dog leap). Verify this — no
  automated check enforces it.
- **Splash/icon lockstep:** `assets/images/icon.png` and `splash-icon.png` are
  generated from the same rider geometry as `paperboy-mark.tsx`. If the mark changes,
  **regenerate both** — nothing enforces this either, and a mismatched icon is very
  visible.

**When done:**

- Run the `verify-changes` checklist (typecheck + manual QA at large font sizes).
- Update `design/BRAND.md` in the same change as any decision that shifts — it's the
  source of truth.
- Optionally smoke-test on a simulator build without needing an Apple account
  (`eas.json`'s `preview` profile is already `ios: { simulator: true }`):

  ```bash
  npx eas-cli build --platform ios --profile preview
  ```

  This exercises font loading and the splash on a real binary. It won't test push or
  universal links — those need the signed production build.
- **Then** capture screenshots (step 7) against the demo Group's content
  (STORE_LISTING §5).

## 7. Store account, assets, and metadata **[owner]** — ✅ enrolled, app record made, fields entered; ☐ screenshots, review sign-in

iOS only. What's still open is in STORE_LISTING §13.5.

- ✅ **[owner] Apple Developer Program ($99/yr) — enrolled 2026-09-22.** This was
  the multi-day-tail item that gated the APNs key (step 3), the Team ID for
  step 2's universal links, and the first TestFlight build (step 8).
- ✅ **[owner] Copy the Apple Team ID out and use it** — `6RDS3S724Z`, pasted
  2026-09-24 (step 2). It is in the developer
  account under Membership details. Two places want it: step 2's
  `web/.well-known/apple-app-site-association` (replacing the literal `TEAMID`)
  and `app.json`'s `associatedDomains`. Nothing else in this step is blocked on it.
- ✅ **[owner] Confirm the bundle ID `com.catchupcolumn.app` is final** —
  confirmed by the owner 2026-09-24; keep it. Why it had to be settled before
  the first TestFlight build, not the first submission: it locks when the
  first build is *uploaded*: that binds it to the App Store Connect app record
  for good, and changing it afterwards means a new app record. Build 10 was
  that upload (2026-11-03). It is also half of the AASA appID
  (`<TeamID>.com.catchupcolumn.app`), so decide it with the Team ID paste above.
- ✅ App record created in App Store Connect: `6830424103` (2026-11-03). Its
  fields were entered 2026-11-04 (STORE_LISTING §13.5).
- ⏸ **Screenshots — capture after 6b:** ~~iPhone 6.9" required~~ Apple's required
  size is now iPhone with Dynamic Island (medium display); STORE_LISTING §5
  has the sizes, checked 2026-10-30 (Home, an edition front
  page, the composer, a group). No iPad shots needed (iPad support is off).
  > `/screenshots` in the repo holds design-reference images only (and is untracked as
  > of `bce0de3`) — no store shots exist yet.
- ⏸ Paste the descriptions, keywords, and the privacy answers from
  [STORE_LISTING.md](./STORE_LISTING.md). Enter the `www` URLs from step 2.
  (§13 is the field-by-field sheet, 2026-10-30.)
- ⏸ Age rating questionnaire — **flag user-generated content** (the app has it, and
  step 9's affordances are what make that answer safe). Every answer is in
  STORE_LISTING §9.1 (2026-10-30); the owner chose the 18+ override the same
  day, to match Terms §1.

*Play Console enrollment and Android shots move to [Android — deferred](#android--deferred).*

## 8. Build & submit **[owner]** — build 10 done 2026-11-03; the final build waits on step 6b

**First production build: done 2026-11-03** — build 10 (1.0.0, `7ba2ae35`,
from `4392385`), submitted the same day. App Store Connect created app
`6830424103`, and the build is on the owner's phone through internal TestFlight.
Its runtime (fingerprint) is `dd742296d0f188b486a1af3dee8fe6f7ef7e662b`.

> **An OTA update reaches a build only while the fingerprint matches.** It
> covers more than you'd guess, `eas.json` included: adding
> `submit.production.ios.ascAppId` moved it (found 2026-11-03, so that change
> was dropped; `eas submit` finds the app by bundle ID). Before merging
> anything that touches `app.json`, `eas.json`, config plugins or native
> dependencies while a build is in testers' hands, compare
> `npx expo-updates runtimeversion:resolve --platform ios` with the build's
> runtime on its EAS page. A mismatch means the change waits for the next build.
> Run it in a checkout with its own installed `node_modules`: a worktree that
> symlinks them resolves autolinking paths differently and gets a different
> value for identical code (compare two such worktrees with each other, never
> with a build).

**First EAS build: done 2026-09-24** — `preview` profile (iOS simulator,
unsigned), build `cf9f70ee`, 9 minutes on EAS's Xcode 26.6 image. SDK 57 runs:
the splash hides, Lora and Jost load, the sign-in screen renders, launch logs are
clean, and the binary carries `applinks:www.catchupcolumn.com`. **Not yet
checked:** anything behind sign-in (tab bar, Reanimated, reading, compose), and
everything that needs a signed binary on a phone — push registration, universal
links, the notification icon. Two things that build taught:

- **Local builds need Xcode ≥ 26.4.** SDK 57's minimum (Expo's support table); on
  26.3 `expo-modules-jsi` fails to compile. EAS is unaffected. CocoaPods is
  installed on the owner's Mac via Homebrew (2026-09-24).
- **Every EAS build fails at the Sentry step until source maps are configured**
  — step 10.4. `preview` skips the upload (`eas.json`); `production` does not.

**The final build** (HANDOFF Step 6.3) comes after the art: remove
`expo.install.exclude` from `package.json`, run `npx expo install --fix`, remove
#83's Sentry test line, then build and submit by id. Its runtime is new, so build
10 stops receiving OTAs.

```bash
npx eas-cli build --platform ios --profile production
npx eas-cli submit --platform ios --id <build id>
```

**External TestFlight goes through Beta App Review**, and it's how the test
Groups (POSITIONING §0) get the app. Build 10 passed it 2026-12-03 (HANDOFF
Step 2); later builds of version 1.0.0 may not need another full review. The
Test Information values are STORE_LISTING §12. Internal testing (the owner, as
an App Store Connect team member) skips that review and is how a build reaches
the owner's phone for PRESUBMISSION Gates 5 and 7.

**The reviewer needs a working sign-in** (Guideline 2.1(a)). An emailed code
can't reach them, so the review account has a password (sign in with a code,
then Profile → *Set a password*) and moderates the demo Group Teddy's Crew
(STORE_LISTING §13.2, made 2026-11-08). Don't type in the composer as that
account: autosave makes it a real post the reviewer sees.

Then complete the App Store Connect review forms (age rating / privacy — **flag
user-generated content**) and submit for review. Every answer is in
STORE_LISTING §7, §9.1 and §13.

## 9. UGC moderation — ✅ built and live on the server (2026-11-02, #64–#70); ☐ phone checks on the final build

Apple Guideline 1.2 expects three things from an app where users publish content
others see. **Decided 2026-08-05: build all three** rather than argue the
invite-only model — a rejection costs a review cycle and all three were cheap.

**First pass, 2026-08-05 (PR #14):** acceptable-use terms, a report link that
drafted an email to `support@`, and moderator eject (`remove_group_member`,
which also deletes the removed member's *uncompiled* posts;
`prevent_last_moderator_removal` guards the sole-moderator case). Eject was
verified against production on 2026-09-22 (from a dev build).

**Second pass, 2026-10-31 to 2026-11-02 (#64–#70).** A 2026-10-30 review found
gaps against the guideline's text (no block, removal wasn't a ban, nothing
could take down one published story), and the owner decided to close them in
code before the final build. STORE_LISTING §9.3 maps each of Apple's asks to
what answers it. What shipped:

- **Report** sends from inside the app (#64): the `report-story` function
  emails `support@` one message per report, and a drafted email is only the
  fallback. Every report is read and acted on within 24 hours, every day;
  `docs/MODERATION.md` is how.
- **Terms at sign-up** (#67): "Agree and email me a code". The Terms themselves
  (effective 2026-11-02) state zero tolerance and describe report, block,
  remove and take down.
- **Remove is a ban**, lifted by "Let back in" (#66).
- **Take down** (#69): a moderator removes any one story, published or not, with
  its photos.
- **Block** (#70): one-way, at the foot of a story. It hides that person's
  stories in the app and in your emails, and Unblock is on the Group page.
- **No word filter** (owner, 2026-10-30): the Review Notes make the structural
  case instead.
- In the same wave, not 1.2: each Group's email and notification switches (#68),
  and account deletion handing a creator's Groups on (#65, Guideline 5.1.1(v)).

The decided trade-offs (report spam against Resend's cap, push not filtered by
blocks, a moderator's own block, deleting an account deletes its stories) are
bugs.md G1–G4.

☐ **Still to do:** the phone checks: #65's creator deletion with throwaway
accounts, #69's production take-down with photos (T1/T2), and the device
scripts of #64, #66, #67, #68 and #70. They're all in
[PRESUBMISSION_CHECKLIST.md](./PRESUBMISSION_CHECKLIST.md) Gate 7; don't keep a
second copy of the list here.

## 10. Sentry setup **[owner]** — ✅ configured; ✅ the smoke test (10.3, #83, 2026-12-14)

Relocated here from POSITIONING §11 (2026-09-16) — that doc records *why* Sentry
and not the alternatives; this is how to turn it on.

The code is wired and inert until a DSN exists, and a crash on a tester's phone
reads as "they lost interest," which corrupts the only signal the test Groups
produce. Sentry's free tier (5k errors a month) is far more than they'll
generate. Parts 1–3 below take about ten minutes and are the ones that
matter; 4–5 make the traces readable.

**1. Create the project.** sentry.io → new organization if you don't have one →
**Create Project** → platform **React Native** → name it `catch-up-column`.
Alert frequency: "on every new issue" is right at this scale; you want the email.

**2. Put the DSN in the EAS environment — not only `.env.local`.** ✅ **Done
2026-09-24:** `EXPO_PUBLIC_SENTRY_DSN` set (plaintext) in `production` and
`preview`, read back with `env:get`. Parts 1–2 are done, and part 4's variables
were set 2026-10-03; 3 and 5 are not. It's shown on
the setup screen, and afterwards under
*Settings → Projects → catch-up-column → Client Keys (DSN)*. It looks like
`https://<hash>@o<org>.ingest.sentry.io/<project>`. The DSN is not a secret —
it's compiled into the app binary and only allows *writing* events — so
`EXPO_PUBLIC_` is the correct prefix and committing it would be harmless.

**`.env.local` does not reach an EAS build.** It is gitignored (`.env*.local`)
and the repo has no `.easignore`, so EAS never uploads it — and `EXPO_PUBLIC_*`
values are inlined when the bundle is built. A DSN that lives only in
`.env.local` produces a TestFlight build with Sentry silently off, which is the
exact failure this step exists to prevent. Set it where the Supabase variables
already live (step 3), in both `production` and `preview` so it doesn't matter
which one a given build profile reads — `eas.json` doesn't pin an `environment`
on any profile.

```bash
npx eas-cli env:set --name EXPO_PUBLIC_SENTRY_DSN --value 'https://…@o0.ingest.sentry.io/0' \
  --visibility plaintext --environment production --environment preview
npx eas-cli env:list production    # confirm it's there, next to EXPO_PUBLIC_SUPABASE_*
```

Put `EXPO_PUBLIC_SENTRY_DSN=…` in `.env.local` as well only if you want *local*
release builds to report.

**3. Verify it reports.** `Sentry.init` is deliberately disabled in dev
(`enabled: !__DEV__`), so a simulator run will *not* send anything — this is the
step people get stuck on. Test on a preview build:

```bash
eas build --profile preview --platform ios
```

Then temporarily add `Sentry.captureException(new Error('sentry smoke test'))`
to a screen, trigger it, and confirm the issue appears in the Sentry dashboard
within a minute or so. Remove the line afterwards. If nothing arrives, check
that the DSN was present at build time — `EXPO_PUBLIC_*` values are inlined
during the bundle step, not read at runtime, so a DSN added after the build
won't apply.

**4. Source maps — and without them the build fails, not just the traces.**
✅ **Variables set 2026-10-03** in `production` and `preview`:
`SENTRY_AUTH_TOKEN` as a Secret (`env:get` refuses to display it — correct),
`SENTRY_ORG=catch-up-column`, `SENTRY_PROJECT=catchupcolumn` (owner confirmed
both slugs in Sentry's settings). The first production build is the proof.
Found 2026-09-24 by running the plugin's build phase on its own: with no org,
project or token, `sentry-xcode.sh` exits 1 (`An organization ID or slug is
required`) inside *Bundle React Native code and images*, so **an EAS build with
none of these set fails before bundling**. The `preview` profile sets
`SENTRY_DISABLE_AUTO_UPLOAD=true` in `eas.json` so simulator builds don't need
them; `production` deliberately doesn't, so a production build without them
fails loudly instead of shipping unreadable traces.

Without source maps every stack frame is a minified one-liner and the reports
are close to useless. The `@sentry/react-native` config plugin uploads them
during an EAS build when three build-time variables are present. Create an auth
token at *Settings → Auth Tokens* with the `project:releases` scope, then set
them — the token **in the expo.dev dashboard** (project → Environment
variables, visibility *Secret*), so it never passes through a terminal or a
transcript; the two names can go by CLI (`eas secret:create` is deprecated —
use `env:set`):

```bash
npx eas-cli env:set --name SENTRY_ORG     --value <org-slug>     --visibility plaintext --environment production --environment preview
npx eas-cli env:set --name SENTRY_PROJECT --value <project-slug> --visibility plaintext --environment production --environment preview
# SENTRY_AUTH_TOKEN: dashboard, visibility Secret, production + preview
```

`SENTRY_AUTH_TOKEN` **is** a real secret — never put it in `.env.local`, app.json,
or a commit. The other two are just names.

**5. Sanity-check what's being sent** once real reports arrive. Open an issue and
confirm it carries a stack trace, device model, OS and app version — and *not* a
display name, email, post body, or a URL with a group id in the query string.
The config in `app/_layout.tsx` is written to prevent all of those; if any shows
up, the config drifted and `docs/PRIVACY.md` plus the App Store privacy labels
in `docs/STORE_LISTING.md` need re-checking before submission. *(Checked
2026-12-14 on #83's event from build 10: clean, once 10.6's rules were in.)*

**6. The scrubbing rules. They live only in Sentry's settings**, so nothing in
the repo recreates them: add them again if the project is ever remade. Sentry's
SDK attaches an install id and a per-device hash whatever `sendDefaultPii`
says, and Sentry derives a location from the IP address. `docs/PRIVACY.md`
promises neither an identifier nor a location. Project settings → Security &
Privacy → Advanced Data Scrubbing, three rules, each on the errors dataset with
method *Remove* and data type *Anything*:

| Source | Removes |
| --- | --- |
| `$user.geo.**` | country and city, derived from the IP address |
| `$user.id` | the SDK's random install id |
| `contexts.app.device_app_hash` | a hash that stays the same per phone (also clears the `app.device` tag) |

They apply to new events only; delete an issue to clear what it already holds.
To re-check, open a new event: no user, no geography, no `app.device` tag.
Session records aren't events, so they're turned off in the app instead
(`enableAutoSessionTracking: false`, #122).

**Not worth turning on:** performance tracing, session replay, profiling, user
feedback widgets. Each one widens what you collect, each needs a privacy-doc
update, and none of them answer a question you have at eight users.

## 10b. Security hardening — decided 2026-12-17; ☐ items 1–3 before Group Zero, ☐ 4 before the store release

The question was whether to build defenses against the automated, agent-driven
probing now hitting public sites (honeypot routes, decoy `/.env` files, IP
blocklists). **Not here.** Those tricks need a server you firewall. This app has
none: the data sits behind Supabase's API, gated by RLS and the pgTAP access
tests, and the Vercel site is static. A decoy on Vercel would only block IPs
from the static site, never from Supabase, and Supabase Free has no per-IP
blocking. Signed out, a caller can reach only the auth endpoints,
`get_invite_preview` (invite codes are 12 hex characters, 48 bits, so they
can't be guessed) and `unsubscribe_by_token`. The edge functions check a secret
(`compile-editions`, constant-time) or the caller's sign-in.

The real risks at this size are, in order: someone taking over one of the
owner's accounts, and someone using up the email quota. Hence:

1. ☐ **Two-factor sign-in on every account that can change production**
   **[owner]**: GitHub, Supabase, Vercel, Resend, Expo/EAS, Apple Developer,
   the domain registrar and the DNS host. Use an authenticator app or passkey
   rather than SMS where offered. Free, and the most likely way in.
2. ☐ **Know the email-abuse failure mode, and the one-line response.** Supabase
   allows 100 auth emails an hour (step 5), but Resend's free plan allows 100 a
   *day*, shared with edition email and story reports. So one hour of a bot
   sending sign-up codes to random addresses empties the day: that week's
   edition doesn't mail, real people can't sign in, and the bounces count
   against `catchupcolumn.com` with Gmail. Sign-in can't be used this way
   (`shouldCreateUser: false` sends nothing to an unknown address, and an
   existing address gets at most one code a minute), so the abuse path is
   sign-up alone. **If Resend's dashboard shows a burst of sign-up codes to
   addresses nobody recognizes:** Supabase → Authentication → turn off "Allow
   new users to sign up" until it stops, then turn it back on. Existing members
   can still sign in. Check Resend's daily count the morning before each
   Group's publish slot while the free plan lasts.
3. ☐ **Run Supabase's Security Advisor once** **[owner]** (Dashboard →
   Advisors → Security Advisor). Free, read-only, a minute. Anything it flags
   becomes a migration with a pgTAP test, like every other access change.
4. ☐ **Before the store release: Cloudflare Turnstile on auth.** Supabase Auth
   supports it natively (Authentication → Attack Protection). It is usually
   invisible to the person signing up, so it keeps the "gets through
   onboarding without help" bar. On mobile it needs a small webview component
   to fetch the token, passed as `captchaToken` to `signInWithOtp`, `verifyOtp`
   and `signInWithPassword`: real but small app work, and it changes the
   runtime fingerprint, so it ships in a build, not an OTA. This and the paid
   Resend plan (step 5) are the pair that make an hour of abuse survivable.

**Deliberately deferred until there is evidence:**

- **Limits on Groups or uploads per user.** The comment that prompted this
  section is right that email verification doesn't stop throwaway inboxes. But
  a fake account here can only cost storage, by creating Groups and uploading
  photos, and can read nothing it wasn't invited to. Add limits if storage use
  jumps without new members.
- **Leaked password protection:** needs Supabase Pro (step 5, item 6).
- **Bot protection on the web side:** nothing on the Vercel site takes input
  today. Revisit if the web composer is built. It would be the first public
  writing surface.
- **Honeypots, decoy routes, IP blocklists, a WAF:** see above. Revisit only if
  a server of our own ever appears.

## 11. Post-approval

☐ Fill `appStoreUrl` in `web/config.js` and redeploy, so the site's App Store button
appears instead of the "coming soon" line. (Leave `playStoreUrl` empty until Android
ships.)

---

## Android — deferred

Deferred as of 2026-08-22 to get iOS out first. Nothing here is broken; it's just out
of scope. **Already in place** (no need to redo it):

- `android.package` = `com.catchupcolumn.app` and the adaptive icon in `app.json`.
- The monochrome notification icon (`assets/images/notification-icon.png`).
- `web/.well-known/assetlinks.json` exists with a placeholder fingerprint.
- The bogus `RECORD_AUDIO` permission was removed 2026-08-04 — **verify it hasn't come
  back** when you resume, or Play will force a microphone disclosure.

**What it will need when you pick it back up:**

- Google Play Console enrollment ($25 one-time) and the app record.
- The **FCM v1 service account** via `npx eas-cli credentials` (the Android half of
  step 3's push credentials).
- `assetlinks.json`: replace `REPLACE_WITH_YOUR_APP_SIGNING_SHA256_FINGERPRINT` with
  the Play **app-signing** fingerprint (not the upload key), and add `intentFilters`
  to `app.json` declaring **`www.catchupcolumn.com`** — Google does not follow the
  apex→www 308.
- Android phone screenshots, and the Play **data safety** form from
  `STORE_LISTING.md §7–8`.
- `npx eas-cli build --platform android --profile production` +
  `submit --platform android --latest`.

---

## On-device smoke test

Owned by [PRESUBMISSION_CHECKLIST.md](./PRESUBMISSION_CHECKLIST.md) **Gate 7** —
test accounts, a TestFlight build, and the checks from signup through account
deletion, plus the Guideline 1.2 device scripts (#64–#70). It used to be
duplicated here; it isn't any more.

Two things in it are *also* live ops concerns rather than submission gates,
because both fail silently and Group Zero depends on both: what code the edge
functions are actually running, and whether the cron fires. The next two
sections.

## Deploying edge functions

**Merging deploys nothing.** CI type-checks the functions and renders the email
fixtures, but it never deploys them (nor pushes migrations); Vercel is the only
thing that ships on merge. Every change under `supabase/functions/` has to be
deployed by hand, and a change to `_shared/` has to be deployed to **every
function that imports it** — today that is `compile-editions` and
`publish-edition-now` (`_shared/edition-dispatch.ts`, which pulls in the email
renderer). `unsubscribe`, `delete-account` and `report-story` import nothing
shared.

✅ **`compile-editions` and `publish-edition-now` redeployed from `main`,
2026-09-24 15:46 UTC** (v17 → v18 and v7 → v8). Found that morning: both had
been last deployed 2026-07-11, and four later commits to `_shared/` had never
shipped — so production was sending the **v1 edition email** (orange button,
peach wash, Roboto Slab, taped polaroid) and never pruning dead push tokens.
Verified afterwards by download-and-diff (no drift), `verify_jwt` unchanged, and
the next cron tick answering `200`.

✅ **`compile-editions` redeployed from `main`, 2026-09-28 16:45 UTC** (v18 → v19)
for the 30-minute compile tolerance (#45, bugs.md H2). The first attempt returned
`unexpected deploy status 500: Function deploy failed due to an internal error`
and left v18 untouched (`functions list`: same version and `updated_at`); an
identical retry seconds later succeeded. Verified by download-and-diff (no drift)
and `verify_jwt` still false. `publish-edition-now` didn't change — nothing it
imports did.

✅ **`compile-editions` v20 and `publish-edition-now` v9 deployed from `main`,
2026-10-24**, after migration `20261003154759_multi_photo_posts` was pushed
(production now has all 33). They carry the multi-photo email (#55). All four
live functions were then downloaded and diffed clean against `main`.

✅ **`report-story` v1 deployed 2026-10-31** (#64), a new function, with
`verify_jwt` true (spelled out in `config.toml`).

✅ **`compile-editions` v21 and `publish-edition-now` v10 deployed 2026-11-02**
(#70), after migration `20261101204252_user_blocks` was pushed. That order
matters: a worker deployed first would treat every recipient as having blocked
no one. They leave a blocked writer's stories out of each recipient's email,
and skip an edition with no stories left. These two and `report-story` were
then downloaded and diffed clean against `main`.

✅ **2026-11-14 (#88): all four non-`unsubscribe` functions deployed; 2026-12-03
(LOOP_SPEC): `compile-editions`, `publish-edition-now` and `report-story`
redeployed and diffed clean.** Current versions: `npx supabase functions list --remote`.

☐ **Deploy `unsubscribe` once the confirm page is on the site** (no longer held
for release day). Supabase serves a function's HTML as plain text, so since
2026-12-14 the email's link redirects to `web/unsubscribe/` on the site, and its
button does the unsubscribing. Merge first (that publishes the page), then
deploy. The page's last line names the "Email me each edition" switch, which
build 10 already has:

```bash
npx supabase functions deploy unsubscribe --use-api --remote
```

Then download-and-diff all five functions. Until then, `unsubscribe` differing
from `main` is expected.

**Supabase CLI v3 (since 2026-11-02).** `package.json` pins `supabase` 3.0.0,
so `npx supabase` in a checkout with `npm install` done runs it; CI's
`setup-cli` is pinned to match, so bump both together. (The 2026-11-02
production work above ran on 2.122.1 with `--linked`.) On this page:

- **`--remote`, last**, on every production command. Without it, `db push`,
  `db query`, `migration list`/`repair` and the rest target the local stack.
  `--linked` and `--project-ref` still work but are deprecated.
- **Changes ask first, default No:** `db push`, `functions deploy`,
  `secrets set`, `migration repair`. Answer `y`; in a script pass `--yes` (or
  export `SUPABASE_YES=1`). Piping `echo y |` no longer confirms.
- **Read-only SQL:** `db query --read-only "<SQL>" --remote` runs without a
  prompt. Without `--read-only`, a hosted `db query` asks too.

To deploy after any future change — `config.toml` pins each function's
`verify_jwt` to what production has, so a plain deploy keeps the cron's
secret-based auth working:

```bash
npx supabase functions deploy compile-editions publish-edition-now --use-api --remote   # --use-api: no Docker
```

Do it when no Group is inside its publish window and no edition has a live
delivery claim (`email_claim_at`/`push_claim_at` in the last few minutes) — a
deploy mid-dispatch is the one moment to avoid. Just after a cron tick
(:00/:15/:30/:45) gives you the widest gap.

**How to check what production is running.** `functions list`'s `updated_at` is
accurate, but it can't tell you *what* changed. Download the deployed source into
a scratch worktree and let git diff it against `main` — read-only for
production, and it never touches your checkout. Run it from your checkout, so
`npx` finds the pinned CLI (the scratch worktree has no `node_modules`); the
scratch worktree was never linked, hence `--remote=<ref>`:

```bash
git worktree add --detach /tmp/fn-audit main
for fn in compile-editions publish-edition-now unsubscribe delete-account report-story; do
  npx supabase functions download "$fn" --use-api --workdir /tmp/fn-audit --remote=wvaxfyhihcfilewygtzp
done
git -C /tmp/fn-audit status --short supabase/functions    # empty = production matches main
git worktree remove --force /tmp/fn-audit
```

The downloads share one `_shared/` folder, so if the status isn't empty,
re-download the function you care about on its own before reading the diff.

## Verifying the compile-editions cron

✅ **Last verified end to end 2026-09-22.** The job is active on `*/15 * * * *`,
and `net._http_response` shows a `200` carrying the function's JSON summary on
every tick — so both Vault secrets are present and correct. The compile path is
proven too: the 2026-08-16 edition was compiled at exactly its Group's Sunday
09:00 ET slot (13:00:03 UTC) and emailed six seconds later. Re-run after any
change to Vault, `CRON_SECRET`, or the project URL.

Queries 1, 3 and 4 run without Docker via `npx supabase db query --read-only "<SQL>" --remote`.
Skip query 2 unless 4 fails — it prints the secrets in cleartext.

⚠️ **`cron.job_run_details` showing `succeeded` does NOT mean the cron worked.** The
job body is a `select net.http_post(...)`, and pg_net is *asynchronous* — it queues the
request and returns immediately, so the SQL statement succeeds regardless of what the
HTTP call does. If the `project_url` Vault secret is missing, the URL evaluates to
`NULL` and the POST goes nowhere while the job still logs as healthy. Check the
response table, not just the job table.

Run these in the Supabase dashboard SQL editor, in order:

```sql
-- 1. Is the job scheduled and active?
select jobid, jobname, schedule, active from cron.job
where jobname = 'compile-editions-every-15-minutes';

-- 2. Do both Vault secrets exist, with the right values? (the silent killer)
--    project_url must have NO trailing slash — the job appends /functions/v1/...
--    compile_editions_cron_secret must equal the function's CRON_SECRET, or every call 401s.
--    NB: prints secrets in cleartext; don't screen-share.
select name, decrypted_secret from vault.decrypted_secrets
where name in ('project_url', 'compile_editions_cron_secret');

-- 3. Is it firing every 15 minutes?
select status, return_message, start_time from cron.job_run_details
where jobid = (select jobid from cron.job where jobname = 'compile-editions-every-15-minutes')
order by start_time desc limit 10;

-- 4. Did the HTTP request actually succeed? ← the check that proves it
select id, status_code, content, created from net._http_response
order by created desc limit 10;
```

Reading step 4: `200` → working. `401` → the Vault secret doesn't match the function's
`CRON_SECRET`. `500` "CRON_SECRET is not configured" → the function secret is missing.
**No rows at all** → the request was never queued, almost certainly the missing
`project_url`.

If a secret is absent (use `vault.update_secret` if the row exists but is wrong):

```sql
select vault.create_secret('https://wvaxfyhihcfilewygtzp.supabase.co', 'project_url');
select vault.create_secret('<same value as the CRON_SECRET function secret>', 'compile_editions_cron_secret');
```

To isolate function health from cron wiring, call the function directly. A `200` with
`compiled` / `skipped_no_posts` counts means the function and RPC are fine and any
problem is in the cron/Vault wiring:

```bash
curl -i -X POST https://wvaxfyhihcfilewygtzp.supabase.co/functions/v1/compile-editions \
  -H "Authorization: Bearer $CRON_SECRET" -H "Content-Type: application/json" \
  -d '{"source":"manual"}'
```

⚠️ That curl is *usually* a no-op — `compile_due_editions` only picks up groups whose
`publish_day` is today and whose `publish_time` fell inside the last 15 minutes (in the
group's own timezone), plus a 22-hour duplicate guard. **But if a group is inside its
publish window right now, this really will publish an edition and email every member.**
Check your groups' `publish_day`/`publish_time` first if any are real rather than test
groups.
