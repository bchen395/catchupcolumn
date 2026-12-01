import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { FormButton } from '@/components/form-button';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/colors';
import { Layout } from '@/constants/layout';

type LeadInActionProps = {
  // The quiet half: "Already have an account?" Plain text, never tappable.
  leadIn: string;
  // The tappable half: "Sign in". Drawn as a ghost FormButton.
  action: string;
  onPress: () => void;
  align?: 'center' | 'start';
  style?: StyleProp<ViewStyle>;
};

// A lead-in and its action on one line (BRAND §9 → Buttons, decided
// 2026-11-08): the lead-in in soft grey, regular; only the action is a button,
// so the underline marks exactly the part to tap. Wraps onto two lines at
// large text sizes rather than shrinking anything.
export const LeadInAction = ({ leadIn, action, onPress, align = 'center', style }: LeadInActionProps) => (
  <View style={[styles.row, align === 'center' ? styles.center : styles.start, style]}>
    <ThemedText variant="ui" style={styles.leadIn}>
      {leadIn}
    </ThemedText>
    <FormButton title={action} variant="ghost" onPress={onPress} style={styles.action} />
  </View>
);

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: Layout.padding.xs,
  },
  center: {
    justifyContent: 'center',
    alignSelf: 'stretch',
  },
  start: {
    justifyContent: 'flex-start',
  },
  // Padded like the action's underline so both lines of type share a centre.
  leadIn: {
    color: Colors.inkSoft,
    paddingBottom: Layout.textActionUnderlineGap + Layout.rule.hairline,
  },
  // The row centres the button; its own flex-start would fight that.
  action: {
    alignSelf: 'auto',
  },
});
