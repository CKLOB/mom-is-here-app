import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { useClones } from '@/entities/clone';
import { useConnectionActions, type RelationType } from '@/entities/connection';
import { useAppStore } from '@/entities/demo';
import { InviteSheet } from '@/features/invite';
import { usePerson } from '@/features/family';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import {
  AppBar,
  Avatar,
  Cta,
  Icon,
  IconDot,
  ListCard,
  Note,
  Screen,
  SectionTitle,
  Sheet,
  Skeleton,
  Text,
  Toggle,
} from '@/shared/ui';

import { messages } from './messages';

type Confirm = 'cut' | 'cancel';

const INVITE_WHO: Record<RelationType, string> = {
  PARENT: '부모님',
  SIBLING: '형제자매',
  FRIEND: '친구',
  OTHER: '가족',
};

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function PersonDetailPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useT(messages);
  const s = useAppStore();
  const { person: p, isPending } = usePerson(id);
  const { remove, setShare } = useConnectionActions();
  const clones = useClones();
  const [invite, setInvite] = useState(false);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const [confirmShown, setConfirmShown] = useState<Confirm>('cut');
  if (isPending)
    return (
      <Screen header={<AppBar title={t.connection} onBack={back} />}>
        <Skeleton variant="list" />
      </Screen>
    );
  if (!p) return <Redirect href={{ pathname: '/family', params: { tab: 'feed' } }} />;

  const parent = p.role === 'PARENT';
  const clone = clones.data?.find(
    (c) => c.parentMemberId === p.memberId && c.status !== 'RELEASED',
  );
  const invited = p.status === 'invited';
  const openConfirm = (k: Confirm) => {
    setConfirmShown(k);
    setConfirm(k);
  };
  const feed = (label: string, sub: string) => (
    <View className="flex-row items-center gap-3 px-5 py-4">
      <View className="flex-1">
        <Text weight="medium">{label}</Text>
        <Text variant="sub" tone="text2" className="mt-0.5">
          {sub}
        </Text>
      </View>
      <Toggle
        label={label}
        on={p.perms.feed}
        onChange={() => {
          const next = !p.perms.feed;
          setShare.mutate(
            { id: Number(p.id), canShareDaily: next },
            { onError: () => s.showToast(t.changeFailed) },
          );
          s.showToast(next ? t.shareOn(p.name) : t.shareOff(p.name));
        }}
      />
    </View>
  );

  return (
    <Screen header={<AppBar title={p.name} onBack={back} />}>
      <View className="items-center rounded-card bg-card px-5 pb-6 pt-7">
        <View className={cn(invited && 'opacity-40')}>
          <Avatar name={p.name} size={72} />
        </View>
        <Text variant="title" className="mt-3 text-center">
          {p.name}
        </Text>
        <Text variant="sub" tone="text3" className="mt-0.5 text-center">
          {invited ? t.invitedWaiting(p.since) : t.connected(p.relation)}
        </Text>
      </View>

      {invited ? (
        <>
          <Note className="mt-3">{t.inviteNote}</Note>
          <View className="mt-4 gap-2">
            <Cta onPress={() => setInvite(true)}>{t.resendInvite}</Cta>
            <Cta tone="danger" onPress={() => openConfirm('cancel')}>
              {t.cancelInvite}
            </Cta>
          </View>
        </>
      ) : (
        <>
          <SectionTitle>{t.shareSection(p.name)}</SectionTitle>
          <ListCard>{feed(t.sharedPosts, t.sharedPostsSub)}</ListCard>
          <Text variant="meta" tone="text3" className="mt-2 px-1">
            {t.privacyNote}
          </Text>
          {parent && (
            <ListCard className="mt-3">
              <Pressable
                accessibilityRole="button"
                onPress={() =>
                  router.push(
                    clones.isSuccess && !clone
                      ? { pathname: '/family/clone', params: { ask: '1', parent: p.id } }
                      : '/family/clone',
                  )
                }
                className="flex-row items-center gap-3 px-5 py-4 active:bg-inset">
                <IconDot name="sparkle" size={36} />
                <View className="flex-1">
                  <Text weight="medium">{t.clone(p.name)}</Text>
                  <Text variant="sub" tone="text3">
                    {clone
                      ? t.cloneStatus[clone.status]
                      : clones.isSuccess
                        ? t.cloneNone
                        : t.cloneManage}
                  </Text>
                </View>
                <Icon name="chevronRight" size={20} className="text-text-off" />
              </Pressable>
            </ListCard>
          )}
          <Pressable
            accessibilityRole="button"
            onPress={() => openConfirm('cut')}
            className="mt-6 h-12 w-full items-center justify-center active:opacity-60">
            <Text variant="sub" weight="medium" tone="danger">
              {t.disconnectFrom(p.name)}
            </Text>
          </Pressable>
        </>
      )}

      <InviteSheet
        who={invite ? INVITE_WHO[p.relationType] : null}
        onClose={() => setInvite(false)}
      />
      <Sheet visible={!!confirm} onClose={() => setConfirm(null)}>
        <Text variant="head">
          {confirmShown === 'cut' ? t.disconnectTitle(p.name) : t.cancelInviteTitle}
        </Text>
        <View className="mt-3 gap-1.5">
          {confirmShown === 'cut' ? (
            <>
              <Text variant="sub" tone="text2">
                {t.cutPosts}
              </Text>
              <Text variant="sub" tone="text2">
                {t.cutNotify(p.name)}
              </Text>
              {parent && (
                <Text variant="sub" tone="text2">
                  {t.cutClone(p.name)}
                </Text>
              )}
              <Text variant="sub" tone="text2">
                {t.cutKeep}
              </Text>
            </>
          ) : (
            <Text variant="sub" tone="text2">
              {t.cancelExpire}
            </Text>
          )}
        </View>
        <View className="mt-6 flex-row gap-2">
          <Cta tone="fill" className="flex-1" onPress={() => setConfirm(null)}>
            {t.cancel}
          </Cta>
          <Cta
            tone="danger"
            className="flex-1"
            onPress={() => {
              const cut = confirmShown === 'cut';
              setConfirm(null);
              const run = () => {
                s.showToast(cut ? t.disconnected : t.inviteCanceled);
                router.replace({ pathname: '/family', params: { tab: 'feed' } });
                if (cut)
                  remove.mutate(Number(p.id), {
                    onError: () => s.showToast(t.disconnectFailed),
                  });
              };
              if (!cut) return run();
              Alert.alert(t.confirmTitle, t.confirmBody, [
                { text: t.cancel, style: 'cancel' },
                { text: t.disconnect, style: 'destructive', onPress: run },
              ]);
            }}>
            {confirmShown === 'cut' ? t.disconnect : t.cancelInvite}
          </Cta>
        </View>
      </Sheet>
    </Screen>
  );
}
