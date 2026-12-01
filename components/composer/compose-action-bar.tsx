import { Pressable, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/colors';
import { Icons } from '@/constants/icons';
import { Layout } from '@/constants/layout';
import { Strings } from '@/constants/strings';

// The bar is chrome pinned over the writing, so its labels stop growing at
// 1.6× (just past the largest non-accessibility size, still ≥ 25px for a 16px
// label). Uncapped, at the largest Dynamic Type sizes it would cover the page
// it serves — the reason iOS's own bars don't scale freely (BRAND §3).
const BAR_TEXT_CAP = 1.6;

const ICON_SIZE = 24;

type Props = {
  onAddPhoto: () => void;
  photoCount: number;
  maxPhotos: number;
  onInsertDate: () => void;
  statusText: string;
  statusTone: 'quiet' | 'error';
  disabled: boolean;
  // Room kept at the foot while the bar rests on the tab bar, so the
  // raised "+" never sits on a button.
  clearance: number;
};

// The composer's pinned bar (BRAND §9): tools only. The photo button (with
// its n/4 count once there's a photo) and today's date on the left, the
// quiet save status on the right. Done lives in the header. It rides the
// keyboard while you write and rests on the tab bar when you don't.
export const ComposeActionBar = ({
  onAddPhoto,
  photoCount,
  maxPhotos,
  onInsertDate,
  statusText,
  statusTone,
  disabled,
  clearance,
}: Props) => {
  // At the limit the button dims but still answers a tap, which says why.
  const full = photoCount >= maxPhotos;

  return (
    <View style={[styles.bar, { paddingBottom: Layout.padding.xs + clearance }]}>
      <View style={styles.tools}>
        <Pressable
          onPress={onAddPhoto}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={Strings.compose.addPhoto}
          accessibilityValue={
            photoCount > 0 ? { text: Strings.compose.a11yPhotosUsed(photoCount, maxPhotos) } : undefined
          }
          accessibilityHint={full ? Strings.compose.photoLimit(maxPhotos) : undefined}
          accessibilityState={{ disabled: disabled || full }}
          style={({ pressed }) => [styles.tool, pressed && styles.pressed]}
        >
          <View style={[styles.photoTool, (disabled || full) && styles.inactive]}>
            <Icon icon={Icons.photo} size={ICON_SIZE} color={Colors.ink} />
            {photoCount > 0 ? (
              <ThemedText variant="meta" maxFontSizeMultiplier={BAR_TEXT_CAP} style={styles.count}>
                {Strings.compose.photoCount(photoCount, maxPhotos)}
              </ThemedText>
            ) : null}
          </View>
        </Pressable>

        <Pressable
          onPress={onInsertDate}
          disabled={disabled}
          accessibilityRole="button"
          accessibilityLabel={Strings.compose.insertDate}
          accessibilityState={{ disabled }}
          style={({ pressed }) => [styles.tool, pressed && styles.pressed]}
        >
          <View style={disabled && styles.inactive}>
            <Icon icon={Icons.calendar} size={ICON_SIZE} color={Colors.ink} />
          </View>
        </Pressable>
      </View>

      <ThemedText
        variant="meta"
        numberOfLines={2}
        maxFontSizeMultiplier={BAR_TEXT_CAP}
        accessibilityLiveRegion="polite"
        accessibilityElementsHidden={statusText === ''}
        importantForAccessibility={statusText === '' ? 'no-hide-descendants' : 'auto'}
        style={[styles.status, statusTone === 'error' && styles.statusError]}
      >
        {/* A space keeps the line's height when there's nothing to say. */}
        {statusText || ' '}
      </ThemedText>
    </View>
  );
};

const styles = StyleSheet.create({
  // Paper over a hairline top rule — the dress of the tab bar and sheets it
  // sits among.
  bar: {
    backgroundColor: Colors.paper,
    borderTopWidth: Layout.rule.hairline,
    borderTopColor: Colors.hairline,
    paddingHorizontal: Layout.padding.sm,
    paddingTop: Layout.padding.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.padding.md,
  },
  tools: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  // Each tool is a full touch target around its glyph.
  tool: {
    minWidth: Layout.touchTargetMin,
    minHeight: Layout.touchTargetMin,
    paddingHorizontal: Layout.padding.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoTool: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Layout.padding.xs,
  },
  count: {
    color: Colors.inkSoft,
  },
  inactive: {
    opacity: 0.45,
  },
  pressed: {
    opacity: 0.7,
  },
  // Soft grey, no box, on the right: a note, not a control.
  status: {
    flex: 1,
    textAlign: 'right',
    color: Colors.inkSoft,
  },
  statusError: {
    color: Colors.error,
  },
});
