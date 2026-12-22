import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useStore } from '@/entities/demo';
import { useAskParent } from '@/entities/parent-question';
import { useParents } from '@/features/family';
import { InviteSheet } from '@/features/invite';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import {
  AppBar,
  Avatar,
  BottomCTA,
  Cta,
  Illust,
  Note,
  Screen,
  Skeleton,
  Text,
  TextArea,
} from '@/shared/ui';

import { messages } from './messages';

export function AskParentPage() {
  const params = useLocalSearchParams<{
    question?: string;
    aiMessageId?: string;
    reason?: string;
  }>();
  const t = useT(messages);
  const aiMessageId = params.aiMessageId ? Number(params.aiMessageId) : undefined;
  const showToast = useStore((s) => s.showToast);
  const ask = useAskParent();
  const { parents, isPending } = useParents();
  const [picked, setPicked] = useState<number | null>(null);
  const [invite, setInvite] = useState(false);
  const [text, setText] = useState(params.question ?? '');
  const target = parents.find((x) => x.memberId === picked) ?? parents[0];
  const to = target?.name ?? t.parents;
  return (
    <>
      <Screen
        header={
          <AppBar
            title={t.title}
            onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          />
        }
        footer={
          <BottomCTA>
            <Cta
              disabled={!text.trim() || !target || ask.isPending}
              onPress={() => {
                if (!target) return;
                ask.mutate(
                  { parentMemberId: target.memberId, question: text.trim(), aiMessageId },
                  {
                    onSuccess: () => {
                      showToast(t.sent(to));
                      if (aiMessageId != null && router.canGoBack()) router.back();
                      else router.dismissTo('/family');
                    },
                    onError: (e) => showToast(e.message || t.sendFailed),
                  },
                );
              }}>
              {t.sendTo(to)}
            </Cta>
          </BottomCTA>
        }>
        <View className="rounded-card bg-card px-5 pb-5 pt-4">
          <View className="items-center">
            <Illust name="envelope" size={92} glow />
          </View>
          <Text variant="meta" tone="text3" className="mt-2">
            To.
          </Text>
          {isPending && <Skeleton variant="list" />}
          <View className="mt-2 flex-row gap-2">
            {parents.map((pr) => {
              const on = target?.memberId === pr.memberId;
              return (
                <Pressable
                  key={pr.memberId}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() => setPicked(pr.memberId)}
                  className={cn(
                    'h-12 flex-1 flex-row items-center justify-center gap-2 rounded-inset active:opacity-70',
                    on ? 'bg-toast' : 'bg-fill',
                  )}>
                  <Avatar name={pr.name} size={24} />
                  <Text weight="medium" tone={on ? 'onAccent' : 'text2'}>
                    {pr.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          {!isPending && parents.length === 0 && (
            <>
              <Note className="mt-3">{t.noParents}</Note>
              <Cta tone="fill" className="mt-3" onPress={() => setInvite(true)}>
                {t.inviteParents}
              </Cta>
            </>
          )}
          {!!params.reason && <Note className="mt-3">{params.reason}</Note>}
          <TextArea
            value={text}
            onChangeText={setText}
            numberOfLines={4}
            accessibilityLabel={t.question}
            placeholder={t.placeholder}
            className="mt-3"
          />
        </View>
      </Screen>
      <InviteSheet who={invite ? '부모님' : null} onClose={() => setInvite(false)} />
    </>
  );
}
