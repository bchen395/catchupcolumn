import { useState } from 'react';
import { StyleSheet, View, type NativeSyntheticEvent, type TextLayoutEventData } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/colors';
import { Layout } from '@/constants/layout';
import { Typography } from '@/constants/typography';

type GhostLabelProps = {
  title: string;
  maxFontSizeMultiplier?: number;
};

// The ghost button's label (BRAND §9 → Buttons, decided 2026-11-08): ink,
// Medium, underlined. On one line the underline is the box's bottom edge, a
// hairline set a little below the letters the way a typeset underline clears
// the descenders. RN's own underline can't be moved off the baseline, but it
// does follow each line, so a label that wraps (large text sizes) switches to
// it — a box edge under two lines would read as a rule, not an underline.
export const GhostLabel = ({ title, maxFontSizeMultiplier }: GhostLabelProps) => {
  const [wrapped, setWrapped] = useState(false);

  const handleTextLayout = (event: NativeSyntheticEvent<TextLayoutEventData>) => {
    const next = event.nativeEvent.lines.length > 1;
    if (next !== wrapped) setWrapped(next);
  };

  return (
    <View style={wrapped ? styles.box : [styles.box, styles.ruled]}>
      <ThemedText
        variant="ui"
        style={wrapped ? [styles.text, styles.textUnderlined] : styles.text}
        maxFontSizeMultiplier={maxFontSizeMultiplier}
        onTextLayout={handleTextLayout}
      >
        {title}
      </ThemedText>
    </View>
  );
};

const styles = StyleSheet.create({
  box: {
    flexShrink: 1,
  },
  ruled: {
    borderBottomWidth: Layout.rule.hairline,
    borderBottomColor: Colors.ink,
    paddingBottom: Layout.textActionUnderlineGap,
  },
  text: {
    fontFamily: Typography.families.sansMedium,
    color: Colors.ink,
  },
  textUnderlined: {
    textDecorationLine: 'underline',
    textDecorationColor: Colors.ink,
  },
});
