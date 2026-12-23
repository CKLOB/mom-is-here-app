import * as ImagePicker from 'expo-image-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useStore } from '@/entities/demo';
import { useSharedPostActions } from '@/entities/shared-post';
import { usePeople } from '@/features/family';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import { AppBar, Avatar, BottomCTA, Cta, Icon, Image, Screen, Text, TextArea } from '@/shared/ui';

import { messages } from './messages';

const MAX_TEXT = 500;
const MAX_BYTES = 5 * 1024 * 1024;

function Ring() {
  // ds-ok: 선택 표시 고리 (웹 ring-2 ring-accent ring-offset-2)
  return <View className="absolute -inset-1 rounded-chip border-2 border-accent" />;
}

export function PostWritePage() {
  const t = useT(messages);
  const showToast = useStore((s) => s.showToast);
  const { people } = usePeople();
  const { create, attachImage } = useSharedPostActions();
  const connected = people.filter((p) => p.status === 'connected' && p.perms.feed);
  const [picked, setPicked] = useState<number[] | null>(null);
  const to = picked ?? connected.map((p) => p.memberId);
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [failedPostId, setFailedPostId] = useState<number | null>(null);
  const image = photo
    ? { uri: photo.uri, name: photo.fileName, mimeType: photo.mimeType }
    : undefined;
  const toFeed = () => router.dismissTo('/family?tab=feed');

  const pick = async () => {
    const res = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.8 });
    if (res.canceled) return;
    const asset = res.assets[0];
    if (asset.fileSize && asset.fileSize > MAX_BYTES) {
      showToast(t.tooBig);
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
        image,
      },
      {
        onSuccess: ({ post, imageFailed }) => {
          if (imageFailed) return setFailedPostId(post.id);
          showToast(t.shared);
          toFeed();
        },
        onError: () => showToast(t.shareFailed),
      },
    );

  if (failedPostId !== null && photo && image)
    return (
      <Screen
        header={<AppBar title={t.title} onBack={toFeed} />}
        footer={
          <BottomCTA>
            <View className="gap-2">
              <Cta
                disabled={attachImage.isPending}
                onPress={() =>
                  attachImage.mutate(
                    { id: failedPostId, image },
                    {
                      onSuccess: () => {
                        showToast(t.shared);
                        toFeed();
                      },
                      onError: () => showToast(t.retryFailed),
                    },
                  )
                }>
                {attachImage.isPending ? t.retrying : t.retryPhoto}
              </Cta>
              <Cta tone="fill" disabled={attachImage.isPending} onPress={toFeed}>
                {t.finishWithoutPhoto}
              </Cta>
            </View>
          </BottomCTA>
        }>
        <View className="rounded-card bg-card p-5">
          <Text variant="head">{t.photoFailed}</Text>
          <Text variant="sub" tone="text2" className="mt-1.5">
            {t.photoFailedSub}
          </Text>
          <View className="mt-4 h-44 overflow-hidden rounded-inset bg-inset">
            <Image
              source={{ uri: photo.uri }}
              contentFit="cover"
              accessibilityLabel={t.attached}
              className="size-full"
            />
          </View>
          <Cta
            tone="fill"
            icon="image"
            className="mt-3"
            disabled={attachImage.isPending}
            onPress={pick}>
            {t.pickAnother}
          </Cta>
        </View>
      </Screen>
    );

  return (
    <>
      <Screen
        header={
          <AppBar
            title={t.title}
            onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
          />
        }
        footer={
          <BottomCTA>
            <Cta disabled={!text.trim() || !to.length || create.isPending} onPress={submit}>
              {t.shareTo(to.length)}
            </Cta>
          </BottomCTA>
        }
        contentClassName="gap-3">
        {photo ? (
          <View className="h-44 w-full overflow-hidden rounded-card bg-card">
            <Image
              source={{ uri: photo.uri }}
              contentFit="cover"
              accessibilityLabel={t.attached}
              className="size-full"
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t.removePhoto}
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
              {t.addPhoto}
            </Text>
            <Text variant="meta" tone="text3">
              {t.photoLimit}
            </Text>
          </Pressable>
        )}
        <View className="rounded-card bg-card p-3">
          <TextArea
            value={text}
            onChangeText={setText}
            numberOfLines={4}
            maxLength={MAX_TEXT}
            placeholder={t.placeholder}
            accessibilityLabel={t.post}
          />
        </View>
        <View className="rounded-card bg-card p-5">
          <Text variant="meta" tone="text3">
            {t.who}
          </Text>
          {connected.length === 0 ? (
            <Text variant="sub" tone="text2" className="mt-3">
              {t.nobody}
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
              {t.privacy}
            </Text>
          </View>
        </View>
      </Screen>
    </>
  );
}
