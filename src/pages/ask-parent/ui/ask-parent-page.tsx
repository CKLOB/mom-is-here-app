import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';

import { useStore } from '@/entities/demo';
import { cn } from '@/shared/lib/cn';
import {
  AppBar,
  Avatar,
  BottomCTA,
  Cta,
  Illust,
  Screen,
  Text,
  TextArea,
  Toggle,
} from '@/shared/ui';

const PARENTS = ['엄마', '아빠'] as const;

export function AskParentPage() {
  const askParent = useStore((s) => s.askParent);
  const showToast = useStore((s) => s.showToast);
  const [to, setTo] = useState<(typeof PARENTS)[number]>('엄마');
  const [text, setText] = useState('무생채 할 때 무에서 물 너무 많이 나오는데 어떻게 해?');
  const [save, setSave] = useState(true);
  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        header={
          <AppBar
            title="질문 보내기"
            onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          />
        }
        footer={
          <BottomCTA>
            <Cta
              disabled={!text.trim()}
              onPress={() => {
                askParent(to, text);
                showToast(`${to}에게 질문을 보냈어요`);
                router.dismissTo('/family');
              }}>
              {`${to}에게 보내기`}
            </Cta>
          </BottomCTA>
        }>
        <View className="rounded-card bg-card px-5 pb-5 pt-4">
          <View className="items-center">
            <Illust name="envelope" size={92} glow />
          </View>
          <Text variant="meta" tone="text3" className="mt-2">
            To.
          </Text>
          <View className="mt-2 flex-row gap-2">
            {PARENTS.map((p) => {
              const on = to === p;
              return (
                <Pressable
                  key={p}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() => setTo(p)}
                  className={cn(
                    'h-12 flex-1 flex-row items-center justify-center gap-2 rounded-inset active:opacity-70',
                    on ? 'bg-toast' : 'bg-fill',
                  )}>
                  <Avatar name={p} size={24} />
                  <Text weight="medium" tone={on ? 'onAccent' : 'text2'}>
                    {p}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <TextArea
            value={text}
            onChangeText={setText}
            numberOfLines={4}
            accessibilityLabel="질문"
            className="mt-3"
          />
        </View>
        <View className="mt-3 flex-row items-center gap-3 rounded-card bg-card px-5 py-4">
          <View className="flex-1">
            <Text weight="medium">답장을 가족 노하우로 저장 요청</Text>
            <Text variant="sub" tone="text2" className="mt-0.5">
              {to}가 동의하면 엄빠 AI가 다음부터 참고해요
            </Text>
          </View>
          <Toggle label="저장 요청" on={save} onChange={() => setSave(!save)} />
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
