import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, TextInput, View } from 'react-native';

import { user, useStore } from '@/entities/demo';
import { cn } from '@/shared/lib/cn';
import { useTheme } from '@/shared/lib/theme';
import {
  AppBar,
  BottomCTA,
  Cta,
  Icon,
  ListCard,
  Screen,
  SectionTitle,
  StepCard,
  Text,
  Toggle,
} from '@/shared/ui';

const PROFILE = {
  advice: [
    '자전거 체인은 체인 오일만, 바르고 겉은 닦아내',
    '월급 들어오면 생활비 통장부터 나눠',
    '고장 나면 전원 껐다 켜보고 사진 찍어 보내',
    '겨울엔 보일러 외출 모드로 두고 나가',
  ],
  tone: '짧고 단호하게 · "~해" 반말 · 마지막에 꼭 "모르면 전화해"',
  knowledge: ['자전거 관리', '보일러 · 수도 동파', '공구 쓰는 법', '돈 관리'],
};

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** AI가 인터뷰로 정리한 프로필을 부모가 직접 검토·승인 */
export function ParentReviewPage() {
  const showToast = useStore((s) => s.showToast);
  const { type, font, colors } = useTheme();
  const [items, setItems] = useState(
    PROFILE.advice.map((t, i) => ({ id: 'a' + i, text: t, on: true })),
  );
  const [editing, setEditing] = useState<string | null>(null);
  const [tone, setTone] = useState(true);
  const [know, setKnow] = useState(PROFILE.knowledge);

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        header={<AppBar title="AI 프로필 검토" onBack={goBack} />}
        footer={
          <BottomCTA>
            <Cta
              onPress={() => {
                showToast('승인했어요. 이제 엄빠 AI가 이 내용으로 답해요');
                router.replace('/parent');
              }}>
              이대로 승인하기
            </Cta>
          </BottomCTA>
        }>
        <StepCard
          art="list"
          title="인터뷰로 이렇게 정리했어요"
          sub={`켜 둔 것만 ${user.name}이의 엄빠 AI가 써요. 승인하기 전에는 아무것도 쓰이지 않아요.`}
        />

        <SectionTitle
          action={
            <Text variant="sub" tone="text3">
              {items.filter((i) => i.on).length}/{items.length} 사용
            </Text>
          }>
          자주 하는 조언
        </SectionTitle>
        <ListCard>
          {items.map((it, i) => (
            <View
              key={it.id}
              className={cn(
                'flex-row items-center gap-3 py-3 pl-5 pr-3',
                // ds-ok: 리스트 행 구분선
                i > 0 && 'border-t border-divider',
              )}>
              {editing === it.id ? (
                <TextInput
                  autoFocus
                  value={it.text}
                  onChangeText={(v) =>
                    setItems(items.map((x) => (x.id === it.id ? { ...x, text: v } : x)))
                  }
                  onBlur={() => setEditing(null)}
                  onSubmitEditing={() => setEditing(null)}
                  returnKeyType="done"
                  placeholderTextColor={colors.textOff}
                  // ds-ok: 편집 중 입력칸 포커스 외곽선 (Field와 같음)
                  className="h-10 min-w-0 flex-1 rounded-inset border-[1.5px] border-text-1 bg-inset px-3 py-0 text-text-1"
                  style={[
                    { fontSize: type.body.fontSize, letterSpacing: type.body.letterSpacing },
                    font('medium'),
                  ]}
                />
              ) : (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => setEditing(it.id)}
                  className="min-w-0 flex-1 py-1">
                  <Text tone={it.on ? 'text1' : 'textOff'} className={cn(!it.on && 'line-through')}>
                    {it.text}
                  </Text>
                </Pressable>
              )}
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="지우기"
                onPress={() => setItems(items.filter((x) => x.id !== it.id))}
                className="size-9 items-center justify-center active:opacity-60">
                <Icon name="trash" size={18} className="text-text-3" />
              </Pressable>
              <Toggle
                label={`${it.text} 사용`}
                on={it.on}
                onChange={() =>
                  setItems(items.map((x) => (x.id === it.id ? { ...x, on: !x.on } : x)))
                }
              />
            </View>
          ))}
        </ListCard>
        <Text variant="meta" tone="text3" className="mt-2 px-1">
          문장을 누르면 고칠 수 있어요
        </Text>

        <SectionTitle>말투</SectionTitle>
        <View className="flex-row items-center gap-3 rounded-card bg-card px-5 py-4">
          <Text tone={tone ? 'text1' : 'textOff'} className={cn('flex-1', !tone && 'line-through')}>
            {PROFILE.tone}
          </Text>
          <Toggle label="말투 사용" on={tone} onChange={() => setTone(!tone)} />
        </View>

        <SectionTitle>답할 수 있는 분야</SectionTitle>
        <View className="flex-row flex-wrap gap-2 rounded-card bg-card px-5 py-4">
          {know.map((k) => (
            <Pressable
              key={k}
              accessibilityRole="button"
              accessibilityLabel={`${k} 빼기`}
              onPress={() => setKnow(know.filter((x) => x !== k))}
              className="h-9 flex-row items-center gap-1 rounded-chip bg-fill px-3.5 active:opacity-60">
              <Text variant="sub" weight="medium">
                {k}
              </Text>
              <Icon name="close" size={14} className="text-text-3" />
            </Pressable>
          ))}
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
