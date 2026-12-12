import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RefreshControl, SectionList, StyleSheet, View } from 'react-native';
import { useScrollToTop } from '@react-navigation/native';

import { AppImage } from '@/components/app-image';
import { useComposeSheet } from '@/components/compose-sheet-provider';
import { EditionListRow } from '@/components/edition-row';
import { EmptyState } from '@/components/empty-state';
import { ErrorState } from '@/components/error-state';
import { FormButton } from '@/components/form-button';
import { PaperboyMailboxScene } from '@/components/illustrations/paperboy-mailbox-scene';
import { SleepingDogDoodle } from '@/components/illustrations/sleeping-dog-doodle';
import { EditionsListSkeleton } from '@/components/skeletons/editions-list-skeleton';
import { StatusBanner } from '@/components/status-banner';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/colors';
import { Icons } from '@/constants/icons';
import { Layout } from '@/constants/layout';
import { Strings } from '@/constants/strings';
import { useAuth } from '@/hooks/use-auth';
import { newEditionIds } from '@/lib/edition-seen';
import { fetchEditionCounts, fetchEditionsForUser, type EditionListItem } from '@/lib/editions';

type Section = {
  groupId: string;
  groupName: string;
  coverUrl: string | null;
  // The latest few only; the rest are behind "All N editions →".
  data: EditionListItem[];
  total: number;
};

// Each Group shows its latest three editions, then a link to all of them
// (UI_PASS §4). No collapsing.
const PER_GROUP = 3;

const buildSections = (editions: EditionListItem[], counts: Map<string, number>): Section[] => {
  const map = new Map<string, Section>();
  for (const e of editions) {
    const existing = map.get(e.group_id);
    if (existing) {
      if (existing.data.length < PER_GROUP) existing.data.push(e);
    } else {
      map.set(e.group_id, {
        groupId: e.group_id,
        groupName: e.group.name,
        coverUrl: e.group.cover_image_url,
        data: [e],
        total: 0,
      });
    }
  }
  // Editions already sorted newest-first by query; sections ordered by their
  // newest edition. Compared as instants rather than strings — see the same
  // note on `fetchEditionWithPosts`.
  for (const section of map.values()) {
    // The count query can trail the list by a publish; never claim fewer
    // editions than the list itself holds.
    const loaded = editions.filter((e) => e.group_id === section.groupId).length;
    section.total = Math.max(counts.get(section.groupId) ?? 0, loaded);
  }
  return Array.from(map.values()).sort(
    (a, b) =>
      new Date(b.data[0].published_at).getTime() - new Date(a.data[0].published_at).getTime(),
  );
};

