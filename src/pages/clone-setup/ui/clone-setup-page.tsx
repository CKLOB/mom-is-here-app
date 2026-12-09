import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { cloneSteps, dadInterview, momProfile, useStore } from '@/entities/demo';
import { cn } from '@/shared/lib/cn';
import {
  AppBar,
  Chips,
  Cta,
  Icon,
  Illust,
  ListCard,
  Progress,
  Screen,
  SectionTitle,
  Sheet,
  Text,
  Toggle,
} from '@/shared/ui';

const WHO = [
  ['mom', '엄마 · 활성'],
  ['dad', '아빠 · 인터뷰 중'],
] as const;

export function CloneSetupPage() {
  const [who, setWho] = useState<'mom' | 'dad'>('mom');
  const consents = useStore((s) => s.consents);
  const toggleConsent = useStore((s) => s.toggleConsent);
  const showToast = useStore((s) => s.showToast);
  const cloneOff = useStore((s) => s.cloneOff);
  const set = useStore((s) => s.set);
  const [del, setDel] = useState(false);
  const off = cloneOff.includes('mom');
  const current = who === 'mom' ? 5 : 2;
  return (
    <Screen
      header={
        <AppBar
          title="부모 AI 클론"
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
      }>
      <View className="rounded-card bg-card px-5 pb-6 pt-4">
        <View className="items-center">
          <Illust name="bubble" size={100} glow />
        </View>
        <Text variant="title" accessibilityRole="header" className="mt-2">
          {'부모님이 승인한 것만\n답변에 써요'}
        </Text>
        <Text variant="sub" tone="text2" className="mt-2">
          클론을 꺼도 기본 엄빠 AI로 모든 기능을 그대로 쓸 수 있어요.
        </Text>
      </View>
      <View className="-mx-4">
        <Chips items={WHO} value={who} onChange={setWho} />
      </View>
      <ListCard>
        {cloneSteps.map((s, i) => {
          const n = i + 1;
          const done = n < current;
          const now = n === current;
          return (
            <View
              key={s.key}
              // ds-ok: 리스트 행 구분선
              className={cn('flex-row gap-3.5 px-5 py-4', i > 0 && 'border-t border-divider')}>
              <View
                className={cn(
                  'size-6 shrink-0 items-center justify-center rounded-chip',
                  done ? 'bg-accent' : now ? 'border-2 border-accent' : 'bg-fill', // ds-ok: 현재 단계 표시 외곽선
                )}>
                <Text
                  variant="meta"
                  weight="semibold"
                  tone={done ? 'onAccent' : now ? 'accent' : 'textOff'}>
                  {n}
                </Text>
              </View>
              <View className="flex-1">
                <Text weight="medium" tone={!done && !now ? 'textOff' : 'text1'}>
                  {s.title}
                </Text>
                <Text variant="sub" tone="text2" className="mt-0.5">
                  {s.desc}
                </Text>
                {now && who === 'dad' && (
                  <View className="mt-3">
                    <Progress value={dadInterview.done / dadInterview.total} />
                    <Text variant="meta" tone="text3" className="mt-1.5">
                      {dadInterview.done}/{dadInterview.total}개 답함
                    </Text>
                  </View>
                )}
              </View>
            </View>
          );
        })}
      </ListCard>

      {who === 'mom' ? (
        <>
          <SectionTitle>엄마가 승인한 프로필</SectionTitle>
          <ListCard>
            <View className="px-5 py-4">
              <Text variant="meta" tone="text3">
                말투
              </Text>
              <Text className="mt-1">{momProfile.tone}</Text>
            </View>
            {/* ds-ok: 리스트 행 구분선 */}
            <View className="border-t border-divider px-5 py-4">
              <Text variant="meta" tone="text3">
                자주 하는 말
              </Text>
              {momProfile.advice.map((a) => (
                <Text key={a} className="mt-1">
                  “{a}”
                </Text>
              ))}
            </View>
            {/* ds-ok: 리스트 행 구분선 */}
            <View className="border-t border-divider px-5 py-4">
              <Text variant="meta" tone="text3">
                가족 노하우
              </Text>
              <View className="mt-2 flex-row flex-wrap gap-1.5">
                {momProfile.knowledge.map((k) => (
                  <View key={k} className="rounded-chip bg-fill px-3 py-1.5">
                    <Text variant="sub">{k}</Text>
                  </View>
                ))}
              </View>
            </View>
          </ListCard>
          <SectionTitle>음성 · 별도 동의</SectionTitle>
          <ListCard>
            <View className="flex-row items-center gap-3 px-5 py-4">
              <View className="flex-1">
                <Text weight="medium">엄마 목소리로 안내 듣기</Text>
                <Text variant="sub" tone="text2" className="mt-0.5">
                  엄마 본인 확인과 녹음 동의가 필요해요. 합성 음성임을 항상 표시해요.
                </Text>
              </View>
              <Toggle
                label="음성 동의 요청"
                on={consents.voiceClone}
                onChange={() => {
                  toggleConsent('voiceClone');
                  showToast(
                    consents.voiceClone
                      ? '요청을 취소했어요'
                      : '엄마에게 음성 동의 요청을 보냈어요',
                  );
                }}
              />
            </View>
          </ListCard>
          <SectionTitle>데이터 · 동의 철회</SectionTitle>
          <ListCard>
            <View className="flex-row items-center gap-3 px-5 py-4">
              <View className="flex-1">
                <Text weight="medium">엄마 클론 잠시 끄기</Text>
                <Text variant="sub" tone="text2" className="mt-0.5">
                  끄는 동안은 기본 엄빠 AI로 답해요. 데이터는 그대로예요.
                </Text>
              </View>
              <Toggle
                label="엄마 클론 잠시 끄기"
                on={off}
                onChange={() => {
                  set({
                    cloneOff: off ? cloneOff.filter((x) => x !== 'mom') : [...cloneOff, 'mom'],
                  });
                  showToast(off ? '엄마 클론을 다시 켰어요' : '엄마 클론을 껐어요');
                }}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={() => setDel(true)}
              // ds-ok: 리스트 행 구분선
              className="flex-row items-center gap-3 border-t border-divider px-5 py-4 active:bg-inset">
              <View className="flex-1">
                <Text weight="medium" tone="danger">
                  클론 데이터 지우기
                </Text>
                <Text variant="sub" tone="text2">
                  인터뷰 · 말투 · 목소리를 모두 지워요
                </Text>
              </View>
              <Icon name="chevronRight" size={20} className="text-text-off" />
            </Pressable>
          </ListCard>
          <Text variant="meta" tone="text3" className="mt-2 px-1">
            엄마도 엄마 화면에서 언제든 동의를 철회하거나 내용을 고칠 수 있어요. 철회하면 바로
            반영돼요.
          </Text>
          <Sheet visible={del} onClose={() => setDel(false)}>
            <Text variant="head">엄마 클론 데이터를 지울까요?</Text>
            <View className="mt-3 gap-1.5">
              <Text variant="sub" tone="text2">
                · AI 인터뷰 20개 답변, 말투 분석, 목소리 데이터를 지워요
              </Text>
              <Text variant="sub" tone="text2">
                · 엄마가 직접 쓴 답장과 가족 노하우는 남아요
              </Text>
              <Text variant="sub" tone="text2">
                · 엄마에게 지웠다는 알림이 가요
              </Text>
            </View>
            <View className="mt-6 flex-row gap-2">
              <View className="flex-1">
                <Cta tone="fill" onPress={() => setDel(false)}>
                  취소
                </Cta>
              </View>
              <View className="flex-1">
                <Cta
                  tone="danger"
                  onPress={() => {
                    setDel(false);
                    set({ cloneOff: [...new Set([...cloneOff, 'mom'])] });
                    showToast('엄마 클론 데이터를 지웠어요');
                  }}>
                  지우기
                </Cta>
              </View>
            </View>
          </Sheet>
        </>
      ) : (
        <View className="mt-3">
          <Cta onPress={() => showToast('아빠에게 이어하기 알림을 보냈어요')}>
            아빠에게 이어하기 알림 보내기
          </Cta>
        </View>
      )}
    </Screen>
  );
}
