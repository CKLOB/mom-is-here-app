import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useStore } from '@/entities/demo';
import { Cta, Note, Sheet, Text } from '@/shared/ui';

type Props = {
  /** 초대할 사람. null이면 닫혀 있다 */
  who: string | null;
  onClose: () => void;
};

/** 초대 보내기: 링크 복사 / 문자 · 받는 사람 화면 미리보기 */
export function InviteSheet({ who, onClose }: Props) {
  const showToast = useStore((s) => s.showToast);
  // 닫히는 동안에도 이름이 남아 있게 마지막으로 연 사람을 들고 있는다
  const [shown, setShown] = useState(who);
  if (who && who !== shown) setShown(who);
  const name = who ?? shown;
  const parent = name === '부모님' || name === '엄마' || name === '아빠';
  const link = `ummawatda.app/i/${parent ? 'dad' : 'friend'}-8KQ2`;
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
          {link}
        </Text>
        <Pressable
          accessibilityRole="button"
          onPress={() => {
            Clipboard.setStringAsync('https://' + link).catch(() => {});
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
          onPress={() => {
            showToast('문자 앱을 열어요');
            onClose();
          }}>
          문자로 보내기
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
