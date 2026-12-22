import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Share, View } from 'react-native';

import { useInviteActions, type RelationType } from '@/entities/connection';
import { useStore } from '@/entities/demo';
import { Cta, Note, Pill, Sheet, Text } from '@/shared/ui';

type Props = {
  who: string | null;
  onClose: () => void;
};

type Choice = Exclude<RelationType, 'OTHER'>;

const LABEL: Record<Choice, string> = {
  PARENT: '부모님',
  SIBLING: '형제자매',
  FRIEND: '친구',
};

const fixedOf = (name: string | null): Choice | null => {
  if (name === '부모님' || name === '엄마' || name === '아빠') return 'PARENT';
  if (name === '형제자매') return 'SIBLING';
  if (name === '친구') return 'FRIEND';
  return null;
};

const choicesOf = (name: string | null): Choice[] =>
  fixedOf(name)
    ? []
    : name?.includes('형제') || name?.includes('친구')
      ? ['SIBLING', 'FRIEND']
      : ['PARENT', 'SIBLING', 'FRIEND'];

export function InviteSheet({ who, onClose }: Props) {
  const sharing = useRef(false);
  const showToast = useStore((s) => s.showToast);
  const [shown, setShown] = useState(who);
  const [relation, setRelation] = useState<Choice | null>(fixedOf(who));
  const [wasOpen, setWasOpen] = useState(!!who);
  if (!!who !== wasOpen) {
    setWasOpen(!!who);
    if (who) {
      setShown(who);
      setRelation(fixedOf(who));
    }
  }
  const name = who ?? shown;
  const choices = choicesOf(name);
  const parent = relation === 'PARENT';
  const { create: invite } = useInviteActions();
  const open = !!who;
  useEffect(() => {
    if (!open || !relation) return;
    invite.reset();
    invite.mutate(relation);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, relation]);
  const code = invite.data?.code;
  const type = parent ? 'parent' : relation === 'SIBLING' ? 'sibling' : 'friend';
  const shareUrl = invite.data?.shareUrl;
  const link = code
    ? shareUrl
      ? `${shareUrl}?type=${type}`
      : `ummawatda://invite/${code}?type=${type}`
    : '';
  return (
    <Sheet visible={!!who} onClose={onClose}>
      <Text variant="head" weight="bold">
        {choices.length
          ? relation
            ? `${LABEL[relation]} 초대하기`
            : '누구를 초대할까요?'
          : `${name} 초대하기`}
      </Text>
      <Text variant="sub" tone="text2" className="mt-1">
        {choices.length && !relation
          ? '관계를 고르면 초대 링크를 만들어요. 부모님으로 초대해야 AI 클론과 질문을 쓸 수 있어요.'
          : '링크를 받은 사람이 수락해야 연결돼요. 7일 뒤 만료돼요.'}
      </Text>
      {choices.length > 0 && (
        <View className="mt-4 flex-row gap-2">
          {choices.map((c) => (
            <Pill key={c} on={relation === c} onPress={() => setRelation(c)}>
              {LABEL[c]}
            </Pill>
          ))}
        </View>
      )}
      {!!relation && (
        <>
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
              onPress={async () => {
                if (sharing.current) return;
                sharing.current = true;
                const result = await Share.share({
                  message: `엄마왔다에서 초대했어요. 링크를 열어 수락해 주세요.\n${link}`,
                })
                  .catch(() => null)
                  .finally(() => {
                    sharing.current = false;
                  });
                if (result?.action === Share.sharedAction) onClose();
              }}>
              초대 보내기
            </Cta>
            <Cta
              tone="fill"
              onPress={() => {
                onClose();
                router.push(
                  parent
                    ? '/invite/dad'
                    : {
                        pathname: '/invite/friend',
                        params: relation === 'SIBLING' ? { type: 'sibling' } : {},
                      },
                );
              }}>
              받는 사람 화면 미리보기
            </Cta>
          </View>
        </>
      )}
    </Sheet>
  );
}
