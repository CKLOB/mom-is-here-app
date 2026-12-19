import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Share, View } from 'react-native';

import { useInviteActions, type RelationType } from '@/entities/connection';
import { useStore } from '@/entities/demo';
import { Cta, Note, Sheet, Text } from '@/shared/ui';

type Props = {
  /** 초대할 사람. null이면 닫혀 있다 */
  who: string | null;
  onClose: () => void;
};

const relationOf = (name: string | null): RelationType => {
  if (name === '부모님' || name === '엄마' || name === '아빠') return 'PARENT';
  if (name?.includes('형제') || name?.includes('자매')) return 'SIBLING';
  if (name?.includes('친구')) return 'FRIEND';
  return 'OTHER';
};

/** 초대 보내기: 열 때 서버에서 초대 코드를 받아 링크로 보여준다 */
export function InviteSheet({ who, onClose }: Props) {
  const showToast = useStore((s) => s.showToast);
  // 닫히는 동안에도 이름이 남아 있게 마지막으로 연 사람을 들고 있는다
  const [shown, setShown] = useState(who);
  if (who && who !== shown) setShown(who);
  const name = who ?? shown;
  const parent = name === '부모님' || name === '엄마' || name === '아빠';
  const { create: invite } = useInviteActions();
  const open = !!who;
  useEffect(() => {
    if (!open) return;
    invite.reset();
    invite.mutate(relationOf(who));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);
  const code = invite.data?.code;
  // 서버가 준 https 링크(앱이 있으면 앱으로 열린다)에 받는 사람 종류를 붙인다.
  // 링크 도메인이 아직 없으면 앱 스킴 링크로 대신한다.
  const type = parent ? 'parent' : 'friend';
  const shareUrl = invite.data?.shareUrl;
  const link = code
    ? shareUrl
      ? `${shareUrl}?type=${type}`
      : `ummawatda://invite/${code}?type=${type}`
    : '';
  return (
    <Sheet visible={!!who} onClose={onClose}>
      <Text variant="head" weight="bold">
        {name} 초대하기
      </Text>
      <Text variant="sub" tone="text2" className="mt-1">
        링크를 받은 사람이 수락해야 연결돼요. 7일 뒤 만료돼요.
      </Text>
      <View className="mt-5 flex-row items-center gap-2 rounded-inset bg-inset py-1.5 pl-4 pr-1.5">
        <Text weight="medium" numberOfLines={1} className="min-w-0 flex-1">
          {link || (invite.isError ? '초대 코드를 만들지 못했어요' : '초대 코드를 만드는 중…')}
        </Text>
        <Pressable
          accessibilityRole="button"
          disabled={!link}
          onPress={() => {
            Clipboard.setStringAsync(link).catch(() => {});
            showToast('초대 링크를 복사했어요');
          }}
          className="h-10 shrink-0 justify-center rounded-inset bg-card px-3.5 active:opacity-60">
          <Text variant="sub" weight="medium">
            복사
          </Text>
        </Pressable>
      </View>
      <Note className="mt-3">
        <View>
          <Text variant="meta" tone="text3">
            상대에게 보이는 것
          </Text>
          <Text variant="sub" tone="text2" className="mt-1">
            {parent
              ? '이름 · 내가 보낸 질문 · 내가 공유한 소식만 보여요. 할 일과 위치는 보이지 않아요.'
              : '내가 공유한 소식만 보여요.'}
          </Text>
        </View>
      </Note>
      <View className="mt-5 gap-2">
        <Cta
          icon="send"
          disabled={!link}
          onPress={() => {
            Share.share({
              message: `엄마왔다에서 초대했어요. 링크를 열어 수락해 주세요.\n${link}`,
            }).catch(() => {});
            onClose();
          }}>
          초대 보내기
        </Cta>
        <Cta
          tone="fill"
          onPress={() => {
            onClose();
            router.push(parent ? '/invite/dad' : '/invite/friend');
          }}>
          받는 사람 화면 미리보기
        </Cta>
      </View>
    </Sheet>
  );
}
