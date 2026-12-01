import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
    AccessibilityInfo,
    Keyboard,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    View,
} from 'react-native';
import Animated, { FadeIn, FadeInDown } from 'react-native-reanimated';

import { BackButton } from '@/components/back-button';
import { FormButton } from '@/components/form-button';
import { LeadInAction } from '@/components/lead-in-action';
import { FormField } from '@/components/form-field';
import { InviteHero } from '@/components/invite-hero';
import { InviteSkeleton } from '@/components/skeletons/invite-skeleton';
import { StatusBanner } from '@/components/status-banner';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/colors';
import { Layout } from '@/constants/layout';
import { Motion } from '@/constants/motion';
import { Strings } from '@/constants/strings';
import { Typography } from '@/constants/typography';
import { useAuth } from '@/hooks/use-auth';
import { useReduceMotion } from '@/hooks/use-reduce-motion';
import {
    fetchInvitePreview,
    fetchInvitePreviewDetails,
    joinGroupByInviteCode,
    publishCadenceParts,
} from '@/lib/groups';
import { goBackOr } from '@/lib/navigation';
import { savePendingInvite } from '@/lib/pending-invite';
import type { InvitePreview, InvitePreviewDetails } from '@/types';

// The join screen is the invite-link landing page (https://www.catchupcolumn
// .com/join/X, rewritten by app/+native-intent.tsx; older links use
// catchupcolumn://group/join?code=X) and the manual "I was read a code over the phone" path. Two modes:
// code entry, and — once a code resolves — the invitation itself, rendered as
// a special edition of the Group's paper (InviteHero). Reachable logged-out
// on purpose: an invitee should see what they're joining before signup.
const JoinGroupScreen = () => {
  const router = useRouter();
  const { user } = useAuth();
  const reduceMotion = useReduceMotion();
  const { code: rawCodeParam } = useLocalSearchParams<{ code?: string }>();
  // The type above is only an assertion — a malformed link with a duplicated
  // ?code= key delivers string[], which would crash .toUpperCase().
  const codeParam = Array.isArray(rawCodeParam) ? rawCodeParam[0] : rawCodeParam;

  const [code, setCode] = useState('');
  const [codeError, setCodeError] = useState('');
  const [screenError, setScreenError] = useState('');
  const [preview, setPreview] = useState<InvitePreview | InvitePreviewDetails | null>(null);
  const [looking, setLooking] = useState(false);
  const [openingLink, setOpeningLink] = useState(Boolean(codeParam));
  // Whether the invitation on screen replaced the deep-link skeleton. It then
  // fades in exactly where the skeleton drew it; after code entry it rises.
  const [overSkeleton, setOverSkeleton] = useState(false);
  const [joining, setJoining] = useState(false);

  // Details (cadence, is_member) only exist for signed-in lookups. Faces and
  // first names come with both tiers (UI_PASS §9).
  const details = preview && 'is_member' in preview ? preview : null;

  const lookup = async (rawCode: string): Promise<void> => {
    const trimmed = rawCode.trim();
    if (!trimmed) {
      setCodeError(Strings.invite.errorEmptyCode);
      return;
    }
    // True only for a link's first lookup — the one the skeleton covers. The
    // deep-link effect calls this from the first render, while openingLink
    // is still true; every later lookup sees it false.
    const fromSkeleton = openingLink;
    Keyboard.dismiss();
    setCodeError('');
    setScreenError('');
    setPreview(null);

    try {
      setLooking(true);
      const found = user
        ? await fetchInvitePreviewDetails(trimmed)
        : await fetchInvitePreview(trimmed);
      if (!found) {
        setCodeError(Strings.invite.errorNotFound);
        return;
      }
      // A moderator removed them. Say so here, rather than show an
      // invitation whose Join would only refuse them.
      if ('is_removed' in found && found.is_removed) {
        setCodeError(Strings.invite.errorRemoved);
        return;
      }
      setPreview(found);
      setOverSkeleton(fromSkeleton);
      AccessibilityInfo.announceForAccessibility(Strings.invite.a11yFound(found.name));
    } catch (_err) {
      setScreenError(Strings.invite.errorNetwork);
    } finally {
      setLooking(false);
      setOpeningLink(false);
    }
  };

  // Deep-link arrival: run the code straight into the invitation.
  const consumedParamRef = useRef<string | null>(null);
  useEffect(() => {
    if (!codeParam || consumedParamRef.current === codeParam) return;
    consumedParamRef.current = codeParam;
    setCode(codeParam.toUpperCase());
    void lookup(codeParam);
    // lookup is stable per render pass; re-running on codeParam only is intended.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [codeParam]);

  const backToEntry = (fieldError?: string) => {
    setPreview(null);
    if (fieldError) setCodeError(fieldError);
    AccessibilityInfo.announceForAccessibility(Strings.invite.a11yBackToEntry);
  };

  const handleJoin = async () => {
    if (!preview || !user) return;
    setScreenError('');
    try {
      setJoining(true);
      const groupId = await joinGroupByInviteCode(code);
      router.replace({
        pathname: '/group/welcome',
        params: {
          groupId,
          groupName: preview.name,
          ...(details
            ? {
                publishDay: String(details.publish_day),
                publishTime: details.publish_time,
                timezone: details.timezone,
              }
            : {}),
        },
      });
    } catch (err: unknown) {
      if (err instanceof Error && err.message === 'removed_from_group') {
        // Removed between lookup and join.
        backToEntry(Strings.invite.errorRemoved);
      } else if (err instanceof Error && err.message === 'invalid_invite_code') {
        // The code stopped working between lookup and join.
        backToEntry(Strings.invite.errorRevoked);
      } else {
        setScreenError(Strings.invite.errorJoin);
      }
    } finally {
      setJoining(false);
    }
  };

  // Logged-out CTAs: remember the invite, then head into auth. The root
  // layout's use-auto-join-invite finishes the join after signup/sign-in.
  const handleCreateAccount = async () => {
    if (!preview) return;
    await savePendingInvite({ code: code.trim(), groupName: preview.name });
    router.push('/(auth)/signup');
  };

  const handleSignIn = async () => {
    if (!preview) return;
    await savePendingInvite({ code: code.trim(), groupName: preview.name });
    router.push('/(auth)/login');
  };

  const inInvitationMode = preview !== null;

  return (
    <>
      <Stack.Screen
        options={{
          // The arriving invitation is a page with no title, so its skeleton
          // gets none either — "Join a Group" belongs to code entry.
          title: inInvitationMode || openingLink ? '' : 'Join a Group',
          // On a cold deep-link start there may be nothing to pop.
          headerLeft: () => (
            <BackButton
              onPress={() => goBackOr(router, user ? '/(tabs)/home' : '/(auth)/login')}
            />
          ),
        }}
      />
      {openingLink ? (
        <InviteSkeleton />
      ) : (
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <View style={styles.flex}>
            <ScrollView
              style={styles.scrollFlex}
              contentContainerStyle={styles.scroll}
              keyboardShouldPersistTaps="handled"
            >
              {inInvitationMode ? (
                <Animated.View
                  key={preview.group_id}
                  entering={
                    reduceMotion
                      ? undefined
                      : (overSkeleton ? FadeIn : FadeInDown).duration(Motion.duration.settle)
                  }
                  style={styles.invitation}
                >
                  <InviteHero
                    name={preview.name}
                    description={preview.description}
                    coverImageUrl={preview.cover_image_url}
                    memberCount={preview.member_count}
                    memberSample={preview.member_sample}
                    cadenceLine={
                      details
                        ? Strings.invite.cadence(
                            publishCadenceParts(details).dayName,
                            publishCadenceParts(details).daypart,
                          )
                        : null
                    }
                  />

                  {screenError ? <StatusBanner variant="error" message={screenError} /> : null}

                  <View style={styles.ctaBlock}>
                    {!user ? (
                      <>
                        <FormButton
                          title={Strings.invite.createAccountCta}
                          onPress={handleCreateAccount}
                        />
                        <LeadInAction
                          leadIn={Strings.invite.signInLeadIn}
                          action={Strings.invite.signInAction}
                          onPress={handleSignIn}
                        />
                      </>
                    ) : details?.is_member ? (
                      <>
                        <ThemedText style={styles.alreadyMember}>
                          {Strings.invite.alreadyMember}
                        </ThemedText>
                        <FormButton
                          title={Strings.invite.goToGroupCta}
                          onPress={() => router.replace(`/group/${preview.group_id}`)}
                        />
                      </>
                    ) : (
                      <FormButton
                        title={Strings.invite.joinCta}
                        onPress={handleJoin}
                        loading={joining}
                      />
                    )}
                    <LeadInAction
                      leadIn={Strings.invite.notRightGroupLeadIn}
                      action={Strings.invite.notRightGroupAction}
                      onPress={() => backToEntry()}
                    />
                  </View>

                  <ThemedText style={styles.folio}>{Strings.brand.masthead}</ThemedText>
                </Animated.View>
              ) : (
                <Animated.View
                  entering={reduceMotion ? undefined : FadeIn.duration(Motion.duration.settle)}
                  style={styles.entry}
                >
                  <ThemedText style={styles.intro}>{Strings.invite.introManual}</ThemedText>

                  {screenError ? <StatusBanner variant="error" message={screenError} /> : null}

                  <FormField
                    label={Strings.invite.codeLabel}
                    value={code}
                    onChangeText={(t) => {
                      setCode(t.toUpperCase());
                      if (codeError) setCodeError('');
                    }}
                    placeholder={Strings.invite.codePlaceholder}
                    autoCapitalize="characters"
                    autoCorrect={false}
                    returnKeyType="search"
                    onSubmitEditing={() => void lookup(code)}
                    error={codeError || null}
                    style={styles.codeInput}
                  />
                  <FormButton
                    title={Strings.invite.findCta}
                    onPress={() => void lookup(code)}
                    loading={looking}
                  />

                  {!user ? (
                    // A logged-out invitee (e.g. deep link with a bad code)
                    // must never be stranded without a way into their account.
                    <LeadInAction
                      leadIn={Strings.invite.signInLeadIn}
                      action={Strings.invite.signInAction}
                      onPress={() => router.push('/(auth)/login')}
                    />
                  ) : null}
                </Animated.View>
              )}
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      )}
    </>
  );
};

export default JoinGroupScreen;

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: Colors.paperWarm,
  },
  scrollFlex: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  scroll: {
    flexGrow: 1,
    paddingBottom: Layout.padding.xl,
  },
  entry: {
    padding: Layout.padding.lg,
    gap: Layout.padding.lg,
  },
  // The one editorial flourish in entry mode — the drama waits for the reveal.
  intro: {
    ...Typography.scale.deck,
    color: Colors.inkSoft,
  },
  codeInput: {
    fontFamily: Typography.families.sansBold,
    fontSize: Typography.sizes.lg,
    letterSpacing: 2,
    textAlign: 'center',
  },
  invitation: {
    paddingHorizontal: Layout.padding.lg,
    paddingTop: Layout.padding.xl,
    gap: Layout.padding.lg,
  },
  ctaBlock: {
    marginTop: Layout.padding.md,
    gap: Layout.padding.sm,
    alignItems: 'stretch',
  },
  alreadyMember: {
    ...Typography.scale.deck,
    color: Colors.inkSoft,
    textAlign: 'center',
  },
  folio: {
    marginTop: Layout.padding.md,
    ...Typography.scale.meta,
    letterSpacing: 2,
    color: Colors.inkSoft,
    textAlign: 'center',
  },
});
