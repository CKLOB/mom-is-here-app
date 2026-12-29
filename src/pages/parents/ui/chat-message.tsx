import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Linking, Pressable, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import type { AlarmVoice } from '@/entities/ai-voice';
import { SourceTag, useStore } from '@/entities/demo';
import { useT } from '@/shared/lib/i18n';
import { openExternalUrl } from '@/shared/lib/open-external-url';
import { Avatar, Icon, MiniBtn, Text } from '@/shared/ui';

import type { ChatView } from '../model/chat-view';
import { ChatActions } from './chat-actions';
import { messages } from './messages';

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
  speakingLabel: string;
  onStopSpeaking: () => void;
  onReport: () => void;
  onRetry: () => void;
  onDiscard: () => void;
  aiAvatar?: ReactNode;
  voice?: AlarmVoice;
};

export function ChatMessage({
  m,
  speaking,
  speakingLabel,
  onStopSpeaking,
  onReport,
  onRetry,
  onDiscard,
  aiAvatar,
  voice,
}: Props) {
  const t = useT(messages);
  const feedback = useStore((s) => s.feedback[m.key]);
  const setFeedback = useStore((s) => s.setFeedback);
  const showToast = useStore((s) => s.showToast);

  if (m.kind === 'failed')
    return (
      <Rise className="flex-row items-start gap-2.5">
        {aiAvatar ?? <Avatar name={t.momDad} ai size={32} />}
        <View className="max-w-[82%] shrink rounded-card rounded-tl-tag bg-card px-4 py-3.5">
          <View className="flex-row items-center gap-1.5">
            <Icon name="flag" size={16} className="text-text-3" />
            <Text weight="medium">{t.failedTitle}</Text>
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
                {t.retry}
              </Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={onDiscard}
              className="h-9 justify-center rounded-inset px-3 active:opacity-60">
              <Text variant="sub" weight="medium" tone="text3">
                {t.discard}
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
      {aiAvatar ?? <Avatar name={t.momDad} ai size={32} />}
      <View className="min-w-0 max-w-[82%] shrink">
        <View className="rounded-card rounded-tl-tag bg-card px-4 py-3.5">
          <Text>{m.text}</Text>
          {m.sources.length > 0 && (
            <View className="mt-3 flex-row flex-wrap gap-1.5">
              {m.sources.map((s) => {
                const url = s.url;
                return url ? (
                  <Pressable
                    key={s.key}
                    accessibilityRole="link"
                    accessibilityLabel={t.openSource(s.source.label)}
                    onPress={() => openExternalUrl(url).catch(() => showToast(t.openSourceFailed))}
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
                  {t.stop}
                </Text>
              </Pressable>
            </View>
          )}
        </View>
        {m.actions.length > 0 && <ChatActions actions={m.actions} voice={voice} />}
        {m.safety && (
          <View className="mt-2 rounded-card bg-card px-4 pb-4 pt-3.5">
            <View className="flex-row items-center gap-1.5">
              <Icon name="triangleExclamationFill" size={18} />
              <Text weight="medium">{t.safetyTitle}</Text>
            </View>
            <Text variant="meta" tone="text3" className="mt-0.5">
              {t.safetyLines}
            </Text>
            <View className="mt-3 flex-row gap-2">
              <Pressable
                accessibilityRole="link"
                onPress={() => Linking.openURL('tel:119').catch(() => showToast(t.callFailed))}
                className="h-11 flex-1 flex-row items-center justify-center gap-1.5 rounded-inset bg-accent active:bg-accent-press">
                <Icon name="phoneFill" size={16} className="text-on-accent" />
                <Text variant="sub" weight="semibold" tone="onAccent">
                  {t.call119}
                </Text>
              </Pressable>
              <View className="flex-1">
                <MiniBtn
                  onPress={() =>
                    openExternalUrl(
                      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(t.hospitalQuery)}`,
                    ).catch(() => showToast(t.mapFailed))
                  }>
                  {t.findHospital}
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
                accessibilityLabel={v === 'up' ? t.helpful : t.notHelpful}
                accessibilityState={{ selected: on }}
                onPress={() => {
                  if (v === 'down' && !on) onReport();
                  else {
                    setFeedback(m.key, on ? null : v);
                    if (!on) showToast(t.feedbackThanks);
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
            {m.tasks.map((task) => (
              <Pressable
                key={task.title}
                accessibilityRole="button"
                accessibilityLabel={t.addAsRoutine(task.title)}
                onPress={() =>
                  router.push({
                    pathname: '/event/new',
                    params: { title: task.title, hint: task.dueHint ?? '', from: 'chat' },
                  })
                }
                // ds-ok: 외곽선 칩 (웹 inset 1px hairline)
                className="h-8 max-w-full flex-row items-center gap-1 rounded-chip border border-hairline px-3.5 active:opacity-60">
                <Icon name="plus" size={14} className="text-text-2" />
                <Text variant="sub" weight="medium" numberOfLines={1} className="shrink">
                  {task.dueHint ? `${task.title} · ${task.dueHint}` : task.title}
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
                  {t.askParent}
                </Text>
              </Pressable>
            )}
          </View>
        )}
      </View>
    </Rise>
  );
}
