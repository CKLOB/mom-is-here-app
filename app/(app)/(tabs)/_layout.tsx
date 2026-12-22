import { Tabs } from 'expo-router';

import { TutorialOverlay, TutorialTabButton } from '@/features/tutorial';
import { defineMessages, useT } from '@/shared/lib/i18n';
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

const TABS: readonly TabName[] = ['index', 'parents', 'knowhow', 'family', 'my'];

const messages = defineMessages({
  ko: { index: '생활', parents: '엄빠', knowhow: '노하우', family: '가족', my: '마이' },
  en: { index: 'Life', parents: 'Mom & Dad', knowhow: 'Know-how', family: 'Family', my: 'Me' },
  ja: { index: '生活', parents: 'ママパパ', knowhow: 'ノウハウ', family: '家族', my: 'マイ' },
});

export default function TabLayout() {
  const { colors, type, font } = useTheme();
  const t = useT(messages);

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
        {TABS.map((name) => (
          <Tabs.Screen
            key={name}
            name={name}
            options={{
              title: t[name],
              tabBarButton: (props) => <TutorialTabButton {...props} id={name} />,
            }}
          />
        ))}
      </Tabs>
      <TutorialOverlay />
    </>
  );
}
