import { Tabs } from 'expo-router';

import { TutorialOverlay, TutorialTabButton } from '@/features/tutorial';
import { useTheme } from '@/shared/lib/theme';
import { Icon, type IconName } from '@/shared/ui';

/** 하단 탭 아이콘: 선택 = 채움(Fill), 나머지 = 외곽선. 강조색 없음 */
const tabIcons = {
  index: ['home', 'homeFill'],
  parents: ['bubble', 'bubbleFill'],
  knowhow: ['book', 'bookFill'],
  family: ['persons', 'personsFill'],
  my: ['person', 'personFill'],
} as const satisfies Record<string, readonly [IconName, IconName]>;

type TabName = keyof typeof tabIcons;

/** 탭 순서와 이름. 이름이 tabIcons 키와 타입으로 묶여 있어 오타가 나면 typecheck에서 걸린다 */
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
          // 탭을 바꿀 때 화면이 살짝 옆으로 밀리며 바뀐다
          animation: 'shift',
          // 키보드가 올라오면 탭 바를 숨겨 입력칸이 키보드 바로 위에 붙는다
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
