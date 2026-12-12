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

// The front-page lead: kicker, heavy headline, byline, then the photo. No
// preview text (UI_PASS §5, 2026-11-08): the cover is headline, photo and
// byline, and the story is in the reader. Landscape and square photos run the
// full measure; a portrait photo runs at a column's width so it doesn't
// become a poster. The whole block is the tap target. The photo is the post's
// first (its display copy); the rest wait in the reader.
export const EditionLead = ({ post, onPress }: Props) => {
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
      accessibilityLabel={`Read the lead story, ${headline}, by ${post.author.display_name}`}
      style={({ pressed }) => [styles.wrap, pressed && styles.pressed]}
    >
      <ThemedText style={styles.kicker}>LEAD STORY</ThemedText>
      <ThemedText style={styles.headline}>{headline}</ThemedText>
      <View style={styles.bylineRow}>
        <Avatar uri={post.author.avatar_url} name={post.author.display_name} size={28} />
        <ThemedText style={styles.byline} numberOfLines={2}>By {post.author.display_name}</ThemedText>
      </View>

      {photoPath ? (
        <EditorialPhoto
          imageUrl={photoPath}
          photoAspectRatio={displayRatioFor(orientation ?? 'landscape')}
          onNaturalSize={onNaturalSize}
          style={[styles.photo, portrait && styles.portraitPhoto]}
        />
      ) : null}

      <ThemedText style={styles.readCue}>READ THE STORY →</ThemedText>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: Layout.padding.lg,
    paddingTop: Layout.padding.lg,
    paddingBottom: Layout.padding.lg,
    gap: Layout.padding.md,
  },
  pressed: {
    opacity: 0.7,
  },
  // Flat editorial photo on the text measure — v2 photos align to the column
  // like a printed plate, no bleed, no tilt (BRAND §5).
  photo: {
    marginTop: Layout.padding.xs,
  },
  // A portrait plate at full measure would fill the screen; a column's
  // width keeps the cover a page.
  portraitPhoto: {
    width: '62%',
  },
  // The front page's one vermilion kicker (BRAND §2 budget) — the lead earns
  // the accent; every other cover label stays ink.
  kicker: {
    ...Typography.scale.kicker,
    color: Colors.vermilionText,
  },
  headline: {
    ...Typography.scale.headline,
    color: Colors.ink,
  },
  bylineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.padding.sm,
  },
  // Bylines are the Lora-italic voice (BRAND §3) — a true italic face, since
  // custom fonts don't synthesize fontStyle on native.
  byline: {
    flex: 1,
    fontFamily: Typography.families.serifItalic,
    fontSize: Typography.sizes.body,
    color: Colors.inkSoft,
  },
  // An affordance label in the tertiary-button voice: bare ink small caps.
  // Not vermilion — the kicker already spends the lead's accent (BRAND §2).
  readCue: {
    ...Typography.scale.meta,
    color: Colors.ink,
    marginTop: Layout.padding.xs,
  },
});
