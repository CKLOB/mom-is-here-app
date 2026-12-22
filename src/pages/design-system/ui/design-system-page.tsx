import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import type { ThemeColors, TypeVariant } from '@/shared/config';
import { useThemeColors } from '@/shared/lib/theme';
import {
  AppBar,
  Avatar,
  CallButton,
  Banner,
  Check,
  Chips,
  Cta,
  EmptyState,
  ErrorState,
  Field,
  Hero,
  Icon,
  ICON_NAMES,
  IconDot,
  Illust,
  ILLUST_NAMES,
  ListCard,
  MiniBtn,
  Note,
  Progress,
  Row,
  Screen,
  SectionTitle,
  Sheet,
  Skeleton,
  SOCIAL_PROVIDERS,
  SocialButton,
  StepCard,
  Tag,
  Text,
  TextArea,
  Tile,
  TileGrid,
  Toggle,
  TopTabs,
} from '@/shared/ui';

const SURFACES: (keyof ThemeColors)[] = ['page', 'card', 'inset', 'fill', 'hairline'];
const INKS: (keyof ThemeColors)[] = ['text1', 'text2', 'text3', 'textOff'];
const SOCIAL: (keyof ThemeColors)[] = [
  'kakao',
  'onKakao',
  'apple',
  'onApple',
  'google',
  'onGoogle',
];
const ACCENTS: (keyof ThemeColors)[] = [
  'accent',
  'accentPress',
  'accentSoft',
  'accentInk',
  'danger',
];
const TYPES: TypeVariant[] = ['display', 'title', 'head', 'body', 'sub', 'meta', 'tiny'];

const TABS = [
  ['today', '오늘'],
  ['routine', '루틴'],
] as const;
const CHIPS = [
  ['recv', '받은 답장'],
  ['sent', '보낸 질문'],
  ['saved', '저장함'],
] as const;

function Swatches({ keys }: { keys: (keyof ThemeColors)[] }) {
  const colors = useThemeColors();
  return (
    <View className="flex-row flex-wrap gap-3">
      {keys.map((k) => (
        <View key={k} className="w-[60px] items-center gap-1">
          <View className="size-12 rounded-inset" style={{ backgroundColor: colors[k] }} />
          <Text variant="tiny" tone="text2">
            {k}
          </Text>
        </View>
      ))}
    </View>
  );
}

