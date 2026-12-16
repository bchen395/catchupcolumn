/**
 * Central registry for user-facing copy.
 *
 * All text shown in empty states, error states, push notifications, and other
 * cross-screen UI lives here so it can be tweaked or localized in one place.
 * Per-screen copy that's only used once can stay inline; this file is for
 * strings that are reused, sensitive to tone, or might need translation later.
 */

export const Strings = {
  brand: {
    name: 'Catch Up Column',
    masthead: 'CATCH UP COLUMN',
    tagline: 'Your weekly newsletter, made together.',
  },

  // Hosted legal/support pages (also entered in App Store Connect / Play Console).
  // Use the www host: the apex 308-redirects to www on Vercel, so linking the
  // apex costs an extra round trip before the page paints.
  legal: {
    privacyUrl: 'https://www.catchupcolumn.com/privacy',
    termsUrl: 'https://www.catchupcolumn.com/terms',
    supportUrl: 'https://www.catchupcolumn.com/support',
    // Profile's link to the support page, so contact details are inside the app.
    supportLink: 'Help & support',
    supportEmail: 'support@catchupcolumn.com',
  },

  // Reporting a story. Groups are private and invite-only, so this is a rare
  // path — the language stays calm and non-accusatory, and the action is a
  // quiet link rather than a button (BRAND §9). The report sends from inside
  // the app (the report sheet → lib/report.ts → the report-story function);
  // the drafted email is only the fallback when sending fails.
  report: {
    link: 'Report this story',
    linkHint: 'Opens a short form to tell our team about this story',
    sheetTitle: 'Report this story',
    sheetIntro: 'Tell us what’s wrong, if you like. We’ll see the story’s details either way.',
    noteLabel: 'What’s wrong? (optional)',
    send: 'Send report',
    cancel: 'Cancel',
    // No time promise here (owner, 2026-12-14): the 24 hours lives in the App
    // Review notes, the Terms and the support page (docs/MODERATION.md).
    sent: 'Thanks for letting us know. We’ll take a look.',
    done: 'Done',
    failed: 'We couldn’t send that just now.',
    retry: 'Try again',
    emailInstead: 'Email us instead',
    emailSubject: 'Reporting a story in Catch Up Column',
    // Sits above the details block in the drafted email when the reporter
    // hasn't written a note in the sheet.
    emailIntro:
      'Please tell us what’s wrong with this story, and we’ll take a look:',
    // Shown when "Email us instead" finds no mail app to hand the draft to.
    noMailTitle: 'No email app found',
    noMailBody: (address: string) =>
      `Please email us at ${address} and we'll take a look.`,
  },

  // "Take down this story" — the moderator's other quiet line at the foot of a
  // story (BRAND §9 → Moderation affordances). The confirmation says plainly
  // what can't be undone: the story is gone for everyone, emails already sent
  // stay sent, and only their photos stop showing.
  takeDown: {
    link: 'Take down this story',
    linkHint: 'Asks you first, then removes it for everyone in the Group',
    title: 'Take down this story?',
    body: (group: string) =>
      `It comes out of the edition for everyone in ${group}, and its photos are deleted. Emails that already went out can’t be unsent, though the story’s photos will stop showing in them. This can’t be undone.`,
    // Stands in for the Group's name if it hasn't loaded.
    groupFallback: 'this Group',
    confirm: 'Take it down',
    keep: 'Keep it',
    failed: 'We couldn’t take this story down just now. Please try again.',
    notModerator: 'Only the Group’s moderator can take down a story.',
    // Heard by screen readers as the reader closes on the front page.
    done: 'The story was taken down.',
  },
  // One-way block (BRAND §9 → Moderation affordances). "Block {first}" sits
  // at the foot of anyone else's story; "Blocked" and "Unblock" on their row
  // of the Group page. `name` is always a first name.
  block: {
    link: (name: string) => `Block ${name}`,
    linkHint: 'Hides their stories from you',
    title: (name: string) => `Block ${name}?`,
    body: (name: string) =>
      `You won’t see ${name}’s stories in the app anymore, even in past editions, and they’ll be left out of your edition emails from now on. ${name} won’t be told. You can unblock them from the Group’s page.`,
    confirm: 'Block',
    cancel: 'Cancel',
    // Heard by screen readers as the reader closes on the front page.
    done: (name: string) => `You’ve blocked ${name}. Their stories are hidden from you.`,
    tag: 'Blocked',
    unblock: 'Unblock',
    a11yUnblock: (name: string) => `Unblock ${name}`,
    unblockTitle: (name: string) => `Unblock ${name}?`,
    unblockBody: (name: string) =>
      `${name}’s stories will show up for you again, past editions included.`,
    failed: 'We couldn’t do that just now. Please try again.',
  },

  loading: {
    default: 'Setting the type…',
    inbox: 'Pulling this week’s edition…',
    edition: 'Inking the page…',
    // The press-variant loader's line while publish-now compiles and delivers.
    publishing: 'Printing this week’s edition…',

    // Skeleton announcements. A screen reader hears one of these in place of
    // the whole placeholder page, so each says what is arriving — warm and
    // plain, never 'loading content'.
    home: 'Fetching your front page…',
    groups: 'Gathering your Groups…',
    group: 'Opening this Group…',
    story: 'Turning to the story…',
    profile: 'Finding your desk…',
    composer: 'Getting your page ready…',
    invite: 'Opening your invitation…',
  },

  // Screen-reader labels for the shared back button (components/back-button).
  nav: {
    back: 'Go back',
    backToFrontPage: 'Back to the front page',
  },

  // Shown in place of the app when a new account's profile couldn't be saved
  // at sign-in (bugs.md L3). Rare, and it lands on someone who has just
  // entered their first code, so it says what to do and never sounds broken:
  // try again, or sign out, or write to us.
  profileSetup: {
    title: 'Your account is almost ready',
    body: (supportEmail: string) =>
      `We couldn’t finish setting it up just now. Check your connection and try again. If it keeps happening, email us at ${supportEmail}.`,
    retry: 'Try again',
    signOut: 'Sign out',
  },

  // Sign-up and sign-in share one deck (UI_PASS §2, the owner's words).
  auth: {
    emailCodeDeck: (codeLength: number) =>
      `We’ll email you a ${codeLength}-digit code — no password needed.`,
  },

  // Agreeing to the Terms at sign-up (App Review Guideline 1.2). Apple asks that
  // people affirmatively agree to terms that rule out objectionable content and
  // abusive users, so the agreement is the button itself: the note names it
  // ("tapping Agree"), and `agreeCta` must keep saying "Agree" to match.
  terms: {
    // Short on purpose (UI_PASS §2): the zero-tolerance rules live in Terms
    // §4–5, which the Review Notes point to.
    note: 'By tapping Agree, you accept our Terms and Privacy Policy.',
    termsLink: 'Terms',
    termsLinkHint: 'Opens the Terms of Service in a browser inside the app.',
    privacyLink: 'Privacy Policy',
    privacyLinkHint: 'Opens the Privacy Policy in a browser inside the app.',
    agreeCta: 'Agree and email me a code',
  },

  // A Group's row on the Groups tab (UI_PASS §7): faces, then when the next
  // edition comes out. Never who has or hasn't written.
  groupsList: {
    nextEdition: (day: string, time: string) => `Next edition ${day}, ${time}`,
    memberCount: (n: number) => `${n} ${n === 1 ? 'member' : 'members'}`,
  },

  // StatusBanner kicker lead-ins (BRAND §9) — warm small-caps voices, never
  // technical. Success wears the info dress; the words carry the good news.
  banner: {
    info: 'A quick note',
    success: 'All set',
    error: 'Something went wrong',
  },

  empty: {
    inbox: {
      title: 'Nothing to read yet',
      body: 'No editions yet — write something for your Group this week!',
      cta: 'Write a post',
    },
    groups: {
      title: 'No Groups yet',
      body: 'Create a Group to start your group’s newsletter, or ask someone for their invite code to join theirs.',
    },
    postNoGroups: {
      title: 'No Groups yet',
      body: 'Join or create a Group before writing your first post.',
      cta: 'Go to Groups',
    },
    edition: {
      title: 'This edition is empty',
      body: 'No one wrote in this week. Check back next edition!',
    },
    profile: {
      title: 'Sign in to see your profile',
      body: 'Your profile shows your display name and avatar.',
    },
  },

  error: {
    generic: {
      title: 'Something went wrong',
      body: 'Please try again in a moment.',
      cta: 'Try again',
    },
    network: {
      title: 'Can’t reach the press',
      body: 'Check your connection and try again.',
      cta: 'Try again',
    },
    inboxLoad: 'We could not load your editions right now. Pull down to try again.',
    groupsLoad: 'Could not load your Groups. Pull down to try again.',
    postLoad: 'Could not load your post. Pull down to try again.',
    postSave: 'Something went wrong. Please try again.',
    postDelete: 'Could not delete your post. Please try again.',
    editionLoad: 'Could not load this edition. Try again in a moment.',
    profileLoad: 'Could not load your profile right now.',
    profileSave: 'Could not save your profile. Please try again.',
  },

  // Home's time-aware greeting (BRAND §8) — NYT's "You" hub warmth, no
  // engagement mechanics. Falls back to a nameless greeting pre-profile.
  greeting: {
    morning: (name: string) => (name ? `Good morning, ${name}` : 'Good morning'),
    afternoon: (name: string) => (name ? `Good afternoon, ${name}` : 'Good afternoon'),
    evening: (name: string) => (name ? `Good evening, ${name}` : 'Good evening'),
  },

  // Home's copy. The rotating motto and the "Write for this week" block were
  // removed on 2026-11-08 (UI_PASS §3): the write lines had drifted into
  // writing prompts, which the app never poses (CLAUDE.md → Non-features).
  home: {
    // The hero's kicker: "Hot off the press" while it's unread, then
    // "Latest edition" once you've opened it.
    kicker: 'Hot off the press',
    kickerRead: 'Latest edition',
    // One line per other Group with an unread edition, under the hero.
    alsoNew: 'Also new:',
    alsoNewAction: (groupName: string) => `${groupName} →`,
    // The this-week strip's quiet link, shown only until you've written.
    writeYours: 'Write yours',
    // The hero slot before a Group's first edition exists — a coming-soon
    // front page (the one sanctioned illustration hero: no member photos yet).
    firstEdition: {
      kicker: 'Your first edition',
      headline: 'The presses are warming up',
      deck: 'Everything your people write this week becomes your first edition.',
    },
    // Folio line under the hero story, small caps: group · week · story count.
    folio: (groupName: string, weekOf: string, storyCount: number) =>
      `${groupName} · ${weekOf}${storyCount > 1 ? ` · ${storyCount} stories` : ''}`,
  },

  // The Editions tab shows each Group's latest few editions, then this link
  // to the Group's full list (UI_PASS §4).
  editionsList: {
    allEditions: (count: number) => `All ${count} editions →`,
    allEditionsHint: (groupName: string) => `Opens every ${groupName} edition`,
    groupTitle: 'All editions',
  },

  // The weekly-ritual voice. Home's dateline strip, the composer's
  // anticipation line, and the filed stamp all talk about the same upcoming
  // edition, so their copy lives together — keep the phrasing in one register
  // (warm, concrete, never urgent).
  thisWeek: {
    dateline: (day: string, time: string) => `Next edition · ${day} at ${time}`,
    noBylines: 'No stories yet this week — yours could be the first.',
    bylinesYouOnly: 'Your story is in for this week.',
    bylines: (names: string, plural: boolean) =>
      `${names} ${plural ? 'have' : 'has'} written this week`,
    bylinesAddYours: ' — there’s still time to add yours.',
    // day arrives as "today", "tomorrow", or a weekday name.
    composerSubtitle: (day: string) => `Your story will run in ${day}’s edition.`,
    composerSubtitleEditing: (day: string) => `Editing your story for ${day}’s edition.`,
    filedStamp: (day: string) => `Filed for ${day}’s edition`,
    newFlag: 'New',
  },

  // The composer (BRAND §9): one page — an optional headline, then your
  // writing with photos set into it — a small "Done" at the top right, and a
  // tools-only bar (photo, today's date) with the quiet save status. You
  // "file" a story, you don't "save a form": autosave is the safety net, and
  // the first Done of the week presses the FILED stamp.
  compose: {
    done: 'Done',
    a11yDoneHint: 'Saves your story and closes the page.',
    // The leading button (HIG → Sheets: pair Done with a way out). It never
    // throws words away — the page autosaves — so it's Close, not Cancel.
    close: 'Close',
    a11yCloseHint: 'Saves what you’ve written and closes the page.',
    leaveUnsavedTitle: 'Your latest words didn’t save',
    leaveUnsavedBody: 'Check your connection and try again, or leave and lose the last few changes.',
    leaveUnsavedStay: 'Keep writing',
    leaveUnsavedLeave: 'Leave anyway',
    headlinePlaceholder: 'Add a headline',
    bodyPlaceholder: 'What’s been happening this week?',
    // A story is writing first — the first save needs some words.
    needsWords: 'Write a few words before filing your story.',
    addPhoto: 'Add a photo',
    // Beside the photo icon once there's a photo: "1/4". Spoken as "1 of 4 used".
    photoCount: (n: number, max: number) => `${n}/${max}`,
    a11yPhotosUsed: (n: number, max: number) => `${n} of ${max} used`,
    // What a tap on the dimmed photo button says at the limit.
    photoLimit: (max: number) => `Up to ${max} photos in a story`,
    insertDate: 'Insert today’s date',
    removePhoto: 'Remove photo',
    retryPhoto: 'Try again',
    photoFailed: 'This photo didn’t upload.',
    // The bar's quiet status line, most important first.
    autosaveError: 'Couldn’t save — your words are still here',
    photoFailedStatus: 'A photo didn’t upload',
    photosWaitForWords: 'Photos save once you’ve written a few words',
    uploadingPhotos: (count: number) => (count === 1 ? 'Adding your photo…' : 'Adding your photos…'),
    saving: 'Saving…',
    saved: 'Saved',
    removePostLink: 'Remove this week’s post',
    removePostTitle: 'Remove this week’s post?',
    removePostBody:
      'Your story and its photos will come out of this week’s edition. You can write a new one any time before it goes out.',
    removePostCta: 'Remove',
    cancel: 'Cancel',
    // Screen-reader names for the pieces of the page.
    a11yStory: 'Your story',
    a11yStoryAfterPhoto: (n: number) => `Your story, after photo ${n}`,
    a11yPhoto: (n: number, total: number) => `Photo ${n} of ${total}`,
    a11yPhotoUploading: 'uploading',
    a11yPhotoFailed: 'didn’t upload',
    a11yPhotoHint: 'Double-tap to select it.',
    a11yPhotoSelected: (n: number, total: number) =>
      `Photo ${n} of ${total} selected. Press delete again to remove it.`,
    a11yPhotoRemoved: 'Photo removed.',
  },

  // The edition's closing folio — a newspaper's "end of the page, on purpose"
  // mark. `brand` and `folio` print on every edition; `nextEdition` is the
  // forward-looking loop line shown only on a Group's most-recent edition (the
  // same day/time facts as Home's dateline, in a warmer register). Printing it
  // under an archived edition would be wrong, so the screen gates it.
  colophon: {
    brand: 'Catch Up Column',
    folio: (n: number) => `No. ${n}`,
    // day arrives as "today"/"tomorrow"/weekday; time as "9 AM" / "9:30 AM".
    nextEdition: (day: string, time: string) => `The next edition arrives ${day} at ${time}.`,
  },

  // The push copy actually sent lives server-side (Deno can't import this
  // file): "Your Group is ready!" in supabase/functions/_shared/
  // edition-dispatch.ts, the reminder before the deadline ("Two days to
  // press", LOOP_SPEC §2) in _shared/loop-notices.ts. Keep the registers in
  // step with Strings.thisWeek.
  push: {
    editionReady: {
      title: 'Your Group is ready!',
      body: (groupName: string) => `This week’s ${groupName} edition just came off the press.`,
    },
  },

  // The invitation moment — the join screen's two modes (code entry and the
  // "special edition" invitation) plus the auth screens' pending-invite
  // banner. This whole flow is a first impression for someone who may not
  // have the app yet, so every line stays warm and person-to-person.
  invite: {
    kicker: 'You’re invited',
    introManual: 'Someone saving you a seat? Ask them for the invite code on their Group’s page.',
    codeLabel: 'Invite code',
    codePlaceholder: 'e.g. A1B2C3',
    findCta: 'Find my Group',
    // names arrives pre-joined ("Martha, Dave and 2 others"); plural picks
    // is/are. The joining logic lives with the avatar byline in invite-hero.
    membersLine: (names: string, plural: boolean) =>
      `${names} ${plural ? 'are' : 'is'} already here.`,
    membersCountOnly: (count: number) =>
      count === 1 ? 'One person is already here.' : `${count} people are already here.`,
    // dayName is a weekday ("Sunday"); daypart is morning/afternoon/evening.
    cadence: (dayName: string, daypart: string) => `A new edition every ${dayName} ${daypart}.`,
    joinCta: 'Join this Group',
    alreadyMember: 'Good news — you’re already a member.',
    goToGroupCta: 'Go to your Group',
    createAccountCta: 'Create an account to join',
    // Lead-in + action pairs (LeadInAction): only the second half is a button.
    signInLeadIn: 'Already have an account?',
    signInAction: 'Sign in',
    notRightGroupLeadIn: 'Not the right Group?',
    notRightGroupAction: 'Enter a different code',
    joiningBannerSignup: (name: string) => `Joining ${name} — create your account to continue.`,
    joiningBannerLogin: (name: string) => `Joining ${name} — sign in to continue.`,
    errorNotFound: 'We couldn’t find a Group with that code. Double-check it with whoever invited you.',
    errorEmptyCode: 'Enter an invite code to find a Group.',
    errorRevoked: 'That invitation isn’t active anymore. Ask whoever invited you for a fresh code.',
    // A moderator removed this person, and the join refuses them until a
    // moderator lets them back in. Plain about what happened, and points at a
    // person rather than at us — it's the Group's call, not the app's.
    errorRemoved:
      'You were removed from this Group, so this code won’t let you back in. If you think that’s a mistake, talk to the person who runs it.',
    errorJoin:'We couldn’t get you in just now. Please try again.',
    errorNetwork: 'Can’t reach the press — check your connection and try again.',
    a11yFound: (name: string) => `Invitation found. ${name}.`,
    a11yBackToEntry: 'Back to code entry.',
    a11yCover: (name: string) => `Cover photo of ${name}`,
  },

  // The post-join celebration screen.
  welcome: {
    headline: 'You’re in!',
    subline: (name: string) => `Welcome to ${name}.`,
    // date arrives as "July 10, 2026"; the stamp style uppercases it.
    stamp: (date: string) => `Joined · ${date}`,
    introduceCta: 'Introduce yourself in this week’s edition',
    lookAroundCta: 'Look around first',
    a11yJoined: (name: string) => `You’re in. Welcome to ${name}.`,
  },

  // Placeholder examples for the Group-name field, rotated by `dailyPick` so
  // neither audience reads as the afterthought: a friend group and a family
  // alternate by day. CLAUDE.md's Audience vocabulary is the rule this serves —
  // the app is for friend groups first and families equally, and this field is
  // the most audience-defining copy in the product.
  groupCreate: {
    nameExamples: [
      'e.g. The Sunday Dispatch',
      'e.g. The Williams Family Weekly',
    ],
    // Shown once, right after creating a Group, and only when the server
    // didn't recognise the phone's time zone, so createGroup (lib/groups.ts)
    // made the Group on UTC. Rare: it takes a phone whose time-zone list is
    // newer than the server's. Everywhere else the app shows a Group's times
    // without a zone, so this is the one place UTC gets named, with the
    // person's own clock beside it. `utc` / `local`: "Sundays at 9 AM".
    utcFallbackTitle: 'Your Group runs on UTC time',
    utcFallbackBody: (utc: string, local: string) =>
      `Your phone uses a time zone our servers don’t know yet, so this Group keeps UTC time. It publishes ${utc} UTC, which is ${local} for you. You can change the time in Edit Group Settings.`,
  },

  // The sender side: the group screen's "Invite your people" card.
  inviteCard: {
    title: 'Invite your people',
    // Just the one line (UI_PASS §8); the buttons below say the rest.
    body: 'Anyone with this code can join.',
    // Small-caps label inside the §11 ticket, above the code.
    ticketLabel: 'Invite code',
    copyHint: 'Tap the ticket to copy the code',
    copied: 'Copied!',
    a11yCopied: 'Code copied.',
    shareCta: 'Share an invitation',
    qrShowCta: 'Show a code to scan',
    qrHideCta: 'Hide the code',
    qrCaption: 'Have them point their phone camera here.',
    // Link first, code second (LOOP_SPEC §1). The link is https, so iMessage
    // makes it tappable: with the app it opens the invitation, without it a
    // web page that names the Group and gets them the app. The code is the
    // backstop for anyone who types it in after installing.
    shareMessage: (name: string, code: string, link: string) =>
      `You’re invited to “${name}” on Catch Up Column: ${link} (or enter code ${code} in the app).`,
  },

  // The Group page's member list, and the moderator's removal tools (BRAND §9
  // → Moderation affordances). Removing someone also stops the invite code
  // from letting them back in; "Let back in" lifts that, and never re-adds
  // anyone on their own. Rare, sober actions: say exactly what happens.
  members: {
    title: (count: number) => `Members · ${count} ${count === 1 ? 'member' : 'members'}`,
    you: ' (you)',
    moderator: 'Moderator',
    contributor: 'Contributor',
    cancel: 'Cancel',
    remove: 'Remove',
    a11yRemove: (name: string) => `Remove ${name} from this Group`,
    removeTitle: (name: string) => `Remove ${name}?`,
    removeBody: (name: string, group: string) =>
      `${name} will no longer be able to read or write for ${group}, and the invite code won’t let them back in. Anything they’ve written for this week’s edition will be removed too — past editions stay as they were. You can let them back in later from this page.`,
    removeLastModerator: (name: string) =>
      // No "make someone else a moderator": the app has no way to (2026-12-16).
      `${name} is the only moderator, so they can’t be removed.`,
    removeNotModerator: 'Only moderators can remove members.',
    removeNotMember: (name: string) => `${name} is no longer in this Group.`,
    removeFailed: (name: string) => `Could not remove ${name} right now. Please try again.`,
    // The moderator-only list of people removed from this Group.
    removedTitle: (count: number) => `Removed · ${count}`,
    letBackIn: 'Let back in',
    a11yLetBackIn: (name: string) => `Let ${name} back in`,
    letBackInTitle: (name: string) => `Let ${name} back in?`,
    letBackInBody: (name: string) =>
      `${name} will be able to join again with the invite code. They won’t be added back on their own.`,
    letBackInNotModerator: 'Only moderators can let people back in.',
    letBackInFailed: (name: string) => `Could not let ${name} back in right now. Please try again.`,
  },

  // "Your delivery" on the Group page (BRAND §9 → Switches): each member's
  // own switches for this Group's edition email and notification (owner,
  // 2026-10-30). Each line says what the switch does and nothing more — no
  // nudge to keep anything on; the footnote is the reassurance either way.
  delivery: {
    title: 'Your delivery',
    emailLabel: 'Email me each edition',
    emailHelp: 'The whole edition, photos and all, in your inbox.',
    pushLabel: 'Notify me when it’s out',
    pushHelp: 'One notification when the edition comes off the press.',
    footnote: 'Whatever you choose, every edition waits for you in the Editions tab.',
    // Under the notification switch when it's on but the phone blocks the
    // app's notifications, so nothing would arrive.
    pushBlocked: 'Notifications are off for Catch Up Column on this phone.',
    // Under the notification switch when this phone has never been asked
    // (HIG → Privacy: ask in context). The button opens the system prompt.
    pushUndecided: 'This phone hasn’t turned on notifications yet.',
    askPush: 'Turn on notifications',
    openSettings: 'Open Settings',
    openSettingsHint: 'Opens this app in your phone’s Settings.',
    saveFailed: 'We couldn’t save that just now. Please try again.',
  },
};

export type StringsType = typeof Strings;

// Day-seeded pick from a rotating copy set (Strings.home). Deterministic by
// calendar day — the line holds steady across re-renders and tab focuses, and
// turns over with the date, like a paper's daily motto. Never Math.random:
// copy that shuffles mid-session reads as a glitch, not freshness.
export const dailyPick = <T,>(items: readonly T[], now: Date = new Date()): T => {
  const startOfYear = new Date(now.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((now.getTime() - startOfYear.getTime()) / 86_400_000);
  return items[dayOfYear % items.length];
};
