import { Pressable, StyleSheet, View } from 'react-native';

import { Colors } from '@/constants/colors';
import { Layout } from '@/constants/layout';
import { Typography } from '@/constants/typography';
import { displayRatioFor, useImageOrientation } from '@/hooks/use-image-orientation';
import { coverHeadlineFor, coverPhotoFor } from '@/lib/edition-layout';
import { photoDisplayPath } from '@/lib/post-blocks';
import type { PostWithAuthor } from '@/types';

import { Avatar } from './avatar';
import { EditorialPhoto } from './editorial-photo';
import { ThemedText } from './themed-text';

type Props = {
  post: PostWithAuthor;
  onPress: () => void;
};

// The second story on the front page: mid-weight between the lead and the
// in-brief grid. The photo runs above the headline (photo-first so its
// silhouette differs from the lead's headline-first block), at a column's
// width when it's portrait. Headline, photo and byline only — no preview text
// (UI_PASS §5). The whole block is the tap target.
// The photo is the post's first (its display copy), as on the lead.
export const EditionSecondary = ({ post, onPress }: Props) => {
  const headline = coverHeadlineFor(post);
  const photo = coverPhotoFor(post);
  const photoPath = photo ? photoDisplayPath(photo) : null;
  const { orientation, onNaturalSize } = useImageOrientation(photoPath, photo);
  // Until the photo reports its shape, lay out as landscape — the common case.
  const portrait = orientation === 'portrait';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Read ${headline}, by ${post.author.display_name}`}
      style={({ pressed }) => [styles.wrap, pressed && styles.pressed]}
    >
      {photoPath ? (
        <EditorialPhoto
          imageUrl={photoPath}
          photoAspectRatio={displayRatioFor(orientation ?? 'landscape')}
          onNaturalSize={onNaturalSize}
          style={[styles.photo, portrait && styles.portraitPhoto]}
        />
      ) : null}

      <ThemedText style={styles.headline} numberOfLines={3}>
        {headline}
      </ThemedText>
      <View style={styles.bylineRow}>
        <Avatar uri={post.author.avatar_url} name={post.author.display_name} size={24} />
        <ThemedText style={styles.byline} numberOfLines={2}>By {post.author.display_name}</ThemedText>
      </View>


      <ThemedText style={styles.readCue}>READ THE STORY →</ThemedText>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: Layout.padding.lg,
    paddingVertical: Layout.padding.lg,
    gap: Layout.padding.sm,
  },
  pressed: {
    opacity: 0.7,
  },
  photo: {
    marginBottom: Layout.padding.md,
  },
  portraitPhoto: {
    width: '50%',
  },
  // §3 names `title` for secondary story headlines explicitly.
  headline: {
    ...Typography.scale.title,
    color: Colors.ink,
  },
  bylineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.padding.sm,
  },
  // True-italic Lora byline at the 16px floor (BRAND §3).
  byline: {
    flex: 1,
    fontFamily: Typography.families.serifItalic,
    fontSize: Typography.sizes.body,
    color: Colors.inkSoft,
  },
  // Tertiary-button voice: bare ink small caps. The cover's vermilion budget
  // is spent on the lead's kicker (BRAND §2).
  readCue: {
    ...Typography.scale.meta,
    color: Colors.ink,
    marginTop: Layout.padding.xs,
  },
});
