import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { Colors } from '@/constants/colors';
import { Layout } from '@/constants/layout';
import { usePostImageUrl } from '@/hooks/use-post-image-url';

import { AppImage } from './app-image';

type Props = {
  // A storage path in `post-images` (for a post photo, its display copy —
  // photoDisplayPath) or a passthrough URI. Signed on demand by
  // usePostImageUrl.
  imageUrl: string | null | undefined;
  // Photo aspect ratio. Parents pass displayRatioFor(orientation).
  photoAspectRatio?: number;
  // Reports the image's natural pixel size once loaded — feeds
  // useImageOrientation so parents can adapt layout to portrait/landscape.
  onNaturalSize?: (width: number, height: number) => void;
  // Width (and any layout) for the block. Parent decides the size.
  style?: StyleProp<ViewStyle>;
};

// The flat editorial photo (BRAND §5) — v2's replacement for the retired
// polaroid. Square corners, no rotation, no frame, no shadow: just a hairline
// edge so the photo reads as printed on the page (newsprint photos have
// edges). With the illustration world carrying warmth, photos get to be
// dignified. No credit line: every photo in a post is its writer's, and the
// byline already names them (owner, 2026-11-06, #81).
export const EditorialPhoto = ({
  imageUrl,
  photoAspectRatio = 1,
  onNaturalSize,
  style,
}: Props) => {
  const uri = usePostImageUrl(imageUrl);

  return (
    <View style={style}>
      <AppImage
        source={uri ? { uri } : undefined}
        style={[styles.photo, { aspectRatio: photoAspectRatio }]}
        accessibilityIgnoresInvertColors
        onLoad={
          onNaturalSize
            ? (event) => onNaturalSize(event.source.width, event.source.height)
            : undefined
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  photo: {
    width: '100%',
    borderWidth: Layout.rule.hairline,
    borderColor: Colors.hairline,
  },
});
