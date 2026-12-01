# POSITIONING.md — Friends-first repositioning, retention, and money

**Decision date: 2026-09-14.** This doc is the *why* — the change of direction
made before launch, the bets that follow from it, and the order to take them in.
It deliberately does not hold build steps or store procedure; those live next
door and are listed below.

Steps marked **[owner]** need your accounts, your friends, or your judgment and
can't be done from the repo.

**The neighbours.** Each is the executable half of something argued here, and a
work-item doc gets deleted when its work lands (COPY_PASS.md did, 2026-09-16):

| Doc | What it holds |
| --- | --- |
| [ORGANIZER_PLAYBOOK.md](./ORGANIZER_PLAYBOOK.md) | The one page an organizer follows to start and run a Group. Handed to Group B (§6) as-is. |
| [NUDGE_SPEC.md](./NUDGE_SPEC.md) | §3's build spec — table DDL, RPC, wiring, verification. |
| [LOOP_SPEC.md](./LOOP_SPEC.md) | The pre-test-Group build (2026-11-13): https invite link, the reminder, thin and empty weeks. |
| [LAUNCH.md](./LAUNCH.md) | The submission runbook and the owner's vendor setup. |
| [PRESUBMISSION_CHECKLIST.md](./PRESUBMISSION_CHECKLIST.md) | The tickable gates for submission day. |
| [STORE_LISTING.md](./STORE_LISTING.md) | Store metadata and the privacy questionnaire answers. |

---

## 0. Update — 2026-11-13 (read this first)

A review of the repo, the code and the market, then the owner's decisions. Where
this section disagrees with a later one, this section wins; the later text is
kept as the record of how the thinking got here. §1's audience decision is
unchanged.

### Where things stood

- No real Group has run a week. Group Zero was skipped (§6), which removed the
  trigger for the nudge (§3), write-by-web (§4) and the December test (§5).
- The loop leaks in five places, found in code: the invite link is a custom
  scheme that does nothing without the app; the only push arrives after the
  deadline; empty and one-story weeks pass in silence; an email reader has no
  way in to writing; the archive doesn't show itself building.
- The December test can't run as written. It needed family Groups publishing
  since September, and a Volume is 12 editions.

### Decisions

