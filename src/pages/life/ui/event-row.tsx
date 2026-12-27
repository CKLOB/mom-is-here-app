import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { useCompleteEvent, useDeleteEvent, type ScheduleEvent } from '@/entities/calendar';
import { useStore } from '@/entities/demo';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import { useTheme } from '@/shared/lib/theme';
import { Check, Icon, Tag, Text } from '@/shared/ui';

import { messages } from './messages';

const pad = (n: number) => String(n).padStart(2, '0');
const midnight = (d: Date) => d.getHours() === 0 && d.getMinutes() === 0;
const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();

export function useConfirmDeleteEvent() {
  const t = useT(messages);
  const del = useDeleteEvent();
  const showToast = useStore((s) => s.showToast);
  return (e: ScheduleEvent) =>
    Alert.alert(t.deleteEventTitle(e.title), t.deleteEventBody, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.delete,
        style: 'destructive',
        onPress: () =>
          del.mutate(e.id, {
            onSuccess: () => showToast(t.eventDeleted),
            onError: () => showToast(t.deleteFailed),
          }),
      },
    ]);
}

const editEvent = (e: ScheduleEvent) =>
  router.push({
    pathname: '/event/new',
    params: {
      id: String(e.id),
      title: e.title,
      startAt: e.startAt,
      endAt: e.endAt,
      allDay: e.allDay ? '1' : '',
      location: e.location ?? '',
    },
  });

const TIME_WIDTH_EM = 3;

export function TimeCell({
  children,
  dim,
  muted,
}: {
  children: ReactNode;
  dim?: boolean;
  muted?: boolean;
}) {
  const { type } = useTheme();
  return (
    <Text
      weight={muted ? 'medium' : 'semibold'}
      tone={muted ? 'text3' : 'text1'}
      numberOfLines={1}
      className={cn('shrink-0 tabular-nums', dim && 'opacity-40')}
      style={{ minWidth: type.body.fontSize * TIME_WIDTH_EM }}>
      {children}
    </Text>
  );
}

export function EventRow({
  e,
  divider,
  onDelete,
}: {
  e: ScheduleEvent;
  divider?: boolean;
  onDelete?: () => void;
}) {
  const t = useT(messages);
  const start = new Date(e.startAt);
  const end = new Date(e.endAt);
  const allDay = !!e.allDay || (end > start && midnight(start) && midnight(end));
  const last = midnight(end) && end > start ? new Date(end.getTime() - 1) : end;
  const day = (d: Date) => t.dayTitle(d.getMonth() + 1, d.getDate());
  const phone = !!e.externalId;
  const done = !!e.completedAt;
  const complete = useCompleteEvent();
  const showToast = useStore((s) => s.showToast);
  return (
    <View
      className={cn(
        'flex-row gap-3.5 px-5 py-4',
        // ds-ok: 리스트 행 구분선
        divider && 'border-t border-divider',
      )}>
      <Check
        on={done}
        label={t.taskDone(e.title)}
        onPress={() => {
          if (!complete.isPending)
            complete.mutate({ id: e.id, done: !done }, { onError: () => showToast(t.saveFailed) });
        }}
      />
      <TimeCell dim={done}>
        {allDay ? t.allDay : `${pad(start.getHours())}:${pad(start.getMinutes())}`}
      </TimeCell>
      <View className={cn('min-w-0 flex-1 gap-1', done && 'opacity-40')}>
        <Text weight="medium" className={cn(done && 'line-through')}>
          {e.title}
        </Text>
        {!sameDay(start, last) && (
          <Text variant="sub" tone="text2">
            {t.range(day(start), day(last))}
          </Text>
        )}
        {!!e.location?.trim() && (
          <Text variant="sub" tone="text2">
            {e.location}
          </Text>
        )}
        {phone && <Tag>{t.fromPhone}</Tag>}
      </View>
      {!phone && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.editEventLabel(e.title)}
          hitSlop={8}
          onPress={() => editEvent(e)}
          className="-mt-1 size-8 shrink-0 items-center justify-center rounded-inset active:bg-inset">
          <Icon name="pencil" size={18} className="text-text-off" />
        </Pressable>
      )}
      {onDelete && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.deleteEventLabel(e.title)}
          hitSlop={8}
          onPress={onDelete}
          className="-mt-1 size-8 shrink-0 items-center justify-center rounded-inset active:bg-inset">
          <Icon name="trash" size={18} className="text-text-off" />
        </Pressable>
      )}
    </View>
  );
}

export function useLast<T>(v: T | null): T | null {
  const [last, setLast] = useState<T | null>(v);
  if (v !== null && v !== last) setLast(v);
  return v ?? last;
}
