import { StyleSheet, View } from 'react-native';

import { Colors } from '@/constants/colors';
import { Layout } from '@/constants/layout';
import { Strings } from '@/constants/strings';
import { Typography } from '@/constants/typography';

import { ThemedText } from './themed-text';

// The NEW pill on an unread edition — a sanctioned vermilion live moment
// (BRAND §2), outlined per §9's chip rule, never filled. Home's hero and the
// Editions list's rows wear the same one (UI_PASS §4).
export const NewFlag = () => (
  <View style={styles.flag}>
    <ThemedText style={styles.text}>{Strings.thisWeek.newFlag}</ThemedText>
  </View>
);

const styles = StyleSheet.create({
  flag: {
    borderWidth: 1,
    borderColor: Colors.vermilionText,
    borderRadius: Layout.borderRadius.full,
    paddingHorizontal: Layout.padding.sm,
    paddingVertical: 2,
  },
  text: {
    ...Typography.scale.meta,
    color: Colors.vermilionText,
  },
});
