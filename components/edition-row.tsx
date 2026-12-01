import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Colors } from '@/constants/colors';
import { Layout } from '@/constants/layout';
import { usePostImageUrl } from '@/hooks/use-post-image-url';
import { coverHeadlineFor, coverPhotoFor, editionFolio, formatWeekOf, orderEdition } from '@/lib/edition-layout';
import type { EditionListItem } from '@/lib/editions';
import { photoDisplayPath } from '@/lib/post-blocks';

import { AppImage } from './app-image';
import { NewFlag } from './new-flag';
import { ThemedText } from './themed-text';

type Props = {
  /** The edition's lead-story headline, or the "week of" date as a fallback. */
  headline: string;
  /** `FEB 9 · 6 STORIES` — the row's folio line. */
  folio: string;
  /** Unread on this device and recent: wears the NEW pill, as on Home. */
  isNew?: boolean;
  /**
   * Storage path of the lead story's first photo — its display copy, via
   * `photoDisplayPath` — or null. Signed here rather than by the caller:
   * `post-images` is a private bucket, so handing the stored path straight to
   * an <Image> renders nothing.
   */
  leadPhotoPath: string | null;
  onPress: () => void;
};

// One edition in the Editions list (BRAND §6): hairline-separated, headline
// left, square lead-photo thumbnail right, no chevron, whole row is the
// target. Memoised so a list re-render doesn't re-sign every thumbnail.
export const EditionRow = memo(({ headline, folio, isNew = false, leadPhotoPath, onPress }: Props) => {
  const thumbUri = usePostImageUrl(leadPhotoPath);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${isNew ? 'New. ' : ''}${headline}. ${folio}`}
      style={({ pressed }) => [styles.row, pressed ? styles.rowPressed : null]}
    >
      <View style={styles.rowContent}>
        <ThemedText variant="rowTitle" numberOfLines={2}>
          {headline}
        </ThemedText>
        <View style={styles.folioRow}>
          {isNew ? <NewFlag /> : null}
          <ThemedText variant="meta" numberOfLines={1} style={styles.folio}>
            {folio}
          </ThemedText>
        </View>
      </View>
      {leadPhotoPath ? (
        <AppImage
          source={thumbUri ? { uri: thumbUri } : undefined}
          style={styles.rowThumb}
          accessibilityIgnoresInvertColors
        />
      ) : null}
    </Pressable>
  );
});

EditionRow.displayName = 'EditionRow';

// An EditionRow for one edition from the list query: the lead story's cover
// headline (its title or opening words; the date when there's no story) and
// its first photo. Shared by the Editions tab and a Group's full list.
export const EditionListRow = ({
  item,
  isNew,
  onPress,
}: {
  item: EditionListItem;
  isNew: boolean;
  onPress: () => void;
}) => {
  const lead = orderEdition(item.posts ?? []).lead;
  const photo = lead ? coverPhotoFor(lead) : null;
  return (
    <EditionRow
      headline={lead ? coverHeadlineFor(lead) : formatWeekOf(item.published_at, item.group.timezone)}
      folio={editionFolio(item)}
      isNew={isNew}
      leadPhotoPath={photo ? photoDisplayPath(photo) : null}
      onPress={onPress}
    />
  );
};

const styles = StyleSheet.create({
  row: {
    minHeight: Layout.rowMinHeight,
    paddingVertical: Layout.padding.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.padding.md,
  },
  rowPressed: {
    // Content blocks press at ~0.7 opacity — no new colors (BRAND §10).
    opacity: 0.7,
  },
  rowContent: {
    flex: 1,
    gap: 4,
  },
  folioRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: Layout.padding.sm,
  },
  folio: {
    flexShrink: 1,
  },
  // Lead photos take the square, hairline-edged treatment (BRAND §5) — round
  // shapes stay reserved for byline avatars.
  rowThumb: {
    width: 56,
    height: 56,
    borderWidth: 1,
    borderColor: Colors.hairline,
  },
});
