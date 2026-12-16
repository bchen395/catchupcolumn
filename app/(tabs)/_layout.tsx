import { useFocusEffect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useCallback } from 'react';

import { useComposeSheet } from '@/components/compose-sheet-provider';
import { CustomTabBar } from '@/components/custom-tab-bar';
import { Colors } from '@/constants/colors';
import { Typography } from '@/constants/typography';

// Four tabs. The raised "+" between Editions and Groups is drawn by the bar
// itself: it opens the "Write for…" sheet and then the composer, which is a
// full-screen modal over the tabs, not a tab (HIG → Tab bars: "use a tab bar
// to support navigation, not to provide actions").
const TabLayout = () => {
  const { reloadGroups } = useComposeSheet();

  // Every way to create, join, leave, rename or delete a Group is a screen
  // over the tabs, so coming back here is when the "+" needs a fresh list.
  useFocusEffect(
    useCallback(() => {
      void reloadGroups();
    }, [reloadGroups]),
  );

  return (
    <Tabs
      tabBar={(props) => <CustomTabBar {...props} />}
      screenOptions={{
        headerStyle: { backgroundColor: Colors.paperWarm },
        headerTintColor: Colors.ink,
        headerTitleStyle: {
          fontFamily: Typography.families.serifBold,
          color: Colors.ink,
        },
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home', headerShown: false }} />
      <Tabs.Screen name="inbox" options={{ title: 'Editions' }} />
      <Tabs.Screen name="groups" options={{ title: 'Groups' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
};

export default TabLayout;
