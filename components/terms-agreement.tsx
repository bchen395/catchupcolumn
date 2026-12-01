import * as WebBrowser from 'expo-web-browser';
import { StyleSheet, View } from 'react-native';

import { ActionPair } from '@/components/action-pair';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/colors';
import { Layout } from '@/constants/layout';
import { Strings } from '@/constants/strings';

// The pages open in the in-app browser, the same call Profile makes. The
// sign-up form stays mounted underneath, so closing the browser returns to the
// form with the email still typed in. A second tap while the browser is
// opening rejects, and there's nothing to tell anyone about it.
const open = (url: string) => {
  WebBrowser.openBrowserAsync(url).catch(() => {});
};

// The sign-up agreement (BRAND §9, App Review Guideline 1.2): one line saying
// what tapping Agree accepts, then the Terms and the Privacy Policy as two
// separate ≥48pt links. Terms §4–5 carry the zero-tolerance rules, and the
// Review Notes point there. The Agree button stays with the screen's form,
// directly below, so a screen reader hears the note, the links, then the button.
export const TermsAgreement = () => (
  <View style={styles.wrap}>
    <ThemedText variant="ui" style={styles.note}>
      {Strings.terms.note}
    </ThemedText>
    <ActionPair
      first={{
        title: Strings.terms.termsLink,
        onPress: () => open(Strings.legal.termsUrl),
        accessibilityRole: 'link',
        accessibilityHint: Strings.terms.termsLinkHint,
      }}
      second={{
        title: Strings.terms.privacyLink,
        onPress: () => open(Strings.legal.privacyUrl),
        accessibilityRole: 'link',
        accessibilityHint: Strings.terms.privacyLinkHint,
      }}
    />
  </View>
);

const styles = StyleSheet.create({
  wrap: {
    gap: Layout.padding.xs,
  },
  // Quiet by color, never by size: Jost 16 in inkSoft, the reading floor.
  note: {
    color: Colors.inkSoft,
  },
});
