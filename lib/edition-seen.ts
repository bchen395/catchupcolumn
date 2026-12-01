import AsyncStorage from '@react-native-async-storage/async-storage';

// Tracks which editions this device has opened, so Home can flag a fresh
// edition as NEW. Deliberately local (no schema change): "have I read this
// week's paper" is a per-device feeling, not synced account state, and a
// false "already read" after a reinstall costs nothing.

const key = (editionId: string) => `edition-opened:${editionId}`;

export const hasOpenedEdition = async (editionId: string): Promise<boolean> => {
  try {
    return (await AsyncStorage.getItem(key(editionId))) !== null;
  } catch {
    // Storage hiccup → claim "opened" so a stale NEW flag never sticks.
    return true;
  }
};

export const markEditionOpened = async (editionId: string): Promise<void> => {
  try {
    await AsyncStorage.setItem(key(editionId), '1');
  } catch {
    // Best-effort; the flag will clear on the next successful open.
  }
};

// An unread edition stops being "new" after this long. Reading is tracked per
// device, so without a window a reinstall (or a second phone) would flag a
// Group's whole history as NEW.
export const NEW_EDITION_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;

// Which of these editions to mark NEW on this device: unread here, and
// published inside the window.
export const newEditionIds = async (
  editions: { id: string; published_at: string }[],
  now: number = Date.now(),
): Promise<Set<string>> => {
  const recent = editions.filter((e) => now - new Date(e.published_at).getTime() < NEW_EDITION_WINDOW_MS);
  const opened = await Promise.all(recent.map((e) => hasOpenedEdition(e.id)));
  return new Set(recent.filter((_, i) => !opened[i]).map((e) => e.id));
};
