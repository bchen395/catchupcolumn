import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AuthScreenShell } from '@/components/auth-screen-shell';
import { AvatarPicker } from '@/components/avatar-picker';
import { FormButton } from '@/components/form-button';
import { FormField } from '@/components/form-field';
import { StatusBanner } from '@/components/status-banner';
import { ThemedText } from '@/components/themed-text';
import { PendingInviteBanner } from '@/components/pending-invite-banner';
import { Layout } from '@/constants/layout';
import { Strings } from '@/constants/strings';
import { useAuth } from '@/hooks/use-auth';
import { usePendingInvite } from '@/hooks/use-pending-invite';
import {
    clearNeedsOnboardingFlag,
    fetchCurrentUserProfile,
    updateCurrentUserProfile,
    uploadUserAvatar,
} from '@/lib/auth';
import { getPendingInvite } from '@/lib/pending-invite';

type OnboardingErrors = {
  displayName?: string;
  bio?: string;
  avatar?: string;
};

const DISPLAY_NAME_MAX = 60;
const BIO_MAX = 200;

const OnboardingScreen = () => {
  const router = useRouter();
  const { user } = useAuth();
  const { invite } = usePendingInvite();
  const [displayName, setDisplayName] = useState('');
  const [bio, setBio] = useState('');
  const [avatarPreviewUrl, setAvatarPreviewUrl] = useState<string | null>(null);
  // A freshly picked local image URI, pending upload on save.
  const [selectedAvatar, setSelectedAvatar] = useState<string | null>(null);
  const [errors, setErrors] = useState<OnboardingErrors>({});
  const [screenError, setScreenError] = useState('');
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [saving, setSaving] = useState(false);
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
        const profile = await fetchCurrentUserProfile(user.id);

        if (!isMounted || !profile) {
          return;
        }

        const fallbackName = getFallbackDisplayName(user.email);

        if (profile.display_name && profile.display_name.toLowerCase() !== fallbackName.toLowerCase()) {
          setDisplayName(profile.display_name);
        }

        if (profile.bio) {
          setBio(profile.bio);
        }

        setAvatarPreviewUrl(profile.avatar_url);
      } catch (_error) {
        if (isMounted) {
          setScreenError('We could not load your profile just yet. You can still finish setup below.');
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

  const handlePickImage = async () => {
    setErrors((currentErrors) => ({
      ...currentErrors,
      avatar: undefined,
    }));
    setScreenError('');

    try {
      setPickingImage(true);
      const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

      if (!permission.granted) {
        setErrors((currentErrors) => ({
          ...currentErrors,
          avatar: 'Please allow photo access, or keep going without a picture.',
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
      setErrors((currentErrors) => ({
        ...currentErrors,
        avatar: 'We could not open your photo library right now. Try again in a moment.',
      }));
    } finally {
      setPickingImage(false);
    }
  };

  const handleComplete = async () => {
    const trimmedDisplayName = displayName.trim();
    const trimmedBio = bio.trim();
    const nextErrors: OnboardingErrors = {};

    if (!trimmedDisplayName) {
      nextErrors.displayName = 'Enter the name you want your Group to see.';
    } else if (trimmedDisplayName.length > DISPLAY_NAME_MAX) {
      nextErrors.displayName = `Keep your name under ${DISPLAY_NAME_MAX} characters.`;
    }

    if (trimmedBio.length > BIO_MAX) {
      nextErrors.bio = `Keep your bio under ${BIO_MAX} characters.`;
    }

    setErrors(nextErrors);
    setScreenError('');

    if (!user || Object.keys(nextErrors).length > 0) {
      return;
    }

    try {
      setSaving(true);

      let nextAvatarUrl = avatarPreviewUrl;

      if (selectedAvatar) {
        try {
          const uploadResult = await uploadUserAvatar({
            userId: user.id,
            imageUri: selectedAvatar,
          });

          nextAvatarUrl = uploadResult.publicUrl;
        } catch (_error) {
          setErrors((currentErrors) => ({
            ...currentErrors,
            avatar: 'We could not upload that photo. Try a different one, or keep going without it.',
          }));
          return;
        }
      }

      await updateCurrentUserProfile(user.id, {
        avatar_url: nextAvatarUrl,
        display_name: trimmedDisplayName,
        bio: trimmedBio || null,
      });
      // Read before the flag clears: that starts the join, which clears the
      // invite when it finishes and could beat a later read.
      const pendingInvite = await getPendingInvite();
      await clearNeedsOnboardingFlag();
      // With an invite pending, the root layout's use-auto-join-invite owns
      // navigation from here (join → welcome screen); replacing to home now
      // would race it.
      if (!pendingInvite) {
        router.replace('/(tabs)/home');
      }
    } catch (_error) {
      setScreenError('We could not save your profile yet. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <AuthScreenShell
      title="Set up your profile"
      subtitle="Add the name your Group will see. A photo is optional and you can always add one later."
      banner={
        invite ? (
          <PendingInviteBanner message={Strings.invite.joiningBannerSignup(invite.groupName)} />
        ) : null
      }
    >
      <View style={styles.form}>
        {screenError ? <StatusBanner variant="error" message={screenError} /> : null}
        {loadingProfile ? <StatusBanner variant="info" message="Getting your profile ready..." /> : null}

        <ThemedText variant="caption">
          Signed in as {user?.email ?? 'your account'}
        </ThemedText>

        <AvatarPicker
          label="Photo"
          imageUrl={avatarPreviewUrl}
          displayName={displayName}
          onPickImage={handlePickImage}
          onClearImage={() => {
            setSelectedAvatar(null);
            setAvatarPreviewUrl(null);
            setErrors((currentErrors) => ({
              ...currentErrors,
              avatar: undefined,
            }));
          }}
          loading={pickingImage}
          helperText="Optional"
          error={errors.avatar}
        />

        <FormField
          label="Display name"
          value={displayName}
          onChangeText={setDisplayName}
          autoCapitalize="words"
          autoComplete="name"
          textContentType="name"
          maxLength={DISPLAY_NAME_MAX}
          error={errors.displayName}
          placeholder="Your name"
        />

        <FormField
          label="Bio"
          value={bio}
          onChangeText={setBio}
          multiline
          returnKeyType="done"
          submitBehavior="blurAndSubmit"
          numberOfLines={3}
          maxLength={BIO_MAX}
          helperText={`Optional — up to ${BIO_MAX} characters.`}
          error={errors.bio}
          placeholder="A sentence or two about you (optional)"
          style={styles.bioInput}
        />

        <FormButton title="Finish setup" loading={saving} onPress={handleComplete} />
      </View>
    </AuthScreenShell>
  );
};

export default OnboardingScreen;

const styles = StyleSheet.create({
  form: {
    gap: Layout.padding.md,
  },
  bioInput: {
    minHeight: Layout.input.multilineMinHeight,
    paddingTop: 12,
    textAlignVertical: 'top',
  },
});

const getFallbackDisplayName = (email?: string | null) => {
  if (!email) {
    return '';
  }

  return email.split('@')[0] ?? '';
};
