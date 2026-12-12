import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import * as ImagePicker from 'expo-image-picker';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useScrollToTop } from '@react-navigation/native';

import { AppImage } from '@/components/app-image';
import { AvatarPicker } from '@/components/avatar-picker';
import { FormButton } from '@/components/form-button';
import { FormField } from '@/components/form-field';
import { MugDoodle } from '@/components/illustrations/mug-doodle';
import { PasswordSetting } from '@/components/password-setting';
import { ProfileHeroSkeleton } from '@/components/skeletons/profile-hero-skeleton';
import { StatusBanner } from '@/components/status-banner';
import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/colors';
import { Layout } from '@/constants/layout';
import { Strings } from '@/constants/strings';
import { Typography } from '@/constants/typography';
import { useAuth } from '@/hooks/use-auth';
import {
  deleteAccount,
  fetchCurrentUserProfile,
  signOut,
  updateCurrentUserProfile,
  uploadUserAvatar,
} from '@/lib/auth';
import { getInitials } from '@/lib/names';
import type { UserRow } from '@/types';

const DISPLAY_NAME_MAX = 60;
const BIO_MAX = 200;

type EditErrors = {
  displayName?: string;
  bio?: string;
  avatar?: string;
};

const ProfileScreen = () => {
  // Tapping this tab again scrolls back to the top, as every iOS tab bar
  // does (the bar emits tabPress; HIG → Tab bars).
  const scrollRef = useRef<ScrollView>(null);
  useScrollToTop(scrollRef);
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserRow | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [screenError, setScreenError] = useState('');
  const [signingOut, setSigningOut] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  // Inline edit mode (mirrors the group settings edit-in-place pattern rather
  // than pushing a separate screen or modal).
  const [editing, setEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editBio, setEditBio] = useState('');
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  // A freshly picked local image URI, pending upload on save.
  const [selectedAvatar, setSelectedAvatar] = useState<string | null>(null);
  const [editErrors, setEditErrors] = useState<EditErrors>({});
  const [savingProfile, setSavingProfile] = useState(false);
  const [pickingImage, setPickingImage] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      if (!user) {
        if (isMounted) {
          setLoadingProfile(false);
        }
        return;
      }

      try {
        const currentProfile = await fetchCurrentUserProfile(user.id);

        if (isMounted) {
          setProfile(currentProfile);
        }
      } catch (_error) {
        if (isMounted) {
          setScreenError(Strings.error.profileLoad);
        }
      } finally {
        if (isMounted) {
          setLoadingProfile(false);
        }
      }
    };

    loadProfile();

    return () => {
      isMounted = false;
    };
  }, [user]);

  const initials = getInitials(profile?.display_name ?? user?.email ?? 'CU');
  const memberSince = formatMemberSince(profile?.created_at);

  const handleStartEdit = () => {
    setEditName(profile?.display_name ?? '');
    setEditBio(profile?.bio ?? '');
    setAvatarPreviewUrl(profile?.avatar_url ?? null);
    setSelectedAvatar(null);
    setEditErrors({});
    setScreenError('');
    setEditing(true);
  };

  const handleCancelEdit = () => {
    setEditing(false);
    setEditErrors({});
  };

  const handlePickImage = async () => {
    setEditErrors((current) => ({ ...current, avatar: undefined }));
    setScreenError('');

    try {
      setPickingImage(true);
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        setEditErrors((current) => ({
          ...current,
          avatar: 'Please allow photo access, or keep your current picture.',
        }));
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: true,
        aspect: [1, 1],
        mediaTypes: ['images'],
        quality: 0.7,
      });

      if (result.canceled || !result.assets[0]) {
        return;
      }

      const asset = result.assets[0];
      setSelectedAvatar(asset.uri);
      setAvatarPreviewUrl(asset.uri);
    } catch (_error) {
      setEditErrors((current) => ({
        ...current,
        avatar: 'We could not open your photo library right now. Try again in a moment.',
      }));
    } finally {
      setPickingImage(false);
    }
  };

  const handleSaveProfile = async () => {
    const trimmedName = editName.trim();
    const trimmedBio = editBio.trim();
    const nextErrors: EditErrors = {};

    if (!trimmedName) {
      nextErrors.displayName = 'Enter the name you want your Group to see.';
    } else if (trimmedName.length > DISPLAY_NAME_MAX) {
      nextErrors.displayName = `Keep your name under ${DISPLAY_NAME_MAX} characters.`;
    }

    if (trimmedBio.length > BIO_MAX) {
      nextErrors.bio = `Keep your bio under ${BIO_MAX} characters.`;
    }

    setEditErrors(nextErrors);
    setScreenError('');

    if (!user || Object.keys(nextErrors).length > 0) {
      return;
    }

    try {
      setSavingProfile(true);

      // selectedAvatar = a freshly picked local image to upload. Otherwise
      // avatarPreviewUrl holds either the existing remote URL (keep) or null
      // (the photo was removed).
      let nextAvatarUrl = avatarPreviewUrl;

      if (selectedAvatar) {
        try {
          const uploadResult = await uploadUserAvatar({
            userId: user.id,
            imageUri: selectedAvatar,
          });
          nextAvatarUrl = uploadResult.publicUrl;
        } catch (_error) {
          setEditErrors((current) => ({
            ...current,
            avatar: 'We could not upload that photo. Try a different one, or save without changing it.',
          }));
          return;
        }
      }

      const updated = await updateCurrentUserProfile(user.id, {
        display_name: trimmedName,
        bio: trimmedBio || null,
        avatar_url: nextAvatarUrl,
      });

      setProfile(updated);
      setSelectedAvatar(null);
      setEditing(false);
    } catch (_error) {
      setScreenError(Strings.error.profileSave);
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSignOut = async () => {
    try {
      setSigningOut(true);
      setScreenError('');

      // lib/auth's signOut drops this device's push token and the cached
      // signed photo URLs before ending the session.
      await signOut(user?.id);
    } catch (_error) {
      setScreenError('We could not sign you out right now. Please try again.');
    } finally {
      setSigningOut(false);
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete your account?',
      'This will permanently remove your account, posts, and all your data. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete my account',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeletingAccount(true);
              setScreenError('');
              await deleteAccount(user?.id);
            } catch (_error) {
              setScreenError('We could not delete your account right now. Please try again.');
            } finally {
              setDeletingAccount(false);
            }
          },
        },
      ],
    );
  };

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.flex}
      contentContainerStyle={styles.scroll}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
    >
      {editing ? (
        <View style={styles.editBlock}>
          <ThemedText heading style={styles.editHeading}>Edit your profile</ThemedText>

          <AvatarPicker
            label="Photo"
            imageUrl={avatarPreviewUrl}
            displayName={editName}
            onPickImage={handlePickImage}
            onClearImage={() => {
              setSelectedAvatar(null);
              setAvatarPreviewUrl(null);
              setEditErrors((current) => ({ ...current, avatar: undefined }));
            }}
            loading={pickingImage}
            helperText="Optional"
            error={editErrors.avatar}
          />

          <FormField
            label="Display name"
            value={editName}
            onChangeText={setEditName}
            autoCapitalize="words"
            autoComplete="name"
            textContentType="name"
            maxLength={DISPLAY_NAME_MAX}
            error={editErrors.displayName}
            placeholder="Your name"
          />

          <FormField
            label="Bio"
            value={editBio}
            onChangeText={setEditBio}
            boxed
            multiline
            returnKeyType="done"
            submitBehavior="blurAndSubmit"
            numberOfLines={3}
            maxLength={BIO_MAX}
            helperText={`Optional — up to ${BIO_MAX} characters.`}
            error={editErrors.bio}
            placeholder="A sentence or two about you (optional)"
            style={styles.bioInput}
          />

          {screenError ? <StatusBanner variant="error" message={screenError} /> : null}

          <View style={styles.editButtons}>
            <FormButton
              title="Save"
              loading={savingProfile}
              onPress={handleSaveProfile}
              style={styles.editButtonHalf}
            />
            <FormButton
              title="Cancel"
              variant="secondary"
              disabled={savingProfile}
              onPress={handleCancelEdit}
              style={styles.editButtonHalf}
            />
          </View>
        </View>
      ) : (
        <>
          {/* Byline hero: a contributor's masthead. The kicker + serif name echo
              the newspaper voice used on Home, and the avatar carries a camera
              badge so it reads as editable. Until the profile lands, a skeleton
              stands in — otherwise real values visibly displace the `??`
              fallbacks field by field. */}
          {loadingProfile ? (
            <ProfileHeroSkeleton />
          ) : (
            <View style={styles.heroBlock}>
              <Pressable
                onPress={handleStartEdit}
                accessibilityRole="button"
                accessibilityLabel="Change your profile photo"
                style={({ pressed }) => [styles.avatarWrap, pressed && styles.avatarWrapPressed]}
              >
                {profile?.avatar_url ? (
                  <AppImage source={{ uri: profile.avatar_url }} style={styles.avatar} />
                ) : (
                  <View style={[styles.avatar, styles.avatarFallback]}>
                    <ThemedText style={styles.initials}>{initials}</ThemedText>
                  </View>
                )}
                <View style={styles.cameraBadge}>
                  <MaterialCommunityIcons name="camera-outline" size={18} color={Colors.paper} />
                </View>
              </Pressable>

              {/* The screen's one vermilion moment — a §8 kicker. */}
              <ThemedText variant="kicker" style={styles.kicker}>
                From the desk of
              </ThemedText>
              <ThemedText heading style={styles.displayName} numberOfLines={2}>
                {profile?.display_name ?? 'Your account'}
              </ThemedText>
              {memberSince ? (
                <ThemedText style={styles.memberSince}>Writing since {memberSince}</ThemedText>
              ) : null}
              <ThemedText style={styles.email} numberOfLines={1}>
                {user?.email ?? 'No email available'}
              </ThemedText>
              {profile?.bio ? <ThemedText style={styles.bio}>{profile.bio}</ThemedText> : null}
            </View>
          )}

          {screenError ? <StatusBanner variant="error" message={screenError} /> : null}

          <FormButton
            title="Edit profile"
            variant="secondary"
            onPress={handleStartEdit}
            accessory={
              <MaterialCommunityIcons name="pencil-outline" size={18} color={Colors.ink} />
            }
          />

          <PasswordSetting user={user} />

          <View style={styles.accountActions}>
            <FormButton
              title="Sign out"
              variant="secondary"
              loading={signingOut}
              onPress={handleSignOut}
            />
          </View>

          <View style={styles.dangerZone}>
            <Pressable
              onPress={handleDeleteAccount}
              accessibilityRole="button"
              accessibilityLabel="Delete my account"
              disabled={deletingAccount}
              style={styles.deleteLink}
            >
              <ThemedText style={styles.deleteLinkText}>
                {deletingAccount ? 'Deleting…' : 'Delete my account'}
              </ThemedText>
            </Pressable>
          </View>

          {/* Its own line: three links don't fit one row on a phone. */}
          <Pressable
            onPress={() => WebBrowser.openBrowserAsync(Strings.legal.supportUrl)}
            accessibilityRole="link"
            style={styles.helpLink}
          >
            <ThemedText style={styles.legalLink}>{Strings.legal.supportLink}</ThemedText>
          </Pressable>

          <View style={styles.legalRow}>
            <Pressable
              onPress={() => WebBrowser.openBrowserAsync(Strings.legal.privacyUrl)}
              accessibilityRole="link"
              accessibilityLabel="Read the privacy policy"
              hitSlop={8}
            >
              <ThemedText style={styles.legalLink}>Privacy Policy</ThemedText>
            </Pressable>
            <ThemedText style={styles.legalDot}>·</ThemedText>
            <Pressable
              onPress={() => WebBrowser.openBrowserAsync(Strings.legal.termsUrl)}
              accessibilityRole="link"
              accessibilityLabel="Read the terms of service"
              hitSlop={8}
            >
              <ThemedText style={styles.legalLink}>Terms of Service</ThemedText>
            </Pressable>
          </View>

          {/* Hidden corner doodle (BRAND §11): a mug by the settings footer.
              Delight, zero function. */}
          <View style={styles.footerDoodle}>
            <MugDoodle />
          </View>
        </>
      )}
    </ScrollView>
  );
};

