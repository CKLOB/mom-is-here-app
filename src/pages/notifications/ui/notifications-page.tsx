import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { notis, StateGate, useStore, type Noti } from '@/entities/demo';
import { cn } from '@/shared/lib/cn';
import {
  AppBar,
  Chips,
  EmptyState,
  IconDot,
  ListCard,
  Screen,
  Text,
  type IconName,
} from '@/shared/ui';

const KIND: Record<Noti['kind'], { icon: IconName; label: string }> = {
  care: { icon: 'sparkleFill', label: '생활' },
  routine: { icon: 'clock', label: '루틴' },
  family: { icon: 'personsFill', label: '가족' },
  ai: { icon: 'bubbleFill', label: '엄빠 AI' },
};
const GROUPS: Noti['group'][] = ['오늘', '어제', '이번 주'];

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function NotificationsPage() {
  const readNotis = useStore((s) => s.readNotis);
  const readNoti = useStore((s) => s.readNoti);
  const readAllNotis = useStore((s) => s.readAllNotis);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const unread = notis.filter((n) => !readNotis.includes(n.id));
  const list = filter === 'all' ? notis : unread;

  return (
    <Screen
      header={
        <>
          <AppBar
            title="알림"
            onBack={goBack}
            right={
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/my/nag')}
                className="h-10 justify-center px-2 active:opacity-60">
                <Text variant="sub" weight="semibold" tone="text2">
                  설정
                </Text>
              </Pressable>
            }
          />
          <View className="flex-row items-center justify-between pr-4">
            <View className="min-w-0 shrink">
              <Chips
                items={[
                  ['all', '전체'],
                  ['unread', `안 읽음 ${unread.length}`],
                ]}
                value={filter}
                onChange={setFilter}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !unread.length }}
              disabled={!unread.length}
              onPress={() => readAllNotis(notis.map((n) => n.id))}
              className="shrink-0 active:opacity-60">
              <Text variant="sub" weight="semibold" tone={unread.length ? 'text2' : 'textOff'}>
                모두 읽음
              </Text>
            </Pressable>
          </View>
        </>
      }>
      <StateGate skeleton="list" className="" empty={<NoNotis />}>
        {list.length === 0 ? (
          <NoNotis filtered={filter === 'unread'} />
        ) : (
          GROUPS.filter((g) => list.some((n) => n.group === g)).map((g, gi) => {
            const items = list.filter((n) => n.group === g);
            return (
              <View key={g}>
                <Text
                  variant="head"
                  accessibilityRole="header"
                  className={cn('px-1 pb-3', gi === 0 ? 'pt-1' : 'pt-8')}>
                  {g}
                </Text>
                <ListCard>
                  {items.map((n, i) => {
                    const isRead = readNotis.includes(n.id);
                    const k = KIND[n.kind];
                    return (
                      <Pressable
                        key={n.id}
                        accessibilityRole="button"
                        onPress={() => {
                          readNoti(n.id);
                          router.push(n.to as Href);
                        }}
                        className={cn(
                          'flex-row items-start gap-3.5 px-5 py-4 active:bg-inset',
                          // ds-ok: 리스트 행 구분선
                          i > 0 && 'border-t border-divider',
                        )}>
                        <IconDot name={k.icon} dim={isRead} />
                        <View className="min-w-0 flex-1">
                          <Text variant="meta" tone="text3">
                            {k.label} · {n.time}
                          </Text>
                          <Text
                            weight="medium"
                            tone={isRead ? 'text2' : 'text1'}
                            className="mt-0.5">
                            {n.title}
                          </Text>
                          <Text variant="sub" tone="text3" numberOfLines={1} className="mt-0.5">
                            {n.body}
                          </Text>
                        </View>
                        {!isRead && (
                          <View
                            accessibilityLabel="안 읽음"
                            className="mt-1.5 size-2 shrink-0 rounded-chip bg-accent"
                          />
                        )}
                      </Pressable>
                    );
                  })}
                </ListCard>
              </View>
            );
          })
        )}
        <Text variant="meta" tone="text3" className="pt-6 text-center">
          30일이 지난 알림은 자동으로 지워져요
        </Text>
      </StateGate>
    </Screen>
  );
}

function NoNotis({ filtered }: { filtered?: boolean }) {
  return (
    <EmptyState
      art="envelope"
      title={filtered ? '안 읽은 알림이 없어요' : '아직 받은 알림이 없어요'}
      sub={
        filtered
          ? '새 소식이 오면 여기에 먼저 보여요'
          : '할 일, 가족 답장, 날씨 소식이 오면 여기에 모여요'
      }>
      {!filtered && (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/my/nag')}
          className="self-center active:opacity-60">
          <Text variant="sub" weight="semibold" tone="text2" className="underline">
            알림 받을 항목 고르기
          </Text>
        </Pressable>
      )}
    </EmptyState>
  );
}
