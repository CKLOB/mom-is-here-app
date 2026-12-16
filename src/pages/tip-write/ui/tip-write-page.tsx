import { router } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { useStore } from '@/entities/demo';
import { useCreateTip } from '@/entities/tip';
import { packTipSource } from '@/features/knowledge';
import { useTheme } from '@/shared/lib/theme';
import { AppBar, BottomCTA, Chips, Cta, Screen, Text, TextArea } from '@/shared/ui';

const CATEGORIES = ['요리', '세탁', '청소', '주거', '장보기'].map((c) => [c, c] as const);
const SOURCES = [
  ['direct', '직접 해봄'],
  ['family', '가족에게 배움'],
  ['article', '책 · 기사'],
] as const;

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function TipWritePage() {
  const showToast = useStore((s) => s.showToast);
  const addMyTip = useStore((s) => s.addMyTip);
  const create = useCreateTip();
  const { type, font, colors } = useTheme();
  const [cat, setCat] = useState('요리');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [src, setSrc] = useState<(typeof SOURCES)[number][0]>('direct');

  return (
    <>
      <Screen
        header={<AppBar title="생활 팁 공유" onBack={back} />}
        footer={
          <BottomCTA>
            <Cta
              disabled={!title.trim() || !body.trim() || create.isPending}
              onPress={() =>
                create.mutate(
                  {
                    title: title.trim(),
                    body: body.trim(),
                    source: packTipSource(cat, SOURCES.find((s) => s[0] === src)?.[1] ?? ''),
                  },
                  {
                    onSuccess: () => {
                      // 서버에는 '내가 쓴 팁' 목록이 없어 기기에도 기록해 둔다
                      addMyTip({ title: title.trim(), body: body.trim(), category: cat });
                      showToast('검토를 요청했어요');
                      router.replace({
                        pathname: '/knowhow',
                        params: { tab: 'tips', mine: '1' },
                      });
                    },
                    onError: () => showToast('팁을 보내지 못했어요. 다시 시도해 주세요'),
                  },
                )
              }>
              검토 요청하기
            </Cta>
          </BottomCTA>
        }>
        <View className="gap-3">
          <View className="rounded-card bg-card pb-1">
            <Text variant="meta" tone="text3" className="px-5 pt-5">
              분류
            </Text>
            <Chips items={CATEGORIES} value={cat} onChange={setCat} />
          </View>
          <View className="rounded-card bg-card p-2">
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder="제목"
              placeholderTextColor={colors.textOff}
              accessibilityLabel="제목"
              className="h-12 w-full px-3 py-0 text-text-1"
              style={[
                { fontSize: type.body.fontSize, letterSpacing: type.body.letterSpacing },
                font('medium'),
              ]}
            />
            <TextArea
              value={body}
              onChangeText={setBody}
              placeholder="어떻게 하는지, 왜 효과가 있는지 적어주세요"
              accessibilityLabel="내용"
              className="min-h-[160px]"
            />
          </View>
          <View className="rounded-card bg-card pb-1">
            <Text variant="meta" tone="text3" className="px-5 pt-5">
              출처
            </Text>
            <Chips items={SOURCES} value={src} onChange={setSrc} />
          </View>
          <Text variant="meta" tone="text3" className="px-1">
            운영자가 확인하기 전까지 ‘확인 전 팁’으로 보여요. 위험한 방법(세제 섞기 등)은 올라가지
            않아요.
          </Text>
        </View>
      </Screen>
    </>
  );
}
