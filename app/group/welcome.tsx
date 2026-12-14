import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect } from 'react';
import { AccessibilityInfo, BackHandler, StyleSheet, View } from 'react-native';

import { useComposeSheet } from '@/components/compose-sheet-provider';
import { FormButton } from '@/components/form-button';
import { RolledPaperGlyph } from '@/components/illustrations/rolled-paper-glyph';
import { InkStamp } from '@/components/ink-stamp';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/colors';
import { Layout } from '@/constants/layout';
import { Strings } from '@/constants/strings';
import { Typography } from '@/constants/typography';
import { useAuth } from '@/hooks/use-auth';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { nextPublishForGroup } from '@/lib/groups';
import { askForPushAsync } from '@/lib/notifications';

// Long enough for the JOINED stamp to press in and be read first.
const NOTIFY_ASK_DELAY_MS = 1200;

// The moment after joining: a stamped date in the Group's record, a welcome,
// and one warm push toward the thing that actually makes them a member —
// their first post. Nothing here blocks or auto-navigates; the CTAs are
// visible from the first frame and the stamp is the only animated element.
const WelcomeScreen = () => {
  const router = useRouter();
  const reduceMotion = useReduceMotion();
  const { user } = useAuth();
  const { reloadGroups } = useComposeSheet();
  const { groupId, groupName, publishDay, publishTime, timezone } = useLocalSearchParams<{
    groupId: string;
    groupName?: string;
    publishDay?: string;
    publishTime?: string;
    timezone?: string;
  }>();

  const name = groupName ?? 'your Group';

  // Forward line only when the join flow could pass the schedule — never a
  // broken sentence.
  const next =
    publishDay !== undefined && publishTime && timezone
      ? nextPublishForGroup({
          publish_day: Number(publishDay),
          publish_time: publishTime,
          timezone,
        })
      : null;

  const stampDate = new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const goToGroup = () => router.replace(`/group/${groupId}`);

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(Strings.welcome.a11yJoined(name));
  }, [name]);

  // "Write" opens the composer from here without passing the tabs, and the
  // composer needs the Group just joined for its deadline and FILED stamp.
  useEffect(() => {
    void reloadGroups();
  }, [reloadGroups]);

  // The notification ask belongs here, not at sign-in (HIG → Privacy): the
  // person has just joined a paper and the next-edition line says when it
  // lands, so the system prompt arrives with its reason on screen. It waits
  // for the JOINED stamp so the two moments don't collide. iOS shows the
  // prompt once; askForPushAsync is silent after that.
  const userId = user?.id;
  // Not cancelled on leaving: someone who taps straight through to write
  // still gets the one ask, over the composer.
  useEffect(() => {
    if (!userId) return;
    setTimeout(() => void askForPushAsync(userId), NOTIFY_ASK_DELAY_MS);
  }, [userId]);

  // Android hardware back reads as "look around first", not "un-join".
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      goToGroup();
      return true;
    });
    return () => sub.remove();
    // goToGroup only closes over stable router/groupId.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupId]);

  return (
    <>
      <Stack.Screen options={{ headerShown: false }} />
      <View style={styles.flex}>
        <View style={styles.content}>
          <View style={styles.ornamentRow}>
            <View style={styles.ornamentRule} />
            <RolledPaperGlyph size={14} />
            <View style={styles.ornamentRule} />
          </View>

          {/* JOINED owns +3°; FILED owns −4° (BRAND §11). */}
          <InkStamp
            label={Strings.welcome.stamp(stampDate)}
            tilt={3}
            behavior="record"
            size="md"
            reduceMotion={reduceMotion}
            style={styles.stamp}
          />

          <ThemedText variant="headline" accessibilityRole="header" style={styles.headline}>
            {Strings.welcome.headline}
          </ThemedText>
          <ThemedText style={styles.subline} numberOfLines={3}>
            {Strings.welcome.subline(name)}
          </ThemedText>
          {next ? (
            <ThemedText style={styles.forward}>
              {Strings.colophon.nextEdition(next.dayLabel, next.timeLabel)}
            </ThemedText>
          ) : null}

          <View style={styles.ctaBlock}>
            <FormButton
              title={Strings.welcome.introduceCta}
              onPress={() => {
                // The Group's page goes underneath, so closing the composer
                // lands there rather than back on the invitation.
                router.replace(`/group/${groupId}`);
                router.push({ pathname: '/compose', params: { groupId } });
              }}
            />
            <FormButton
              title={Strings.welcome.lookAroundCta}
              variant="secondary"
              onPress={goToGroup}
            />
          </View>
        </View>

        <ThemedText style={styles.folio}>{Strings.brand.masthead}</ThemedText>
      </View>
    </>
  );
};

export default WelcomeScreen;

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: Colors.paperWarm,
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: Layout.padding.lg,
    gap: Layout.padding.lg,
  },
  ornamentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.padding.md,
    paddingHorizontal: Layout.padding.xl,
  },
  ornamentRule: {
    flex: 1,
    height: Layout.rule.hairline,
    backgroundColor: Colors.hairline,
  },
  stamp: {
    alignSelf: 'center',
  },
  headline: {
    textAlign: 'center',
  },
  subline: {
    fontFamily: Typography.families.serifItalic,
    fontSize: Typography.sizes.xl,
    lineHeight: 30,
    color: Colors.ink,
    textAlign: 'center',
  },
  forward: {
    marginTop: -Layout.padding.sm,
    ...Typography.scale.deck,
    color: Colors.inkSoft,
    textAlign: 'center',
  },
  ctaBlock: {
    marginTop: Layout.padding.md,
    gap: Layout.padding.sm,
    alignItems: 'stretch',
  },
  folio: {
    paddingBottom: Layout.padding.xl,
    ...Typography.scale.meta,
    letterSpacing: 2,
    color: Colors.inkSoft,
    textAlign: 'center',
  },
});
