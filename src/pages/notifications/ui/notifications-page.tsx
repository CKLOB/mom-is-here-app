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
import { useT } from '@/shared/lib/i18n';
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

import { messages } from './messages';

const KIND_ICON: Record<NotificationItem['kind'], IconName> = {
  CARE: 'sparkleFill',
  ROUTINE: 'clock',
  FAMILY: 'personsFill',
  AI: 'bubbleFill',
};

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function NotificationsPage() {
  const t = useT(messages);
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
            title={t.title}
            onBack={goBack}
            right={
              <Pressable
                accessibilityRole="button"
                onPress={() => router.push('/my/nag')}
                className="h-10 justify-center px-2 active:opacity-60">
                <Text variant="sub" weight="semibold" tone="text2">
                  {t.settings}
                </Text>
              </Pressable>
            }
          />
          <View className="flex-row items-center justify-between pr-4">
            <View className="min-w-0 shrink">
              <Chips
                items={[
                  ['all', t.all],
                  ['unread', t.unread(unreadCount)],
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
                {t.readAll}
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
                    {t.groups[g]}
                  </Text>
                  <ListCard>
                    {items.map((n, i) => {
                      const isRead = !!n.readAt;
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
                          <IconDot name={KIND_ICON[n.kind]} dim={isRead} />
                          <View className="min-w-0 flex-1">
                            <Text variant="meta" tone="text3">
                              {t.kinds[n.kind]} · {timeLabel(n.createdAt)}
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
                              accessibilityLabel={t.unreadLabel}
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
              {query.isFetchingNextPage ? t.loading : t.more}
            </Text>
          </Pressable>
        )}
        <Text variant="meta" tone="text3" className="pt-6 text-center">
          {t.autoDelete}
        </Text>
      </StateGate>
    </Screen>
  );
}

function NoNotis({ filtered }: { filtered?: boolean }) {
  const t = useT(messages);
  return (
    <EmptyState
      art="envelope"
      title={filtered ? t.emptyUnread : t.empty}
      sub={filtered ? t.emptyUnreadSub : t.emptySub}>
      {!filtered && (
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/my/nag')}
          className="self-center active:opacity-60">
          <Text variant="sub" weight="semibold" tone="text2" className="underline">
            {t.pick}
          </Text>
        </Pressable>
      )}
    </EmptyState>
  );
}
