import { Stack, useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { BackButton } from '@/components/back-button';
import { EditionListRow } from '@/components/edition-row';
import { ErrorState } from '@/components/error-state';
import { EditionsListSkeleton } from '@/components/skeletons/editions-list-skeleton';
import { StatusBanner } from '@/components/status-banner';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/colors';
import { Icons } from '@/constants/icons';
import { Layout } from '@/constants/layout';
import { Strings } from '@/constants/strings';
import { goBackOr } from '@/lib/navigation';
import { newEditionIds } from '@/lib/edition-seen';
import { fetchEditionsForGroup, type EditionListItem } from '@/lib/editions';

// One Group's full list of editions, behind "All N editions →" on the
// Editions tab (UI_PASS §4). The same rows as the tab, NEW included, under
// the Group's name as a section front. Capped like the tab's query; an
// archive with search or paging is post-launch (LOOP_SPEC §5).
const GroupEditionsScreen = () => {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [editions, setEditions] = useState<EditionListItem[]>([]);
  const [newIds, setNewIds] = useState<Set<string>>(new Set());
  // Monotonic: the skeleton shows once, and coming back revalidates silently.
  const [hydrated, setHydrated] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [screenError, setScreenError] = useState('');

  const load = useCallback(async () => {
    if (!id) return;
    try {
      const data = await fetchEditionsForGroup(id);
      setNewIds(await newEditionIds(data));
      setEditions(data);
      setScreenError('');
    } catch {
      setScreenError(Strings.error.inboxLoad);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      let cancelled = false;
      load().finally(() => {
        if (!cancelled) setHydrated(true);
      });
      return () => {
        cancelled = true;
      };
    }, [load]),
  );

  const handleRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const headerLeft = () => <BackButton onPress={() => goBackOr(router, '/inbox')} />;
  const groupName = editions[0]?.group.name ?? '';
  const screenOptions = <Stack.Screen options={{ title: Strings.editionsList.groupTitle, headerLeft }} />;

  if (!hydrated) {
    return (
      <>
        {screenOptions}
        <EditionsListSkeleton />
      </>
    );
  }

  if (editions.length === 0 && screenError) {
    return (
      <>
        {screenOptions}
        <ErrorState
          icon={Icons.errorNetwork}
          title={Strings.error.network.title}
          body={screenError}
          onRetry={load}
        />
      </>
    );
  }

  return (
    <>
      {screenOptions}
      <FlatList
        style={styles.list}
        contentContainerStyle={styles.content}
        data={editions}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <EditionListRow
            item={item}
            isNew={newIds.has(item.id)}
            onPress={() => router.push(`/edition/${item.id}`)}
          />
        )}
        ItemSeparatorComponent={() => <View style={styles.rowRule} />}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor={Colors.ink} />
        }
        ListHeaderComponent={
          <View style={styles.header}>
            {screenError ? <StatusBanner variant="error" message={screenError} /> : null}
            <View style={styles.sectionRule} />
            <ThemedText variant="title" numberOfLines={2}>
              {groupName}
            </ThemedText>
          </View>
        }
      />
    </>
  );
};

export default GroupEditionsScreen;

const styles = StyleSheet.create({
  list: {
    backgroundColor: Colors.paperWarm,
  },
  content: {
    paddingHorizontal: Layout.padding.lg,
    paddingBottom: Layout.padding.xl,
  },
  // The Editions tab's section front: heavy ink rule, then the Group's name.
  header: {
    paddingTop: Layout.padding.md,
    paddingBottom: Layout.padding.sm,
    gap: Layout.padding.md,
  },
  sectionRule: {
    height: Layout.rule.heavy,
    backgroundColor: Colors.ink,
  },
  rowRule: {
    height: Layout.rule.hairline,
    backgroundColor: Colors.hairline,
  },
});
