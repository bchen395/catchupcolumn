import Ionicons from '@expo/vector-icons/Ionicons';
import { useLayoutEffect, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type PanResponderGestureState,
} from 'react-native';

import { Colors } from '@/constants/colors';
import { Layout } from '@/constants/layout';
import { Motion } from '@/constants/motion';
import { Typography } from '@/constants/typography';
import { Haptics } from '@/lib/haptics';
import type { PostWithAuthor } from '@/types';

import { StoryArticle } from './story-article';
import { ThemedText } from './themed-text';

// A horizontal swipe turns the page, as in a book or Photos (HIG → Gestures:
// prefer familiar ones). It must be clearly sideways so a vertical scroll
// never turns a page, and it ignores the left edge, which belongs to the
// system's swipe-back. The buttons stay — no gesture-only paths (BRAND §13).
export const EDGE_SWIPE_ZONE = 32;
const SWIPE_START = 16;
const SWIPE_TURN = 64;

// Where the finger came down. Not `g.x0`: PanResponder leaves that at 0 until
// the gesture is granted, which is after the should-set questions below.
export const swipeStartX = (g: PanResponderGestureState) => g.moveX - g.dx;

const isPageSwipe = (g: PanResponderGestureState) =>
  swipeStartX(g) > EDGE_SWIPE_ZONE &&
  Math.abs(g.dx) > SWIPE_START &&
  Math.abs(g.dx) > Math.abs(g.dy) * 2;

// The overlay's Modal claims any touch nobody else does, and then nothing
// inside it is asked about moves. So the page claims its own touches as they
// land, which keeps the swipe handlers above it in the running. This must go
// inside the ScrollView or beside it, never around it: iOS won't scroll a
// ScrollView while a view around it holds the touch.
const claimTouch = { onStartShouldSetResponder: () => true };

type Props = {
  // Already in front-page order (orderEdition(...).ordered).
  posts: PostWithAuthor[];
  initialIndex: number;
  // What "back to the front page" does — router.back() on the route, a
  // shrink animation in the enlarge overlay.
  onExit: () => void;
  reduceMotion: boolean;
  // Lets the host mirror the position ("2 of 5") in its own chrome.
  onIndexChange?: (index: number) => void;
};

