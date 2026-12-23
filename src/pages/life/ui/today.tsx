import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import {
  useBriefingActions,
  useTodayBriefing,
  useTodaySummary,
  type BriefingItem,
} from '@/entities/briefing';
import { useToday, weatherKind, type WeatherKind } from '@/entities/calendar';
import { parentName, useClones } from '@/entities/clone';
import { BasisTag, useStore, useStyles } from '@/entities/demo';
import {
  minutesUntilMidnight,
  useNotificationSetting,
  useSnoozeNotifications,
} from '@/entities/notification';
import { useShoppingItems } from '@/entities/shopping';
import { usePermission } from '@/features/permission';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import { todayLabel } from '@/shared/lib/today-label';
import {
  Avatar,
  Banner,
  Check,
  Cta,
  EmptyState,
  ErrorState,
  Field,
  Hero,
  Icon,
  Illust,
  ListCard,
  MiniBtn,
  SectionTitle,
  Sheet,
  Skeleton,
  Text,
  Tile,
  TileGrid,
  type IllustName,
} from '@/shared/ui';

import { EventRow, useConfirmDeleteEvent, useLast } from './event-row';
import { messages } from './messages';

const WEATHER_ILLUST: Record<WeatherKind | 'none', IllustName> = {
  rain: 'umbrella',
  snow: 'snow',
  clear: 'sun',
  cloudy: 'cloud',
  none: 'calendar',
};

