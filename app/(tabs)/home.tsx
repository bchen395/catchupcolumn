import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useScrollToTop } from '@react-navigation/native';

import { AlsoNewEditions } from '@/components/also-new-editions';
import { useComposeSheet } from '@/components/compose-sheet-provider';
import { FirstEditionHero, HomeHero } from '@/components/home-hero';
import { HomeHeroSkeleton } from '@/components/skeletons/home-hero-skeleton';
import { ThemedText } from '@/components/themed-text';
import { ThisWeekStrip } from '@/components/this-week-strip';
import { Colors } from '@/constants/colors';
import { Layout } from '@/constants/layout';
import { Strings } from '@/constants/strings';
import { useAuth } from '@/hooks/use-auth';
import { firstName } from '@/lib/edition-layout';
import { hasOpenedEdition } from '@/lib/edition-seen';
import { fetchEditionsForUser, type EditionListItem } from '@/lib/editions';
import { fetchThisWeeksBylines, type WeeklyByline } from '@/lib/posts';

// Time-aware greeting per BRAND §8. Hour boundaries are the plain-spoken
// ones: morning until noon, afternoon until 6pm, evening after.
const greetingFor = (name: string, now: Date): string => {
  const hour = now.getHours();
  if (hour < 12) return Strings.greeting.morning(name);
  if (hour < 18) return Strings.greeting.afternoon(name);
  return Strings.greeting.evening(name);
};

// The masthead's folio date — a daily paper prints its date (BRAND §8).
const mastheadDate = (now: Date): string =>
  now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

// How many editions Home asks for: enough to find each Group's newest when
// several came in the same week.
const HOME_EDITIONS_LIMIT = 10;
// "Also new" is about this week's papers. An edition left unopened for longer
// (or opened on another phone; reading is tracked per device) isn't news.
const ALSO_NEW_WINDOW_MS = 8 * 24 * 60 * 60 * 1000;

type HomeEditions = { hero: EditionListItem | null; heroIsNew: boolean; alsoNew: EditionListItem[] };

// The hero is the newest edition anywhere. Every other Group's newest, if
// it's recent and unread here, gets an "Also new" line (UI_PASS §3). Newest
// first, matching the query's order.
const pickHomeEditions = async (editions: EditionListItem[], now: number): Promise<HomeEditions> => {
  const newestPerGroup: EditionListItem[] = [];
  const seenGroups = new Set<string>();
  for (const edition of editions) {
    if (seenGroups.has(edition.group_id)) continue;
    seenGroups.add(edition.group_id);
    newestPerGroup.push(edition);
  }
  const [hero, ...others] = newestPerGroup;
  if (!hero) return { hero: null, heroIsNew: false, alsoNew: [] };
  const heroIsNew = !(await hasOpenedEdition(hero.id));
  const recent = others.filter((e) => now - new Date(e.published_at).getTime() < ALSO_NEW_WINDOW_MS);
  const opened = await Promise.all(recent.map((e) => hasOpenedEdition(e.id)));
  return { hero, heroIsNew, alsoNew: recent.filter((_, i) => !opened[i]) };
};

const HomeScreen = () => {
  // Tapping this tab again scrolls back to the top, as every iOS tab bar
  // does (the bar emits tabPress; HIG → Tab bars).
  const scrollRef = useRef<ScrollView>(null);
  useScrollToTop(scrollRef);
  const router = useRouter();
  const { user } = useAuth();
  const { openComposeSheet, groups } = useComposeSheet();
  const insets = useSafeAreaInsets();
  const [home, setHome] = useState<HomeEditions>({ hero: null, heroIsNew: false, alsoNew: [] });
  const [bylines, setBylines] = useState<WeeklyByline[]>([]);
  // Home's masthead is computed locally and render at once; only the
  // hero and dateline strip wait on data. Monotonic, so coming back to the tab
  // refreshes them in place instead of collapsing the page to placeholders.
  const [hydrated, setHydrated] = useState(false);

  // A different account must not see the previous one's front page.
  useEffect(() => {
    setHydrated(false);
    setHome({ hero: null, heroIsNew: false, alsoNew: [] });
  }, [user?.id]);

  // Home shows one edition plus a line per other new one, so it asks for a
  // few. (The Editions tab runs the same query for its list — two independent
  // fetches, no shared cache yet, so keeping this one small matters.)
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      if (!user) return;
      fetchEditionsForUser(user.id, { limit: HOME_EDITIONS_LIMIT })
        // Re-checked on every focus so reading an edition (which marks it
        // opened) clears its NEW, kicker and "Also new" line the moment you
        // come back to Home.
        .then((data) => pickHomeEditions(data, Date.now()))
        .then((next) => {
          if (!cancelled) setHome(next);
        })
        .catch(() => {
          // Home gracefully degrades: a failed fetch just hides the hero.
          if (!cancelled) setHome({ hero: null, heroIsNew: false, alsoNew: [] });
        })
        .finally(() => {
          if (!cancelled) setHydrated(true);
        });
      return () => {
        cancelled = true;
      };
    }, [user])
  );

  // Who has filed for the upcoming editions — feeds the dateline strip.
  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      const groupIds = groups.map((g) => g.id);
      if (groupIds.length === 0) {
        setBylines([]);
        return;
      }
      fetchThisWeeksBylines(groupIds)
        .then((data) => {
          if (!cancelled) setBylines(data);
        })
        .catch(() => {
          // Degrade to the no-bylines line rather than blocking Home.
          if (!cancelled) setBylines([]);
        });
      return () => {
        cancelled = true;
      };
    }, [groups])
  );

  const displayName = (user?.user_metadata?.display_name as string | undefined) ?? '';
  const now = new Date();

  return (
    <ScrollView ref={scrollRef} style={styles.flex} contentContainerStyle={[styles.scroll, { paddingTop: insets.top + Layout.padding.lg }]}>
      {/* The greeting IS Home's masthead (BRAND §8): folio date, then the
          greeting. */}
      <View style={styles.masthead}>
        <ThemedText variant="meta">{mastheadDate(now)}</ThemedText>
        <ThemedText variant="headline" heading numberOfLines={1}>
          {greetingFor(displayName ? firstName(displayName) : '', now)}
        </ThemedText>
      </View>

      {!hydrated ? (
        <HomeHeroSkeleton />
      ) : (
        <>
          {home.hero ? (
            <>
              <HomeHero
                edition={home.hero}
                isNew={home.heroIsNew}
                onPress={() => router.push(`/edition/${home.hero!.id}`)}
              />
              <AlsoNewEditions
                editions={home.alsoNew}
                onOpen={(id) => router.push(`/edition/${id}`)}
              />
            </>
          ) : groups.length > 0 ? (
            // No edition yet — the first-week coming-soon front (BRAND §8), so
            // the hero slot is alive exactly when first impressions form.
            <FirstEditionHero />
          ) : null}

          <ThisWeekStrip
            groups={groups}
            bylines={bylines}
            currentUserId={user?.id ?? null}
            onWrite={openComposeSheet}
          />
        </>
      )}
    </ScrollView>
  );
};

export default HomeScreen;

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: Colors.paperWarm },
  scroll: {
    paddingHorizontal: Layout.padding.lg,
    paddingBottom: Layout.padding.xl,
    gap: Layout.padding.xl,
  },
  masthead: {
    gap: Layout.padding.xs,
  },
});
