import type { ComponentProps } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { FormButton } from '@/components/form-button';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/colors';
import { Layout } from '@/constants/layout';

type GhostAction = Omit<ComponentProps<typeof FormButton>, 'variant' | 'style'>;

type ActionPairProps = {
  first: GhostAction;
  second: GhostAction;
  style?: StyleProp<ViewStyle>;
};

// Two quiet actions on one line with a middle dot between ("Terms · Privacy
// Policy", "Send a new code · Use a different email"; UI_PASS §2). Both are
// ghost FormButtons. Wraps at large text sizes rather than shrinking anything.
// The dot is hidden from screen readers, which hear two separate buttons.
export const ActionPair = ({ first, second, style }: ActionPairProps) => (
  <View style={[styles.row, style]}>
    <FormButton {...first} variant="ghost" style={styles.action} />
    <ThemedText
      variant="ui"
      style={styles.dot}
      accessibilityElementsHidden
      importantForAccessibility="no"
    >
      ·
    </ThemedText>
    <FormButton {...second} variant="ghost" style={styles.action} />
  </View>
);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'stretch',
  },
  // A short word ("Terms", 40pt at 16pt) is narrower than a fingertip. Equal
  // side padding inside the button widens the target past 48pt on both
  // actions alike, so the dot stays centred between the words.
  action: {
    alignSelf: 'auto',
    paddingHorizontal: Layout.padding.sm,
  },
  // Padded like a ghost label's underline so the dot sits on the words' centre.
  dot: {
    color: Colors.inkSoft,
    paddingBottom: Layout.textActionUnderlineGap + Layout.rule.hairline,
  },
});
