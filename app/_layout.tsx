import 'react-native-url-polyfill/auto';

import {
  Jost_400Regular,
  Jost_500Medium,
  Jost_600SemiBold,
  Jost_700Bold,
} from '@expo-google-fonts/jost';
import {
  Lora_400Regular,
  Lora_400Regular_Italic,
  Lora_600SemiBold,
  Lora_700Bold,
  Lora_700Bold_Italic,
} from '@expo-google-fonts/lora';
import * as Sentry from '@sentry/react-native';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { Stack, useRouter, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as Updates from 'expo-updates';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ComposeSheetProvider } from '@/components/compose-sheet-provider';
import { PrintingPressLoading } from '@/components/printing-press-loading';
import { ProfileSetupError } from '@/components/profile-setup-error';
import { Colors } from '@/constants/colors';
import { Layout } from '@/constants/layout';
import { useAuth } from '@/hooks/use-auth';
import { useAutoJoinInvite } from '@/hooks/use-auto-join-invite';
import { needsOnboarding } from '@/lib/auth';

export { ErrorBoundary } from 'expo-router';

// Crash reporting. Deliberately the narrowest possible configuration: crashes
// and unhandled errors only — no performance tracing, no session replay, no
// user identification, no PII. During Group Zero the app runs on phones we
// can't see, and a crash we never hear about is indistinguishable from someone
// losing interest — which is exactly the signal that run exists to measure.
//
// docs/PRIVACY.md documents what this sends. Keep the two in sync: anything
// added here that widens collection has to be reflected there and in the
// App Store privacy labels (docs/STORE_LISTING.md) before submission.
Sentry.init({
  dsn: process.env.EXPO_PUBLIC_SENTRY_DSN,
  // No DSN configured (or running in Expo Go / dev) → no-op rather than noise.
  enabled: !__DEV__ && Boolean(process.env.EXPO_PUBLIC_SENTRY_DSN),
  sendDefaultPii: false,
  // Performance monitoring and replay are off on purpose: we want the stack
  // trace, not a behavioural record of the people using this.
  tracesSampleRate: 0,
  enableAutoPerformanceTracing: false,
  // On by default: it reports every ordinary use of the app, crash or not.
  // PRIVACY.md promises crash reports "and nothing else".
  enableAutoSessionTracking: false,
  // Query strings on Supabase requests carry group and post ids. The breadcrumb
  // is still useful without them, so drop the tail.
  beforeBreadcrumb: (breadcrumb) => {
    if (breadcrumb.data?.url && typeof breadcrumb.data.url === 'string') {
      breadcrumb.data.url = breadcrumb.data.url.split('?')[0];
    }
    // A console breadcrumb keeps every argument, serialized whole — and the
    // app's warnings pass Supabase errors, whose `details` can quote the row
    // (a unique-violation names the email; a failed check prints the row's
    // text). The joined message line is kept; the raw arguments aren't.
    if (breadcrumb.category === 'console' && breadcrumb.data) {
      delete breadcrumb.data.arguments;
    }
    return breadcrumb;
  },
});

// TEMPORARY (issue #83): proves build 10 can reach Sentry. Sends one fixed
// message per cold launch, on build 10's runtime only, so a build with a new
// runtime never sends it. Remove this and the expo-updates import before the
// final build.
if (Updates.runtimeVersion === 'dd742296d0f188b486a1af3dee8fe6f7ef7e662b') {
  Sentry.captureMessage('sentry smoke test');
}

// Cold start lands on `/`, and `app/index.tsx` redirects that to the auth
// stack, so the tab tree (and its data fetches) never mounts against an
// unauthenticated client. The redirect effect below moves signed-in users to
// /(tabs).
//
// There is deliberately no `unstable_settings` anchor here. Until 2026-11-14
// this file set `initialRouteName: '(auth)/login'`, which names no child of
// this layout: the router ignored it on the phone and the web export failed on
// it ("invalid anchor"), which broke `eas update` without `--platform ios`. A
// valid anchor (`'(auth)'`) would do something new instead: put the sign-in
// stack underneath every deep link.

