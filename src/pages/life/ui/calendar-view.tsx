import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { dayKey, schedulesOn, useSchedules, type ScheduleRepeat } from '@/entities/calendar';
import { useHeldKeys } from '@/features/undo';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import {
  ErrorState,
  Icon,
  ListCard,
  MiniBtn,
  MonthGrid,
  SectionTitle,
  Skeleton,
  Tag,
  Text,
} from '@/shared/ui';

import { EventRow, TimeCell, useConfirmDeleteEvent } from './event-row';
import { messages } from './messages';
import { routineDoneKey } from './routine-done-key';
import { useConnectCalendar } from './use-connect-calendar';

const dateKey = (y: number, m: number, d: number) => dayKey(new Date(y, m - 1, d));

export function CalendarView({ onChore }: { onChore: (routineId: number) => void }) {
  const t = useT(messages);
  const now = new Date();
  const [ym, setYm] = useState({ year: now.getFullYear(), month: now.getMonth() + 1 });
  const [sel, setSel] = useState(now.getDate());
  const confirmDelete = useConfirmDeleteEvent();
  const calendar = useConnectCalendar();
  const held = useHeldKeys();

  const isThisMonth = (v: typeof ym) =>
    v.year === now.getFullYear() && v.month === now.getMonth() + 1;
  const lastDay = new Date(ym.year, ym.month, 0).getDate();
  const query = useSchedules(dateKey(ym.year, ym.month, 1), dateKey(ym.year, ym.month, lastDay));
  const selDay = Math.min(sel, lastDay);
  const selKey = dateKey(ym.year, ym.month, selDay);
  const weekday = (d: number) => t.week[new Date(ym.year, ym.month - 1, d).getDay()];
  const schedules = query.data?.schedules ?? [];
  const itemsOn = (d: number) => schedulesOn(schedules, new Date(ym.year, ym.month - 1, d));
  const dayItems = itemsOn(selDay);
  const addEvent = () => router.push({ pathname: '/event/new', params: { date: selKey } });

  const move = (delta: number) => {
    const d = new Date(ym.year, ym.month - 1 + delta, 1);
    const next = { year: d.getFullYear(), month: d.getMonth() + 1 };
    setYm(next);
    setSel(isThisMonth(next) ? now.getDate() : 1);
  };
  const goToday = () => {
    setYm({ year: now.getFullYear(), month: now.getMonth() + 1 });
    setSel(now.getDate());
  };
  const onToday = isThisMonth(ym) && selDay === now.getDate();

  return (
    <View>
      <View className="rounded-card bg-card px-3 pb-3 pt-5">
        <View className="flex-row items-center justify-between px-2">
          <Text variant="head">{t.monthTitle(ym.year, ym.month)}</Text>
          <View className="flex-row items-center gap-1">
            {!onToday && (
              <Pressable
                accessibilityRole="button"
                hitSlop={8}
                onPress={goToday}
                className="h-8 items-center justify-center rounded-chip bg-inset px-3 active:opacity-60">
                <Text variant="sub" weight="medium" tone="text2">
                  {t.goToday}
                </Text>
              </Pressable>
            )}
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
        <View className="mt-3">
          <MonthGrid
            year={ym.year}
            month={ym.month}
            week={t.week}
            selected={selDay}
            today={isThisMonth(ym) ? now.getDate() : undefined}
            marked={(d) => itemsOn(d).length > 0}
            dayLabel={(d) => t.dayWeekTitle(ym.month, d, weekday(d))}
            onSelect={setSel}
          />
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
        {t.dayWeekTitle(ym.month, selDay, weekday(selDay))}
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
          {dayItems.map((x, i) =>
            x.kind === 'EVENT' ? (
              <EventRow
                key={`e${x.id}`}
                e={x}
                divider={i > 0}
                onDelete={x.externalId ? undefined : () => confirmDelete(x)}
              />
            ) : (
              <RepeatRow
                key={`r${x.id}`}
                r={x}
                divider={i > 0}
                held={held.includes(routineDoneKey(x.id))}
                onPress={() => onChore(x.id)}
              />
            ),
          )}
        </ListCard>
      )}
      {calendar.sheet}
    </View>
  );
}

type RepeatRowProps = {
  r: ScheduleRepeat;
  divider: boolean;
  held: boolean;
  onPress: () => void;
};

function RepeatRow({ r, divider, held, onPress }: RepeatRowProps) {
  const t = useT(messages);
  const done = !!r.completedToday || held;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={cn(
        'flex-row gap-3.5 px-5 py-4 active:bg-inset',
        // ds-ok: 리스트 행 구분선
        divider && 'border-t border-divider',
      )}>
      <View className="size-6 shrink-0 items-center justify-center">
        <Icon
          name={done ? 'checkThick' : 'history'}
          size={18}
          className={done ? 'text-accent' : 'text-text-off'}
        />
      </View>
      {r.repeatTime ? (
        <TimeCell dim={done}>{r.repeatTime}</TimeCell>
      ) : (
        <TimeCell dim={done} muted>
          {t.task}
        </TimeCell>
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
      <Icon name="chevronRight" size={18} className="shrink-0 self-center text-text-off" />
    </Pressable>
  );
}
