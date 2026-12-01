import { Pressable, StyleSheet, View } from 'react-native';

import { AppImage } from '@/components/app-image';
import { Avatar } from '@/components/avatar';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/colors';
import { Layout } from '@/constants/layout';
import { Strings } from '@/constants/strings';
import { nextPublishForGroup } from '@/lib/groups';
import type { GroupWithMembers } from '@/types';

// Up to five faces; anyone past that is a "+N" (UI_PASS §7).
const MAX_FACES = 5;
const FACE_SIZE = 32;

type GroupCardProps = {
  group: GroupWithMembers;
  onPress: () => void;
};

// A Group as a §6 list row: `rowTitle` headline left, square hairline-edged
// cover right — hairline-separated, whole row the target, no chevron. Under
// the name: the members' faces (up to five, then "+3") and when the next
// edition comes out (UI_PASS §7). Never anything about who has written. (No
// placeholder art when a Group has no cover; the rule carries the structure.)
export const GroupCard = ({ group, onPress }: GroupCardProps) => {
  const memberCount = group.members.length;
  const extra = memberCount - MAX_FACES;
  const next = nextPublishForGroup(group);
  const nextLine = Strings.groupsList.nextEdition(next.dayLabel, next.timeLabel);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      // The faces are decorative; the count says the same to a screen reader.
      accessibilityLabel={`${group.name}. ${Strings.groupsList.memberCount(memberCount)}. ${nextLine}.`}
      style={({ pressed }) => [styles.row, pressed ? styles.pressed : null]}
    >
      <View style={styles.content}>
        <ThemedText variant="rowTitle" numberOfLines={1}>
          {group.name}
        </ThemedText>
        {group.description ? (
          <ThemedText variant="ui" style={styles.description} numberOfLines={1}>
            {group.description}
          </ThemedText>
        ) : null}
        <View style={styles.faces}>
          {/* Decorative, like avatar-stack: the row's label gives the count.
              Photos get avatar-stack's paper ring to separate the overlap;
              initials keep their own hairline circle, which a ring the
              page's colour would erase. */}
          <View
            style={styles.faceRow}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          >
            {group.members.slice(0, MAX_FACES).map((m, index) => (
              <Avatar
                key={m.user_id}
                uri={m.user.avatar_url}
                name={m.user.display_name}
                size={FACE_SIZE}
                style={[m.user.avatar_url ? styles.photoRing : null, index > 0 && styles.overlapping]}
              />
            ))}
          </View>
          {extra > 0 ? (
            <ThemedText variant="meta" style={styles.extra}>
              +{extra}
            </ThemedText>
          ) : null}
        </View>
        <ThemedText variant="meta">{nextLine}</ThemedText>
      </View>
      {group.cover_image_url ? (
        <AppImage source={{ uri: group.cover_image_url }} style={styles.thumbnail} />
      ) : null}
    </Pressable>
  );
};

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: Layout.rowMinHeight,
    paddingVertical: Layout.padding.md,
    paddingHorizontal: Layout.padding.lg,
    borderBottomWidth: Layout.rule.hairline,
    borderColor: Colors.hairline,
    gap: Layout.padding.md,
  },
  pressed: {
    opacity: 0.7,
  },
  thumbnail: {
    width: 56,
    height: 56,
    borderWidth: Layout.rule.hairline,
    borderColor: Colors.hairline,
  },
  content: {
    flex: 1,
    gap: 4,
  },
  description: {
    color: Colors.inkSoft,
  },
  faces: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.padding.xs,
    marginVertical: 2,
  },
  faceRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  photoRing: {
    borderWidth: 2,
    borderColor: Colors.paperWarm,
  },
  overlapping: {
    marginLeft: -8,
  },
  extra: {
    color: Colors.inkSoft,
  },
});
