import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { useCreateEvent } from '@/entities/calendar';
import { useStore } from '@/entities/demo';
import { cn } from '@/shared/lib/cn';
import { AppBar, BottomCTA, Cta, Field, Note, Screen, Text } from '@/shared/ui';

import { TimeSheet } from './time-sheet';

/* ── 일정 직접 넣기 (LIV-05 연동 해제 시 대체) ───────── */

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function EventNewPage() {
  const s = useStore();
  const create = useCreateEvent();
  // 오늘부터 2주 안에서 고른다
  const days = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() + i);
        return d;
      }),
    [],
  );
  const [pick, setPick] = useState(0);
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('19:00');
  const [place, setPlace] = useState('');
  const [timeOpen, setTimeOpen] = useState(false);
  const [timeKey, setTimeKey] = useState(0);
  const submit = () => {
    const [h, m] = time.split(':').map(Number);
    const startAt = new Date(days[pick]);
    startAt.setHours(h, m, 0, 0);
    const endAt = new Date(startAt.getTime() + 60 * 60 * 1000);
    const name = place.trim() ? `${title.trim()} · ${place.trim()}` : title.trim();
    create.mutate(
      { title: name, startAt: startAt.toISOString(), endAt: endAt.toISOString() },
      {
        onSuccess: () => {
          s.showToast(`${startAt.getMonth() + 1}월 ${startAt.getDate()}일에 일정을 넣었어요`);
          back();
        },
        onError: () => s.showToast('일정을 넣지 못했어요. 다시 시도해 주세요'),
      },
    );
  };

  return (
    <>
      <Screen
        header={<AppBar title="일정 넣기" onBack={back} />}
        footer={
          <BottomCTA>
            <Cta disabled={!title.trim() || !s.calendarLinked || create.isPending} onPress={submit}>
              일정 넣기
            </Cta>
          </BottomCTA>
        }>
        <View className="gap-3">
          {!s.calendarLinked && (
            <Note>캘린더 연동을 켜야 일정을 넣을 수 있어요. 마이에서 켜 주세요.</Note>
          )}
          <View className="rounded-card bg-card p-5">
            <Field
              label="일정"
              value={title}
              onChangeText={setTitle}
              placeholder="예: 친구 생일 저녁"
            />
            <Text variant="meta" tone="text3" className="mt-5">
              날짜
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="-mx-1 mt-2 grow-0"
              contentContainerClassName="gap-1.5 px-1">
              {days.map((dt, i) => {
                const on = pick === i;
                return (
                  <Pressable
                    key={i}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    onPress={() => setPick(i)}
                    className={cn(
                      'h-14 w-12 shrink-0 items-center justify-center rounded-inset active:opacity-70',
                      on ? 'bg-toast' : 'bg-fill',
                    )}>
                    <Text variant="tiny" weight="medium" tone={on ? 'onAccent' : 'text3'}>
                      {WEEK[dt.getDay()]}
                    </Text>
                    <Text weight="semibold" tone={on ? 'onAccent' : 'text2'}>
                      {dt.getDate()}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
            <View className="mt-5 flex-row gap-2">
              <View className="flex-1">
                <Text variant="meta" tone="text3" className="mb-2">
                  시간
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="시간"
                  onPress={() => {
                    setTimeKey((n) => n + 1);
                    setTimeOpen(true);
                  }}
                  className="h-[52px] justify-center rounded-inset bg-inset px-4 active:opacity-70">
                  <Text weight="medium">{time}</Text>
                </Pressable>
              </View>
              <View className="flex-1">
                <Field
                  label="장소 (선택)"
                  value={place}
                  onChangeText={setPlace}
                  placeholder="홍대입구역"
                />
              </View>
            </View>
          </View>
        </View>
      </Screen>
      <TimeSheet
        key={timeKey}
        visible={timeOpen}
        title="시간"
        value={time}
        onSave={setTime}
        onClose={() => setTimeOpen(false)}
      />
    </>
  );
}