SplashScreen.preventAutoHideAsync();

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const RootLayout = () => {
  // Lora + Jost load on every platform (BRAND §3 — one metric reality; the
  // v1 iOS Superclarendon/Futura split is retired).
  const [fontsLoaded, fontError] = useFonts({
    Lora_400Regular,
    Lora_400Regular_Italic,
    Lora_600SemiBold,
    Lora_700Bold,
    Lora_700Bold_Italic,
    Jost_400Regular,
    Jost_500Medium,
    Jost_600SemiBold,
    Jost_700Bold,
  });
  const { session, loading, profileError, retryProfile } = useAuth();
  const router = useRouter();
  // Read as plain strings, not typed route segments. `useSegments()`'s tuple
  // type is derived from `.expo/types/router.d.ts`, which is generated, and
  // gitignored, and only regenerated by `expo start` — never by `expo export`.
  // So on any fresh checkout (CI, a new clone, a new worktree) it doesn't
  // exist, the tuple narrows to `[string]`, and every `segments[1]` read below
  // fails to compile. Typed-route safety where it earns its keep — `router`
  // hrefs — is unaffected by this cast.
  const segments = useSegments() as string[];

  useEffect(() => {
    if (fontError) throw fontError;
  }, [fontError]);

  useEffect(() => {
    if (fontsLoaded && !loading) {
      SplashScreen.hideAsync();
    }
  }, [fontsLoaded, loading]);

  // A tapped edition push opens that edition; a tapped reminder (LOOP_SPEC
  // §2, `compose_group_id`) opens the composer for that Group, which loads
  // the person's draft. The listener only hears taps while the app runs; the
  // tap that launched it is read back with getLastNotificationResponse.
  // Either way the tap waits in pendingTap until it can open (see the effect
  // below the redirect gate).
  const [pendingTap, setPendingTap] = useState<
    | { responseId: string; editionId: string; composeGroupId?: undefined }
    | { responseId: string; composeGroupId: string; editionId?: undefined }
    | null
  >(null);
  const handledResponse = useRef<string | null>(null);
  const openedResponse = useRef<string | null>(null);
  useEffect(() => {
    const take = (response: Notifications.NotificationResponse | null) => {
      if (!response) return;
      const responseId = response.notification.request.identifier;
      if (handledResponse.current === responseId) return;
      handledResponse.current = responseId;
      Notifications.clearLastNotificationResponse();
      const data = response.notification.request.content.data as
        | { edition_id?: unknown; compose_group_id?: unknown }
        | undefined;
      // The payload is pushed to us, not read from our own database, so only
      // an id goes into the route — never a path someone else wrote.
      const editionId = data?.edition_id;
      const composeGroupId = data?.compose_group_id;
      if (typeof editionId === 'string' && UUID_RE.test(editionId)) {
        setPendingTap({ responseId, editionId });
      } else if (typeof composeGroupId === 'string' && UUID_RE.test(composeGroupId)) {
        setPendingTap({ responseId, composeGroupId });
      }
    };
    take(Notifications.getLastNotificationResponse());
    const sub = Notifications.addNotificationResponseReceivedListener(take);
    return () => sub.remove();
  }, []);

  // A signed-in account whose profile row couldn't be created isn't ready
  // either (bugs.md L3): the retry screen below stands in for the navigator,
  // so nothing here may navigate — the redirect gate and auto-join both wait
  // on `ready`, and resume from a fresh navigator once the retry lands.
  const ready = fontsLoaded && !loading && !profileError;
  const requiresOnboarding = needsOnboarding(session?.user);

  // Consumes a pending invite (saved by the join screen before signup) once
  // the user is signed in and onboarded; owns navigation while it runs.
  const { consumingInvite, holdAuthRedirect } = useAutoJoinInvite(
    session,
    requiresOnboarding,
    ready,
    segments[0] === '(auth)',
  );

  useEffect(() => {
    if (!ready) return;

    const inAuthGroup = segments[0] === '(auth)';
    const onOnboardingScreen = inAuthGroup && segments[1] === 'onboarding';
    const onSetPasswordScreen = inAuthGroup && segments[1] === 'set-password';
    // The join screen is the invite-link landing page — it must work without
    // a session so a logged-out invitee can see what they were invited to.
    const onJoinScreen = segments[0] === 'group' && segments[1] === 'join';

    // Owns its own navigation, and is reached signed in — from Profile, or
    // straight after a "Forgot your password?" code sign-in, before this
    // layout's session has caught up (see set-password.tsx).
    if (onSetPasswordScreen) return;

    if (!session && (!inAuthGroup || onOnboardingScreen) && !onJoinScreen) {
      router.replace('/(auth)/login');
    } else if (session && requiresOnboarding && !onOnboardingScreen) {
      router.replace('/(auth)/onboarding');
    } else if (
      session &&
      inAuthGroup &&
      (!onOnboardingScreen || !requiresOnboarding) &&
      // holdAuthRedirect covers the async gap while the pending-invite check
      // runs — redirecting home here would race the auto-join navigation.
      !holdAuthRedirect
    ) {
      router.replace('/(tabs)/home');
    }
  }, [session, ready, requiresOnboarding, holdAuthRedirect, segments]);

  // Opens a tapped edition (or the composer, for a reminder) once the gate above has let the person in. On a
  // cold start that means waiting until it has moved them off the auth
  // screens, so the edition lands on top of the tabs (back goes home)
  // instead of being replaced by them. Before the Stack exists, or signed
  // out, there is nothing to push onto.
  useEffect(() => {
    if (!pendingTap || openedResponse.current === pendingTap.responseId) return;
    if (!ready || !session || consumingInvite) return;
    if (segments.length === 0 || segments[0] === '(auth)') return;
    openedResponse.current = pendingTap.responseId;
    if (pendingTap.editionId) {
      router.push(`/edition/${pendingTap.editionId}`);
    } else {
      router.navigate({ pathname: '/compose', params: { groupId: pendingTap.composeGroupId } });
    }
  }, [pendingTap, ready, session, consumingInvite, segments, router]);

  // Fonts not ready → render nothing to avoid FOUC. Once fonts are loaded
  // but auth is still resolving, the paperboy rides.
  if (!fontsLoaded) return null;
  if (loading) return <PrintingPressLoading />;
  if (profileError) return <ProfileSetupError onRetry={retryProfile} />;

  return (
    <ComposeSheetProvider>
      {/* The app has one appearance, light (BRAND §2; app.json pins
          userInterfaceStyle to "light"), so the status bar is always dark ink
          on paper. Without this, a phone in Dark Mode draws white status-bar
          text over the paper. */}
      <StatusBar style="dark" />
      <Stack>
        <Stack.Screen name="index" options={{ headerShown: false }} />
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        <Stack.Screen name="group" options={{ headerShown: false }} />
        <Stack.Screen name="edition" options={{ headerShown: false }} />
        {/* Writing is a full-screen modal over the tabs, with Close and Done
            in its own header (HIG → Modality, Sheets). It has no swipe to
            dismiss; Close saves first. */}
        <Stack.Screen
          name="compose"
          options={{
            presentation: 'fullScreenModal',
            title: '',
            headerStyle: { backgroundColor: Colors.paperWarm },
            headerShadowVisible: false,
            headerTintColor: Colors.ink,
            contentStyle: { backgroundColor: Colors.paperWarm },
          }}
        />
        {/* "Write for…": a native sheet sized to its rows, with the system
            grabber and swipe-down (HIG → Sheets). */}
        <Stack.Screen
          name="compose-picker"
          options={{
            presentation: 'formSheet',
            headerShown: false,
            sheetAllowedDetents: 'fitToContents',
            sheetGrabberVisible: true,
            sheetCornerRadius: Layout.borderRadius.xl,
            contentStyle: { backgroundColor: Colors.paper },
          }}
        />
      </Stack>
      {consumingInvite ? (
        // Joining the pending invite — hold the press animation over the
        // navigator (never unmount it mid-navigation) so home doesn't flash
        // before the welcome screen takes over.
        <View style={StyleSheet.absoluteFill}>
          <PrintingPressLoading />
        </View>
      ) : null}
    </ComposeSheetProvider>
  );
};

export default Sentry.wrap(RootLayout);
