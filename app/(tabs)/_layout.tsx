import { Tabs } from 'expo-router';

import { useThemeColors } from '@/shared/lib/theme';

export default function TabLayout() {
  const colors = useThemeColors();

  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.tint,
        tabBarInactiveTintColor: colors.tabIconDefault,
        tabBarIconStyle: { display: 'none' },
        tabBarLabelStyle: { fontSize: 14 },
      }}>
      <Tabs.Screen name="index" options={{ title: '생활' }} />
      <Tabs.Screen name="parents" options={{ title: '엄빠' }} />
      <Tabs.Screen name="knowhow" options={{ title: '노하우' }} />
      <Tabs.Screen name="family" options={{ title: '가족' }} />
      <Tabs.Screen name="my" options={{ title: '마이' }} />
    </Tabs>
  );
}