export function DesignSystemPage() {
  const [tab, setTab] = useState<(typeof TABS)[number][0]>('today');
  const [chip, setChip] = useState<(typeof CHIPS)[number][0]>('recv');
  const [checked, setChecked] = useState(true);
  const [on, setOn] = useState(true);
  const [sheet, setSheet] = useState(false);

  return (
    <Screen
      header={
        <AppBar
          title="디자인 시스템"
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
      }>
      <SectionTitle>색 · 면</SectionTitle>
      <Swatches keys={SURFACES} />
      <SectionTitle>색 · 글자</SectionTitle>
      <Swatches keys={INKS} />
      <SectionTitle>색 · 강조</SectionTitle>
      <Swatches keys={ACCENTS} />
      <SectionTitle>색 · 소셜 로그인 (SocialButton 전용)</SectionTitle>
      <Swatches keys={SOCIAL} />

      <SectionTitle>타이포</SectionTitle>
      <ListCard>
        {TYPES.map((v, i) => (
          <Row
            key={v}
            divider={i > 0}
            title={
              <Text variant={v} numberOfLines={1}>
                엄마왔다 {v}
              </Text>
            }
          />
        ))}
      </ListCard>

      <SectionTitle>아이콘 · Wanted DS</SectionTitle>
      <View className="flex-row flex-wrap rounded-card bg-card p-3">
        {ICON_NAMES.map((n) => (
          <View key={n} className="w-1/5 items-center gap-1 py-2">
            <Icon name={n} />
            <Text variant="tiny" tone="text3" numberOfLines={1}>
              {n}
            </Text>
          </View>
        ))}
      </View>

      <SectionTitle>일러스트</SectionTitle>
      <View className="flex-row flex-wrap rounded-card bg-card p-3">
        {ILLUST_NAMES.map((n) => (
          <View key={n} className="w-1/3 items-center py-2">
            <Illust name={n} size={56} />
            <Text variant="tiny" tone="text3">
              {n}
            </Text>
          </View>
        ))}
      </View>

      <SectionTitle>메인 탭 골격</SectionTitle>
      <View className="-mx-4">
        <TopTabs items={TABS} value={tab} onChange={setTab} />
        <Chips items={CHIPS} value={chip} onChange={setChip} />
        <View className="gap-3 px-4">
          <Banner icon="sparkleFill" title="아빠 AI 인터뷰 이어하기" sub="3개 질문 남았어요" />
          <Hero
            date="2026.12.08 월요일"
            title={'오늘 오후에 비 소식이 있어요\n우산 챙겨 나가자'}
            art={<Illust name="umbrella" size={120} glow />}
            cta="오늘 할 일 보기"
            onCta={() => {}}
          />
          <TileGrid>
            <Tile
              art={<Illust name="letter" size={72} />}
              label="From. 엄마"
              title="김치찌개 끓일 때 설탕 반 숟갈"
              date="2026.12.06"
              onMore={() => {}}
            />
            <Tile
              art={<Illust name="pot" size={72} />}
              label="From. 아빠"
              title="보일러 동파 막는 법"
              date="2026.12.04"
              onMore={() => {}}
            />
          </TileGrid>
        </View>
      </View>

      <SectionTitle>상세 화면 조각</SectionTitle>
      <View className="gap-3">
        <StepCard art="calendar" title="루틴을 만들어 볼까요?" sub="매일 할 일을 엄마가 챙겨줘요">
          <Field label="이름" placeholder="예: 분리수거" hint="나중에 바꿀 수 있어요" />
          <View className="h-3" />
          <Field label="오류 예시" defaultValue="??" error="한 글자 이상 입력해 주세요" />
          <View className="h-3" />
          <TextArea placeholder="엄마한테 하고 싶은 말" />
        </StepCard>
        <ListCard>
          <Row
            left={<IconDot name="bell" />}
            title="잔소리 알림"
            sub="아침 8시"
            right={<Toggle on={on} onChange={() => setOn((v) => !v)} label="잔소리 알림" />}
          />
          <Row
            divider
            left={<Check on={checked} onPress={() => setChecked((v) => !v)} label="빨래 돌리기" />}
            title="빨래 돌리기"
            sub={
              <View className="mt-1 flex-row gap-1">
                <Tag>기록</Tag>
                <Tag tone="line">추정 · 확인해줘</Tag>
              </View>
            }
          />
          <Row
            divider
            left={<Avatar name="엄빠" ai />}
            title="엄빠 AI"
            right={<Avatar name="김민지" />}
            onPress={() => setSheet(true)}
          />
        </ListCard>
        <Note>엄마 목소리는 가족만 들을 수 있어요.</Note>
        <Progress value={0.6} />
        <View className="flex-row gap-2">
          <MiniBtn>보조</MiniBtn>
          <MiniBtn active>선택됨</MiniBtn>
        </View>
        <Cta onPress={() => setSheet(true)}>시트 열기</Cta>
        <Cta tone="fill">보조 행동</Cta>
        <Cta tone="danger">가족에서 나가기</Cta>
        <Cta disabled>비활성</Cta>
        <View className="flex-row justify-around">
          <CallButton icon="close" label="거절" tone="danger" />
          <CallButton icon="microphoneSlash" label="음소거" on />
          <CallButton icon="phoneFill" label="응답" tone="accent" />
        </View>
      </View>

      <SectionTitle>소셜 로그인</SectionTitle>
      <View className="gap-2">
        {SOCIAL_PROVIDERS.map((p) => (
          <SocialButton key={p} provider={p} />
        ))}
        <SocialButton provider="kakao">카카오로 다시 로그인</SocialButton>
        <Text variant="meta" tone="text3" className="px-1">
          Apple 버튼은 Android에서 숨겨요. 다크 모드에서는 Apple·Google 버튼 색이 바뀌어요.
        </Text>
      </View>

      <SectionTitle>상태 화면</SectionTitle>
      <View className="gap-3">
        <EmptyState art="bubble" title="아직 받은 답장이 없어요" sub="엄마에게 먼저 물어볼까요?">
          <Cta>질문하기</Cta>
        </EmptyState>
        <ErrorState onRetry={() => {}} />
        <Skeleton variant="tiles" />
      </View>

      <Sheet visible={sheet} onClose={() => setSheet(false)}>
        <Text variant="title">바텀시트</Text>
        <Text variant="sub" tone="text2" className="mb-5 mt-1">
          딤을 누르거나 아래로 끌면 닫혀요
        </Text>
        <Cta onPress={() => setSheet(false)}>확인</Cta>
      </Sheet>
    </Screen>
  );
}
