import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { useReleaseClone } from '@/entities/clone';
import { useConnectionActions, useConnections } from '@/entities/connection';
import { useStore } from '@/entities/demo';
import { useDeleteVoice, useMyVoice } from '@/entities/voice-clone';
import { useParentClone } from '@/features/parent-clone';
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
  const showToast = useStore((s) => s.showToast);
  const voice = useMyVoice().data;
  const deleteVoice = useDeleteVoice();
  const hasVoice = !!voice?.registered;
  const { clone } = useParentClone();
  const release = useReleaseClone();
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
  const connections = useConnections().data ?? [];
  const { remove } = useConnectionActions();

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
          onPress={() => setLeave(true)}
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

      <Sheet visible={leave} onClose={() => setLeave(false)}>
        <Text variant="head">{t.leaveTitle}</Text>
        <Bullets items={t.leaveBullets} />
        <View className="mt-6 flex-row gap-2">
          <View className="flex-1">
            <Cta tone="fill" onPress={() => setLeave(false)}>
              {t.cancel}
            </Cta>
          </View>
          <View className="flex-1">
            <Cta
              tone="danger"
              disabled={remove.isPending}
              onPress={() => {
                setLeave(false);
                const run = async () => {
                  try {
                    await Promise.all(connections.map((c) => remove.mutateAsync(c.id)));
                    showToast(t.left);
                    router.replace('/my');
                  } catch {
                    showToast(t.leaveFailed);
                  }
                };
                if (connections.length === 0) return showToast(t.noConnection);
                Alert.alert(t.leaveConfirmTitle, t.leaveConfirmBody, [
                  { text: t.cancel, style: 'cancel' },
                  { text: t.leave, style: 'destructive', onPress: run },
                ]);
              }}>
              {t.leave}
            </Cta>
          </View>
        </View>
      </Sheet>
    </>
  );
}
