import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useNavigation, useRouter } from 'expo-router';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  AccessibilityInfo,
  Alert,
  Keyboard,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useComposeSheet } from '@/components/compose-sheet-provider';
import { ComposeActionBar } from '@/components/composer/compose-action-bar';
import { ComposerCloseButton } from '@/components/composer/composer-close-button';
import { ComposerDoneButton } from '@/components/composer/composer-done-button';
import { ComposerMasthead } from '@/components/composer/composer-masthead';
import { ComposerPage } from '@/components/composer/composer-page';
import { composerStatus } from '@/components/composer/composer-status';
import { EmptyState } from '@/components/empty-state';
import { DogWithPaperScene } from '@/components/illustrations/dog-with-paper-scene';
import { InkStamp } from '@/components/ink-stamp';
import { ComposerSkeleton } from '@/components/skeletons/composer-skeleton';
import { StatusBanner } from '@/components/status-banner';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/colors';
import { Icons } from '@/constants/icons';
import { Layout } from '@/constants/layout';
import { Strings } from '@/constants/strings';
import { useBlockEditor } from '@/hooks/use-block-editor';
import { useComposerDraft } from '@/hooks/use-composer-draft';
import { useKeyboardInset } from '@/hooks/use-keyboard-inset';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import { photosIn } from '@/lib/composer-blocks';
import { nextPublishForGroup } from '@/lib/groups';
import { Haptics } from '@/lib/haptics';
import { MAX_POST_PHOTOS } from '@/lib/post-blocks';

// How long the photo limit's note holds in the status line after a tap.
const NOTE_MS = 3000;

// Today in the phone's own format and language: "Wednesday, Nov 11" in the
// US, "Wednesday 11 Nov" in the UK.
const todayLine = () =>
  new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });

