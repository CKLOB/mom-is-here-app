import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Linking, Pressable, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { SourceTag, useStore } from '@/entities/demo';
import { openExternalUrl } from '@/shared/lib/open-external-url';
import { Avatar, Icon, MiniBtn, RichText, Text } from '@/shared/ui';

import type { ChatView } from '../model/chat-view';

/** 웹 rise: 새 말풍선이 살짝 나타난다. Animated.View는 className을 받지 않아 안쪽 View에 준다 */
export function Rise({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <Animated.View entering={FadeIn.duration(220)}>
      <View className={className}>{children}</View>
    </Animated.View>
  );
}

type Props = {
  m: ChatView;
  speaking: boolean;
  /** 읽는 중 안내 문구 (어느 합성 음성인지) */
  speakingLabel: string;
  onStopSpeaking: () => void;
  /** 👎를 처음 누르면 신고 시트를 연다 */
  onReport: () => void;
  onRetry: () => void;
  onDiscard: () => void;
  /** 내가 만든 AI 엄마와 대화 중이면 그 사진·이름으로 바꾼다 */
  aiAvatar?: ReactNode;
};

/** 채팅 말풍선 하나: 실패 · 내 질문 · AI 답(출처 · 읽기 · 안전 안내 · 피드백 · 할 일 · 부모에게 묻기) */
export function ChatMessage({
  m,
  speaking,
  speakingLabel,
  onStopSpeaking,
  onReport,
  onRetry,
  onDiscard,
  aiAvatar,
}: Props) {
  const feedback = useStore((s) => s.feedback[m.key]);
  const setFeedback = useStore((s) => s.setFeedback);
  const showToast = useStore((s) => s.showToast);

  if (m.kind === 'failed')
    return (
      <Rise className="flex-row items-start gap-2.5">
        {aiAvatar ?? <Avatar name="엄빠" ai size={32} />}
        <View className="max-w-[82%] shrink rounded-card rounded-tl-tag bg-card px-4 py-3.5">
          <View className="flex-row items-center gap-1.5">
            <Icon name="flag" size={16} className="text-text-3" />
            <Text weight="medium">답을 가져오지 못했어요</Text>
          </View>
          <Text variant="sub" tone="text2" className="mt-1">
            {m.reason}
          </Text>
          <View className="mt-3 flex-row gap-2">
            <Pressable
              accessibilityRole="button"
              onPress={onRetry}
              className="h-9 justify-center rounded-inset bg-fill px-3 active:opacity-60">
              <Text variant="sub" weight="medium" tone="text2">
                다시 시도
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={onDiscard}
              className="h-9 justify-center rounded-inset px-3 active:opacity-60">
              <Text variant="sub" weight="medium" tone="text3">
                질문 지우기
              </Text>
            </Pressable>
          </View>
        </View>
      </Rise>
    );

  if (m.kind === 'me')
    return (
      <Rise className="flex-row justify-end">
        <View className="max-w-[78%] rounded-card rounded-br-tag bg-toast px-4 py-3">
          <Text tone="onAccent">{m.text}</Text>
        </View>
      </Rise>
    );

  return (
    <Rise className="flex-row items-start gap-2.5">
      {aiAvatar ?? <Avatar name="엄빠" ai size={32} />}
      <View className="min-w-0 max-w-[82%] shrink">
        <View className="rounded-card rounded-tl-tag bg-card px-4 py-3.5">
          <RichText>{m.text}</RichText>
          {m.sources.length > 0 && (
            <View className="mt-3 flex-row flex-wrap gap-1.5">
              {m.sources.map((s) => {
                const url = s.url;
                return url ? (
                  <Pressable
                    key={s.key}
                    accessibilityRole="link"
                    accessibilityLabel={`출처 ${s.source.label} 열기`}
                    onPress={() =>
                      openExternalUrl(url).catch(() => showToast('출처를 열지 못했어요'))
                    }
                    className="max-w-full active:opacity-60">
                    <SourceTag source={s.source} />
                  </Pressable>
                ) : (
                  <SourceTag key={s.key} source={s.source} />
                );
              })}
            </View>
          )}
          {speaking && (
            <View className="mt-3 flex-row items-center gap-2 rounded-inset bg-inset px-3 py-2">
              <Icon name="megaphone" size={14} className="text-text-2" />
              <Text variant="meta" tone="text2">
                {speakingLabel}
              </Text>
              <Pressable
                accessibilityRole="button"
                onPress={onStopSpeaking}
                hitSlop={8}
                className="ml-auto flex-row items-center gap-1 active:opacity-60">
                <Icon name="squareFill" size={12} />
                <Text variant="meta" weight="medium">
                  정지
                </Text>
              </Pressable>
            </View>
          )}
        </View>
        {m.safety && (
          <View className="mt-2 rounded-card bg-card px-4 pb-4 pt-3.5">
            <View className="flex-row items-center gap-1.5">
              <Icon name="triangleExclamationFill" size={18} />
              <Text weight="medium">건강 · 응급은 전문가에게</Text>
            </View>
            <Text variant="meta" tone="text3" className="mt-0.5">
              야간 · 휴일 의료 상담 120 다산콜 · 129 보건복지상담
            </Text>
            <View className="mt-3 flex-row gap-2">
              <Pressable
                accessibilityRole="link"
                onPress={() => Linking.openURL('tel:119')}
                className="h-11 flex-1 flex-row items-center justify-center gap-1.5 rounded-inset bg-accent active:bg-accent-press">
                <Icon name="phoneFill" size={16} className="text-on-accent" />
                <Text variant="sub" weight="semibold" tone="onAccent">
                  119 전화
                </Text>
              </Pressable>
              <View className="flex-1">
                <MiniBtn onPress={() => showToast('가까운 병원 · 약국 지도를 열어요')}>
                  병원 · 약국 찾기
                </MiniBtn>
              </View>
            </View>
          </View>
        )}
        <View className="mt-1.5 flex-row items-center gap-0.5 pl-1">
          {(['up', 'down'] as const).map((v) => {
            const on = feedback === v;
            const icon = v === 'up' ? (on ? 'likeFill' : 'like') : on ? 'dislikeFill' : 'dislike';
            return (
              <Pressable
                key={v}
                accessibilityRole="button"
                accessibilityLabel={v === 'up' ? '도움이 됐어요' : '틀렸거나 불편해요'}
                accessibilityState={{ selected: on }}
                onPress={() => {
                  if (v === 'down' && !on) onReport();
                  else {
                    setFeedback(m.key, on ? null : v);
                    if (!on) showToast('알려줘서 고마워요');
                  }
                }}
                hitSlop={6}
                className="size-8 items-center justify-center rounded-chip active:opacity-60">
                <Icon name={icon} size={16} className={on ? 'text-text-1' : 'text-text-off'} />
              </Pressable>
            );
          })}
        </View>
        {(m.tasks.length > 0 || m.askParent) && (
          <View className="mt-2 flex-row flex-wrap gap-1.5">
            {/* 할 일 후보는 바로 등록하지 않고, 루틴 추가 화면에서 확인한 뒤 만든다 */}
            {m.tasks.map((t) => (
              <Pressable
                key={t.title}
                accessibilityRole="button"
                accessibilityLabel={`${t.title} 루틴으로 추가`}
                onPress={() =>
                  router.push({
                    pathname: '/routine/new',
                    params: { name: t.title, hint: t.dueHint ?? '', from: 'chat' },
                  })
                }
                // ds-ok: 외곽선 칩 (웹 inset 1px hairline)
                className="h-8 max-w-full flex-row items-center gap-1 rounded-chip border border-hairline px-3.5 active:opacity-60">
                <Icon name="plus" size={14} className="text-text-2" />
                <Text variant="sub" weight="medium" numberOfLines={1} className="shrink">
                  {t.dueHint ? `${t.title} · ${t.dueHint}` : t.title}
                </Text>
              </Pressable>
            ))}
            {m.askParent && (
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  router.push({
                    pathname: '/family/ask',
                    params: {
                      question: m.askParent!.question,
                      reason: m.askParent!.reason,
                      aiMessageId: String(m.messageId),
                    },
                  })
                }
                className="h-8 justify-center rounded-chip bg-accent-soft px-3.5 active:opacity-60">
                <Text variant="sub" weight="medium" tone="accentInk">
                  부모님께 직접 물어보기
                </Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
    </Rise>
  );
}