const InboxScreen = () => {
  // Tapping this tab again scrolls back to the top, as every iOS tab bar
  // does (the bar emits tabPress; HIG → Tab bars).
  const scrollRef = useRef<SectionList<EditionListItem, Section>>(null);
  useScrollToTop(scrollRef);
  const router = useRouter();
  const { user } = useAuth();
  const { openComposeSheet } = useComposeSheet();
  const [editions, setEditions] = useState<EditionListItem[]>([]);
  const [counts, setCounts] = useState<Map<string, number>>(new Map());
  // Unread on this device and recent: the rows that wear NEW, as on Home.
  const [newIds, setNewIds] = useState<Set<string>>(new Set());
  // Monotonic per account: the skeleton shows until the first load settles and
  // never again, so returning to the tab revalidates silently behind the list
  // instead of blanking it.
  const [hydrated, setHydrated] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [screenError, setScreenError] = useState('');

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const data = await fetchEditionsForUser(user.id);
      const groupIds = Array.from(new Set(data.map((e) => e.group_id)));
      const [nextCounts, nextNew] = await Promise.all([
        // A failed count only hides the numbers' accuracy, not the list.
        fetchEditionCounts(groupIds).catch(() => new Map<string, number>()),
        newEditionIds(data),
      ]);
      setEditions(data);
      setCounts(nextCounts);
      setNewIds(nextNew);
      setScreenError('');
    } catch (_err) {
      setScreenError(Strings.error.inboxLoad);
    }
  }, [user]);

  // A different account must not see the previous one's editions.
  useEffect(() => {
    setHydrated(false);
    setEditions([]);
  }, [user?.id]);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      load().finally(() => {
        if (!cancelled) setHydrated(true);
      });
      return () => {
        cancelled = true;
      };
    }, [load])
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const sections = useMemo(() => buildSections(editions, counts), [editions, counts]);

  const renderItem = useCallback(
    ({ item }: { item: EditionListItem }) => (
      <EditionListRow
        item={item}
        isNew={newIds.has(item.id)}
        onPress={() => router.push(`/edition/${item.id}`)}
      />
    ),
    [router, newIds],
  );

  // After a Group's latest three: the way to the rest, only when there is one.
  const renderSectionFooter = useCallback(
    ({ section }: { section: Section }) =>
      section.total > section.data.length ? (
        <View style={styles.sectionFooter}>
          <View style={styles.rowRule} />
          <FormButton
            title={Strings.editionsList.allEditions(section.total)}
            variant="ghost"
            accessibilityHint={Strings.editionsList.allEditionsHint(section.groupName)}
            onPress={() => router.push(`/group/editions/${section.groupId}`)}
          />
        </View>
      ) : null,
    [router],
  );

  // Each Group opens like a newspaper section front: a heavy ink rule, then
  // the section title (BRAND §6). No placeholder art when a Group has no
  // cover — the rule carries the structure.
  const renderSectionHeader = useCallback(({ section }: { section: Section }) => {
    return (
      <View style={styles.sectionHeader}>
        <View style={styles.sectionRule} />
        <View style={styles.sectionTitleRow}>
          <ThemedText variant="title" heading style={styles.sectionLabel} numberOfLines={1}>
            {section.groupName}
          </ThemedText>
          {section.coverUrl ? (
            <AppImage source={{ uri: section.coverUrl }} style={styles.sectionThumb} />
          ) : null}
        </View>
      </View>
    );
  }, []);

  if (!hydrated) {
    return <EditionsListSkeleton />;
  }

  if (sections.length === 0) {
    if (screenError) {
      return (
        <ErrorState
          icon={Icons.errorNetwork}
          title={Strings.error.network.title}
          body={screenError}
          onRetry={load}
        />
      );
    }
    return (
      <EmptyState
        scene={<PaperboyMailboxScene />}
        title={Strings.empty.inbox.title}
        body={Strings.empty.inbox.body}
        ctaLabel={Strings.empty.inbox.cta}
        onCtaPress={openComposeSheet}
      />
    );
  }

  return (
    <SectionList
        ref={scrollRef}
      style={styles.listBackground}
      sections={sections}
      keyExtractor={(item) => item.id}
      renderItem={renderItem}
      renderSectionHeader={renderSectionHeader}
      renderSectionFooter={renderSectionFooter}
      ItemSeparatorComponent={() => <View style={styles.rowRule} />}
      stickySectionHeadersEnabled={false}
      contentContainerStyle={styles.listContent}
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={Colors.ink} />
      }
      ListHeaderComponent={
        screenError ? (
          <StatusBanner variant="error" message={screenError} style={styles.banner} />
        ) : null
      }
      ListFooterComponent={
        // Hidden corner doodle (BRAND §11): the dog asleep under the list's
        // final hairline. Delight, zero function.
        <View style={styles.listFooter}>
          <View style={styles.rowRule} />
          <SleepingDogDoodle width={84} />
        </View>
      }
    />
  );
};

export default InboxScreen;

const styles = StyleSheet.create({
  listBackground: {
    backgroundColor: Colors.paperWarm,
  },
  listContent: {
    paddingHorizontal: Layout.padding.lg,
    paddingBottom: Layout.padding.xl,
    backgroundColor: Colors.paperWarm,
  },
  banner: {
    marginBottom: Layout.padding.md,
  },
  sectionHeader: {
    paddingTop: Layout.padding.xl,
    gap: Layout.padding.md,
  },
  // Section-opening rule: full-strength ink, structural (BRAND §2).
  sectionRule: {
    height: Layout.rule.heavy,
    backgroundColor: Colors.ink,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.padding.md,
    paddingBottom: Layout.padding.sm,
  },
  sectionLabel: {
    flex: 1,
  },
  // Group covers are photos, so they take the square, hairline-edged
  // treatment (BRAND §5) — round shapes stay reserved for byline avatars.
  sectionThumb: {
    width: 40,
    height: 40,
    borderWidth: 1,
    borderColor: Colors.hairline,
  },
  rowRule: {
    height: Layout.rule.hairline,
    backgroundColor: Colors.hairline,
  },
  sectionFooter: {
    gap: Layout.padding.xs,
  },
  listFooter: {
    marginTop: Layout.padding.lg,
    gap: Layout.padding.sm,
    alignItems: 'flex-start',
  },
});
