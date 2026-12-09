import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useStore } from '@/entities/demo';
import { cn } from '@/shared/lib/cn';
import {
  AppBar,
  Cta,
  Icon,
  ListCard,
  Pill,
  Screen,
  SectionTitle,
  Sheet,
  StepCard,
  Text,
  Toggle,
} from '@/shared/ui';

/* ── 음성 데이터 (AI-04 보관 · 삭제, AI-05 음색) ───────── */

const VOICES = [
  ['calm', '차분한 목소리'],
  ['bright', '밝은 목소리'],
] as const;

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function VoiceDataPage() {
  const s = useStore();
  const [all, setAll] = useState(false);
  // 다 지운 뒤 시트가 닫히는 동안 개수가 0으로 바뀌지 않게 연 순간의 개수를 들고 있는다
  const [allCount, setAllCount] = useState(0);
  const n = s.voiceLogs.length;

  return (
    <Screen header={<AppBar title="음성 데이터" onBack={back} />}>
      <StepCard
        art="bubble"
        title="목소리는 글로 바꾼 뒤 바로 지워요"
        sub="남는 건 아래 글 기록뿐이에요. 언제든 하나씩 또는 한 번에 지울 수 있어요."
      />

      <SectionTitle>목소리 파일 보관</SectionTitle>
      <View className="flex-row flex-wrap gap-2 rounded-card bg-card px-5 py-4">
        <Pill size="md" on={s.voiceKeep === 'none'} onPress={() => s.set({ voiceKeep: 'none' })}>
          보관 안 함 (기본)
        </Pill>
        <Pill size="md" on={s.voiceKeep === '7d'} onPress={() => s.set({ voiceKeep: '7d' })}>
          7일 보관
        </Pill>
        <Text variant="meta" tone="text3" className="w-full">
          {s.voiceKeep === '7d'
            ? '잘못 알아들었을 때 다시 들어볼 수 있어요. 7일 뒤 자동으로 지워요.'
            : '글로 바꾼 뒤 목소리 파일은 바로 지워요.'}
        </Text>
      </View>

      <SectionTitle>엄빠 AI 목소리</SectionTitle>
      <ListCard>
        {VOICES.map(([k, l], i) => (
          <View
            key={k}
            className={cn(
              'flex-row items-center gap-3 px-5 py-4',
              i > 0 && 'border-t border-divider', // ds-ok: 리스트 행 구분선
            )}>
            <View className="flex-1">
              <Text weight="medium">{l}</Text>
              <Text variant="sub" tone="text3">
                기본 합성 음성
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`${l} 들어보기`}
              onPress={() => s.showToast(`“오늘 오후에 비 온대” · ${l}로 들려줘요`)}
              hitSlop={6}
              className="size-10 items-center justify-center active:opacity-60">
              <Icon name="megaphone" size={20} className="text-text-3" />
            </Pressable>
            <Pill on={s.ttsVoice === k} onPress={() => s.set({ ttsVoice: k })}>
              {s.ttsVoice === k ? '쓰는 중' : '고르기'}
            </Pill>
          </View>
        ))}
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/family/clone')}
          // ds-ok: 리스트 행 구분선
          className="flex-row items-center gap-3 border-t border-divider px-5 py-4 active:bg-inset">
          <View className="flex-1">
            <Text weight="medium">엄마 목소리</Text>
            <Text variant="sub" tone="text3">
              {s.consents.voiceClone
                ? '엄마 동의 요청 중 · 합성 음성 표시'
                : '엄마 본인 확인과 별도 동의가 필요해요'}
            </Text>
          </View>
          <Icon name="chevronRight" size={20} className="text-text-off" />
        </Pressable>
      </ListCard>

      <SectionTitle
        action={
          <Text variant="sub" tone="text3">
            {n}개
          </Text>
        }>
        남아 있는 글 기록
      </SectionTitle>
      {n ? (
        <ListCard>
          {s.voiceLogs.map((v, i) => (
            <View
              key={v.id}
              className={cn(
                'flex-row items-center gap-3 py-3.5 pl-5 pr-2',
                i > 0 && 'border-t border-divider', // ds-ok: 리스트 행 구분선
              )}>
              <View className="min-w-0 flex-1">
                <Text variant="meta" tone="text3">
                  {v.kind} · {v.when}
                </Text>
                <Text numberOfLines={1}>{v.text}</Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="지우기"
                onPress={() => {
                  s.removeVoiceLog(v.id);
                  s.showToast('지웠어요');
                }}
                hitSlop={6}
                className="size-10 items-center justify-center active:opacity-60">
                <Icon name="trash" size={18} className="text-text-3" />
              </Pressable>
            </View>
          ))}
        </ListCard>
      ) : (
        <View className="rounded-card bg-card py-10">
          <Text variant="sub" tone="text3" className="text-center">
            남아 있는 기록이 없어요
          </Text>
        </View>
      )}
      {n > 0 && (
        <Cta
          tone="danger"
          className="mt-3"
          onPress={() => {
            setAllCount(n);
            setAll(true);
          }}>
          음성 기록 모두 지우기
        </Cta>
      )}
      <View className="mt-3 flex-row items-center gap-3 rounded-card bg-card px-5 py-4">
        <View className="flex-1">
          <Text weight="medium">음성 대화 쓰기</Text>
          <Text variant="sub" tone="text3">
            끄면 음성 질문을 쓰지 않아요
          </Text>
        </View>
        <Toggle
          label="음성 대화 쓰기"
          on={s.consents.voice}
          onChange={() => s.toggleConsent('voice')}
        />
      </View>

      <Sheet visible={all} onClose={() => setAll(false)}>
        <Text variant="head">음성 기록을 모두 지울까요?</Text>
        <Text variant="sub" tone="text2" className="mt-1.5">
          음성 질문 {allCount}개가 지워져요. 할 일에 이미 추가한 건 남아요.
        </Text>
        <View className="mt-6 flex-row gap-2">
          <Cta tone="fill" className="flex-1" onPress={() => setAll(false)}>
            취소
          </Cta>
          <Cta
            tone="danger"
            className="flex-1"
            onPress={() => {
              s.removeVoiceLog('all');
              setAll(false);
              s.showToast('음성 기록을 모두 지웠어요');
            }}>
            모두 지우기
          </Cta>
        </View>
      </Sheet>
    </Screen>
  );
}
