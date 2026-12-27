import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { BasisTag, useAppStore } from '@/entities/demo';
import { useCreateGuide } from '@/entities/guide';
import { holdWithUndo, undoHeld, useHeldKeys } from '@/features/undo';
import {
  cycleLabel,
  dueLabel,
  isCompletedToday,
  isOverdue,
  isToday,
  postponedDueAt,
  useRoutineActions,
  useRoutines,
  type Routine as RoutineItem,
  type RoutineCategory,
} from '@/entities/routine';
import { ApiError } from '@/shared/api';
import { useT } from '@/shared/lib/i18n';
import { isTempId } from '@/shared/lib/temp-id';
import {
  Banner,
  Cta,
  ErrorState,
  Illust,
  SectionTitle,
  Sheet,
  Skeleton,
  Text,
  Tile,
  TileGrid,
  type IllustName,
} from '@/shared/ui';

import { CalendarView } from './calendar-view';
import { CycleSuggestionCard } from './cycle-suggestion-card';
import { useLast } from './event-row';
import { messages } from './messages';
import { routineDoneKey } from './routine-done-key';

const AREA_ART: Record<RoutineCategory, IllustName> = {
  LAUNDRY: 'shirt',
  CLEANING: 'spray',
  RECYCLING: 'basket',
  OTHER: 'list',
};

export function Routine() {
  const s = useAppStore();
  const t = useT(messages);
  const routines = useRoutines();
  const { complete, postpone, remove } = useRoutineActions();
  const [act, setAct] = useState<RoutineItem | null>(null);
  const [confirming, setConfirming] = useState(false);
  const onError = () => s.showToast(t.tempError);
  const held = useHeldKeys();
  const finish = (c: RoutineItem) =>
    holdWithUndo(routineDoneKey(c.id), t.completed(c.name), () =>
      complete.mutateAsync(c.id).catch(onError),
    );
  const createGuide = useCreateGuide();
  const askGuide = (routineId: number) =>
    createGuide.mutate(
      { routineId },
      {
        onSuccess: (g) => {
          s.addMyGuide(g.id);
          setAct(null);
          router.push({ pathname: '/knowhow/my-guide/[id]', params: { id: String(g.id) } });
        },
        onError: (e) =>
          s.showToast(
            e instanceof ApiError && e.status === 404 ? t.noGuideKnowledge : t.guideFailed,
          ),
      },
    );
  const list = routines.data ?? [];
  const actShown = useLast(act);
  return (
    <>
      <View>
        <CalendarView
          onChore={(routineId) => {
            const r = list.find((x) => x.id === routineId);
            if (!r) return;
            setConfirming(false);
            setAct(r);
          }}
        />
        <View className="mt-3">
          <CycleSuggestionCard routines={list} />
        </View>
        {(routines.isPending || routines.isError || list.length > 0) && (
          <SectionTitle>{t.repeatSection}</SectionTitle>
        )}
        <View>
          {routines.isPending ? (
            <Skeleton variant="list" />
          ) : routines.isError ? (
            <ErrorState onRetry={() => routines.refetch()} />
          ) : (
            <TileGrid>
              {list.map((c) => {
                const done = isCompletedToday(c) || held.includes(routineDoneKey(c.id));
                const saving = isTempId(c.id);
                return (
                  <Tile
                    key={c.id}
                    art={<Illust name={AREA_ART[c.category]} size={80} />}
                    label={cycleLabel(c.cycleDays, c.weekdays, c.oneTime)}
                    title={c.name}
                    date={
                      saving
                        ? t.creating
                        : done
                          ? t.doneTile
                          : isOverdue(c.nextDueAt)
                            ? t.overdue
                            : isToday(c.nextDueAt)
                              ? t.dueToday
                              : t.next(dueLabel(c.nextDueAt))
                    }
                    badge={
                      done ? (
                        <View className="rounded-tag bg-accent px-1.5 py-0.5">
                          <Text variant="tiny" weight="semibold" tone="onAccent">
                            {t.doneBadge}
                          </Text>
                        </View>
                      ) : c.source === 'ESTIMATED' ? (
                        <BasisTag basis="estimated" />
                      ) : undefined
                    }
                    dim={done || saving}
                    onPress={() => {
                      if (saving) return;
                      if (done) return undoHeld(routineDoneKey(c.id));
                      finish(c);
                    }}
                    moreLabel={t.more(c.name)}
                    onMore={
                      saving
                        ? undefined
                        : () => {
                            setConfirming(false);
                            setAct(c);
                          }
                    }
                  />
                );
              })}
            </TileGrid>
          )}
        </View>
        <View className="mt-3 gap-3">
          <Banner
            icon="sparkleFill"
            title={t.patternsBanner}
            sub={t.patternsBannerSub}
            onPress={() => router.push('/my/patterns')}
          />
          <Banner
            icon="pouch"
            title={t.shoppingBanner}
            sub={t.shoppingBannerSub}
            onPress={() => router.push('/shopping')}
          />
          <Banner
            icon="clock"
            title={t.billsBanner}
            sub={t.billsBannerSub}
            onPress={() => router.push('/bills')}
          />
        </View>
      </View>
      <Sheet visible={!!act} onClose={() => setAct(null)}>
        {actShown && !confirming && (
          <>
            <Text variant="meta" tone="text3">
              {cycleLabel(actShown.cycleDays, actShown.weekdays, actShown.oneTime)}
            </Text>
            <Text variant="head" className="mt-1">
              {actShown.name}
            </Text>
            <View className="mt-5 gap-2">
              <Cta
                onPress={() => {
                  finish(actShown);
                  setAct(null);
                }}>
                {t.didNow}
              </Cta>
              <Cta
                tone="fill"
                icon="clock"
                onPress={() => {
                  const c = actShown;
                  s.showToast(t.postponed(c.name, dueLabel(postponedDueAt(c, 1))));
                  postpone.mutate({ id: c.id, days: 1 }, { onError });
                  setAct(null);
                }}>
                {t.postpone}
              </Cta>
              <Cta
                tone="fill"
                icon="pencil"
                disabled={isTempId(actShown.id)}
                onPress={() => {
                  const id = String(actShown.id);
                  setAct(null);
                  router.push({ pathname: '/routine/[id]', params: { id } });
                }}>
                {t.editRoutine}
              </Cta>
              <Cta
                tone="fill"
                icon="book"
                disabled={createGuide.isPending || isTempId(actShown.id)}
                onPress={() => askGuide(actShown.id)}>
                {createGuide.isPending ? t.guideCreating : t.getGuide}
              </Cta>
              <Cta tone="danger" icon="trash" onPress={() => setConfirming(true)}>
                {t.deleteRoutine}
              </Cta>
            </View>
          </>
        )}
        {actShown && confirming && (
          <>
            <Text variant="head">{t.deleteRoutineTitle(actShown.name)}</Text>
            <Text variant="sub" tone="text2" className="mt-1.5">
              {t.deleteRoutineBody}
            </Text>
            <View className="mt-6 flex-row gap-2">
              <Cta tone="fill" className="flex-1" onPress={() => setAct(null)}>
                {t.cancel}
              </Cta>
              <Cta
                tone="danger"
                className="flex-1"
                onPress={() => {
                  s.showToast(t.routineDeleted);
                  remove.mutate(actShown.id, { onError });
                  setAct(null);
                }}>
                {t.delete}
              </Cta>
            </View>
          </>
        )}
      </Sheet>
    </>
  );
}
