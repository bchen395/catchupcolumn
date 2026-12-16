import { Pressable, StyleSheet } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Layout } from '@/constants/layout';
import { Strings } from '@/constants/strings';

// Header chrome stops growing at 1.6×, like Done beside it (BRAND §3).
const HEADER_TEXT_CAP = 1.6;

type Props = {
  onPress: () => void;
};

// The composer's way out, at the top left opposite Done (HIG → Sheets: Done
// is always paired with a way to leave). "Close", not "Cancel": the page
// autosaves, so leaving keeps every word. Quieter than Done — regular
// weight — because finishing is the action the page is for.
export const ComposerCloseButton = ({ onPress }: Props) => (
  <Pressable
    onPress={onPress}
    accessibilityRole="button"
    accessibilityLabel={Strings.compose.close}
    accessibilityHint={Strings.compose.a11yCloseHint}
    hitSlop={Layout.padding.xs}
    style={({ pressed }) => [styles.button, pressed && styles.pressed]}
  >
    <ThemedText variant="ui" maxFontSizeMultiplier={HEADER_TEXT_CAP}>
      {Strings.compose.close}
    </ThemedText>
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
});
