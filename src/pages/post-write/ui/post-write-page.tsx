import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useStore } from '@/entities/demo';
import { useSharedPostActions } from '@/entities/shared-post';
import { usePeople } from '@/features/family';
import { cn } from '@/shared/lib/cn';
import { AppBar, Avatar, BottomCTA, Cta, Icon, Image, Screen, Text, TextArea } from '@/shared/ui';

/** 서버 제한: 글 500자, 사진 한 장 5MB */
const MAX_TEXT = 500;
const MAX_BYTES = 5 * 1024 * 1024;

/** 강조 외곽선 고리 (웹 ring-2 ring-offset-2). 레이아웃 크기는 그대로 둔다 */
function Ring() {
  // ds-ok: 선택 표시 고리 (웹 ring-2 ring-accent ring-offset-2)
  return <View className="absolute -inset-1 rounded-chip border-2 border-accent" />;
}

export function PostWritePage() {
  const showToast = useStore((s) => s.showToast);
  const { people } = usePeople();
  const { create } = useSharedPostActions();
  const connected = people.filter((p) => p.status === 'connected' && p.perms.feed);
  // 고르기 전에는 공유를 허용한 사람 모두에게 보낸다
  const [picked, setPicked] = useState<number[] | null>(null);
  const to = picked ?? connected.map((p) => p.memberId);
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);

  const pick = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (res.canceled) return;
    const asset = res.assets[0];
    if (asset.fileSize && asset.fileSize > MAX_BYTES) {
      showToast('5MB 이하 사진만 올릴 수 있어요');
      return;
    }
    setPhoto(asset);
  };

  const toggle = (memberId: number) =>
    setPicked(to.includes(memberId) ? to.filter((x) => x !== memberId) : [...to, memberId]);

  const submit = () =>
    create.mutate(
      {
        caption: text.trim(),
        targetMemberIds: to,
        image: photo
          ? { uri: photo.uri, name: photo.fileName, mimeType: photo.mimeType }
          : undefined,
      },
      {
        onSuccess: ({ imageFailed }) => {
          showToast(imageFailed ? '글은 공유했지만 사진은 올리지 못했어요' : '공유했어요');
          router.dismissTo('/family?tab=feed');
        },
        onError: () => showToast('공유하지 못했어요. 다시 시도해 주세요'),
      },
    );

  return (
    <>
      <Screen
        header={
          <AppBar
            title="소식 공유"
            onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          />
        }
        footer={
          <BottomCTA>
            <Cta disabled={!text.trim() || !to.length || create.isPending} onPress={submit}>
              {`${to.length}명에게 공유`}
            </Cta>
          </BottomCTA>
        }
        contentClassName="gap-3">
        {photo ? (
          <View className="h-44 w-full overflow-hidden rounded-card bg-card">
            <Image
              source={{ uri: photo.uri }}
              contentFit="cover"
              accessibilityLabel="첨부한 사진"
              className="size-full"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="사진 빼기"
              onPress={() => setPhoto(null)}
              hitSlop={8}
              className="absolute right-2 top-2 size-7 items-center justify-center rounded-chip bg-toast active:opacity-70">
              <Icon name="close" size={14} className="text-on-accent" />
            </Pressable>
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={pick}
            className="h-44 w-full items-center justify-center gap-2 rounded-card bg-card active:opacity-70">
            <Icon name="camera" size={28} className="text-text-3" />
            <Text variant="sub" tone="text3">
              사진 추가
            </Text>
            <Text variant="meta" tone="text3">
              1장 · 5MB 이하
            </Text>
          </Pressable>
        )}
        <View className="rounded-card bg-card p-3">
          <TextArea
            value={text}
            onChangeText={setText}
            numberOfLines={4}
            maxLength={MAX_TEXT}
            placeholder="오늘 뭐 했어?"
            accessibilityLabel="소식"
          />
        </View>
        <View className="rounded-card bg-card p-5">
          <Text variant="meta" tone="text3">
            누구에게 보여줄까요?
          </Text>
          {connected.length === 0 ? (
            <Text variant="sub" tone="text2" className="mt-3">
              소식을 볼 수 있는 연결된 사람이 아직 없어요
            </Text>
          ) : (
            <View className="mt-3 flex-row flex-wrap gap-4">
              {connected.map((p) => {
                const on = to.includes(p.memberId);
                return (
                  <Pressable
                    key={p.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    onPress={() => toggle(p.memberId)}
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
          )}
          <View className="mt-4 flex-row items-center gap-1.5">
            <Icon name="lock" size={14} className="text-text-3" />
            <Text variant="meta" tone="text3" className="shrink">
              고른 사람만 봐요. 나중에 바꾸거나 지울 수 있어요.
            </Text>
          </View>
        </View>
      </Screen>
    </>
  );
}