export default ProfileScreen;

// Lora Bold's own line box: ascent 1006 + descent 274 per 1000 em. Set to it,
// the capital's centre lands (1006 − 274 − 700 cap) / 2 ≈ 0.016 em below the
// box's centre — under half a point at 28pt.
const LORA_LINE_EM = 1.28;

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: Colors.paperWarm,
  },
  scroll: {
    paddingHorizontal: Layout.padding.lg,
    paddingTop: Layout.padding.xl,
    paddingBottom: Layout.padding.xl,
    gap: Layout.padding.lg,
  },
  // Hero sits directly on the paper — no card chrome. Large avatar, byline
  // kicker, display name in newspaper serif, then the warm "writing since"
  // line, email, and bio.
  heroBlock: {
    alignItems: 'center',
    gap: 4,
  },
  avatarWrap: {
    marginBottom: Layout.padding.sm,
  },
  avatarWrapPressed: {
    opacity: 0.85,
  },
  avatar: {
    width: 112,
    height: 112,
    borderRadius: 56,
    backgroundColor: Colors.hairline,
  },
  avatarFallback: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: Colors.hairline,
  },
  // Ink disc pinned to the avatar's lower-right so the photo clearly reads as
  // tap-to-change. Paper ring separates it from the avatar edge.
  cameraBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: Colors.paperWarm,
  },
  // The line box is Lora's own (LORA_LINE_EM). Set equal to the font size it
  // pushed the capital ~4pt above the circle's centre (UI_PASS §10, measured
  // on the simulator); left unset, ThemedText's body line height clips it.
  initials: {
    fontFamily: Typography.families.serifBold,
    fontSize: Typography.sizes.xxl,
    lineHeight: Math.ceil(Typography.sizes.xxl * LORA_LINE_EM),
    color: Colors.ink,
    textAlign: 'center',
  },
  kicker: {
    color: Colors.vermilionText,
    marginTop: Layout.padding.xs,
  },
  displayName: {
    ...Typography.scale.title,
    textAlign: 'center',
  },
  memberSince: {
    fontFamily: Typography.families.serifItalic,
    fontSize: Typography.sizes.body,
    color: Colors.inkSoft,
  },
  email: {
    fontFamily: Typography.families.sans,
    fontSize: Typography.sizes.body,
    color: Colors.inkSoft,
  },
  bio: {
    fontFamily: Typography.families.serifItalic,
    fontSize: Typography.sizes.body,
    color: Colors.ink,
    textAlign: 'center',
    marginTop: Layout.padding.sm,
    paddingHorizontal: Layout.padding.lg,
  },
  // Edit mode reuses the onboarding building blocks (AvatarPicker + FormField)
  // so the editing flow matches what people saw during setup.
  editBlock: {
    gap: Layout.padding.md,
  },
  editHeading: {
    ...Typography.scale.title,
    marginBottom: Layout.padding.xs,
  },
  bioInput: {
    minHeight: Layout.input.multilineMinHeight,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
  editButtons: {
    flexDirection: 'row',
    gap: Layout.padding.sm,
    marginTop: Layout.padding.xs,
  },
  editButtonHalf: {
    flex: 1,
  },
  accountActions: {
    gap: Layout.padding.sm,
    marginTop: Layout.padding.lg,
  },
  // Account deletion is destructive and rare: keep it a quiet, separated text
  // link rather than a button sitting at the same weight as "Sign out". The
  // 48px min-height preserves the tap target even though the text is small.
  dangerZone: {
    marginTop: Layout.padding.xl,
    alignItems: 'center',
  },
  deleteLink: {
    minHeight: Layout.touchTargetMin,
    justifyContent: 'center',
    paddingHorizontal: Layout.padding.md,
  },
  deleteLinkText: {
    fontFamily: Typography.families.sansMedium,
    fontSize: Typography.sizes.body,
    color: Colors.error,
    textDecorationLine: 'underline',
  },
  helpLink: {
    alignSelf: 'center',
    minHeight: Layout.touchTargetMin,
    justifyContent: 'center',
    paddingHorizontal: Layout.padding.md,
    marginTop: Layout.padding.md,
  },
  // Wraps rather than overflowing at larger text sizes.
  legalRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: Layout.padding.sm,
  },
  legalLink: {
    fontFamily: Typography.families.sansMedium,
    fontSize: Typography.sizes.body,
    color: Colors.inkSoft,
    textDecorationLine: 'underline',
  },
  legalDot: {
    fontFamily: Typography.families.sansMedium,
    fontSize: Typography.sizes.body,
    color: Colors.inkSoft,
  },
  footerDoodle: {
    alignItems: 'center',
    marginTop: Layout.padding.lg,
  },
});

const formatMemberSince = (createdAt?: string | null) => {
  if (!createdAt) {
    return '';
  }

  const date = new Date(createdAt);
  if (Number.isNaN(date.getTime())) {
    return '';
  }

  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
};
