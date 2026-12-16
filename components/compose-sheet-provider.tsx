import { useRouter } from 'expo-router';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AppState } from 'react-native';

import { useAuth } from '@/hooks/use-auth';
import { fetchUserGroups } from '@/lib/groups';
import type { GroupWithMembers } from '@/types';

type ComposeSheetContextValue = {
  /** The signed-in user's groups, shared with the picker and the composer. */
  groups: GroupWithMembers[];
  loadingGroups: boolean;
  /** Open the "write for…" flow. Skips the sheet when there's a single group. */
  openComposeSheet: () => void;
  /** Re-fetch groups. Call it after anything that changes which Groups you're in. */
  reloadGroups: () => Promise<void>;
};

const ComposeSheetContext = createContext<ComposeSheetContextValue | null>(null);

export const useComposeSheet = (): ComposeSheetContextValue => {
  const ctx = useContext(ComposeSheetContext);
  if (!ctx) {
    throw new Error('useComposeSheet must be used within a ComposeSheetProvider');
  }
  return ctx;
};

// Wraps the root stack, so the tabs, the "Write for…" sheet
// (app/compose-picker.tsx) and the full-screen composer (app/compose.tsx)
// share one list of Groups.
export const ComposeSheetProvider = ({ children }: { children: ReactNode }) => {
  const { user } = useAuth();
  const router = useRouter();

  const [groups, setGroups] = useState<GroupWithMembers[]>([]);
  const [loadingGroups, setLoadingGroups] = useState(true);

  // Only the newest request may write: one sent before a join (or for the
  // last signed-in user) can land after the one sent behind it.
  const latestRequest = useRef(0);

  const reloadGroups = useCallback(async () => {
    const request = ++latestRequest.current;
    if (!user) {
      setGroups([]);
      setLoadingGroups(false);
      return;
    }
    try {
      const data = await fetchUserGroups(user.id);
      if (request === latestRequest.current) setGroups(data);
    } catch {
      // Keep the last-known list; the compose screen surfaces load errors.
    } finally {
      if (request === latestRequest.current) setLoadingGroups(false);
    }
  }, [user]);

  useEffect(() => {
    setLoadingGroups(true);
    reloadGroups();
  }, [reloadGroups]);

  // The list changes off the tab screens: joining or creating a Group, or a
  // moderator removing you from another phone. The tabs layout reloads it on
  // focus and the welcome screen after a join; this catches a return to the
  // app. Quiet reloads: the last list stays on screen until the new one lands.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') reloadGroups();
    });
    return () => sub.remove();
  }, [reloadGroups]);

  // Skip-when-possible: one group goes straight to the composer; zero or many
  // open the sheet (with an empty-state prompt or the list). From inside the
  // composer the sheet switches its Group.
  const openComposeSheet = useCallback(() => {
    if (!loadingGroups && groups.length === 1) {
      router.navigate({ pathname: '/compose', params: { groupId: groups[0].id } });
      return;
    }
    router.push('/compose-picker');
  }, [loadingGroups, groups, router]);

  return (
    <ComposeSheetContext.Provider value={{ groups, loadingGroups, openComposeSheet, reloadGroups }}>
      {children}
    </ComposeSheetContext.Provider>
  );
};
