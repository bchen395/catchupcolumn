import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { Modal, PanResponder, StyleSheet, View, useWindowDimensions } from 'react-native';
import Animated, {
  Extrapolation,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors } from '@/constants/colors';
import { Layout } from '@/constants/layout';
import { Motion } from '@/constants/motion';
import { Strings } from '@/constants/strings';
import type { PostWithAuthor } from '@/types';

import { BackButton } from './back-button';
import { EDGE_SWIPE_ZONE, StoryReader, swipeStartX } from './story-reader';
import { ThemedText } from './themed-text';

// Where the tapped section sits on screen (measureInWindow coordinates) — the
// frame the overlay grows out of and shrinks back into.
export type SectionFrame = { x: number; y: number; width: number; height: number };

type Props = {
  // Already in front-page order (orderEdition(...).ordered).
  posts: PostWithAuthor[];
  initialIndex: number;
  originFrame: SectionFrame;
  // Re-renders the tapped section's markup for the cross-fade — the page
  // appears to lift off and enlarge, no screenshotting involved.
  renderSnapshot: () => ReactNode;
  reduceMotion: boolean;
  // Called after the shrink-back completes; the host unmounts the overlay.
  onClosed: () => void;
};

// In family with the reader's page turn — a touch longer so the grow settles
// rather than snaps. No spring: predictability over bounce.
const GROW = { duration: Motion.duration.enlarge, easing: Motion.easing.settle };

// The "enlarge" reading experience: tapping a section on the front page grows
// it from its spot on the page into a full-screen reader, like bringing the
// newspaper closer to read. Rendered in a Modal so it covers the native
// header; Android hardware back arrives via onRequestClose.
// How far a swipe must travel before it closes the reader.
const SWIPE_START = 16;
const SWIPE_CLOSE = 80;

export const StoryReaderOverlay = ({
  posts,
  initialIndex,
  originFrame,
  renderSnapshot,
  reduceMotion,
  onClosed,
}: Props) => {
  const { width: winW, height: winH } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [index, setIndex] = useState(initialIndex);

  // Keep the launch frame at least partly on screen so the grow never starts
  // from an invisible spot (a section tapped while half scrolled away).
  const minVisible = Layout.touchTargetMin;
  const origin = {
    ...originFrame,
    y: Math.min(Math.max(originFrame.y, minVisible - originFrame.height), winH - minVisible),
  };

  const progress = useSharedValue(0);
  const closing = useRef(false);

  useEffect(() => {
    progress.value = withTiming(1, GROW);
    // Run the entrance once on mount; the origin frame never changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    progress.value = withTiming(0, GROW, () => {
      runOnJS(onClosed)();
    });
  }, [onClosed, progress]);

  // The two ways out people expect of a full-screen view (HIG → Modality):
  // a swipe in from the left edge, as on any pushed screen, or a swipe down
  // on the top bar. The back button stays.
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  }, [close]);
  const [edgeSwipe] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_e, g) =>
        swipeStartX(g) <= EDGE_SWIPE_ZONE && g.dx > SWIPE_START && g.dx > Math.abs(g.dy) * 2,
      onPanResponderRelease: (_e, g) => {
        if (g.dx >= SWIPE_CLOSE) closeRef.current();
      },
    }),
  );
  const [pullDown] = useState(() =>
    PanResponder.create({
      // The bar claims its own touches, as the page does (claimTouch in
      // story-reader.tsx), or the Modal would take them.
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_e, g) => g.dy > SWIPE_START && g.dy > Math.abs(g.dx) * 2,
      onPanResponderRelease: (_e, g) => {
        if (g.dy >= SWIPE_CLOSE && g.dy > Math.abs(g.dx) * 2) closeRef.current();
      },
    }),
  );

  const frameStyle = useAnimatedStyle(() => ({
    left: interpolate(progress.value, [0, 1], [origin.x, 0]),
    top: interpolate(progress.value, [0, 1], [origin.y, 0]),
    width: interpolate(progress.value, [0, 1], [origin.width, winW]),
    height: interpolate(progress.value, [0, 1], [origin.height, winH]),
    borderRadius: interpolate(progress.value, [0, 1], [Layout.borderRadius.md, 0]),
    // Lift the page as it grows, then drop the shadow once it fills the screen.
    shadowOpacity: interpolate(progress.value, [0, 0.5, 1], [0.12, 0.18, 0]),
  }));

  const snapshotStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.35], [1, 0], Extrapolation.CLAMP),
  }));

  const readerStyle = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0.25, 0.7], [0, 1], Extrapolation.CLAMP),
  }));

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={close}>
      {/* VoiceOver's two-finger scrub goes back to the front page. */}
      <Animated.View style={[styles.page, frameStyle]} onAccessibilityEscape={close}>
        {/* The real reader, laid out at full-screen size from the start so
            text never reflows mid-grow — the page reveals it as it enlarges. */}
        <Animated.View
          {...edgeSwipe.panHandlers}
          style={[styles.reader, { width: winW, height: winH, paddingTop: insets.top, paddingBottom: insets.bottom }, readerStyle]}
        >
          <View style={styles.topBar} {...pullDown.panHandlers}>
            <BackButton onPress={close} accessibilityLabel={Strings.nav.backToFrontPage} />
            <ThemedText variant="meta" style={styles.topBarTitle}>
              {`${index + 1} of ${posts.length}`}
            </ThemedText>
            {/* Mirrors the back button so the title stays centered. */}
            <View style={styles.backSpacer} />
          </View>
          <StoryReader
            posts={posts}
            initialIndex={initialIndex}
            onExit={close}
            reduceMotion={reduceMotion}
            onIndexChange={setIndex}
          />
        </Animated.View>

        {/* The lifted section itself, fading out as the reader fades in. */}
        <Animated.View
          pointerEvents="none"
          style={[styles.snapshot, { width: origin.width }, snapshotStyle]}
        >
          {renderSnapshot()}
        </Animated.View>
      </Animated.View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  page: {
    position: 'absolute',
    backgroundColor: Colors.paperWarm,
    overflow: 'hidden',
    ...Layout.shadow.paperRaised,
  },
  reader: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  snapshot: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Layout.padding.xs,
    backgroundColor: Colors.paperWarm,
  },
  // The "2 of 5" folio in the meta dress code.
  topBarTitle: {
    textAlign: 'center',
  },
  // BackButton's own footprint, so the folio sits dead center between them.
  backSpacer: {
    width: Layout.touchTargetMin,
    height: Layout.touchTargetMin,
  },
});
