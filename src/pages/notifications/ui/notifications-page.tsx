import { router, type Href } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';

import { StateGate } from '@/entities/demo';
import {
  groupOf,
  NOTIFICATION_GROUPS,
  resolveDeepLink,
  timeLabel,
  useNotificationActions,
  useNotifications,
  useUnreadCount,
  type NotificationItem,
} from '@/entities/notification';
import { fetchReceivedQuestions } from '@/entities/parent-question';
import { useReceivedLetters } from '@/features/family';
import { cn } from '@/shared/lib/cn';
import {
  AppBar,
  Chips,
  EmptyState,
  ErrorState,
  IconDot,
  ListCard,
  Skeleton,
  Screen,
  Text,
  type IconName,
} from '@/shared/ui';

const KIND: Record<NotificationItem['kind'], { icon: IconName; label: string }> = {
  CARE: { icon: 'sparkleFill', label: '생활' },
  ROUTINE: { icon: 'clock', label: '루틴' },
  FAMILY: { icon: 'personsFill', label: '가족' },
  AI: { icon: 'bubbleFill', label: '엄빠 AI' },
};

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function NotificationsPage() {
  const { read, readAll } = useNotificationActions();
  const query = useNotifications();
  const unreadCount = useUnreadCount().data ?? 0;
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const notis = (query.data?.pages ?? []).flatMap((p) => p.items);
  const list = filter === 'all' ? notis : notis.filter((n) => !n.readAt);
  const { letters: received } = useReceivedLetters();
  const receivedIds = useMemo(() => new Set(received.map((q) => q.id)), [received]);
  const open = async (id: number, readAt: unknown, link: NotificationItem['deepLink']) => {
    if (!readAt) read.mutate(id);
    const qid = link?.match(/^\/family\/questions\/([^/?#]+)/)?.[1];
    const ids =
      qid && !receivedIds.has(qid)
        ? await fetchReceivedQuestions()
            .then((qs) => new Set(qs.map((q) => String(q.id))))
            .catch(() => receivedIds)
        : receivedIds;
    router.push(resolveDeepLink(link, ids) as Href);
  };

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
                  ['unread', `안 읽음 ${unreadCount}`],
                ]}
                value={filter}
                onChange={setFilter}
              />
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: !unreadCount }}
              disabled={!unreadCount}
              onPress={() => readAll.mutate()}
              className="shrink-0 active:opacity-60">
              <Text variant="sub" weight="semibold" tone={unreadCount ? 'text2' : 'textOff'}>
                모두 읽음
              </Text>
            </Pressable>
          </View>
        </>
      }>
      <StateGate skeleton="list" className="" empty={<NoNotis />}>
        {query.isPending ? (
          <View className="pt-4">
            <Skeleton variant="list" />
          </View>
        ) : query.isError ? (
          <View className="pt-4">
            <ErrorState onRetry={() => query.refetch()} />
          </View>
        ) : list.length === 0 ? (
          <NoNotis filtered={filter === 'unread'} />
        ) : (
          NOTIFICATION_GROUPS.filter((g) => list.some((n) => groupOf(n.createdAt) === g)).map(
            (g, gi) => {
              const items = list.filter((n) => groupOf(n.createdAt) === g);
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
                      const isRead = !!n.readAt;
                      const k = KIND[n.kind];
                      return (
                        <Pressable
                          key={n.id}
                          accessibilityRole="button"
                          onPress={() => void open(n.id, n.readAt, n.deepLink)}
                          className={cn(
                            'flex-row items-start gap-3.5 px-5 py-4 active:bg-inset',
                            // ds-ok: 리스트 행 구분선
                            i > 0 && 'border-t border-divider',
                          )}>
                          <IconDot name={k.icon} dim={isRead} />
                          <View className="min-w-0 flex-1">
                            <Text variant="meta" tone="text3">
                              {k.label} · {timeLabel(n.createdAt)}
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
            },
          )
        )}
        {query.hasNextPage && (
          <Pressable
            accessibilityRole="button"
            onPress={() => query.fetchNextPage()}
            disabled={query.isFetchingNextPage}
            className="mt-4 h-11 items-center justify-center rounded-cta bg-fill active:opacity-70">
            <Text variant="sub" weight="semibold" tone="text2">
              {query.isFetchingNextPage ? '불러오는 중…' : '더 보기'}
            </Text>
          </Pressable>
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
