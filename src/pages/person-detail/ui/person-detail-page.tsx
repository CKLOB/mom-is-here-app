import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { useConnectionActions } from '@/entities/connection';
import { useStore } from '@/entities/demo';
import { InviteSheet } from '@/features/invite';
import { usePerson } from '@/features/family';
import { cn } from '@/shared/lib/cn';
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

/* ── 연결된 사람 관리 (CON-01 관계 · 공유 권한 · 해제) ── */

type Confirm = 'cut' | 'cancel';

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function PersonDetailPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const s = useStore();
  const { person: p, isPending } = usePerson(id);
  const { remove, setShare } = useConnectionActions();
  const [invite, setInvite] = useState(false);
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  // 닫히는 동안에도 시트 내용이 남도록 마지막으로 연 확인 종류를 들고 있는다
  const [confirmShown, setConfirmShown] = useState<Confirm>('cut');
  if (isPending)
    return (
      <Screen header={<AppBar title="연결" onBack={back} />}>
        <Skeleton variant="list" />
      </Screen>
    );
  if (!p) return <Redirect href={{ pathname: '/family', params: { tab: 'feed' } }} />;

  const parent = p.relation === '부모';
  const invited = p.status === 'invited';
  const openConfirm = (k: Confirm) => {
    setConfirmShown(k);
    setConfirm(k);
  };
  // 서버가 정하는 공유 권한은 '일상 공유' 하나뿐이다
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
            { onError: () => s.showToast('바꾸지 못했어요. 다시 시도해 주세요') },
          );
          s.showToast(next ? `${p.name}에게 보여요` : `${p.name}에게 이제 보이지 않아요`);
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
          {invited ? `${p.since} 초대 · 수락 기다리는 중` : `${p.relation} · 연결됨`}
        </Text>
      </View>

      {invited ? (
        <>
          <Note className="mt-3">
            상대가 링크를 열고 수락해야 연결돼요. 수락하기 전에는 아무것도 보이지 않아요. 링크는 7일
            뒤 만료돼요.
          </Note>
          <View className="mt-4 gap-2">
            <Cta onPress={() => setInvite(true)}>초대 링크 다시 보내기</Cta>
            <Cta tone="danger" onPress={() => openConfirm('cancel')}>
              초대 취소
            </Cta>
          </View>
        </>
      ) : (
        <>
          <SectionTitle>{p.name}에게 보이는 것</SectionTitle>
          <ListCard>
            {feed('내 소식', '내가 고른 글만 보여요. 새 글마다 다시 고를 수 있어요')}
          </ListCard>
          <Text variant="meta" tone="text3" className="mt-2 px-1">
            할 일, 일정, 생활 패턴, AI와 나눈 대화는 누구에게도 자동으로 공유되지 않아요.
          </Text>
          {parent && (
            <ListCard className="mt-3">
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/family/clone')}
                className="flex-row items-center gap-3 px-5 py-4 active:bg-inset">
                <IconDot name="sparkle" size={36} />
                <View className="flex-1">
                  <Text weight="medium">{p.name} AI 클론</Text>
                  <Text variant="sub" tone="text3">
                    {p.clone === 'active' ? '활성 · 승인된 내용만 써요' : '인터뷰 중'}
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
              {p.name}와 연결 끊기
            </Text>
          </Pressable>
        </>
      )}

      <InviteSheet
        who={invite ? (p.relation === '부모' ? '부모님' : p.relation) : null}
        onClose={() => setInvite(false)}
      />
      <Sheet visible={!!confirm} onClose={() => setConfirm(null)}>
        <Text variant="head">
          {confirmShown === 'cut' ? `${p.name}와 연결을 끊을까요?` : '초대를 취소할까요?'}
        </Text>
        <View className="mt-3 gap-1.5">
          {confirmShown === 'cut' ? (
            <>
              <Text variant="sub" tone="text2">
                · 공유하던 소식이 바로 안 보이게 돼요
              </Text>
              <Text variant="sub" tone="text2">
                · {p.name}에게는 연결이 끊겼다고만 알려요
              </Text>
              {parent && (
                <Text variant="sub" tone="text2">
                  · {p.name} AI 클론도 꺼지고, 기본 엄빠 AI로 답해요
                </Text>
              )}
              <Text variant="sub" tone="text2">
                · 이미 받은 답장과 가족 노하우는 남겨둘 수 있어요
              </Text>
            </>
          ) : (
            <Text variant="sub" tone="text2">
              · 보낸 초대 링크가 바로 만료돼요
            </Text>
          )}
        </View>
        <View className="mt-6 flex-row gap-2">
          <Cta tone="fill" className="flex-1" onPress={() => setConfirm(null)}>
            취소
          </Cta>
          <Cta
            tone="danger"
            className="flex-1"
            onPress={() => {
              const cut = confirmShown === 'cut';
              setConfirm(null);
              const run = () => {
                s.showToast(cut ? '연결을 끊었어요' : '초대를 취소했어요');
                router.replace({ pathname: '/family', params: { tab: 'feed' } });
                if (cut)
                  remove.mutate(Number(p.id), {
                    onError: () => s.showToast('연결을 끊지 못했어요. 다시 시도해 주세요'),
                  });
              };
              if (!cut) return run();
              // 연결을 끊으면 되돌릴 수 없어서 한 번 더 확인한다
              Alert.alert(
                '정말 연결을 끊을까요?',
                '끊은 뒤에는 되돌릴 수 없어요. 다시 이어가려면 새로 초대해야 해요.',
                [
                  { text: '취소', style: 'cancel' },
                  { text: '연결 끊기', style: 'destructive', onPress: run },
                ],
              );
            }}>
            {confirmShown === 'cut' ? '연결 끊기' : '초대 취소'}
          </Cta>
        </View>
      </Sheet>
    </Screen>
  );
}
