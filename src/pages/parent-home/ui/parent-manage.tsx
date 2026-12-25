import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Alert, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';

import { useReleaseClone, useSetCloneEnabled } from '@/entities/clone';
import { useConnectionActions } from '@/entities/connection';
import { useStore } from '@/entities/demo';
import { useDeleteVoice, useMyVoice } from '@/entities/voice-clone';
import { usePeople } from '@/features/family';
import { useMyActiveClones, useParentClone } from '@/features/parent-clone';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import { Cta, Icon, ListCard, SectionTitle, Sheet, Text, Toggle } from '@/shared/ui';

import { messages } from './messages';

function Bullets({ items }: { items: readonly string[] }) {
  return (
    <View className="mt-3 gap-1.5">
      {items.map((t) => (
        <Text key={t} variant="sub" tone="text2">
          · {t}
        </Text>
      ))}
    </View>
  );
}

function ManageRow({ title, sub, right }: { title: string; sub: string; right: ReactNode }) {
  return (
    // ds-ok: 리스트 행 구분선
    <View className="flex-row items-center gap-3 border-t border-divider px-5 py-4">
      <View className="flex-1">
        <Text weight="medium">{title}</Text>
        <Text variant="sub" tone="text3">
          {sub}
        </Text>
      </View>
      {right}
    </View>
  );
}

