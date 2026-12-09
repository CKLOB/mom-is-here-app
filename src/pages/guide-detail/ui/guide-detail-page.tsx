import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { guides, useStore } from '@/entities/demo';
import { cn } from '@/shared/lib/cn';
import {
  AppBar,
  BottomCTA,
  Check,
  Cta,
  Icon,
  Illust,
  ListCard,
  Screen,
  SectionTitle,
  Text,
  type IllustName,
} from '@/shared/ui';

const DIVIDER = 'border-t border-divider'; // ds-ok: 리스트 행 구분선

const CAT_ART: Record<string, IllustName> = {
  요리: 'pot',
  세탁: 'shirt',
  청소: 'spray',
  주거: 'house',
  장보기: 'basket',
};

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** 상세 화면 머리: 가운데 일러스트 → 라벨 → 제목 */
function DetailHead({
  art,
  label,
  title,
  children,
}: {
  art: IllustName;
  label: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <View className="rounded-card bg-card px-5 pb-6 pt-4">
      <View className="items-center">
        <Illust name={art} size={104} glow />
      </View>
      <Text variant="meta" tone="text3" className="mt-2">
        {label}
      </Text>
      <Text variant="title" accessibilityRole="header" className="mt-1">
        {title}
      </Text>
      {children}
    </View>
  );
}

export function GuideDetailPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const showToast = useStore((s) => s.showToast);
  const g = guides.find((x) => x.id === id);
  const [done, setDone] = useState<number[]>([]);
  if (!g) return <Redirect href="/knowhow" />;
  return (
    <Screen
      header={<AppBar title={g.category} onBack={goBack} />}
      contentClassName="pb-6"
      footer={
        <BottomCTA>
          <View className="flex-row gap-2">
            <View className="flex-1">
              <Cta tone="fill" onPress={() => showToast('준비물을 장보기에 담았어요')}>
                준비물 담기
              </Cta>
            </View>
            <View className="flex-1">
              <Cta onPress={() => showToast('오늘 할 일에 추가했어요')}>할 일로 추가</Cta>
            </View>
          </View>
        </BottomCTA>
      }>
      <DetailHead
        art={CAT_ART[g.category]}
        label={`${g.category} · 약 ${g.minutes}분`}
        title={g.title}>
        <Text tone="text2" className="mt-2">
          {g.summary}
        </Text>
        <View className="mt-4 flex-row items-center gap-3 rounded-inset bg-inset py-2 pl-4 pr-2">
          <View className="min-w-0 flex-1">
            <Text variant="meta" tone="text3">
              출처 · {g.updated} 내용 확인
            </Text>
            <Text variant="sub" weight="medium" numberOfLines={1}>
              {g.source.label}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => showToast('출처 원문 페이지를 열어요')}
            className="h-9 shrink-0 flex-row items-center gap-1 rounded-inset bg-card px-3 active:opacity-70">
            <Icon name="externalLink" size={14} className="text-text-2" />
            <Text variant="sub" weight="medium" tone="text2">
              원문
            </Text>
          </Pressable>
        </View>
      </DetailHead>

      <SectionTitle>준비물</SectionTitle>
      <View className="flex-row flex-wrap gap-2">
        {g.tools.map((t) => (
          <View key={t} className="rounded-chip bg-card px-3.5 py-2">
            <Text variant="sub">{t}</Text>
          </View>
        ))}
      </View>

      <SectionTitle
        action={
          <Text variant="sub" tone="text3">
            {done.length}/{g.steps.length}
          </Text>
        }>
        단계별 안내
      </SectionTitle>
      <ListCard>
        {g.steps.map((s, i) => {
          const on = done.includes(i);
          return (
            <View key={i} className={cn('flex-row gap-3.5 px-5 py-4', i > 0 && DIVIDER)}>
              <Check
                on={on}
                onPress={() => setDone(on ? done.filter((x) => x !== i) : [...done, i])}
                label={`${i + 1}단계`}
              />
              <View className={cn('min-w-0 flex-1', on && 'opacity-40')}>
                <Text weight="medium">
                  {i + 1}. {s.title}
                </Text>
                <Text variant="sub" tone="text2" className="mt-1">
                  {s.body}
                </Text>
              </View>
            </View>
          );
        })}
      </ListCard>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/parents')}
        className="mt-3 w-full items-center py-3 active:opacity-70">
        <Text variant="sub" tone="text3">
          막히면 엄빠에게 물어보기
        </Text>
      </Pressable>
    </Screen>
  );
}
