import { StyleSheet, View } from 'react-native';

import { Colors } from '@/constants/colors';
import { Layout } from '@/constants/layout';
import { Typography } from '@/constants/typography';
import { displayRatioFor, useImageOrientation } from '@/hooks/use-image-orientation';
import { photoDisplayPath } from '@/lib/post-blocks';
import type { PostBlock, PostPhotoBlock } from '@/types';

import { EditorialPhoto } from './editorial-photo';
import { ThemedText } from './themed-text';

type Props = {
  // The post's pieces in reading order — from postBlocksOf(), never raw.
  blocks: PostBlock[];
};

// Spacing above one block — a plain margin, so it works on a photo or a line
// of text alike.
type Space = { marginTop: number };

// Air above a block, from what it follows (BRAND §6's 4px grid). Into the
// flow, a photo sits a hair below the byline and text sits on the article's
// own gap. A photo set into the text gets a full section gap on both sides,
// a little more than a paragraph break, so it reads as part of the story but
// not as part of a sentence. A run of photos closes ranks to one gutter so
// the run reads as one set. Two text pieces never touch in a stored post; if
// they did, they'd sit a blank line apart, as if merged.
const spaceAbove = (prev: PostBlock | undefined, block: PostBlock): number => {
  if (!prev) return block.type === 'photo' ? Layout.padding.xs : 0;
  if (prev.type === 'photo') return block.type === 'photo' ? Layout.padding.md : Layout.padding.xl;
  return block.type === 'photo' ? Layout.padding.xl : Typography.lineHeights.read;
};

// One post's writing and photos in the order they were set, for the story
// reader. Photos are flat editorial plates (BRAND §5) in their orientation
// bucket; a portrait comes in to a narrower centered measure so it doesn't
// tower over the page. Each text piece is set in the 17/26 reading voice.
// There is no raised first letter (BRAND §3).
export const StoryBlocks = ({ blocks }: Props) => {
  return (
    <View>
      {blocks.map((block, i) => {
        const space: Space = { marginTop: spaceAbove(blocks[i - 1], block) };
        if (block.type === 'text') {
          return (
            <ThemedText key={`text-${i}`} style={[styles.read, space]}>
              {block.text}
            </ThemedText>
          );
        }
        return (
          <StoryPhoto
            key={`photo-${i}-${block.path}`}
            photo={block}
            style={space}
          />
        );
      })}
    </View>
  );
};

const StoryPhoto = ({ photo, style }: { photo: PostPhotoBlock; style: Space }) => {
  // The ~1280px display copy; the 2600px master is for print. A photo that
  // carries its size reserves its exact plate from the first frame.
  const path = photoDisplayPath(photo);
  const { orientation, onNaturalSize } = useImageOrientation(path, photo);
  return (
    <EditorialPhoto
      imageUrl={path}
      photoAspectRatio={displayRatioFor(orientation ?? 'landscape')}
      onNaturalSize={onNaturalSize}
      style={[style, orientation === 'portrait' && styles.photoPortrait]}
    />
  );
};

const styles = StyleSheet.create({
  // A tall photo at full width would tower over the page — bring it in to a
  // narrower centered measure instead, like a portrait plate in a paper.
  photoPortrait: {
    width: '78%',
    alignSelf: 'center',
  },
  read: {
    fontFamily: Typography.families.serif,
    fontSize: Typography.sizes.read,
    lineHeight: Typography.lineHeights.read,
    color: Colors.ink,
  },
});