export function ParentManage({ me }: { me: string }) {
  const t = useT(messages).manage;
  const { height } = useWindowDimensions();
  const showToast = useStore((s) => s.showToast);
  const voice = useMyVoice().data;
  const deleteVoice = useDeleteVoice();
  const hasVoice = !!voice?.registered;
  const { clone } = useParentClone();
  const release = useReleaseClone();
  const activeClones = useMyActiveClones();
  const setEnabled = useSetCloneEnabled();
  const toggleAi = (id: number, on: boolean) =>
    setEnabled.mutate(
      { id, enabled: on },
      {
        onSuccess: () => showToast(on ? t.aiOnDone : t.aiOffDone),
        onError: () => showToast(t.aiToggleFailed),
      },
    );
  const stopAi = () =>
    Alert.alert(t.stopAiTitle, t.stopAiBody, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.stopAiConfirm,
        style: 'destructive',
        onPress: () =>
          clone &&
          release.mutate(clone.id, {
            onSuccess: () => showToast(t.stopped),
            onError: () => showToast(t.stopFailed),
          }),
      },
    ]);
  const [withdraw, setWithdraw] = useState(false);
  const [leave, setLeave] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const { people, isPending, isError } = usePeople();
  const children = people.filter((p) => p.role === 'CHILD');
  const childName = (memberId: number) => children.find((p) => p.memberId === memberId)?.name;
  const target = children.length === 1 ? children[0] : children.find((p) => p.id === picked);
  const { remove } = useConnectionActions();
  const openLeave = () => {
    if (isError) return showToast(t.loadFailed);
    if (children.length === 0) return showToast(t.noConnection);
    setPicked(null);
    setLeave(true);
  };
  const confirmLeave = () => {
    if (!target) return;
    const last = children.length === 1;
    setLeave(false);
    Alert.alert(t.leaveConfirmTitle(target.name), t.leaveConfirmBody, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.leave,
        style: 'destructive',
        onPress: () =>
          remove.mutate(Number(target.id), {
            onSuccess: () => {
              showToast(t.left(target.name));
              if (last) router.replace('/my');
            },
            onError: () => showToast(t.leaveFailed),
          }),
      },
    ]);
  };

  return (
    <>
      <SectionTitle>{t.section}</SectionTitle>
      <ListCard>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/parent/review')}
          className="flex-row items-center gap-3 px-5 py-4 active:bg-inset">
          <View className="flex-1">
            <Text weight="medium">{t.profile}</Text>
            <Text variant="sub" tone="text3">
              {t.profileSub}
            </Text>
          </View>
          <Icon name="chevronRight" size={20} className="text-text-off" />
        </Pressable>
        {activeClones.map((c) => {
          const on = c.enabled !== false;
          const who = activeClones.length > 1 ? childName(c.childMemberId) : undefined;
          return (
            // ds-ok: 리스트 행 구분선
            <View key={c.id} className="border-t border-divider px-5 py-4">
              <View className="flex-row items-center gap-3">
                <View className="flex-1">
                  <Text weight="medium">{who ? t.useAiFor(who) : t.useAi}</Text>
                  <Text variant="sub" tone="text3">
                    {on ? t.useAiOn : t.useAiOff}
                  </Text>
                </View>
                <Toggle
                  label={t.useAi}
                  on={on}
                  onChange={() => !setEnabled.isPending && toggleAi(c.id, !on)}
                />
              </View>
              <Text variant="sub" tone="text3" className="mt-2">
                {t.useAiNote}
              </Text>
            </View>
          );
        })}
        {clone && clone.status !== 'RELEASED' && (
          <Pressable
            accessibilityRole="button"
            disabled={release.isPending}
            onPress={stopAi}
            // ds-ok: 리스트 행 구분선
            className="flex-row items-center gap-3 border-t border-divider px-5 py-4 active:bg-inset">
            <View className="flex-1">
              <Text weight="medium">{t.stopAi}</Text>
              <Text variant="sub" tone="text3">
                {t.stopAiSub}
              </Text>
            </View>
            <Icon name="chevronRight" size={20} className="text-text-off" />
          </Pressable>
        )}
        <ManageRow
          title={t.voice}
          sub={hasVoice ? t.voiceOn : t.voiceOff}
          right={
            <Toggle
              label={t.voice}
              on={hasVoice}
              onChange={() => (hasVoice ? setWithdraw(true) : router.push('/parent/voice'))}
            />
          }
        />
        <Pressable
          accessibilityRole="button"
          disabled={isPending || remove.isPending}
          onPress={openLeave}
          // ds-ok: 리스트 행 구분선
          className="border-t border-divider px-5 py-4 active:bg-inset">
          <Text weight="medium" tone="text3">
            {t.disconnect}
          </Text>
        </Pressable>
      </ListCard>

      <Sheet visible={withdraw} onClose={() => setWithdraw(false)}>
        <Text variant="head">{t.withdrawTitle}</Text>
        <Bullets items={t.withdrawBullets} />
        <View className="mt-6 flex-row gap-2">
          <View className="flex-1">
            <Cta tone="fill" onPress={() => setWithdraw(false)}>
              {t.cancel}
            </Cta>
          </View>
          <View className="flex-1">
            <Cta
              tone="danger"
              onPress={() => {
                setWithdraw(false);
                Alert.alert(t.deleteTitle, t.deleteBody, [
                  { text: t.cancel, style: 'cancel' },
                  {
                    text: t.delete,
                    style: 'destructive',
                    onPress: () =>
                      deleteVoice.mutate(undefined, {
                        onSuccess: () => showToast(t.deleted),
                        onError: () => showToast(t.deleteFailed),
                      }),
                  },
                ]);
              }}>
              {t.withdraw}
            </Cta>
          </View>
        </View>
      </Sheet>

      <Sheet visible={leave} onClose={() => setLeave(false)} dragArea="handle">
        <Text variant="head">
          {children.length === 1 ? t.leaveTitle(children[0].name) : t.leavePick}
        </Text>
        {children.length > 1 && (
          <ScrollView
            className="mt-4 grow-0"
            style={{ maxHeight: height * 0.35 }}
            contentContainerClassName="gap-2">
            {children.map((c) => {
              const on = c.id === picked;
              return (
                <Pressable
                  key={c.id}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  onPress={() => setPicked(c.id)}
                  className={cn(
                    'flex-row items-center justify-between rounded-inset px-4 py-3.5 active:opacity-70',
                    on ? 'bg-fill' : 'bg-inset',
                  )}>
                  <Text weight="medium" className="flex-1">
                    {c.name}
                  </Text>
                  {on && <Icon name="checkThick" size={18} className="text-accent" />}
                </Pressable>
              );
            })}
          </ScrollView>
        )}
        <Bullets items={t.leaveBullets} />
        <View className="mt-6 flex-row gap-2">
          <View className="flex-1">
            <Cta tone="fill" onPress={() => setLeave(false)}>
              {t.cancel}
            </Cta>
          </View>
          <View className="flex-1">
            <Cta tone="danger" disabled={!target || remove.isPending} onPress={confirmLeave}>
              {t.leave}
            </Cta>
          </View>
        </View>
      </Sheet>
    </>
  );
}
