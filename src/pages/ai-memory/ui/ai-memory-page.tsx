import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import {
  useAiMemories,
  useCallMemos,
  useDeleteAllMemories,
  useDeleteCallMemo,
  useDeleteMemory,
  type AiMemory,
  type CallMemo,
} from '@/entities/ai-memory';
import { useConsents, useUpdateConsent } from '@/entities/consent';
import { useStore } from '@/entities/demo';
import { useT } from '@/shared/lib/i18n';
import {
  AppBar,
  Icon,
  ListCard,
  MiniBtn,
  Screen,
  SectionTitle,
  Skeleton,
  StepCard,
  Text,
  Toggle,
} from '@/shared/ui';

import { ConsentSheet } from './consent-sheet';
import { messages } from './messages';

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

const dayLabel = (iso: string, date: (mo: number, d: number) => string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : date(d.getMonth() + 1, d.getDate());
};

function MemoryRow({ m, divider }: { m: AiMemory; divider: boolean }) {
  const t = useT(messages);
  const showToast = useStore((s) => s.showToast);
  const remove = useDeleteMemory();
  const kind = t.kinds[m.kind];
  return (
    <View
      className={
        divider
          ? // ds-ok: 리스트 행 구분선
            'flex-row items-center gap-3 border-t border-divider px-5 py-3'
          : 'flex-row items-center gap-3 px-5 py-3'
      }>
      <View className="flex-1">
        {kind ? (
          <>
            <Text variant="meta" tone="text3">
              {kind}
            </Text>
            <Text weight="medium">{m.value}</Text>
          </>
        ) : (
          <Text weight="medium">{m.text}</Text>
        )}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${t.delete} ${m.value}`}
        hitSlop={8}
        disabled={remove.isPending}
        onPress={() =>
          remove.mutate(m.memoryId, {
            onSuccess: () => showToast(t.deleted),
            onError: () => showToast(t.deleteFailed),
          })
        }
        className="h-9 w-9 items-center justify-center rounded-inset active:bg-inset">
        <Icon name="trash" size={18} className="text-text-3" />
      </Pressable>
    </View>
  );
}

function CallMemoCard({ memo }: { memo: CallMemo }) {
  const t = useT(messages);
  const showToast = useStore((s) => s.showToast);
  const remove = useDeleteCallMemo();
  const ask = () =>
    Alert.alert(t.callDeleteTitle, t.callDeleteBody, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.delete,
        style: 'destructive',
        onPress: () =>
          remove.mutate(memo.callId, {
            onSuccess: () => showToast(t.deleted),
            onError: () => showToast(t.deleteFailed),
          }),
      },
    ]);
  return (
    <View className="rounded-card bg-card px-5 py-4">
      <View className="flex-row items-center justify-between gap-2">
        <Text variant="meta" tone="text3">
          {dayLabel(memo.calledAt, t.date)}
        </Text>
        <MiniBtn icon="trash" onPress={ask}>
          {t.delete}
        </MiniBtn>
      </View>
      {!!memo.summary && <Text className="mt-1">{memo.summary}</Text>}
      {memo.decisions.length > 0 && (
        <View className="mt-3 rounded-inset bg-inset px-4 py-3">
          <Text variant="meta" tone="text3">
            {t.decided}
          </Text>
          {memo.decisions.map((d, i) => (
            <Text key={i} variant="sub" tone="text2" className="mt-1">
              {`· ${d}`}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}

export function AiMemoryPage() {
  const t = useT(messages);
  const showToast = useStore((s) => s.showToast);
  const consents = useConsents();
  const updateConsent = useUpdateConsent();
  const consent = consents.data?.find((c) => c.consentType === 'AI_MEMORY');
  const on = consent?.agreed ?? false;
  const memories = useAiMemories();
  const deleteAll = useDeleteAllMemories();
  const calls = useCallMemos();
  const [asking, setAsking] = useState(false);
  const list = memories.data ?? [];
  const showMemory = !!consent || list.length > 0;

  const save = (agreed: boolean) =>
    updateConsent.mutate(
      { type: 'AI_MEMORY', agreed },
      {
        onSuccess: () => {
          setAsking(false);
          showToast(agreed ? t.memoryOn : t.memoryOff);
          void memories.refetch();
        },
        onError: () => showToast(t.saveFailed),
      },
    );

  const toggle = () => {
    if (updateConsent.isPending) return;
    if (!on) return setAsking(true);
    Alert.alert(t.offTitle, t.offBody, [
      { text: t.cancel, style: 'cancel' },
      { text: t.offConfirm, style: 'destructive', onPress: () => save(false) },
    ]);
  };

  const askDeleteAll = () =>
    Alert.alert(t.deleteAllTitle, t.deleteAllBody, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.deleteAll,
        style: 'destructive',
        onPress: () =>
          deleteAll.mutate(undefined, {
            onSuccess: () => showToast(t.deleted),
            onError: () => showToast(t.deleteFailed),
          }),
      },
    ]);

  return (
    <Screen header={<AppBar title={t.title} onBack={back} />}>
      <StepCard art="bubble" title={t.heading} sub={t.body} />

      {showMemory && (
        <>
          <SectionTitle
            action={
              list.length > 1 ? (
                <MiniBtn icon="trash" onPress={askDeleteAll}>
                  {t.deleteAll}
                </MiniBtn>
              ) : undefined
            }>
            {t.memoryTitle}
          </SectionTitle>
          <ListCard>
            {!!consent && (
              <View className="flex-row items-center gap-3 px-5 py-4">
                <View className="flex-1">
                  <Text weight="medium">{t.memory}</Text>
                  <Text variant="sub" tone="text3">
                    {t.memorySub}
                  </Text>
                </View>
                <Toggle label={t.memory} on={on} onChange={toggle} />
              </View>
            )}
            {on && list.length === 0 && memories.isSuccess && (
              <Text
                variant="sub"
                tone="text3"
                // ds-ok: 리스트 행 구분선
                className="border-t border-divider px-5 py-4">
                {t.memoryEmpty}
              </Text>
            )}
            {list.map((m, i) => (
              <MemoryRow key={m.memoryId} m={m} divider={!!consent || i > 0} />
            ))}
          </ListCard>
        </>
      )}

      {!calls.isError && (
        <>
          <SectionTitle>{t.callsTitle}</SectionTitle>
          <Text variant="sub" tone="text3" className="mb-3 px-1">
            {t.callsSub}
          </Text>
          {calls.isPending ? (
            <Skeleton variant="list" />
          ) : (calls.data ?? []).length === 0 ? (
            <View className="rounded-card bg-card px-5 py-4">
              <Text tone="text3">{t.callsEmpty}</Text>
            </View>
          ) : (
            <View className="gap-2.5">
              {(calls.data ?? []).map((memo) => (
                <CallMemoCard key={memo.callId} memo={memo} />
              ))}
            </View>
          )}
        </>
      )}

      <ConsentSheet
        visible={asking}
        busy={updateConsent.isPending}
        onAgree={() => save(true)}
        onClose={() => setAsking(false)}
      />
    </Screen>
  );
}
