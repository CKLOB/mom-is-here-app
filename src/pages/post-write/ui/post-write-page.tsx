import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';

import { useStore } from '@/entities/demo';
import { cn } from '@/shared/lib/cn';
import { AppBar, Avatar, BottomCTA, Cta, Icon, Image, Screen, Text, TextArea } from '@/shared/ui';

const MAX = 4;

/** 강조 외곽선 고리 (웹 ring-2 ring-offset-2). 레이아웃 크기는 그대로 둔다 */
function Ring() {
  // ds-ok: 선택 표시 고리 (웹 ring-2 ring-accent ring-offset-2)
  return <View className="absolute -inset-1 rounded-chip border-2 border-accent" />;
}

export function PostWritePage() {
  const addPost = useStore((s) => s.addPost);
  const showToast = useStore((s) => s.showToast);
  const people = useStore((s) => s.people);
  const connected = people.filter((p) => p.status === 'connected' && p.perms.feed);
  const [to, setTo] = useState<string[]>(['엄마', '아빠']);
  const [text, setText] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);

  const pick = async () => {
    const left = MAX - photos.length;
    if (left <= 0) return;
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: left,
    });
    if (res.canceled) return;
    const picked = res.assets.map((a) => a.uri);
    if (photos.length + picked.length > MAX) showToast('사진은 4장까지 올릴 수 있어요');
    setPhotos((cur) => [...cur, ...picked.filter((u) => !cur.includes(u))].slice(0, MAX));
  };

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        header={
          <AppBar
            title="소식 공유"
            onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          />
        }
        footer={
          <BottomCTA>
            <Cta
              disabled={!text.trim() || !to.length}
              onPress={() => {
                addPost(text, to.join(', '));
                showToast('공유했어요');
                router.dismissTo('/family?tab=feed');
              }}>
              {`${to.length}명에게 공유`}
            </Cta>
          </BottomCTA>
        }
        contentClassName="gap-3">
        {photos.length === 0 ? (
          <Pressable
            accessibilityRole="button"
            onPress={pick}
            className="h-44 w-full items-center justify-center gap-2 rounded-card bg-card active:opacity-70">
            <Icon name="camera" size={28} className="text-text-3" />
            <Text variant="sub" tone="text3">
              사진 추가
            </Text>
            <Text variant="meta" tone="text3">
              최대 4장
            </Text>
          </Pressable>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="grow-0 rounded-card bg-card"
            contentContainerClassName="gap-2 p-3">
            {photos.map((src, i) => (
              <View key={src} className="size-28 shrink-0 overflow-hidden rounded-inset">
                <Image
                  source={{ uri: src }}
                  contentFit="cover"
                  accessibilityLabel={`첨부한 사진 ${i + 1}`}
                  className="size-full"
                />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`사진 ${i + 1} 빼기`}
                  onPress={() => setPhotos(photos.filter((x) => x !== src))}
                  className="absolute right-1 top-1 size-7 items-center justify-center rounded-chip bg-toast active:opacity-70">
                  <Icon name="close" size={14} className="text-on-accent" />
                </Pressable>
              </View>
            ))}
            {photos.length < MAX && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="사진 더 추가"
                onPress={pick}
                className="size-28 shrink-0 items-center justify-center rounded-inset bg-inset active:opacity-70">
                <Icon name="plus" size={24} className="text-text-3" />
              </Pressable>
            )}
          </ScrollView>
        )}
        <View className="rounded-card bg-card p-3">
          <TextArea
            value={text}
            onChangeText={setText}
            numberOfLines={4}
            placeholder="오늘 뭐 했어?"
            accessibilityLabel="소식"
          />
        </View>
        <View className="rounded-card bg-card p-5">
          <Text variant="meta" tone="text3">
            누구에게 보여줄까요?
          </Text>
          <View className="mt-3 flex-row gap-4">
            {connected.map((p) => {
              const on = to.includes(p.name);
              return (
                <Pressable
                  key={p.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() => setTo(on ? to.filter((x) => x !== p.name) : [...to, p.name])}
                  className={cn('items-center gap-1.5', !on && 'opacity-35')}>
                  <View>
                    <Avatar name={p.name} size={44} />
                    {on && <Ring />}
                  </View>
                  <Text variant="meta" weight="medium">
                    {p.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
          <View className="mt-4 flex-row items-center gap-1.5">
            <Icon name="lock" size={14} className="text-text-3" />
            <Text variant="meta" tone="text3" className="shrink">
              고른 사람만 봐요. 나중에 바꾸거나 지울 수 있어요.
            </Text>
          </View>
        </View>
      </Screen>
    </KeyboardAvoidingView>
  );
}
