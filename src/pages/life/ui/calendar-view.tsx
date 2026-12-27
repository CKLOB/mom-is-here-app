import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { dayKey, schedulesOn, useSchedules, type ScheduleRepeat } from '@/entities/calendar';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import {
  ErrorState,
  Icon,
  ListCard,
  MiniBtn,
  SectionTitle,
  Skeleton,
  Tag,
  Text,
} from '@/shared/ui';

import { EventRow, useConfirmDeleteEvent } from './event-row';
import { messages } from './messages';
import { useConnectCalendar } from './use-connect-calendar';

const dateKey = (y: number, m: number, d: number) => dayKey(new Date(y, m - 1, d));

export function CalendarView({ onChore }: { onChore: (routineId: number) => void }) {
  const t = useT(messages);
  const now = new Date();
  const [ym, setYm] = useState({ year: now.getFullYear(), month: now.getMonth() + 1 });
  const [sel, setSel] = useState(now.getDate());
  const confirmDelete = useConfirmDeleteEvent();
  const calendar = useConnectCalendar();

  const todayKey = dateKey(now.getFullYear(), now.getMonth() + 1, now.getDate());
  const firstDow = new Date(ym.year, ym.month - 1, 1).getDay();
  const lastDay = new Date(ym.year, ym.month, 0).getDate();
  const query = useSchedules(dateKey(ym.year, ym.month, 1), dateKey(ym.year, ym.month, lastDay));
  const cells = [
    ...Array.from({ length: firstDow }, () => null),
    ...Array.from({ length: lastDay }, (_, i) => i + 1),
  ];

  const selKey = dateKey(ym.year, ym.month, Math.min(sel, lastDay));
  const schedules = query.data?.schedules ?? [];
  const itemsOn = (d: number) => schedulesOn(schedules, new Date(ym.year, ym.month - 1, d));
  const dayItems = itemsOn(Math.min(sel, lastDay));
  const addEvent = () => router.push({ pathname: '/event/new', params: { date: selKey } });

  const move = (delta: number) => {
    const d = new Date(ym.year, ym.month - 1 + delta, 1);
    setYm({ year: d.getFullYear(), month: d.getMonth() + 1 });
    setSel(1);
  };

  return (
    <View>
      <View className="rounded-card bg-card px-3 pb-3 pt-5">
        <View className="flex-row items-center justify-between px-2">
          <Text variant="head">{t.monthTitle(ym.year, ym.month)}</Text>
          <View className="flex-row items-center gap-1">
            {([-1, 1] as const).map((delta) => (
              <Pressable
                key={delta}
                accessibilityRole="button"
                accessibilityLabel={delta < 0 ? t.prevMonth : t.nextMonth}
                hitSlop={8}
                onPress={() => move(delta)}
                className="size-9 items-center justify-center rounded-inset active:bg-inset">
                <Icon
                  name={delta < 0 ? 'chevronLeft' : 'chevronRight'}
                  size={20}
                  className="text-text-2"
                />
              </Pressable>
            ))}
          </View>
        </View>
        <View className="mt-4 flex-row">
          {t.week.map((w) => (
            <Text key={w} variant="meta" tone="text3" className="flex-1 pb-2 text-center">
              {w}
            </Text>
          ))}
        </View>
        <View className="flex-row flex-wrap gap-y-1">
          {cells.map((d, i) => {
            const key = d === null ? '' : dateKey(ym.year, ym.month, d);
            const isSel = d !== null && key === selKey;
            const isToday = key === todayKey;
            const has = d !== null && itemsOn(d).length > 0;
            return (
              <View key={d === null ? 'x' + i : d} className="w-[14.2857%] items-center">
                {d !== null && (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: isSel }}
                    onPress={() => setSel(d)}
                    className={cn(
                      'h-11 w-10 items-center justify-center rounded-inset',
                      isSel && 'bg-toast',
                    )}>
                    <Text
                      weight={isSel || isToday ? 'semibold' : undefined}
                      tone={isSel ? 'onAccent' : isToday ? 'accent' : 'text1'}>
                      {d}
                    </Text>
                    <View
                      className={cn(
                        'mt-0.5 size-1 rounded-chip',
                        has ? (isSel ? 'bg-on-accent' : 'bg-text-off') : 'bg-transparent',
                      )}
                    />
                  </Pressable>
                )}
              </View>
            );
          })}
        </View>
      </View>
      <SectionTitle
        action={
          <Pressable
            accessibilityRole="button"
            hitSlop={12}
            onPress={addEvent}
            className="flex-row items-center gap-1 active:opacity-60">
            <Icon name="plus" size={14} className="text-text-3" />
            <Text variant="sub" tone="text3">
              {t.addEvent}
            </Text>
          </Pressable>
        }>
        {t.dayTitle(ym.month, Math.min(sel, lastDay))}
      </SectionTitle>
      {query.isPending ? (
        <Skeleton variant="list" />
      ) : query.isError ? (
        <ErrorState onRetry={() => query.refetch()} />
      ) : dayItems.length === 0 ? (
        <View className="items-center gap-3 rounded-card bg-card py-10">
          <Text variant="sub" tone="text3" className="text-center">
            {query.data?.calendarIntegrated === false ? t.calendarOffHint : t.emptyDay}
          </Text>
          {query.data?.calendarIntegrated === false ? (
            <MiniBtn onPress={calendar.connect}>{t.calendarConnect}</MiniBtn>
          ) : (
            <MiniBtn icon="plus" onPress={addEvent}>
              {t.addEvent}
            </MiniBtn>
          )}
        </View>
      ) : (
        <ListCard>
          {dayItems.map((x) =>
            x.kind === 'EVENT' ? (
              <EventRow
                key={`e${x.id}`}
                e={x}
                onDelete={x.externalId ? undefined : () => confirmDelete(x)}
              />
            ) : (
              <RepeatRow key={`r${x.id}`} r={x} onPress={() => onChore(x.id)} />
            ),
          )}
        </ListCard>
      )}
      {calendar.sheet}
    </View>
  );
}

function RepeatRow({ r, onPress }: { r: ScheduleRepeat; onPress: () => void }) {
  const t = useT(messages);
  const done = !!r.completedToday;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className="flex-row items-center gap-3.5 px-5 py-4 active:bg-inset">
      <View className="w-6 shrink-0 items-center">
        <Icon
          name={done ? 'checkThick' : 'history'}
          size={18}
          className={done ? 'text-accent' : 'text-text-off'}
        />
      </View>
      {r.repeatTime ? (
        <Text weight="semibold" className={cn('w-11 shrink-0 tabular-nums', done && 'opacity-40')}>
          {r.repeatTime}
        </Text>
      ) : (
        <Text variant="sub" weight="medium" tone="text3" className="w-11 shrink-0">
          {t.task}
        </Text>
      )}
      <View className={cn('min-w-0 flex-1 gap-1', done && 'opacity-40')}>
        <Text weight="medium" className={cn(done && 'line-through')}>
          {r.title}
        </Text>
        {!!r.location?.trim() && (
          <Text variant="sub" tone="text2">
            {r.location}
          </Text>
        )}
        {r.overdue && !done && <Tag>{t.overdue}</Tag>}
      </View>
      <Icon name="chevronRight" size={18} className="shrink-0 text-text-off" />
    </Pressable>
  );
}
