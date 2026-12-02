# catchupcolumn.com — static pages

The link targets for the edition email (`WEB_BASE_URL` in the edge functions):

| URL | File | Purpose |
| --- | --- | --- |
| `/` | `index.html` | Pitch page — where "Start one for your people →" lands (via the `/start` redirect). |
| `/start` | `vercel.json` redirect → `/` | Stable colophon URL from sent emails; never change it. |
| `/edition/{id}` | `vercel.json` rewrite → `edition/index.html` | Deep-link bouncer: tries `catchupcolumn://edition/{id}`, falls back to get-the-app buttons. |
| `/join/{code}` | `vercel.json` rewrite → `join/index.html` | The invite link (`buildInviteLink`). Without the app: names the Group (anon `get_invite_preview`: name, cover, description, first names and faces), shows the code with a Copy button and the three steps, and on a phone tries `catchupcolumn://group/join?code=…`. `noindex`. With the app, the universal link opens the join screen instead. |
| `/write/{group_id}` | `vercel.json` rewrite → `write/index.html` | The edition email's "Next edition: Sunday. Write for it →" (LOOP_SPEC §4). With the app, the universal link opens the composer for that Group (`app/+native-intent.tsx`). Without it: says stories are written in the app, the three steps and the store/TestFlight buttons, and on a phone tries `catchupcolumn://post?groupId=…`. Reads nothing about the Group. `noindex`. Plain `/write` works too. |
| `/privacy` | `privacy.html` | Privacy Policy — App Store Connect / Play Console privacy URL, and the in-app `privacyUrl` (`constants/strings.ts`). |
| `/terms` | `terms.html` | Terms of Service — in-app `termsUrl`. |
| `/support` | `support.html` | Support page — App Store Connect Support URL, and the in-app `supportUrl`. |
| `/delete-account` | `delete-account.html` | Web-accessible account-deletion path (required by Google Play's Data safety form). |

The four document pages are hand-authored HTML kept in sync with their Markdown
sources in `docs/` (`PRIVACY.md`, `TERMS.md`, `SUPPORT.md`, `DATA_DELETION.md`).
When you edit a policy, update both the `.md` source and its `.html` page. Clean
URLs (`/privacy` → `privacy.html`) come from `cleanUrls` in `vercel.json`.

`config.js` holds the app scheme, the store URLs, `testFlightUrl` (a TestFlight
public link, shown on the join page only while `appStoreUrl` is empty), and the
Supabase URL and anon key the join page calls `get_invite_preview` with (both
public by design; the app inlines the same two). Store URLs are empty until
the listings are live — the pages show a "coming soon" line instead of dead
buttons. Fill them in when the App Store / Play listings publish.

The join page shows only images from our own Supabase storage (`avatars/`,
`group-covers/`): those columns accept any URL through the API, and an outside
image would tell its host who opened the invitation.

## Deploy (Vercel)

This folder is a plain static site — no build step, no framework. `vercel.json`
holds all routing (`cleanUrls`, the `/start` redirect, the `/edition/*` rewrite);
Vercel reads it from the project's **Root Directory**.

**Git integration (recommended):**

1. Vercel dashboard → Add New → Project → import this repo.
2. **Root Directory: `web`** (this is the key setting — it makes Vercel deploy
   only this folder, not the Expo app at the repo root). Click "Edit" next to
   Root Directory and pick `web`.
3. Framework Preset: **Other**. Build Command: **none / empty**. Output Directory:
   leave blank (files are served from the root of `web`).
4. Deploy, then Settings → Domains → add `catchupcolumn.com` (and `www`) and
   follow Vercel's DNS instructions (A/CNAME or nameservers).

Every push to the default branch redeploys automatically. Because there's no
build, pushes that only touch the app are a no-op redeploy of identical files.

**CLI (one-off / preview):** from the repo root, `vercel --cwd web` (or `cd web &&
vercel`). `vercel --cwd web --prod` promotes to production.

Any static host works — the only host-specific file is `vercel.json`. On
Netlify/Cloudflare Pages the equivalent rules go in a `_redirects` file instead.

## Universal / app links

The association files live at `.well-known/` and ship with this site:

| File | Platform | Content-type |
| --- | --- | --- |
| `.well-known/apple-app-site-association` | iOS (no extension — served as `application/json` via the `headers` rule in `vercel.json`) | `application/json` |
| `.well-known/assetlinks.json` | Android | `application/json` (automatic) |

The AASA opens `/edition/*`, `/join/*`, `/write` and `/write/*` in the app
(`/join/*` added 2026-11-30, LOOP_SPEC §1; `/write` 2026-12-01, §4;
`app/+native-intent.tsx` maps `/join/{code}` to the join screen and
`/write/{group_id}` to the composer). The marketing and legal pages (`/`, `/privacy`, `/terms`,
`/support`, `/delete-account`) intentionally stay in the browser. To route more
paths into the app later, add entries to the AASA `components` array; Android
needs no path list.

**Two owner values gate this, one per platform** (until then the files are
harmless — links just fall through to the `/edition/{id}` bouncer):

1. ✅ **Apple Team ID** — filled 2026-09-24: the appID is
   `6RDS3S724Z.com.catchupcolumn.app`, and `app.json` declares
   `applinks:www.catchupcolumn.com`. iOS takes effect with the first native build
   that carries it (an OTA update can't add an entitlement).
2. **Android signing SHA-256** — replace `REPLACE_WITH_YOUR_APP_SIGNING_SHA256_FINGERPRINT`
   in `assetlinks.json` with your app-signing cert's SHA-256 (colon-separated hex).
   Get it from `eas credentials` (Android) or Play Console → App integrity.

Then wire the app side in `app.json` (iOS done 2026-09-24; Android's
`intentFilters` are still to add). **Use the `www` host, not the apex** — the
apex 308-redirects to `www` on Vercel, and neither Apple nor Google follows
redirects when fetching these files, so `applinks:catchupcolumn.com` would fail
verification silently:

```jsonc
"ios":     { "associatedDomains": ["applinks:www.catchupcolumn.com"] },
"android": { "intentFilters": [{
  "action": "VIEW", "autoVerify": true,
  "data": [{ "scheme": "https", "host": "www.catchupcolumn.com", "pathPrefix": "/edition" }],
  "category": ["BROWSABLE", "DEFAULT"]
}] }
```

(If you'd rather claim the apex, make the apex the primary domain in Vercel so
`www` redirects to it instead, and flip `WEB_BASE_URL` plus `Strings.legal.*`
back to the apex.)

The email's `https://www.catchupcolumn.com/edition/{id}` links then open the app
directly, and the bouncer becomes the no-app fallback — no email or edge-function
changes needed.

**Verify after deploy** (Apple/Google fetch over HTTPS with no redirects — note
the `www`; the apex returns 308, not 200):

```bash
curl -sI https://www.catchupcolumn.com/.well-known/apple-app-site-association | grep -i content-type
# → content-type: application/json
curl -s https://www.catchupcolumn.com/.well-known/assetlinks.json | head
```

Also verify the edition bouncer actually resolves — the rewrite must land on the
clean `/edition` path, not `/edition/index.html`:

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://www.catchupcolumn.com/edition/00000000-0000-0000-0000-000000000000
# → 200 (a 404 means the rewrite destination regressed)
curl -s -o /dev/null -w '%{http_code}\n' https://www.catchupcolumn.com/join/abcd1234
# → 200, same rule for the join page
curl -s -o /dev/null -w '%{http_code}\n' https://www.catchupcolumn.com/write/00000000-0000-0000-0000-000000000000
# → 200, and the write page
curl -s https://www.catchupcolumn.com/.well-known/apple-app-site-association | grep '/join/\*'
```

iOS reads the AASA through Apple's CDN, which can take a day or more to pick up
a change, and a phone fetches it when the app is installed or updated. So a
phone may keep opening `/join/…` in Safari for a while after a deploy; the page
works for that case too.
