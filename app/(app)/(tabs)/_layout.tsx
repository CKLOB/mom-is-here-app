import { Tabs } from 'expo-router';

import { TutorialOverlay, TutorialTabButton } from '@/features/tutorial';
import { useTheme } from '@/shared/lib/theme';
import { Icon, type IconName } from '@/shared/ui';

const tabIcons = {
  index: ['home', 'homeFill'],
  parents: ['bubble', 'bubbleFill'],
  knowhow: ['book', 'bookFill'],
  family: ['persons', 'personsFill'],
  my: ['person', 'personFill'],
} as const satisfies Record<string, readonly [IconName, IconName]>;

type TabName = keyof typeof tabIcons;

const TABS: readonly (readonly [TabName, string])[] = [
  ['index', '생활'],
  ['parents', '엄빠'],
  ['knowhow', '노하우'],
  ['family', '가족'],
  ['my', '마이'],
];

export default function TabLayout() {
  const { colors, type, font } = useTheme();

  return (
    <>
      <Tabs
        screenOptions={({ route }) => ({
          headerShown: false,
          animation: 'shift',
          tabBarHideOnKeyboard: true,
          tabBarActiveTintColor: colors.text1,
          tabBarInactiveTintColor: colors.textOff,
          tabBarStyle: { backgroundColor: colors.card, borderTopColor: colors.hairline },
          tabBarLabelStyle: { ...type.tiny, ...font('medium') },
          tabBarIcon: ({ focused, color }) => {
            const [line, fill] = tabIcons[route.name as TabName];
            return <Icon name={focused ? fill : line} size={26} color={color} />;
          },
        })}>
        {TABS.map(([name, title]) => (
          <Tabs.Screen
            key={name}
            name={name}
            options={{
              title,
              tabBarButton: (props) => <TutorialTabButton {...props} id={name} />,
            }}
          />
        ))}
      </Tabs>
      <TutorialOverlay />
    </>
  );
}
