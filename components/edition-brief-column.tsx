import { Pressable, StyleSheet } from 'react-native';

import { Colors } from '@/constants/colors';
import { Layout } from '@/constants/layout';
import { Typography } from '@/constants/typography';
import { coverHeadlineFor, coverPhotoFor } from '@/lib/edition-layout';
import { photoDisplayPath } from '@/lib/post-blocks';
import type { PostWithAuthor } from '@/types';

import { EditorialPhoto } from './editorial-photo';
import { ThemedText } from './themed-text';

type Props = {
  post: PostWithAuthor;
  onPress: () => void;
};

// One cell of the "in brief" grid: a small square photo when the post has
// one (its first, as the display copy), then headline and byline — no preview
// text (UI_PASS §5). No read cue at half-column
// width; the whole cell is the tap target and the headline signals it. The
// grid owns the column geometry — this cell just fills whatever width it's
// given.
export const EditionBriefColumn = ({ post, onPress }: Props) => {
  const headline = coverHeadlineFor(post);
  const photo = coverPhotoFor(post);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Read ${headline}, by ${post.author.display_name}`}
      style={({ pressed }) => [styles.wrap, pressed && styles.pressed]}
    >
      {photo ? (
        <EditorialPhoto
          imageUrl={photoDisplayPath(photo)}
          photoAspectRatio={1}
          style={styles.thumb}
        />
      ) : null}
      <ThemedText style={styles.headline} numberOfLines={3}>
        {headline}
      </ThemedText>
      <ThemedText style={styles.byline}>By {post.author.display_name}</ThemedText>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  wrap: {
    gap: 2,
    minHeight: Layout.touchTargetMin,
    paddingVertical: Layout.padding.md,
  },
  pressed: {
    opacity: 0.6,
  },
  // A contact-print-sized thumb — kept small so briefs stay text-led.
  thumb: {
    width: '88%',
    maxWidth: 150,
    alignSelf: 'flex-start',
    marginBottom: Layout.padding.sm,
  },
  headline: {
    ...Typography.scale.rowTitle,
    color: Colors.ink,
  },
  // True-italic Lora byline at the 16px floor (BRAND §3).
  byline: {
    fontFamily: Typography.families.serifItalic,
    fontSize: Typography.sizes.body,
    color: Colors.inkSoft,
  },
});
