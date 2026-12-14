import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useComposeSheet } from '@/components/compose-sheet-provider';
import { Icon } from '@/components/icon';
import { ComposeSheetSkeleton } from '@/components/skeletons/compose-sheet-skeleton';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/colors';
import { Icons } from '@/constants/icons';
import { Layout } from '@/constants/layout';
import { Typography } from '@/constants/typography';

// "Write for…" — the Group picker the "+" opens (and the composer's masthead,
// to switch Groups). A native iOS sheet since 2026-12-12 (HIG → Sheets): the
// system draws the grabber, takes the swipe down, sizes it to its rows and
// gives VoiceOver its escape gesture. It is presented by the root stack
// (app/_layout.tsx), so it can open over the full-screen composer too.
const ComposePickerScreen = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { groups, loadingGroups } = useComposeSheet();

  // Go to this Group's page: back to the composer if it's open underneath
  // (switching Groups), otherwise the sheet gives way to it.
  const select = (groupId: string) =>
    router.dismissTo({ pathname: '/compose', params: { groupId } });

  // Opened while the Groups were still loading, and there turned out to be
  // only one: there's nothing to choose.
  const onlyGroupId = !loadingGroups && groups.length === 1 ? groups[0].id : null;
  useEffect(() => {
    if (onlyGroupId) router.dismissTo({ pathname: '/compose', params: { groupId: onlyGroupId } });
  }, [onlyGroupId, router]);

  const goToGroups = () => {
    router.back();
    router.navigate('/groups');
  };

  const bottomInset = { paddingBottom: Math.max(insets.bottom, Layout.padding.md) };

  // No wrapper around these two: react-native-screens lays out a sheet whose
  // native children are exactly a header and a ScrollView. Anything more (a
  // wrapper with a background counts) and it pins the list to the sheet's top
  // left corner, over the header. `collapsable={false}` keeps the header one
  // native view; the sheet's paper comes from contentStyle (app/_layout.tsx).
  return (
    <>
      <View style={styles.header} collapsable={false}>
        <View style={styles.headerRule}>
          <ThemedText variant="uiStrong" heading>
            Write for…
          </ThemedText>
        </View>
      </View>

      {loadingGroups && groups.length === 0 ? (
        <View style={[styles.gutter, bottomInset]}>
          <ComposeSheetSkeleton />
        </View>
      ) : groups.length === 0 ? (
        <View style={[styles.gutter, styles.stateWrap, bottomInset]}>
          <Icon icon={Icons.emptyGroups} size={36} color={Colors.inkSoft} />
          <ThemedText variant="subheadline" style={styles.emptyTitle}>
            You&apos;re not in a Group yet
          </ThemedText>
          <ThemedText variant="ui" style={styles.emptyBody}>
            Join or create a Group, then come back to write your first post.
          </ThemedText>
          <Pressable
            onPress={goToGroups}
            accessibilityRole="button"
            style={({ pressed }) => [styles.emptyCta, pressed && styles.pressedDim]}
          >
            <ThemedText style={styles.emptyCtaText}>Go to Groups</ThemedText>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          style={styles.list}
          contentContainerStyle={[styles.gutter, bottomInset]}
          showsVerticalScrollIndicator={false}
        >
          {groups.map((g) => {
            const count = g.members.length;
            return (
              <Pressable
                key={g.id}
                accessibilityRole="button"
                accessibilityLabel={`Write for ${g.name}`}
                onPress={() => select(g.id)}
                style={({ pressed }) => [styles.row, pressed && styles.rowPressed]}
              >
                <View style={styles.rowText}>
                  <ThemedText variant="uiStrong" numberOfLines={1}>
                    {g.name}
                  </ThemedText>
                  <ThemedText variant="meta">
                    {count} {count === 1 ? 'member' : 'members'}
                  </ThemedText>
                </View>
              </Pressable>
            );
          })}
        </ScrollView>
      )}
    </>
  );
};

export default ComposePickerScreen;

const styles = StyleSheet.create({
  // A true overlay (BRAND §9): `paper`, hairline header rule. The system
  // sheet supplies the top rounding and the grabber.
  gutter: {
    paddingHorizontal: Layout.padding.lg,
  },
  header: {
    paddingTop: Layout.padding.xl,
    paddingHorizontal: Layout.padding.lg,
    backgroundColor: Colors.paper,
  },
  headerRule: {
    paddingBottom: Layout.padding.md,
    borderBottomWidth: Layout.rule.hairline,
    borderBottomColor: Colors.hairline,
  },
  list: {
    flexGrow: 0,
  },
  // Hairline-separated rows (BRAND §6): no boxes, no chevrons, the whole row
  // is the target.
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: Layout.rowMinHeight,
    paddingVertical: Layout.padding.sm,
    borderBottomWidth: Layout.rule.hairline,
    borderBottomColor: Colors.hairline,
    gap: Layout.padding.md,
  },
  rowPressed: {
    opacity: 0.7,
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  stateWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: Layout.padding.xl,
    gap: Layout.padding.sm,
  },
  emptyTitle: {
    color: Colors.ink,
    textAlign: 'center',
  },
  emptyBody: {
    color: Colors.inkSoft,
    textAlign: 'center',
    maxWidth: 280,
  },
  emptyCta: {
    minHeight: Layout.buttonMinHeight,
    paddingHorizontal: Layout.padding.lg,
    borderRadius: Layout.borderRadius.full,
    backgroundColor: Colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Layout.padding.sm,
  },
  emptyCtaText: {
    fontFamily: Typography.families.sansSemiBold,
    color: Colors.paper,
    fontSize: Typography.sizes.body,
  },
  pressedDim: {
    opacity: 0.92,
  },
});
