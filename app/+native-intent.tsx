// Rewrites incoming links before Expo Router matches them (LOOP_SPEC §1).
//
// The invite link is https://www.catchupcolumn.com/join/{CODE}
// (buildInviteLink). With the app installed iOS hands it over as a universal
// link (/join/* in web/.well-known/apple-app-site-association), and this turns
// it into the join screen with the code filled in. There is no app/join route
// on purpose: the root layout's sign-in gate lets a signed-out person stay on
// group/join only, so the link has to land there directly.
//
// The edition email's "Next edition: Sunday. Write for it →" link
// (LOOP_SPEC §4) is https://www.catchupcolumn.com/write/{group_id}, and it
// opens the composer for that Group; plain /write opens the composer, which
// picks the person's only Group or asks which. Signed out, the root layout's
// gate sends either to sign-in as it would any tab.
//
// Every other link passes through untouched (/edition/{id}, catchupcolumn://…).
// Pure JS, so it reaches build 10 by OTA; the /join/* and /write AASA entries
// ship with the website.

// https only: in catchupcolumn://group/join?code=… (links shared before
// 2026-11-30) "group" parses as the host, and that link must pass through.
const ORIGIN = '(?:https?:\\/\\/[^/?#]*)?';
const JOIN_WITH_CODE = new RegExp(`^${ORIGIN}\\/join\\/([A-Za-z0-9]{4,64})\\/?(?:[?#].*)?$`, 'i');
// /join with no code, or a mangled one: the join screen's code entry, rather
// than a not-found page the sign-in gate would bounce to the login screen.
const JOIN_ANY = new RegExp(`^${ORIGIN}\\/join(?:[/?#]|$)`, 'i');
// Only a UUID goes into the route: the link comes from outside the app.
const WRITE_FOR_GROUP = new RegExp(
  `^${ORIGIN}\\/write\\/([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})\\/?(?:[?#].*)?$`,
  'i',
);
// /write with no Group, or a mangled id: the composer without one.
const WRITE_ANY = new RegExp(`^${ORIGIN}\\/write(?:[/?#]|$)`, 'i');

export const redirectSystemPath = ({ path }: { path: string; initial: boolean }): string => {
  try {
    const match = JOIN_WITH_CODE.exec(path);
    if (match) return `/group/join?code=${encodeURIComponent(match[1])}`;
    if (JOIN_ANY.test(path)) return '/group/join';
    const write = WRITE_FOR_GROUP.exec(path);
    if (write) return `/compose?groupId=${write[1].toLowerCase()}`;
    if (WRITE_ANY.test(path)) return '/compose';
  } catch {
    // Never throw here: an error in this hook can crash the app on launch.
  }
  return path;
};
