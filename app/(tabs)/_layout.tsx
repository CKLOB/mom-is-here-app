import { Tabs } from 'expo-router';

import { useTheme } from '@/shared/lib/theme';
import { Icon, type IconName } from '@/shared/ui';

/** 하단 탭 아이콘: 선택 = 채움(Fill), 나머지 = 외곽선. 강조색 없음 */
const tabIcons: Record<string, readonly [IconName, IconName]> = {
  index: ['home', 'homeFill'],
  parents: ['bubble', 'bubbleFill'],
  knowhow: ['book', 'bookFill'],
  family: ['persons', 'personsFill'],
  my: ['person', 'personFill'],
};

export default function TabLayout() {
  const { colors, type, font } = useTheme();

  return (
    <Tabs
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.text1,
        tabBarInactiveTintColor: colors.textOff,
        tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.hairline },
        tabBarLabelStyle: { ...type.tiny, ...font('medium') },
        tabBarIcon: ({ focused, color }) => {
          const [line, fill] = tabIcons[route.name] ?? ['home', 'homeFill'];
          return <Icon name={focused ? fill : line} size={26} color={color} />;
        },
      })}>
      <Tabs.Screen name="index" options={{ title: '생활' }} />
      <Tabs.Screen name="parents" options={{ title: '엄빠' }} />
      <Tabs.Screen name="knowhow" options={{ title: '노하우' }} />
      <Tabs.Screen name="family" options={{ title: '가족' }} />
      <Tabs.Screen name="my" options={{ title: '마이' }} />
    </Tabs>
  );
}
