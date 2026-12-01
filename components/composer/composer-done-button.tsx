import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/colors';
import { Layout } from '@/constants/layout';
import { Strings } from '@/constants/strings';

// The header's cap, for the action bar's reason: chrome stops growing at 1.6×
// so it can't crowd the title it sits beside (BRAND §3).
const HEADER_TEXT_CAP = 1.6;

type Props = {
  onPress: () => void;
  busy: boolean;
  disabled: boolean;
};

// The composer's one finishing action (BRAND §9), small at the top right like
// Notes: saves at once and closes the keyboard. Ink, not vermilion — it's a
// control, not a live moment — at a full 48pt target.
export const ComposerDoneButton = ({ onPress, busy, disabled }: Props) => (
  <Pressable
    onPress={onPress}
    disabled={disabled || busy}
    accessibilityRole="button"
    accessibilityLabel={Strings.compose.done}
    accessibilityHint={Strings.compose.a11yDoneHint}
    accessibilityState={{ disabled: disabled || busy, busy }}
    hitSlop={Layout.padding.xs}
    style={({ pressed }) => [styles.button, pressed && styles.pressed]}
  >
    {busy ? (
      <ActivityIndicator color={Colors.ink} />
    ) : (
      <ThemedText
        variant="uiStrong"
        maxFontSizeMultiplier={HEADER_TEXT_CAP}
        style={disabled && styles.inactive}
      >
        {Strings.compose.done}
      </ThemedText>
    )}
  </Pressable>
);

const styles = StyleSheet.create({
  button: {
    minWidth: Layout.touchTargetMin,
    minHeight: Layout.touchTargetMin,
    paddingHorizontal: Layout.padding.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pressed: {
    opacity: 0.7,
  },
  inactive: {
    opacity: 0.45,
  },
});
