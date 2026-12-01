import { StyleSheet, View } from 'react-native';

import { ActionPair } from '@/components/action-pair';
import { CodeField } from '@/components/code-field';
import { FormButton } from '@/components/form-button';
import { StatusBanner } from '@/components/status-banner';
import { ThemedText } from '@/components/themed-text';
import { Layout } from '@/constants/layout';
import { Typography } from '@/constants/typography';
import type { useEmailCode } from '@/hooks/use-email-code';

type Props = {
  flow: ReturnType<typeof useEmailCode>;
  submitLabel: string;
};

// The code screen's deck, shared by sign-up and sign-in (UI_PASS §2): the
// address in bold so a typo shows at a glance, then the expiry and where to
// look if it hasn't come. `after` adds a sentence (recovery's "choose a new
// password").
export const CodeSentNote = ({
  flow,
  after,
}: {
  flow: ReturnType<typeof useEmailCode>;
  after?: string;
}) => (
  <>
    {`We sent a ${flow.codeLength}-digit code to `}
    <ThemedText variant="deck" style={styles.address}>
      {flow.email}
    </ThemedText>
    {`. It expires in ${flow.codeExpiryMinutes} minutes. Not there? Check spam.`}
    {after ? ` ${after}` : null}
  </>
);

// The second step of the email → code flow, identical on login and signup.
// Only the button label differs, so the two screens share this.
export const EmailCodeStep = ({ flow, submitLabel }: Props) => {
  const {
    code,
    setCode,
    fieldError,
    formError,
    verifying,
    sending,
    canResend,
    secondsUntilResend,
    requestCode,
    submitCode,
    editEmail,
  } = flow;

  return (
    <View style={styles.form}>
      {formError ? <StatusBanner variant="error" message={formError} /> : null}

      <CodeField value={code} onChangeText={setCode} error={fieldError} onSubmitEditing={submitCode} />

      <FormButton title={submitLabel} loading={verifying} onPress={submitCode} />

      <ActionPair
        first={{
          title: canResend ? 'Send a new code' : `Send a new code in ${secondsUntilResend}s`,
          loading: sending,
          disabled: !canResend,
          onPress: () => requestCode({ isResend: true }),
        }}
        second={{ title: 'Use a different email', onPress: editEmail }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  form: {
    gap: Layout.padding.md,
  },
  address: {
    fontFamily: Typography.families.serifBoldItalic,
  },
});