const hm = (iso: string) => {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

type Props = {
  onListLayout: (y: number) => void;
  onScrollToList: () => void;
};

export function Today({ onListLayout, onScrollToList }: Props) {
  const s = useStore();
  const t = useT(messages);
  const styles = useStyles();
  const [menu, setMenu] = useState<number | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const editingId = useLast(editing);
  const calendar = usePermission('calendar');
  const shopping = useShoppingItems();
  const briefing = useTodayBriefing();
  const summary = useTodaySummary().data;
  const editingItem = (briefing.data ?? []).find((b) => b.id === editingId);
  const { accept, exclude } = useBriefingActions();
  const snapshot = useToday();
  const confirmDelete = useConfirmDeleteEvent();
  const weather = snapshot.data?.weather;
  const weatherDetail = weather
    ? [
        weather.precipitationProbability != null && t.rainChance(weather.precipitationProbability),
        weather.todayMaxCelsius != null && t.maxTemp(Math.round(weather.todayMaxCelsius)),
        weather.todayMinCelsius != null && t.minTemp(Math.round(weather.todayMinCelsius)),
      ]
        .filter(Boolean)
        .join(' · ')
    : '';
  const list = (briefing.data ?? []).filter((b) => b.status !== 'EXCLUDED');
  const isDone = (b: BriefingItem) => b.status === 'ACCEPTED';
  const left = list.filter((b) => !isDone(b)).length;
  const failed = () => s.showToast(t.saveFailed);
  const today = [...(snapshot.data?.events ?? [])].sort(
    (a, b) => Date.parse(a.startAt) - Date.parse(b.startAt),
  );
  const shopLeft = (shopping.data ?? []).filter((i) => !i.checked).length;
  const waitingClone = (useClones().data ?? []).find(
    (c) => c.status === 'INVITED' || c.status === 'CONSENTED' || c.status === 'INTERVIEWING',
  );
  const snooze = useSnoozeNotifications();
  const snoozeUntil = useNotificationSetting().data?.snoozeUntil;
  const [now, setNow] = useState(() => Date.now());
  const [resumed, setResumed] = useState<string | null>(null);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  const snoozedUntil =
    snoozeUntil && snoozeUntil !== resumed && new Date(snoozeUntil).getTime() > now
      ? new Date(snoozeUntil)
      : null;
  const pause = (minutes: number, done: string) =>
    snooze.mutate(minutes, {
      onSuccess: (setting) => {
        setNow(Date.now());
        setResumed(minutes === 1 ? (setting.snoozeUntil ?? null) : null);
        s.showToast(done);
      },
      onError: failed,
    });

  return (
    <>
      <View className="gap-3">
        {waitingClone && (
          <Banner
            icon="sendFill"
            title={
              waitingClone.status === 'INVITED'
                ? t.cloneNotConsented(parentName(waitingClone.parentLabel))
                : t.cloneInterviewing(parentName(waitingClone.parentLabel))
            }
            sub={t.cloneProgress}
            onPress={() => router.push('/family/clone')}
          />
        )}
        <Hero
          date={todayLabel()}
          title={
            weather
              ? t.heroWeather(weather.summary, Math.round(weather.temperatureCelsius))
              : snapshot.isPending
                ? t.heroDefault
                : t.heroNoWeather
          }
          art={
            <Illust
              name={WEATHER_ILLUST[(weather && weatherKind(weather.summary)) || 'none']}
              size={112}
              glow
            />
          }
          cta={left || list.length === 0 ? t.heroCta(left) : t.heroAllDone}
          onCta={onScrollToList}>
          {!!weatherDetail && (
            <Text variant="sub" tone="text2" className="text-center">
              {weatherDetail}
            </Text>
          )}
        </Hero>
      </View>

      <View onLayout={(e) => onListLayout(e.nativeEvent.layout.y)} />
      <SectionTitle
        action={
          <Text variant="sub" tone="text3">
            {list.length - left}/{list.length}
          </Text>
        }>
        {t.todayTasks}
      </SectionTitle>
      {briefing.isPending ? (
        <Skeleton variant="list" />
      ) : briefing.isError ? (
        <ErrorState onRetry={() => briefing.refetch()} />
      ) : list.length === 0 ? (
        <EmptyState art="calendar" title={t.noTasksTitle} sub={t.noTasksSub} />
      ) : (
        <ListCard>
          {list.map((b, i) => {
            const done = isDone(b);
            const edited = b.status === 'MODIFIED' && !!b.note;
            return (
              <View
                key={b.id}
                className={cn(
                  'px-5 py-4',
                  // ds-ok: 리스트 행 구분선
                  i > 0 && 'border-t border-divider',
                )}>
                <View className="flex-row items-start gap-3.5">
                  <Check
                    on={done}
                    onPress={() => {
                      if (!done) accept.mutate(b.id, { onError: failed });
                    }}
                    label={t.taskDone(b.title)}
                  />
                  <View className={cn('min-w-0 flex-1', done && 'opacity-40')}>
                    <Text weight="medium" className={cn(done && 'line-through')}>
                      {b.title}
                    </Text>
                    <Text variant="sub" tone="text2" className="mt-0.5">
                      {edited ? t.editedNote(b.note ?? '') : b.reason}
                    </Text>
                    <View className="mt-2">
                      <BasisTag
                        basis={b.sourceType === 'AI' && !edited ? 'estimated' : 'observed'}
                      />
                    </View>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={t.moreLabel}
                    onPress={() => setMenu(menu === b.id ? null : b.id)}
                    hitSlop={6}
                    className="-mr-2 -mt-1 size-9 items-center justify-center active:opacity-60">
                    <Icon name="moreHorizontal" size={20} className="text-text-off" />
                  </Pressable>
                </View>
                {menu === b.id && (
                  <Animated.View entering={FadeIn.duration(200)}>
                    <View className="mt-3 flex-row flex-wrap gap-2 pl-[38px]">
                      <MiniBtn
                        icon="pencil"
                        onPress={() => {
                          setEditing(b.id);
                          setMenu(null);
                        }}>
                        {t.edit}
                      </MiniBtn>
                      <MiniBtn
                        icon="close"
                        onPress={() => {
                          exclude.mutate(b.id, { onError: failed });
                          setMenu(null);
                        }}>
                        {t.skipToday}
                      </MiniBtn>
                    </View>
                  </Animated.View>
                )}
              </View>
            );
          })}
        </ListCard>
      )}

      {(snoozedUntil || summary?.summary) && (
        <>
          <SectionTitle>{t.nagSection}</SectionTitle>
          <View className="rounded-card bg-card p-5">
            <View className="flex-row items-center gap-3">
              <Avatar name={t.momDad} ai size={36} />
              <View>
                <Text weight="medium">{t.momDadAi}</Text>
                {!snoozedUntil && summary?.aiGenerated && (
                  <Text variant="meta" tone="text3">
                    {t.aiWritten(styles.find((x) => x.id === s.style)?.name ?? '')}
                  </Text>
                )}
              </View>
            </View>
            <View className="mt-4 rounded-inset bg-inset px-4 py-3.5">
              <Text>
                {snoozedUntil ? t.snoozedUntil(hm(snoozedUntil.toISOString())) : summary?.summary}
              </Text>
            </View>
            {snoozedUntil ? (
              <View className="mt-3">
                <MiniBtn icon="clock" onPress={() => pause(1, t.resumed)}>
                  {t.resume}
                </MiniBtn>
              </View>
            ) : (
              <View className="mt-3 flex-row gap-2">
                <View className="flex-1">
                  <MiniBtn icon="clock" onPress={() => pause(60, t.snoozed1h)}>
                    {t.snooze1h}
                  </MiniBtn>
                </View>
                <View className="flex-1">
                  <MiniBtn
                    icon="moon"
                    onPress={() => pause(minutesUntilMidnight(), t.snoozedToday)}>
                    {t.snoozeToday}
                  </MiniBtn>
                </View>
              </View>
            )}
          </View>
        </>
      )}

      <SectionTitle
        action={
          <Pressable
            accessibilityRole="button"
            hitSlop={12}
            onPress={() => router.push('/event/new')}
            className="flex-row items-center gap-1 active:opacity-60">
            <Icon name="plus" size={14} className="text-text-3" />
            <Text variant="sub" tone="text3">
              {t.addEvent}
            </Text>
          </Pressable>
        }>
        {t.todayEvents}
      </SectionTitle>
      {!s.calendarLinked && (
        <View className="mb-3 flex-row items-center gap-4 rounded-card bg-card px-5 py-4">
          <Illust name="calendar" size={48} />
          <View className="min-w-0 flex-1">
            <Text weight="medium">{t.calendarOff}</Text>
            <Text variant="sub" tone="text2">
              {t.calendarOffSub}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              calendar.request(
                () => {
                  s.set({ calendarLinked: true });
                  s.showToast(t.calendarLinked);
                },
                () => router.push('/event/new'),
              )
            }
            className="h-9 shrink-0 items-center justify-center rounded-chip bg-accent-soft px-3.5 active:opacity-70">
            <Text variant="sub" weight="semibold" tone="accentInk">
              {t.connect}
            </Text>
          </Pressable>
        </View>
      )}
      {snapshot.isPending ? (
        <Skeleton variant="list" />
      ) : snapshot.isError ? (
        <ErrorState onRetry={() => snapshot.refetch()} />
      ) : today.length === 0 ? (
        <View className="rounded-card bg-card py-8">
          <Text variant="sub" tone="text3" className="text-center">
            {t.noEventsToday}
          </Text>
        </View>
      ) : (
        <ListCard>
          {today.map((e, i) => (
            <EventRow
              key={e.id}
              e={e}
              divider={i > 0}
              onDelete={e.externalId ? undefined : () => confirmDelete(e)}
            />
          ))}
        </ListCard>
      )}

      <SectionTitle>{t.savedSection}</SectionTitle>
      <TileGrid>
        <Tile
          art={<Illust name="basket" size={84} />}
          label={t.shopping}
          title={t.shopLeft(shopLeft)}
          date={t.shopOpen}
          onPress={() => router.push('/shopping')}
        />
        <Tile
          art={<Illust name="letter" size={84} />}
          label="To."
          title={t.askTile}
          date={t.askTileSub}
          onPress={() => router.push('/family/ask')}
        />
      </TileGrid>
      <Sheet visible={!!editing} onClose={() => setEditing(null)}>
        {editingItem && (
          <BriefEditBody key={editingItem.id} item={editingItem} onClose={() => setEditing(null)} />
        )}
      </Sheet>
      {calendar.sheet}
    </>
  );
}

function BriefEditBody({ item, onClose }: { item: BriefingItem; onClose: () => void }) {
  const s = useStore();
  const t = useT(messages);
  const { modify } = useBriefingActions();
  const [note, setNote] = useState(item.note ?? '');
  return (
    <>
      <Text variant="meta" tone="text3">
        {t.briefReason(item.reason)}
      </Text>
      <Text variant="head" className="mt-1">
        {item.title}
      </Text>
      <View className="mt-4">
        <Field label={t.memo} value={note} onChangeText={setNote} placeholder={t.memoPlaceholder} />
      </View>
      <Text variant="meta" tone="text3" className="mt-3">
        {t.memoNote}
      </Text>
      <Cta
        className="mt-5"
        disabled={!note.trim()}
        onPress={() => {
          modify.mutate(
            { id: item.id, note: note.trim() },
            { onError: () => s.showToast(t.saveFailed) },
          );
          s.showToast(t.edited);
          onClose();
        }}>
        {t.save}
      </Cta>
    </>
  );
}