1. **Real Groups before submission, after the art.** Two or three test Groups
   (the owner's friends, the owner's partner's friends, one family) start once
   the illustration rework lands, and run before or alongside App Store review.
   The illustrations are the difference between a project and a product with an
   identity, so the Groups wait for them. This reinstates the substance of §6
   without its four-week gate. *Owner step:* people outside the team need
   external TestFlight, which means Beta App Review (§6, "how the app gets onto
   their phones").
2. **The wait is spent closing the leaks.** [LOOP_SPEC.md](./LOOP_SPEC.md): an
   `https://www.catchupcolumn.com/join/CODE` invite link with a web page behind
   it; the pre-publish reminder, with §3's "after Group Zero" gate lifted; a
   one-story edition that arrives as a letter; a quiet note to moderators only
   when a week has nothing.
3. **A draft still publishes.** Anything written goes to press at the deadline,
   filed or not. A writer with an unfiled draft gets their own form of the
   reminder, saying it will run as it stands. That needs a `filed_at` on posts,
   which the compiler ignores (LOOP_SPEC §2).
4. **Revenue leads with a monthly printed paper, not the yearly book.** "The
   print edition": a month of a Group's paper, printed and mailed to anyone the
   buyer names, paid monthly. The Volume (§5) stays as the yearly gift. The
   evidence is below. This amends §5's "subscriptions ruled out": charging for
   *access* stays ruled out, permanently; recurring payment for a physical
   object is allowed. Nothing is ever withheld from a Group that doesn't buy.
5. **Two entries on the never list are reopened for testing**, not adopted:
   - **Letters to the editor** — a short reply to a story, written after
     reading, that prints in the next Edition. It is not a comment: nothing is
     delivered until the paper is. The week's delay is the point. Built after
     the test Groups have run a few editions, so the difference is visible.
   - **Sections of the paper** posed by the Group's own people — a question of
     the week, an advice column, a survey, classifieds (§9). The line that
     holds: a prompt from the app is an engagement mechanic; a question from
     one of your people is content. Tested by hand first — the organizer files
     a story titled "Question of the week" and sees whether anyone answers.
     Nothing is built until a test Group picks one up unprompted.

   Likes, reactions, counts, feeds, streaks, app-written prompts and AI writing
   stay permanently out.
6. **First revenue target: any first dollar**, from the family test Group — a
   month printed and mailed by hand, then asking them to pay for the next. The
   earlier $2,000/month arithmetic (§5) stays as the longer view.
7. **Content is the owner's own lane.** Good content in whatever the owner
   likes making, linked back to the app; not positioned against calm or
   friendship apps. §7's community plan is not the growth plan. Nothing to
   decide until the join page and a store link exist, since until then a view
   has nowhere to go.

### The evidence behind decision 4

Gathered 2026-11-12 from search results; several sites could not be read
directly, so **check every price on the live site before relying on it.**

- **Famileo** — a monthly printed family gazette mailed to a grandparent, about
  $9.99/month in the US. One secondary source reports 260,000+ subscribing
  families and about €14M revenue in 2024; profitable since 2020.
- **Chatbooks** Monthly Minis and **Neveo** sell monthly print at about $10.
- **Storyworth** and **Remento** charge $99 a year, renewing. No one was found
  selling a single book with no renewal.
- **No friend-group product was found making meaningful money from print.**
  This supports "friends distribute, families pay" (§5).
- **Letterloop** — the nearest friend-group neighbour — charges $5/month per
  group for a question-and-answer email. No revenue figures found.
- **One source says Storyworth launched a monthly "Family Newsletters" product
  in August 2026.** Unconfirmed; if true, the family side has a large
  competitor, and the newspaper form and the friend-group entry matter more.
- **Rough arithmetic for $4,000/month** (conversion rates are guesses): one $95
  Volume per Group per year needs about 960 books and 4,800–9,600 active
  Groups; a $10 monthly print edition needs 600–800 subscriptions and
  3,000–8,000 active Groups. The monthly paper also earns from a Group's first
  month, not its twelfth edition.
- **Unknown, and the first owner step:** what one short colour paper costs to
  print and post. Run Lulu's calculator and order one book and one short paper
  (Newspaper Club and Mixam print from one copy).
- **On replies:** observational studies of newsgroups and Stack Exchange found
  newcomers who got any reply were more likely to post again. That is the case
  for letters; it is not proof.
- **On group decay:** Cocoon closed on cold start (it only worked once the
  whole circle joined); Dick Costolo's Chorus closed because people hide from
  their group once they fall behind. Hence the reminder's rule of naming who
  has written and never who hasn't, and the empty-week note going to
  moderators only.

### Order of work

1. Now, while the art is in progress: build LOOP_SPEC; order test prints.
2. Art lands: start the test Groups; submit to the App Store.
3. After three or four editions: read the participation readout, tune the
   reminder's lead time, try a section by hand, then build letters.
4. Second month of the family Group: mail a printed month by hand and ask for
   payment for the next.

---

## 1. The decision

**Catch Up Column is for post-grad friend groups first, families second.**

The previous target audience — "older adults (grandparents, older parents)" —
was a demographic, not a community. It isn't reachable: grandparents don't
gather anywhere you can post, and neither do families. Every install would have
depended on finding one determined organizer with no way to find them.

The new framing, in two parts:

- **The unit of use is the friend group.** 6–10 people who were close in one
  place and now live in five states. The pain is not "we don't care" — it's
  "there is no occasion." The group text is dead or it's memes. Instagram
  reports that they exist, not how they are.
- **The community is the movement.** People consciously trying to leave the
  attention economy without losing their friends in the process. That community
  *is* findable, has shared language and a canon, and its members are exactly
  the organizers who will start a Group and drag six friends in. The six friends
  never need to have heard of the movement.

**Why this and not the alternatives:** the owner is a genuine member of this
community and has the pain personally (friends scattered across America, family
in two states). The diaspora and sibling-caregiver segments score higher on pain
and willingness to pay, but the owner is not a member of either, and pretending
otherwise is the most reliable way to fail.

**The pitch, for reuse across copy:**

> You have eight people you'd take a bullet for, scattered across five states.
> You haven't really talked in four months. Not because you don't care —
> because there's no occasion.

**What is already true and should be marketed as the point:** there are no
likes, no reactions, no comments, and no follower counts anywhere in the schema
or in any of the 24+ migrations. That isn't a missing feature; it's the thesis,
already shipped. `STORE_LISTING.md` buries the line that should be the headline:
*"No feeds to scroll. No strangers. No ads. Just the people you choose,
catching up."*

### What does NOT change

**No schema rewrite, no redesign, no rename.** The product is right; the words
around it point at the wrong people. Families stay first-class, the accessibility
floor stays exactly where it is, and both of those are now binding policy in
CLAUDE.md → Target Audience rather than a decision recorded here.

### Why the comparable products died

Storyworth (§5) is a monetization comp, not a product comp. The product comp is
the private-friend-group app, and that category has produced no durable
business. Path — the best-known attempt, deliberately capped at 50 friends and
once valued near $500M — shut down in 2018. Cocoon raised VC through Y
Combinator in 2019 on explicitly the same premise, "dedicated software for your
most important group chat."

> **Verification note, 2026-09-14.** An earlier draft of this section asserted
> that Cocoon shut down and that Geneva was absorbed. Path's shutdown is
> documented; those two outcomes were *not* confirmed by research and should not
> be repeated as fact. What research did confirm is the claim that carries the
> weight here: **no private-friend-group social app was found with meaningful
> direct revenue.** See §5 for what that implies.

They fail for one shared reason — **nothing brings people back between events.**
The app is a place you have to remember to go, and a small private group
generates no ambient reason to go there.

The structural answer here is already shipped, and stating it explicitly changes
what to prioritize: **the retention surface is the edition email, not the app.**
The edition arrives on a schedule whether or not anyone opens the app; the app
is the composer and the archive. Two consequences:

- §3's nudge is push-only by design, but a member with no push token is then
  invisible to the only mechanism that reaches people *between* editions. That's
  a real hole, not a rounding error.
- §4 (write-by-web) matters more than its "gated on evidence" status implies. If
  email is the retention surface and this community is app-averse by identity,
  the app is the weakest link in the chain. Also check whether inbound email is
  available on the current Resend plan — "reply to this edition to write next
  week's entry" is cheaper than a magic-link composer and matches the
  community's stated preference better.

---

## 2. Work item — the copy pass (friends + family) — ✅ landed 2026-09-16

The product no longer assumes the Group is a family. `constants/strings.ts`, the
Group-create and onboarding screens, the profile screen, `web/index.html`, the
store listing, `design/BRAND.md` §8 and the `frontend-design` skill all follow
CLAUDE.md's **Audience vocabulary**, and `components/invite-family-card.tsx` is
now `invite-card.tsx`. `docs/COPY_PASS.md` held the checklist and was deleted
when it landed, as designed.

Three things worth keeping out of the git log:

- **The Group-name placeholder rotates.** `Strings.groupCreate.nameExamples`
  alternates "The Sunday Dispatch" and "The Williams Family Weekly" by day via
  `dailyPick` (Home's rotating deck lines, which used the same helper, were removed 2026-11-08). Neither audience reads as
  the afterthought, and nobody had to pick a winner.
- **The store listing now leads with the line that was buried.** "No feeds to
  scroll. No strangers. No ads." is the first line of the full description
  rather than the third paragraph — §1's point that the absence of engagement
  mechanics *is* the pitch.
- **The subtitle is settled: "A newspaper by your people"** (§9, 2026-09-16).
  The sharper candidate, "The opposite of a feed", moves to the promotional-text
  field — that one updates without a review cycle, so it's the cheap place to
  A/B the harder pitch after launch.

**Not covered by the pass, and still true:** the privacy policy and terms say
"family and friends", which is the sanctioned explicit form, and the accessibility
floor keeps its "grandparent clause" name (§1).

---

## 3. Work item — the pre-publish nudge (the retention feature)

**Status: does not exist. Highest retention-per-line-of-code item on the board.
~~Sequenced after Group Zero, not during it.~~ Gate lifted 2026-11-13 (§0): it
is built before the test Groups start, per [LOOP_SPEC.md](./LOOP_SPEC.md).**

### Why this is the priority

Friend groups die from a specific failure: two people skip a week, the edition
lands thin, everyone reads the signal, and it's over by week four. Families
tolerate a quiet week because the relationship is permanent; friend groups don't,
because the group only exists as long as the ritual does. **Churn is the single
biggest risk to the friends-first bet, and the nudge is the direct answer.**

Right now nothing tells anyone the deadline is coming. Push exists, but only
fires *after* an edition publishes — which is exactly too late to affect it.

### What it is, in four constraints

The build spec — table DDL, RPC signature, wiring, checklist — is
**[NUDGE_SPEC.md](./NUDGE_SPEC.md)**, which gets deleted when it ships. The four
decisions in it that are strategy rather than implementation:

- **It rides inside `compile-editions`.** No new cron, no new function, no new
  secret. The retention feature costs one function call.
- **Push only, never email.** Email is the edition's channel; a second weekly
  email cheapens the one that matters and invites unsubscribes that also kill
  edition delivery. The cost is that a member with no push token is invisible to
  the only mechanism reaching people *between* editions — a real hole, and §4 is
  what closes it.
- **Positive social proof only, binding.** Report who *has* written, never who
  hasn't. No counts of missing people, no streaks, no urgency. This community
  uninstalls over an engagement-mechanic smell, and the line between "a warm
  nudge" and a streak counter is the whole product.
- **48h is a guess.** Group Zero produces the real number for free — see §6,
  "Also collect."

### The adjacent question: what does a thin edition look like?

Empty editions are already skipped (`skipped_no_posts`) — correct. But an edition
where exactly one person wrote still publishes, and for a friend group that's the
moment the ritual either survives or visibly fails. **Decide deliberately:** a
one-story edition should read as a letter, not as a failure. That's a design task
in the reader and the email, worth doing before launch and independent of the
nudge.

---

## 4. Work item — write-by-web (decide after Group Zero)

**Status: not started. Gated on evidence.**

Today you cannot write without the app: `web/` serves edition permalinks and the
legal pages only. For this community specifically that's a real problem —
you're asking self-identified digital minimalists to install an app to fix their
app problem, and that objection is identity-level, not convenience-level.

The structural answer is a **magic-link web composer**: everyone already gets a
weekly email; let the email be the way in. Participation without installing
anything, and the app becomes optional for the friends who won't install it.

Infrastructure is mostly there — Vercel deployment, Supabase Auth (magic links
are a built-in flow), the storage buckets, and the edition permalink route.

**Do not build this on speculation.** Run Group Zero (§6) first and read the
number off the editions 1–2 (any channel) vs. editions 3–4 (app required)
delta — that's a measured drop-off, not a self-reported headcount. If 2+ of 8
fall out when the app becomes mandatory, build it. If nobody does, it's a
distraction.

Note that §1 ("Why the comparable products died") argues this is more load-
bearing than a gated experiment usually is: if the edition email is the real
retention surface, the app is the weakest link in the chain, and this is the
item that removes it.

Secondary benefit if built: it also fixes the nudge's "no push token" gap, since
a web-only member can be reached by a link.

---

## 5. Work item — monetization

**Status: planning only, now backed by research (2026-09-14). Ads costed and
rejected 2026-09-15 — see "Ads" below. Amended 2026-11-13 (§0): a monthly
printed paper now leads, the Volume follows as the yearly gift, recurring
payment for a physical object is allowed, and the December test below cannot
run as written.**

### How this section got here

Print → deferred → print again, in one day. The deferral was on the reasoning
that a physical product means sourcing a manufacturer, COGS, shipping and returns
— a second business for a solo founder. That concern was legitimate, and research
answered it: print-on-demand makes "find a manufacturer" an API key. Recorded
because the reversal is what makes the rest of this section trustworthy.

A fourth position was raised and closed on 2026-09-15: **advertising**, on the
reasonable-sounding ground that newspapers carry ads and even the paid NYT does.
It was costed rather than waved off, and it lost on arithmetic before it ever got
to taste. The numbers are below, because a one-line refusal is how a decision
gets relitigated every six months.

### The constraint (unchanged, and it still binds)

Post-grads will not pay a monthly subscription to talk to their friends. The
community being courted is actively hostile to paying for connection — it's a
large part of what they're leaving. **Any plan that charges the six friends
kills the network before it forms.** Every option below is filtered through this.

### What the research found

| Company | Model | Result |
| --- | --- | --- |
| **Storyworth** | $59 / $109 / $199 a year; weekly prompt email → hardcover | **$1.5M ARR, bootstrapped**, no outside funding, ~10 people, founded 2011 |
| **Remento** | $99/yr, AOV $119; prompts → hardcover | **$620k in its first 10 months**, projecting $4.6M; **$16 to print and ship**, ~86% gross margin |

Both are one storyteller answering prompts, with the book bought *for* them by
an adult child. Both are family/legacy products. **No friend-group social app
was found with meaningful direct revenue.**

Three more numbers that shape the decision:

- **Freemium conversion is 2–5% at median**; RevenueCat's day-35 figure is
  **2.1% for freemium against 10.7% for a hard paywall**. A supporter tier that
  withholds nothing lands at the bottom of that range or below.
- **Marco Polo does roughly $800k/month** on a group-video app with an explicit
  "no ads, no selling your data" stance, monetized on *conveniences* — playback
  speed, background listening, custom emoji, a family plan — never on gating the
  core. Proof the thesis and revenue can coexist. Not proof it can happen soon;
  that is years of scale.
- **Gift businesses run 40–60% of annual revenue in Q4.** If the artifact is the
  path, the calendar is most of the strategy.

### The premise that was wrong: print operations

Lulu's Print API has **no setup fees, no handling fees, no inventory and no
minimum order**. They print, bind, package and dropship to 200+ countries, and
you pay per copy at order time. There is an Order Import tool built specifically
for fulfilling a batch of preorders. Remento's $16 print-and-ship against a $119
order is what this looks like in practice.

"Find a manufacturer" is an API key. The deferral in position (2) was answering
a problem that print-on-demand already solved.

**Two caveats, both real.** Full-colour interiors cost 3–5x black-and-white per
page, and a colour hardcover can run ~6x a B&W novel; one estimate for a colour
photo hardcover was €25–35. This product is photo-bearing, so Remento's $16
likely reflects tight format control rather than what we would pay.
- [ ] **Run Lulu's own calculator against a real trim size and page count before
      trusting any number in this section.** Nothing here is costed until that
      happens.

### Friends distribute; families pay

The research splits a thing this doc had been conflating. **Do not reverse §1.**

- **Friend groups remain the distribution strategy.** The reasoning in §1 holds:
  the owner is a member, the community is findable, and he is not a member of
  the family-caregiver world. That is about where users come from.
- **Families are the revenue.** They have the proven gift purchase, the Q4
  occasion, the higher AOV, and two companies demonstrating it. The product
  already serves them first-class — CLAUDE.md mandates it — so this costs
  nothing in positioning and requires no new audience work.

The paid artifact is aimed at the family Group first. A friend-group volume can
exist too; it just won't be what pays first.

### The differentiator, in one sentence

Storyworth and Remento are **one elder answering prompts**. Catch Up Column is
**a whole family writing to each other every week.** CLAUDE.md lists writing
prompts as a permanent non-feature, so their model isn't available to copy and
shouldn't be wanted — "everyone's year, in their own words" is a different
object from "Grandma's memoir."

### The ladder

| Tier | Price | Notes |
| --- | --- | --- |
| **The paper** | Free forever — unlimited Groups, members, editions, archive | Nothing is ever withheld from anyone |
| **Digital volume** (PDF, 12 editions) | $39 | ~100% margin; also the cheap test of whether the object sells at all |
| **Printed volume** (hardcover, Lulu) | **$89–99** | ~$55–70/copy pending the calculator run |

Any member of a Group can buy — this was the owner's call, and it matches the
social dynamic better than organizer-only. **One *digital* volume per Group per
period**, priced for the Group rather than per person: a PDF is trivially shared
and pretending otherwise would just add DRM anxiety for no revenue. **Printed
copies are per person** — as many as a family wants, at $89 each (settled
2026-09-16; see "The December arithmetic").

An earlier draft of this section priced the digital volume at $29. That was well
under market for the category — the comps sit at $59–199 with $119 as a working
AOV. Start at $39 and raise; prices go up as the product improves.

### Why this is the faster path, in one comparison

At $89 with roughly $30 of COGS, **$2,000/month needs about 400 volumes a year**
— and if Q4 seasonality holds, more than half land in an eight-week window.

The same $2,000/month from a $5/month subscription needs 400 paying organizers,
which at a 3% conversion rate implies roughly **13,000 active Groups**.

Same revenue, **~25x difference in the user base required.** That is the entire
argument for the artifact over the subscription, and it's why "in-app
monetization" as a frame was the wrong target rather than merely a slow one.

### The payment rail

Unchanged from the earlier analysis, and the artifact model keeps it simple:

- **Sell on the web via Stripe, not in the app.** A physical book is a physical
  good, which Apple directs *away* from IAP; a PDF sold in-app would be a
  digital good and would attract IAP, so sell both the same way and keep the
  buy flow out of the app entirely.
- **The edition email is the sales channel.** It is already the retention
  surface (§1), it arrives weekly, and the Volume offer belongs in the footer of
  edition twelve. Apple's rules govern what the app does; an email is not the
  app. The practical constraint is simply **no "Buy the Volume" button in the
  UI**. Spec for the offer block itself: "The house ad" below.
- **RevenueCat stays a "no"** (§11). It wraps StoreKit for digital in-app
  purchases, which is not what this sells.

### The house ad — the only advertisement the paper carries

The Volume offer is an ad in our own newspaper, and it should look like one.
That is the whole of what survives the ads question: **the form, not the
advertiser.** A ruled classified box set in the paper's own type is native to a
newspaper in a way a banner never is — so build that, and keep 100% of the
revenue with nobody to report metrics to.

Today the edition email ends with the colophon (`renderColophon` in
`supabase/functions/_shared/edition-email.ts`) — printer's mark, "written by
{group}, printed by Catch Up Column", and "Start one for your people". The
Volume offer is a **separate block sitting immediately above** it, in the
classified register rather than the colophon's italic whisper.

Spec:

- **Cadence.** Renders only when `payload.edition_number % 12 === 0`. Never on
  any other edition. A Group that hasn't reached twelve editions never sees it,
  and a Group that has just read its twelfth is being offered the thing it just
  finished making.
- **Form.** A hairline-ruled box — `INK_SOFT` at 1px, no fill, no shadow, width
  matched to the post column. This is the one boxed element permitted in an
  email that otherwise forbids cards, and it is permitted *because* it is a
  classified, visibly not part of the editorial matter.
- **Type.** Kicker in Jost 11px / 2px letter-spacing / uppercase, vermilion —
  the existing kicker role and the one place the accent is licensed. Headline in
  Lora. Body in Lora **16px**: the accessibility floor applies here too, this is
  copy meant to be read.
- **Copy, in the paper's own voice.** No marketing register, no urgency, no
  countdown, no "limited time":

  > **THE VOLUME**
  > Twelve editions, bound.
  > Everything {group_name} wrote from No. {n−11} to No. {n}, printed and posted
  > to whoever you like. $89.
  > *Order the volume →*

  Anchor the copy to edition numbers, not to "this year" — twelve weekly
  editions is a quarter, and §9 hasn't settled whether a volume is 12 or 52. The
  edition-number framing is true under either answer.

- **Link.** Plain `https` to a Stripe Payment Link on `WEB_BASE_URL`, untracked
  and unredirected — the same rule as every other link in the email. No UTM, no
  click wrapper, no pixel. If we ever need to know which Groups converted,
  Stripe's own checkout metadata carries it without instrumenting the email.
- **Apple.** Load-bearing and unchanged: this lives in the email only. **No "Buy
  the Volume" button anywhere in the app UI.**
- **The floor.** If the block ever reads louder than the members' writing above
  it, it is wrong and gets quieter. This is `renderColophon`'s standing rule
  ("it must never shout over your people") extended to the block above it.

**Build it only after the December test passes.** The manual version is a Stripe
Payment Link pasted into a personal email, and that is what December uses.

### Ads — costed and rejected, 2026-09-15

The instinct was worth costing: newspapers carry ads as a structural element,
and the NYT runs them against a paid subscription. It does not survive contact
with the numbers.

**What the NYT comparison actually shows.** FY2025: total advertising revenue
**$566.0M**, digital roughly 73% of it (~$413M), against ~12.21M digital-only
subscribers — **~$34/subscriber/year, about $2.82/month** — versus digital-only
ARPU of **$9.68/month**. At the most successful subscription newspaper in the
world, with a direct ad-sales organisation, advertising is **~23% of per-user
digital revenue** — and that $2.82 is earned across dozens of impressions a
month (daily app, Games, Cooking, Wirecutter). An edition arrives **once a
week**: ~4.3 impressions per member per month. Same model, an order of magnitude
less inventory per person.

The deeper mismatch is whose attention is being sold. The NYT sells strangers an
audience gathered around journalism it paid to produce. Our inventory is one
member's letter to seven friends.

**The arithmetic.** One slot per edition, 8-member Groups, against the same
$2,000/month target used above:

| Scenario | CPM | Rev / Group / mo | Groups for $2,000/mo |
| --- | --- | --- | --- |
| Direct-sold premium, 2 slots, every open | $25 | $1.20 | ~1,700 (13,600 people) |
| Remnant / programmatic, 1 slot, 60% open | $3–5 | ~$0.14 | ~14,000–19,000 (110k–155k people) |
| Printed volume, for comparison | — | — | ~2,000–3,000 Groups at 15% attach |

The top row is not available to us. The practical floor for *any* sponsor
interest is 1,000–2,000 engaged subscribers **in a clear commercial niche**;
~2,500 for basic ad opportunities, 25,000+ for real brands. "Eight friends from
college, now scattered across five states" is not a niche — it is the absence of
one. The realistic row is the one that applies, and it needs roughly **10x the
users of the print path for the same money**.

In one line: at the *optimistic* CPM, **one $89 volume is worth about four years
of ad revenue from that Group.** At the realistic CPM, about thirty-five years.

**Three blockers that are structural, not aesthetic.**

1. **You cannot sell what you cannot count.** `edition-dispatch.ts` records
   `emailed_at` and nothing else — no open pixel, no click redirect, no
   per-recipient log. CPM sales require all three. Building them means building
   the tracking layer that `docs/PRIVACY.md` and `web/privacy.html` promise in
   writing does not exist. The measurement apparatus is the product's negation.
2. **It degrades the only retention channel there is.** §1 concluded the edition
   email *is* the retention surface. Gmail Primary placement averages **57.8%**
   with **37.7%** diverted to Promotions, and ad markup, promotional formatting
   and tracked outbound links are primary triggers. That is the product's entire
   delivery mechanism wagered for ~$0.15 per member per month.
3. **Adjacency cannot be controlled.** A member writes that their mother went
   into hospice; a mattress ad renders below it. The only fix is scanning the
   content to place against it — reading private letters — which is the
   forbidden data model. Note that Meta, with every incentive to do otherwise,
   put WhatsApp ads in Status and Channels and kept personal messaging ad-free.
   An edition is personal messaging.

**And the promise is already made in writing.** "No ads" is the line §2 says
should *lead* the store listing (`STORE_LISTING.md`), and the privacy policy
states it twice. Marco Polo does ~$800k/month with "no ads, no selling your
data" as its pitch. In this category the refusal is an asset with revenue
attached, not a cost — retracting it at launch would spend the one thing the
product has before it has users.

Sources: NYT FY2025 10-K and Q4 2025 release; beehiiv and Paved newsletter CPM
benchmarks; SponsorPriceIQ sponsor thresholds; Gmail inbox-placement benchmarks;
WhatsApp ads rollout coverage, Dec 2025.

**What survives:** the form, not the advertiser — "The house ad" above. The
other newspaper-shaped idea this raised, a member-written classifieds section,
is a *content* decision rather than a revenue one and is logged in §9.

### The December test [owner]

*Not reachable in 2026 (§0): no Group has twelve editions to print. Its manual
method — lay out by hand, sell by payment link, record the attach rate — carries
over to the first hand-mailed print edition.*

The calendar is the plan. Q4 is the revenue event and there are roughly ten
weeks left in it. A print renderer, a Lulu integration and a checkout flow do
not fit in that window — so don't build them.

Do it by hand instead. This is the manual stage, and it is the only version that
produces revenue in 2026:

- [ ] Get Group Zero running now (§6), with **two to three family Groups** — the
      number the arithmetic below settles on.
- [ ] Late November: take the editions that exist, lay out a volume manually,
      upload the PDF to Lulu's website by hand, order copies.
- [ ] Invoice directly or send a Stripe Payment Link. No renderer, no API, no
      integration, no code.
- [ ] Pass condition: **five copies sold at $89** — revised 2026-09-16 from "five
      *families*", since a family can now buy more than one (see "Settled" below).
      That's ~$450, proof the object sells, and a finished spec for the renderer
      that would otherwise have been built on speculation. If nobody bites, that
      was learned in six weeks for the price of a few book orders.
- [ ] Record the **attach rate** — copies per paying family. One versus three is
      the difference between a $2,000/month path and a $6,000/month one, and
      December is the only place it gets measured this year.

### The December arithmetic

**Corrected 2026-09-16.** The pass condition above and the Group Zero plan in §6
were written separately and don't reconcile.

A volume is bound from a Group's own editions. So every December buyer has to be
a family Group that has been publishing since roughly now — a family recruited in
November has nothing to print. **The number of family Groups running by the end
of September is a hard cap on December revenue**, and the original plan started
one against a pass condition of five. The decision below closes that gap.

### Settled 2026-09-16: extra printed copies sell

**A family can buy more than one printed copy, at $89 each.** This was the open
decision that set the size of September's recruiting, and it is now closed.

The ladder's "one volume per Group per period" stands **for the PDF** — a digital
file is trivially shared, and DRM would cost more in goodwill than it recovers.
A hardcover is a different object: it has real per-copy COGS, and three siblings
each wanting their own copy is precisely the Storyworth gift dynamic this whole
section is built on. Selling a second and third copy withholds nothing from
anyone, so it does not touch the rule that keeps this compatible with the
audience — everything charged for is an object, not access.

**What it changes:**

- **The December pass condition is now five paid copies, not five paying
  families.** Those can come from two or three family Groups.
- **Recruiting target: two to three family Groups publishing by roughly the end
  of September**, down from three to five. One can be your own. This is the
  number §6's Groups C1–Cn refers to.
- **Ask the multi-copy question explicitly** when you take the week-2 deposit.
  "Would your brother want his own?" is a different question from "do you want
  one," and the answer is worth more than the $20 — it tells you whether the
  attach rate per family is one or three, which is the difference between a
  $2,000/month path and a $6,000/month one.

**What it does not change.** The per-copy price stays $89 — no bulk discount
until there is evidence anyone wants three. And it stays one *edition range* per
volume: copies two and three are the same book, not a second quarter's.

**The remaining unknown is attach rate, not permission.** Nothing above is
costed until Lulu's calculator has been run (§9), and a three-copy family is
three times the COGS as well as three times the revenue.

The deposit link in §6 runs in week 2 regardless. It is the same question asked
ten weeks earlier for $20 instead of $89, and it is not capped by any of this.

### Open work, after December

- [ ] Print renderer: editions → print-ready PDF. Reuse the email renderer's
      layout logic. **Build only if the December test passes.**
- [ ] Lulu Print API integration, replacing the manual upload.
- [ ] Revisit price against real orders. Raise before adding tiers.

### Explicitly not doing

Ads of any kind — third-party advertising, sponsorships, sponsored posts, a
patron line, affiliate placements, and every other arrangement where someone
outside the Group pays to appear inside its edition. Costed and rejected above;
do not reopen without new numbers. The house ad is not an exception to this — it
sells our own object and answers to nobody.

Also: engagement-based anything. Charging readers for access. Selling data.
Paywalling group size. Paywalling the ritual itself. All of these are the thing
this community is fleeing, and the privacy policy already promises the absence
of most of them in writing.

Note what the ladder above never does: **nothing is ever withheld from a Group
that doesn't pay.** Everything charged for is an object, not access. That is
what keeps this compatible with an audience leaving monetized connection.

---

## 6. Work item — Group Zero [owner]

**Status: ~~not started. This is the validation gate for everything above.~~
Skipped — owner decision, 2026-10-24.** No Group Zero run, so no external
TestFlight and no Beta App Review: the app goes straight to App Store review
once the illustration rework lands and the presubmission checks pass (§8). The
plan below is kept as written. **Partly reinstated 2026-11-13 (§0):** two or
three test Groups start when the art lands, without the four-week gate.

The app has never been run on real people — everything to date is seed data. A
weekly-ritual product whose ritual has never been lived once is not ready to
submit, and this costs nothing to fix.

### Before you start — how the app gets onto their phones

**Decided 2026-09-29 (owner): Group Zero runs on the app from edition 1,
through TestFlight.** The point of showing friends the concept is that they try
the whole thing and say what they think, so the app has to be there from the
first week, not the third. Expo Go dropped remote push support in SDK 53, and
the app depends on `expo-notifications`, so that means a real build:

- [x] **[owner] Apple Developer enrollment — done 2026-09-22.** It was the
      multi-day wait this bullet warned about; LAUNCH.md step 7.
- [ ] **TestFlight external testing, by public link, is the distribution
      channel.** Not EAS internal distribution: that means collecting eight
      device UDIDs from eight non-technical people, and iOS 16+ makes each of
      them turn on Developer Mode. And not the App Store, weighed the same day:
      it is one step easier for a friend (no TestFlight app to install first),
      but it is public, it puts the current drawings on a store page (the
      2026-09-25 decision says no store release with them), it needs the full
      listing — the screenshots don't exist yet — and it gives up TestFlight's
      built-in feedback: a tester screenshots the app, taps *Share Beta
      Feedback*, and the note reaches App Store Connect with the device details.
      The App Store stays where §8 puts it, after Group Zero and the
      illustration rework.
- [ ] **Edition 1 waits on the build.** There is no off-app buffer any more.
      The first production build — the first release build this project has
      ever made, the first on SDK 57, and the upload that locks the bundle ID —
      and Apple's TestFlight review of it are the critical path (LAUNCH.md
      steps 7–8). Recruiting doesn't wait on it; start the asks now.
- [ ] **The owner's phone first.** As the account holder the owner is an
      *internal* tester, and internal builds skip the TestFlight review, so the
      app reaches the owner's phone as soon as the build finishes processing —
      for demos in person, and for the device checks (PRESUBMISSION Gates 5 and
      7) before any friend installs it.
- [ ] **iPhone only.** Android is deferred (LAUNCH.md). A member on Android can
      read every edition by email and send entries by text (below), but can't
      use the app — note who they are, so the install numbers aren't misread.

**Install friction — ✅ addressed 2026-09-16.** Password sign-in used to be the
only way in, which is the wrong ask for a grandmother in a family Group and for a
digital minimalist without a password manager. A 6-digit emailed code is now the
default for both signing in *and* signing up, so **a new account never involves
inventing a password.** Passwords work for anyone who sets one from Profile (optional since 2026-09-25, §9),
behind "Use a password instead". Built on `signInWithOtp`/`verifyOtp` — no new
vendor, and the same primitive §4's web composer would need.

Three things worth knowing before Group Zero:

- **It is a code, not a magic link — and that was forced.** Supabase sends both
  through the same call; a link would have to hand back to the app, which needs
  universal links, which need the Apple Team ID you get at enrollment. The code
  needs none of that and works today.
- **Both email templates carry the code** — Magic Link (sign-in) and Confirm
  signup (sign-up), verified against production 2026-09-22 with a never-used
  address. LAUNCH.md step 5.
- **It improves "Posting for someone who hasn't installed" below.** You no longer
  have to set or communicate a password for the accounts you create by hand —
  they type their email, get a code, and land with the right byline. That was the
  clumsiest step in the whole Group Zero setup.

### Run two groups, not one

- [ ] **Group A — you as organizer.** Your actual scattered friends. Do the
      recruiting, feel the friction. Create the Group in the app and send each
      person the TestFlight link and the invite code; they sign up and join on
      their own, so onboarding and invites get tested too (decided 2026-09-29).
- [ ] **Group B — someone else as organizer.** Recruit one person who is not you
      to start their own Group with their own friends, from week 1, in parallel.
      **Hand them [ORGANIZER_PLAYBOOK.md](./ORGANIZER_PLAYBOOK.md), not a verbal
      briefing.** The playbook's own opening says why, and its last section lists
      what they report back — the short version is that briefing them in person
      re-inserts you into the experiment and tests the person instead of the
      process. If they fail while following the page, distribution is the broken
      thing; if they fail because there was no page, you learned nothing.
- [ ] **Groups C1–Cn — two to three families.** §5 bets that families are who
      buys the artifact, and there is no family Group to test that against. One
      can be your own; the other one or two are recruiting work that happens this
      month or not at all — a family recruited in November has nothing to print.
      (The number came down from three–five when extra printed copies were
      settled on 2026-09-16; §5, "The December arithmetic.")

Group B is not a nice-to-have. If nobody but you will do the recruiting work,
that is the business — and it is far cheaper to learn in week 2 than in month 6.

### Isolate the two failures

A thin edition has two very different causes — *the ritual doesn't hold* and
*people wouldn't install the app* — and they call for opposite responses. Don't
let them blur:

- [ ] **Editions 1–2: the app is there, but any channel still counts.** If
      someone won't install (or can't — Android), take their entry by text and
      put it in for them — but **not under your own account.** See "Posting for
      someone who hasn't installed" below; the naive version silently ruins the
      edition. This keeps "didn't install" from reading as "didn't write".
      (Until 2026-09-29 these two editions were to run with no app at all; this
      fallback is what survives of that plan.)
- [ ] **Editions 3–4: require the app.** The delta between the two halves *is*
      the install-resistance number, and it feeds the §4 decision much better
      than a headcount does.

### Posting for someone who hasn't installed

**Added 2026-09-16.** "Paste it in yourself" does not work the way it reads, and
the failure is silent.

Post inserts are gated on `author_id = auth.uid()`
(`supabase/migrations/20260426000000_rename_columns_to_groups.sql:146`) and every
reading surface renders the author's own name next to their avatar
(`components/edition-brief-column.tsx:38`,
`components/story-article.tsx:40-47`).
Pasting six friends' entries from your own account produces an edition where
all six stories are bylined *you*, with your face on each one. That isn't a thin
edition, it's a wrong one — and it corrupts the exact signal Group Zero exists
to read.

**Create their account instead.** For anyone who hasn't installed, the
organizer is the app. **Since 2026-09-24 this is the operator script `scripts/group-zero/`
(usage in its README).** It replaces the dashboard, SQL and "sign in as them"
steps that used to be here. The last one meant keeping a password for every
member, because sign-in is an emailed code you can't receive. Every command is a
dry run until `--apply`:

- [ ] `add-member --group <invite code> --email … --name "Their Name"` for each
      member who hasn't installed. It creates a confirmed account with no
      password, bylined with their name rather than the email's local part, and
      adds them as a contributor.
- [ ] `post-for --group … --email … --body @entry.txt [--title …] [--photo …]`
      writes their entry under their own name. It updates their draft instead
      of adding a second story, and refuses within 30 minutes of the publish
      slot.
- [ ] `list --group …` shows who is in and what's waiting for the edition.
- [ ] To set up a Group for someone else to moderate:
      `create-group --name … --moderator <their email> --timezone <theirs>`,
      then `add-member` for their people. Verified end to end against
      production 2026-09-25 (throwaway Group, then cleaned up; PR #40's
      comment). It was how Group B would start (decided 2026-09-24, when there
      was no build before about week 3). **Superseded 2026-09-29:** Groups A
      and B are created in the app by their organizers, and their people join
      by invite code, which tests onboarding and invites — the parts of the app
      most worth a friend's feedback. `create-group` stays the path for a Group
      that has to start before its organizer has the app.
- [ ] **Read the results with `scripts/group-zero/readout.sql`** (read-only;
      usage in its header): the writing pass condition per Group, when in the
      week people write relative to the slot (tests the nudge's 48h guess), and
      each member's install date from their first `push_tokens` row.

Two things fall out of this that are worth more than the convenience:

- **A holdout still gets every edition.** Recipients are every
  `group_members` row with `email_subscribed = true`
  (`supabase/migrations/20260711000000_edition_email_payload_images.sql:69`) —
  install status is not consulted anywhere. So `add-member` a holdout **before
  edition 1**: someone who never joins by invite code isn't a member and gets
  nothing. §1 says the retention surface is the email, not the app; a holdout
  who keeps reading with zero installs is evidence for that claim.
- **You get a cleaner install-resistance number.** For a holdout the account is
  already waiting, so installing is just signing in — they type their email and
  get a code (the app verifies it the same way whichever button they tap).
  *When each person does it* is a per-person date rather than the 1–2 vs. 3–4
  headcount delta; read it from their first `push_tokens` row (the app
  installed and notifications allowed), not `last_sign_in_at`, which your own
  sign-ins as them also move. Tell them the account is waiting; don't make them
  create one.

### Pass condition

Four consecutive editions, and all three of these:

- [ ] **≥5 of 8 members write at least twice** across the four editions. (The
      earlier bar — 3 distinct writers per edition — is 37% participation, from
      the founder's own friends, with the founder actively nagging. If that
      counts as passing, it fails at scale.)
- [ ] **≥6 of 8 read the edition**, every edition. Writing is only half the
      ritual; a newsletter nobody reads is dead even when three people write.
      **Measured by asking — decided 2026-09-24.** At week 4, ask each member
      which editions they read. Resend's open tracking stays **off**: it is a
      pixel, and §5 and the privacy policy promise the email carries none. At
      eight people, asking is cheap and honest; its weakness is recall, so ask
      per edition ("did you read the one with X's trip?"), not "did you read
      them?". (§9 has the question as it was raised.)
- [ ] **At least one post in weeks 3–4 arrives unprompted** — written without
      you reminding that person. Unprompted contribution is the only real signal
      in the exercise; everything else can be manufactured by nagging.

If it dies, diagnose *why* before shipping. The most likely cause is the missing
nudge (§3) — but "forgot" and "declined" look identical in the data and need
opposite fixes, so establish which one before building anything.

### Also collect, while you're in there

- [ ] Query `posts.created_at` in the Supabase SQL editor to see *when* in the
      week people actually write — that distribution tells you whether 48h is
      the right nudge lead time.
- [ ] Note every place the copy says "family" and it felt wrong to your friends.
      Free user research on §2.
- [ ] **Take a deposit in week 2**, before any print work exists. Revised
      2026-09-16: the earlier version of this bullet asked the question — "at
      the end of the quarter I'll turn these into a real hardcover — $89, want
      one?" — and a verbal yes about an object that doesn't exist yet, given to
      a friend, is the weakest data in this document. Send a **Stripe Payment
      Link for a $20 deposit against the $89 volume** instead. A hosted link
      takes fifteen minutes, needs no integration, and is already the December
      rail (§5). Refund anyone who changes their mind; the refund rate is itself
      a finding.
- [ ] Send it to a family Group *and* a friend Group. §5's open question is
      whether the artifact sells to both or only to families, and this answers
      it ten weeks before the December test does, for the cost of one link.
- [ ] Watch whether anyone pays **without hesitating**. That, not the $20, is
      the signal — and note that this is the only price signal the product
      produces all quarter. The paper is free forever by design (§5), so
      participation in Group Zero tells you nothing about willingness to pay.
      Don't let a ritual that holds get read as demand for an object.

---

## 7. Work item — community presence [owner]

Where the organizers are. Join as a person, months before mentioning the app.

- **r/nosurf, r/digitalminimalism, r/dumbphones** — the core; self-identified
  and discussing this exact problem weekly
- **Light Phone owners** — highest-signal group that exists: people who paid
  ~$300 to escape the feed and then discovered they'd lost the thread with
  their friends. Acute version of the pain, proven willingness to pay
- **Cal Newport's audience** — *Digital Minimalism* readers, the podcast, the
  adjacent Substacks. They've already bought a book about this
- **are.na** — you're already there; anti-algorithmic by design and its members
  are this person
- **Substack essayists on internet exhaustion** — dense, interlinked, and they
  have distribution
- **The leaving moment** — people publicly announcing "deleting Instagram,
  here's my email." Highest-intent signal available, and it's dated

**Rules of engagement:**
- [ ] Pick **two**, not six. Contribute for weeks before you mention the app.
- [ ] Never post a launch announcement into a community you haven't
      participated in. It will go badly and it's not recoverable.
- [ ] Expect "another app to fix apps." The honest answer is the positioning:
      *it wants twenty minutes a week and then it goes away.* Have it ready.
- [ ] **Do not launch to Product Hunt or indie-maker circles** because it's
      comfortable. You'll get makers who install, admire the typography, never
      start a Group, and churn — and you'll misread the spike as traction.
      Applause from your community is not demand from your market.

---

## 8. Sequencing

1. **Done 2026-09-14** — ~~fix the post-image resolution cap (§5)~~, plus the two
   pieces of tooling that protect the Group Zero signal: crash reporting and OTA
   updates. See §11.
2. **Done 2026-09-22** — ~~Apple Developer enrollment (§6)~~. The multi-day tail
   is behind us. What it unblocks now runs on its own clock: the Team ID into the
   universal-link files, the APNs push key, and the first TestFlight build,
   which Group Zero runs on from edition 1 (decided 2026-09-29, §6). LAUNCH.md
   steps 2, 3 and 8. *(Group Zero skipped 2026-10-24: that build now goes to
   App Store review.)*
3. ~~**Overdue — start Group Zero now** (it was "this week" on 2026-09-14; no Group
   Zero Group exists as of 2026-09-24): Group A, Group B, and the family Groups
   (§6). It's the long pole; every week of delay is a week of evidence you don't
   have. Recruiting the Group B organizer has its own lead time, so start asking
   now. Since 2026-09-29 edition 1 waits on the TestFlight build (§6), so the
   build is on the critical path too; the recruiting doesn't wait for it.~~
   **Skipped — owner decision, 2026-10-24** (§6).
4. **Settled 2026-09-16** — ~~the extra-copies question and the family-Group
   count~~. Extra printed copies sell at $89, which brings the recruiting target
   to two–three family Groups (§5, "The December arithmetic"). What still expires
   is the recruiting itself: a family Group not publishing by roughly the end of
   September cannot be a December buyer.
5. **Done 2026-09-16** — ~~the copy pass (§2)~~.
6. **Weeks 1–4** — community presence (§7). Also long-pole; standing accrues
   slowly and can't be bought later.
7. **Week 4, not weeks 2–3** — the nudge (§3), and only if Group Zero showed
   people *forgetting* rather than declining. Shipping it mid-run was the
   earlier plan and it's the wrong order twice over: it's a fix for a churn
   mechanism nobody has observed yet, and it destroys the clean four-edition
   baseline you're trying to read. *(Keyed to Group Zero's weeks; with Group
   Zero skipped 2026-10-24 it has no trigger yet.)*
8. **Week 4** — decide on write-by-web (§4) from the editions 1–2 vs. 3–4 delta.
   *(Same: that delta was Group Zero's.)*
9. ~~**After 4 clean editions**~~ **Once the illustration rework lands and the
   presubmission checks pass** (owner, 2026-10-24: Group Zero skipped) — App
   Store submission (resume LAUNCH.md). Multi-photo posts ship in it (owner,
   2026-10-24).
10. **Late November — the December test (§5).** Hand-made volumes, uploaded to
   Lulu by hand, sold by invoice or Payment Link. This is the only revenue item
   with a deadline attached: Q4 is 40–60% of annual revenue for gift products,
   and the window closes. Everything else on this list can slip a week; this
   can't.

### Deliberately deferred

- **The print renderer and the Lulu API integration** — but *not* the printed
  volume itself, which is back on as the primary revenue path (§5). December's
  volumes get laid out and uploaded by hand. Build the automation only once
  someone has paid for the manual version.
- **Any payment rail beyond a Stripe Payment Link.** A hosted link needs no
  integration and takes fifteen minutes. IAP and RevenueCat stay off the table
  entirely — the artifact is sold on the web (§5, §11).
- **App Store submission** — a launch with no retention mechanism spends your one
  shot at organic attention. The enrollment was the exception and landed
  2026-09-22 (§6); everything downstream of it in LAUNCH.md stays paused, and the screenshots want
  friend-group sample content anyway, which Group Zero produces for free.
  *(Superseded 2026-10-24: the owner skipped Group Zero, and submission follows
  the illustration rework and the presubmission checks — item 9.)*
- **Android** — already deferred per LAUNCH.md (2026-08-22). Unchanged.

---

## 9. Open questions [owner]

- [x] ~~Subtitle~~ — **settled 2026-09-16: "A newspaper by your people"** (26 of
      30 chars). "The opposite of a feed" was the sharper line but carries no
      keyword weight; it belongs in the promotional-text field instead, which
      updates without a review cycle. In `STORE_LISTING.md` §2.
- [x] **How is "≥6 of 8 open the edition email" measured?** — **decided
      2026-09-24: ask each member at week 4; open tracking stays off** (§6 pass
      condition). The question as raised: §6's pass condition leaned on Resend's open reports, but
      open tracking is a tracking pixel, and §5 (plus the privacy policy's "no
      tracking of any kind") promises the email carries none. Either turn it on
      and change those promises, or measure reading another way — asking each
      member at week 4 is cheap and honest at eight people. Raised 2026-09-24.
- [ ] Is weekly the right cadence for friend groups, or does biweekly retain
      better? Weekly is the brand and the routine is the stated point — but
      Group Zero is the only way to find out, and the schema already supports
      per-group scheduling.
- [x] **Should a code-only account be able to attach a password later? Yes —
      decided 2026-09-25 by the owner**, ahead of the "after Group Zero" this
      entry originally asked for. A password is optional, set from Profile,
      never in onboarding and never prompted (NN/g: *"offer users the option to
      later attach a password… Users should not, however, be forced"* —
      <https://www.nngroup.com/articles/passwordless-accounts/>).
      **What outweighed the earlier "leaning: don't":** that leaning rebutted
      only NN/g's repeat-login-speed argument. It missed three things. (1) Email
      is the only way back in today, and it can fail on the project-wide
      100/hour cap, the shared Resend budget, or a spam folder — a password is
      the one sign-in that needs no delivered email. (2) Every account already
      *has* a password: GoTrue stores a random one for code sign-ups
      (`magic_link.go`) as well as for `admin.createUser`, and "Forgot
      password" let anyone set a real one. The question was never whether, but
      whether the path is designed or accidental. (3) The password path must
      stay anyway for the App Review demo account (guideline 2.1(a): *"must not
      expire"*).
      **What shipped** (`lib/auth.ts` → `setPassword`, `app/(auth)/set-password.tsx`):
      no current password is ever asked for — a code-only person can't know the
      random one — and an emailed code proves identity instead, only when GoTrue's
      Secure password change refuses a session over a day old. "Forgot your
      password?" is now the ordinary code sign-in followed by choosing a new
      one; the reset link and its deep-link token handoff are gone. Sign-out is
      this device only. iOS `webcredentials` is declared so Keychain saves and
      suggests the password.
      **Numbers, decided the same day:** minimum 8 characters, a blocklist, and
      no composition rules (OWASP ASVS 5.0 6.2.1; NIST 800-63B-4 asks 15 of a
      single-factor password, but the account's floor is its inbox either way,
      and a common or reused password — which length doesn't catch — is the
      real threat). The blocklist was meant to be Supabase's leaked-password
      check (ASVS 6.2.12, L2), but that needs Pro and the project is on Free
      (2026-09-28). So it's the 3,000 most common passwords of 8+ characters,
      bundled and checked in the app (`lib/common-passwords.ts`, ASVS 6.2.4,
      L1). That catches common passwords but not a reused, uncommon one; turn
      the dashboard check on too if the project moves to Pro. Codes valid 10 minutes (NIST §3.1.3.2, ASVS 6.5.5; GoTrue limits
      wrong guesses per IP only, so lifetime is the one lever). Dashboard steps:
      LAUNCH.md step 5 → "Passwords and code lifetime".
      **Still open, deliberately:** email change (the address *is* the account,
      and school addresses lapse after graduation), and passkeys — Supabase's are
      experimental (supabase-js ≥ 2.105, no documented React Native path). Note
      that neither standard counts email as an authenticator at all (NIST
      §3.1.3.1, ASVS 6.3.6), so an email-first app can meet them only in spirit.
- [ ] What does a volume actually cost to print at *our* specs? Everything in
      §5's ladder is uncosted until Lulu's calculator has been run against a real
      trim size and page count. Colour interiors are 3–5x B&W per page, so this
      could move the price materially.
- [ ] How many editions make a volume worth $89? Twelve is a quarter and fits
      the feedback loop, but 12 editions × 3 writers is ~36 posts, which may be a
      pamphlet rather than a book. Mock one up before committing to the number.
- [ ] Does the friend-group volume sell at all, or is the artifact a
      family-only product? §5 bets families pay first; the friend-group version
      is untested and may need a different object entirely.
- [ ] Classifieds: should an edition carry a short ruled section of member-written
      one-liners — "Sarah's looking for a roommate in Chicago", "Dan's band plays
      Nov 3"? It came out of the ads question (§5) and is the most
      newspaper-shaped thing we aren't doing. It is content, not an engagement
      mechanic, and it is free. The risk is drift: a section that accumulates
      starts to behave like a feed, which is the one shape the product forbids.
      Decide after Group Zero, on whether anyone actually wants it.
- [ ] Does the revenue window survive contact with Group Zero? If the ritual
      doesn't hold for four weeks with your own friends, monetization timing is
      the wrong thing to be optimizing.

---

## 10. Risks

An index, not an argument — each row points at the section that actually handles
it. Read it as a check that nothing on the board is unowned.

| Risk | Owned by |
| --- | --- |
| Friend groups churn after 2–3 editions | §3 (the nudge) + the thin-edition design; §6 proves or disproves it before launch |
| Community is app-averse by identity | §4 (write-by-web), decided off a measured drop-off rather than a headcount |
| Awareness ≠ adoption — forums enjoy discussing the problem more than solving it | §7: membership first, organizers recruited one at a time, never by announcement |
| Post-grads won't pay | §5: never charge them for access. Sell an object; withhold nothing |
| Monetization drifts toward paywalls — the exact register this community left | §5's ladder charges only for objects; CLAUDE.md's Non-features is the backstop |
| Ads get relitigated every six months | §5, "Ads — costed and rejected": the arithmetic is written down so the answer doesn't depend on taste. Do not reopen without new numbers |
| The artifact is a family product; the primary audience is friend groups | §5, deliberate: friends distribute, families pay. But if friend-group volumes never sell, revenue scales with the *secondary* audience — worth knowing early |
| Print economics don't survive colour photo pages | §5 is uncosted until Lulu's calculator is run; December uses real orders at real cost |
| The TestFlight build slips, and edition 1 with it | §6: since 2026-09-29 Group Zero runs on the app from edition 1, so there's no off-app buffer — the first production build (never yet made, first on SDK 57) and its TestFlight review are the critical path. Recruiting runs in parallel; a Group that can't wait can still start by email with `create-group` |
| Family users feel abandoned by the new copy | §2: generalize, don't replace — rotate examples, keep the accessibility floor |
| Launching before retention is proven | §8: Group Zero gates submission |
| No organizer exists except you | §6's Group B. If nobody will take the role, the broken thing is distribution, not the product — and that changes what to build next |
| A crash reads as "they lost interest," corrupting Group Zero's only signal | Sentry, wired 2026-09-14 (§11) — inert until the DSN is in the EAS environment (LAUNCH.md step 10) |

**Retired.** *Photos accumulate below print DPI* — closed 2026-09-14; uploads are
now 2600px/q0.9 with a single compression pass. The general form still stands:
check for irreversible defaults *before* real data arrives, not after.

---

## 11. Tooling decisions

Recorded so they don't get re-litigated. Three vendor questions came up
2026-09-14; two were "no," and the answers turn on facts about this repo rather
than on the merits of the products.

### Landed 2026-09-14

- **Crash reporting — Sentry** (`@sentry/react-native`, config plugin in
  `app.json`, init in `app/_layout.tsx`). Deliberately the narrowest possible
  setup: crashes and unhandled errors only, `tracesSampleRate: 0`, no session
  replay, `sendDefaultPii: false`, and a `beforeBreadcrumb` that strips query
  strings so Supabase group/post ids don't ride along. Disabled in dev and
  no-ops when `EXPO_PUBLIC_SENTRY_DSN` is unset. **[owner] setup is LAUNCH.md
  step 10.** **`docs/PRIVACY.md` was updated in the same change** — it previously claimed
  "no third-party SDKs," which Sentry makes untrue. `docs/STORE_LISTING.md`'s
  privacy-label and data-safety answers still need the owner to re-check
  "Diagnostics → Crash Data" before submission.
- **OTA updates — `expo-updates` + EAS Update.** `eas.json` already declared
  `preview` and `production` channels, but `expo-updates` wasn't installed, so
  those fields were inert. Now wired with `runtimeVersion.policy: "fingerprint"`
  (safer than `appVersion` — a JS update can't land on a build with mismatched
  native code). During a four-week live run this is how a typo or a crash gets
  fixed without a TestFlight round trip.
- **Print-resolution fix** — see §5.

### Decided against

- **Clerk, replacing Supabase Auth — no.** The security surface here is RLS and
  `SECURITY DEFINER` RPCs, not credential handling, and three migrations are
  dedicated to hardening exactly that. Clerk touches none of it. What it *would*
  touch: every policy resolves identity through `auth.uid()` off the Supabase
  JWT, `users.id` is keyed to `auth.users.id`, `prepare_account_deletion` walks
  that relationship, and the service-role edge functions assume it. That's the
  highest-risk refactor available in this repo for zero user-visible change.
  The real auth improvement was passwordless sign-in, which Supabase already does
  and which landed 2026-09-16 — see §6.
- **RevenueCat — no, and the condition that would have revived it is gone.** It
  wraps StoreKit and Google Play Billing, so it only matters for digital in-app
  purchases. It became briefly relevant when monetization moved in-app, and
  stopped being relevant again when research moved it back to a physical
  artifact sold on the web (§5). A printed book is a physical good, which Apple
  directs away from IAP. Keep the buy flow out of the app and this never comes
  back.
- **Product analytics (PostHog, Amplitude, Mixpanel) — no.** Eight users and a
  SQL editor. Resend already reports edition-email opens, which is the one
  retention metric that matters (§6) — *but only if open tracking, a pixel, is
  switched on, which §5 says the email never carries. Unresolved; §9.*
- **Stripe — yes, but only as a hosted Payment Link.** Fifteen minutes, no
  integration, no webhook, no code. A real Stripe integration earns its keep
  somewhere north of 50 orders; until then, manual invoicing teaches more.
- **A print partner API (Lulu, Blurb, Peecho, Mixam) — not yet, but Lulu is the
  chosen one.** Its Print API has no setup fees, no handling fees, no inventory
  and no minimum, and it dropships to 200+ countries; there is also an Order
  Import tool built for batch-fulfilling preorders. That combination is what
  made §5 reverse the print deferral. **The integration still waits** — December's
  volumes get uploaded through Lulu's website by hand, and the API only earns
  its keep once the manual version has sold.
- **A push vendor — no.** Expo Push is free and already working.