// The composer (BRAND §9): this week's page for one Group — a headline, one
// flow of writing with photos set into it, Close at the top left, Done at the
// top right, and a pinned tools bar (photo, today's date, the save status).
// The draft (lib + hooks/use-composer-draft) and the editing behaviour
// (hooks/use-block-editor) live apart from this layout.
//
// A full-screen modal over the tabs since 2026-12-12 (HIG → Modality: "a
// distinct, multistep task, like editing content"; Sheets: pair Done with a
// way out). Both buttons leave the page; nothing is thrown away, because it
// autosaves and every way out lands the last save first.
const ComposeScreen = () => {
  const router = useRouter();
  const navigation = useNavigation();
  // The Group arrives as a route param from the compose sheet (the "+" or
  // the tappable masthead).
  const { groupId: groupIdParam } = useLocalSearchParams<{ groupId?: string }>();
  const { groups, loadingGroups, openComposeSheet } = useComposeSheet();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const draft = useComposerDraft();
  const screenRef = useRef<View>(null);
  const viewportRef = useRef<View>(null);
  const scrollRef = useRef<ScrollView>(null);
  const { inset: keyboardInset, onLayout: onScreenLayout } = useKeyboardInset(screenRef);
  const editor = useBlockEditor({ draft, viewportRef, scrollRef, keyboardInset });
  // The FILED stamp: pressed on the first Done of the week only; it
  // unmounts when its moment is over.
  const [stampVisible, setStampVisible] = useState(false);
  // The post this page has already filed: later Dones on it are silent.
  const [filedPostId, setFiledPostId] = useState<string | null>(null);
  // "Up to 4 photos in a story", after a tap on the full photo button.
  const [note, setNote] = useState<string | null>(null);
  const noteTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (noteTimer.current) clearTimeout(noteTimer.current);
  }, []);

  // Trust the param (our own navigation sets it); otherwise fall back to the
  // user's only Group so a direct visit still lands on a writable page.
  const selectedGroupId = useMemo<string | null>(() => {
    if (groupIdParam) return groupIdParam;
    if (!loadingGroups && groups.length === 1) return groups[0].id;
    return null;
  }, [groupIdParam, groups, loadingGroups]);

  const { load } = draft;
  useEffect(() => {
    if (selectedGroupId) load(selectedGroupId);
  }, [selectedGroupId, load]);

  const selectedGroup = groups.find((g) => g.id === selectedGroupId) ?? null;
  const nextPublish = selectedGroup ? nextPublishForGroup(selectedGroup) : null;
  const post = draft.existingPost;
  // Filed already this week (when the page opened, or from this page): Done
  // saves without the stamp.
  const filedBefore = post !== null && (draft.openedFiled || filedPostId === post.id);
  const photoCount = photosIn(draft.blocks).length;
  const editable = !draft.filing && !draft.deleting;
  const showPage = selectedGroupId !== null && !draft.loading && !draft.loadFailed;
  const status = composerStatus({ blocks: draft.blocks, saveStatus: draft.saveStatus, note });

  // Leave the page: back to wherever it was opened from, or Home when it was
  // opened from outside the app (a /write link, a reminder on a cold start).
  // `leaving` lets the beforeRemove guard below wave it through.
  const leaving = useRef(false);
  const leave = () => {
    leaving.current = true;
    if (router.canGoBack()) router.back();
    else router.replace('/home');
  };

  // Done files the story and closes the page (a blank one just closes). The first Done of the week
  // presses the FILED stamp with confirm() and the page closes once it has
  // been seen; later ones close at once.
  const handleDone = async () => {
    Keyboard.dismiss();
    const firstDone = !filedBefore;
    // A blank page has nothing to file: Done just closes it.
    const blank =
      draft.title.trim() === '' &&
      photoCount === 0 &&
      draft.blocks.every((b) => b.kind !== 'text' || b.text.trim() === '');
    if (blank) {
      closeRef.current();
      return;
    }
    const filedId = await draft.file();
    if (!filedId) return;
    setFiledPostId(filedId);
    if (firstDone && nextPublish) {
      Haptics.confirm();
      setStampVisible(true);
      return;
    }
    leave();
  };
  // The header button is set once per state change, so it calls through a
  // ref to this render's handler.
  const doneRef = useRef(handleDone);
  useLayoutEffect(() => {
    doneRef.current = handleDone;
  });

  // Close: the page is already saving as you type, so it lands the last save
  // and goes. The guard below does the landing.
  const handleClose = () => {
    Keyboard.dismiss();
    if (router.canGoBack()) router.back();
    else router.replace('/home');
  };
  const closeRef = useRef(handleClose);
  useLayoutEffect(() => {
    closeRef.current = handleClose;
  });

  useLayoutEffect(() => {
    navigation.setOptions({
      headerLeft: () => <ComposerCloseButton onPress={() => closeRef.current()} />,
      headerRight: showPage
        ? () => (
            <ComposerDoneButton
              onPress={() => doneRef.current()}
              busy={draft.filing}
              disabled={draft.deleting}
            />
          )
        : undefined,
    });
  }, [navigation, showPage, draft.filing, draft.deleting]);

  // Every way out (Close, Android's back, a deep link replacing the page)
  // lands what's pending first. If that save fails, say so and let the
  // writer choose (HIG → Modality: confirm before closing could lose
  // someone's words).
  const { flush } = draft;
  useEffect(
    () =>
      navigation.addListener('beforeRemove', (event) => {
        if (leaving.current) return;
        event.preventDefault();
        void flush().then((saved) => {
          if (saved) {
            leaving.current = true;
            navigation.dispatch(event.data.action);
            return;
          }
          Alert.alert(Strings.compose.leaveUnsavedTitle, Strings.compose.leaveUnsavedBody, [
            { text: Strings.compose.leaveUnsavedStay, style: 'cancel' },
            {
              text: Strings.compose.leaveUnsavedLeave,
              style: 'destructive',
              onPress: () => {
                leaving.current = true;
                navigation.dispatch(event.data.action);
              },
            },
          ]);
        });
      }),
    [navigation, flush],
  );

  const handleAddPhoto = async () => {
    // Where the photos go is read before the picker can take the focus.
    const at = editor.captureCaret();
    const room = MAX_POST_PHOTOS - photoCount;
    if (room <= 0) {
      const limit = Strings.compose.photoLimit(MAX_POST_PHOTOS);
      setNote(limit);
      AccessibilityInfo.announceForAccessibility(limit);
      if (noteTimer.current) clearTimeout(noteTimer.current);
      noteTimer.current = setTimeout(() => setNote(null), NOTE_MS);
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: room,
      orderedSelection: true,
      // Quality 1 = no compression here: lib/posts.ts makes the print master
      // and the display copy from the original, so nothing is compressed twice.
      quality: 1,
    });
    if (result.canceled || result.assets.length === 0) return;
    editor.insertPhotos(
      at,
      result.assets.map(({ uri, width, height }) => ({ uri, width, height })),
    );
  };

  const handleInsertDate = () => {
    editor.insertLine(editor.captureCaret(), todayLine());
  };

  const handleRemovePost = () => {
    Alert.alert(Strings.compose.removePostTitle, Strings.compose.removePostBody, [
      { text: Strings.compose.cancel, style: 'cancel' },
      { text: Strings.compose.removePostCta, style: 'destructive', onPress: draft.removePost },
    ]);
  };

  // No Group yet: resolve quietly, then send to Groups (none) or ask which.
  if (!selectedGroupId) {
    if (loadingGroups) {
      return (
        <ScrollView style={styles.screen} contentContainerStyle={styles.content}>
          <ComposerSkeleton withHeader />
        </ScrollView>
      );
    }
    if (groups.length === 0) {
      return (
        <EmptyState
          scene={<DogWithPaperScene />}
          title={Strings.empty.postNoGroups.title}
          body={Strings.empty.postNoGroups.body}
          ctaLabel={Strings.empty.postNoGroups.cta}
          onCtaPress={() => router.navigate('/groups')}
        />
      );
    }
    return (
      <EmptyState
        icon={Icons.emptyPost}
        title="Who are you writing for?"
        body="Choose a Group to start this week's entry."
        ctaLabel="Choose a Group"
        onCtaPress={openComposeSheet}
      />
    );
  }

  const subtitle = nextPublish
    ? draft.openedWithPost
      ? Strings.thisWeek.composerSubtitleEditing(nextPublish.dayLabel)
      : Strings.thisWeek.composerSubtitle(nextPublish.dayLabel)
    : 'Your entry for this week';

  return (
    // Ends at the keyboard's top edge while it's up (`inset`), so the bar
    // rides it; otherwise above the home indicator.
    <View
      ref={screenRef}
      onLayout={onScreenLayout}
      style={[styles.screen, { paddingBottom: keyboardInset > 0 ? keyboardInset : insets.bottom }]}
    >
      <View ref={viewportRef} style={styles.viewport}>
        <ScrollView
          ref={scrollRef}
          style={styles.viewport}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          onScroll={editor.onScroll}
          scrollEventThrottle={32}
        >
          {draft.error ? <StatusBanner variant="error" message={draft.error} /> : null}
          <ComposerMasthead
            groupName={selectedGroup ? selectedGroup.name : 'This week'}
            subtitle={subtitle}
            onSwitchGroup={groups.length > 1 ? openComposeSheet : null}
          />
          {draft.loading ? <ComposerSkeleton /> : null}
          {showPage ? (
            <ComposerPage
              title={draft.title}
              onChangeTitle={draft.setTitle}
              blocks={draft.blocks}
              editable={editable}
              editor={editor}
              onRetryPhoto={draft.retryPhoto}
            />
          ) : null}
          {/* Removing is legitimate but never competes with writing — a
              quiet line below the page, once there's a post to remove. */}
          {showPage && post ? (
            <Pressable
              accessibilityRole="button"
              disabled={!editable}
              onPress={handleRemovePost}
              style={({ pressed }) => [styles.removeLink, pressed && styles.pressed]}
            >
              <ThemedText variant="ui" style={styles.removeLinkText}>
                {Strings.compose.removePostLink}
              </ThemedText>
            </Pressable>
          ) : null}
        </ScrollView>
        {stampVisible && nextPublish ? (
          // FILED owns −4° (BRAND §11). Pressed onto the page just above the
          // bar, in view however far you've scrolled.
          <InkStamp
            label={Strings.thisWeek.filedStamp(nextPublish.dayLabel)}
            tilt={-4}
            behavior="moment"
            reduceMotion={reduceMotion}
            onDone={() => {
              setStampVisible(false);
              leave();
            }}
            style={styles.stamp}
          />
        ) : null}
      </View>

      {showPage ? (
        <ComposeActionBar
          onAddPhoto={handleAddPhoto}
          photoCount={photoCount}
          maxPhotos={MAX_POST_PHOTOS}
          onInsertDate={handleInsertDate}
          statusText={status.text}
          statusTone={status.tone}
          disabled={!editable}
          clearance={0}
        />
      ) : null}
    </View>
  );
};

export default ComposeScreen;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.paperWarm,
  },
  viewport: {
    flex: 1,
  },
  content: {
    padding: Layout.padding.lg,
    gap: Layout.padding.lg,
    paddingBottom: Layout.padding.xl,
  },
  stamp: {
    position: 'absolute',
    right: Layout.padding.lg,
    bottom: Layout.padding.md,
  },
  // Danger in words, not a slab; centered under the page at a full target.
  removeLink: {
    minHeight: Layout.touchTargetMin,
    alignSelf: 'center',
    justifyContent: 'center',
    paddingHorizontal: Layout.padding.md,
  },
  pressed: {
    opacity: 0.7,
  },
  removeLinkText: {
    color: Colors.error,
  },
});