// The story reader body: one contributor's full post at a time, with
// Next/Previous moving through the edition in front-page order. A gentle
// slide+fade "page turn" accompanies each move unless Reduce Motion is on.
// Host-agnostic — the route shell and the enlarge overlay both render it and
// provide their own chrome (header/top bar) and data.
export const StoryReader = ({ posts, initialIndex, onExit, reduceMotion, onIndexChange }: Props) => {
  const [index, setIndex] = useState(initialIndex);

  const scrollRef = useRef<ScrollView>(null);
  const slide = useRef(new Animated.Value(0)).current;
  const fade = useRef(new Animated.Value(1)).current;

  // Move to an adjacent story: swap content, snap to top, and play the page
  // turn from the side we're heading toward. The light tick fires even under
  // Reduce Motion — haptics aren't motion, and the turn still happened.
  const go = (next: number, direction: number) => {
    Haptics.tap();
    setIndex(next);
    onIndexChange?.(next);
    scrollRef.current?.scrollTo({ y: 0, animated: false });
    if (reduceMotion) return;
    slide.setValue(direction * 28);
    fade.setValue(0);
    Animated.parallel([
      Animated.timing(slide, { toValue: 0, duration: Motion.duration.settle, useNativeDriver: true }),
      Animated.timing(fade, { toValue: 1, duration: Motion.duration.settle, useNativeDriver: true }),
    ]).start();
  };

  // Read by the responder, which is created once, so it always turns from
  // the page on screen.
  const goRef = useRef(go);
  const indexRef = useRef(index);
  useLayoutEffect(() => {
    goRef.current = go;
    indexRef.current = index;
  });
  const [pageSwipe] = useState(() =>
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_e, g) => isPageSwipe(g),
      onPanResponderRelease: (_e, g) => {
        const at = indexRef.current;
        if (g.dx <= -SWIPE_TURN && at < posts.length - 1) goRef.current(at + 1, 1);
        else if (g.dx >= SWIPE_TURN && at > 0) goRef.current(at - 1, -1);
      },
      onPanResponderTerminationRequest: () => true,
    }),
  );

  const current = posts[index];
  if (!current) return null;

  const isFirst = index === 0;
  const isLast = index === posts.length - 1;

  return (
    <View style={styles.flex} {...pageSwipe.panHandlers}>
      <ScrollView ref={scrollRef} style={styles.scrollFlex} contentContainerStyle={styles.scroll}>
        <Animated.View
          {...claimTouch}
          style={[styles.page, { opacity: fade, transform: [{ translateX: slide }] }]}
        >
          <StoryArticle post={current} />
        </Animated.View>
      </ScrollView>

      {/* Reader footer: Previous on the left (hidden on the first story), and a
          Next that turns into "Front page" once you've reached the last one. */}
      <View {...claimTouch} style={styles.footer}>
        {isFirst ? (
          <View style={styles.navSpacer} />
        ) : (
          <Pressable
            onPress={() => go(index - 1, -1)}
            accessibilityRole="button"
            accessibilityLabel="Previous story"
            style={({ pressed }) => [styles.navButton, pressed && styles.navPressed]}
          >
            <Ionicons name="chevron-back" size={18} color={Colors.ink} />
            <ThemedText style={styles.navLabel}>Previous</ThemedText>
          </Pressable>
        )}

        {isLast ? (
          <Pressable
            onPress={onExit}
            accessibilityRole="button"
            accessibilityLabel="Back to the front page"
            style={({ pressed }) => [styles.navButton, styles.navPrimary, pressed && styles.navPrimaryPressed]}
          >
            <ThemedText style={styles.navPrimaryLabel}>Front page</ThemedText>
            <Ionicons name="newspaper-outline" size={18} color={Colors.paper} />
          </Pressable>
        ) : (
          <Pressable
            onPress={() => go(index + 1, 1)}
            accessibilityRole="button"
            accessibilityLabel="Next story"
            style={({ pressed }) => [styles.navButton, styles.navPrimary, pressed && styles.navPrimaryPressed]}
          >
            <ThemedText style={styles.navPrimaryLabel}>Next story</ThemedText>
            <Ionicons name="chevron-forward" size={18} color={Colors.paper} />
          </Pressable>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: Colors.paperWarm,
  },
  scrollFlex: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scroll: {
    flexGrow: 1,
  },
  // Fills the screen under a short story, so a swipe there turns the page too.
  page: {
    flexGrow: 1,
    paddingBottom: Layout.padding.xl,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Layout.padding.lg,
    paddingTop: Layout.padding.md,
    paddingBottom: Layout.padding.lg,
    borderTopWidth: Layout.rule.hairline,
    borderTopColor: Colors.hairline,
    backgroundColor: Colors.paperWarm,
    gap: Layout.padding.md,
  },
  navSpacer: {
    flex: 0,
  },
  navButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.padding.xs,
    minHeight: Layout.buttonMinHeight,
    paddingHorizontal: Layout.padding.lg,
    borderRadius: Layout.borderRadius.full,
  },
  navPressed: {
    opacity: 0.6,
  },
  // "Previous" is the tertiary voice: bare ink text, SemiBold (BRAND §9).
  navLabel: {
    ...Typography.scale.uiStrong,
    color: Colors.ink,
  },
  // "Next story" / "Front page" is the page's primary action: the ink pill.
  navPrimary: {
    backgroundColor: Colors.ink,
  },
  navPrimaryPressed: {
    opacity: 0.92,
  },
  navPrimaryLabel: {
    ...Typography.scale.uiStrong,
    color: Colors.paper,
  },
});
