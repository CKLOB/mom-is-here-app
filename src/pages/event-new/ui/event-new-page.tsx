import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { useCreateEvent } from '@/entities/calendar';
import { useStore } from '@/entities/demo';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import { AppBar, BottomCTA, Cta, Field, Note, Screen, Text } from '@/shared/ui';

import { messages } from './messages';
import { TimeSheet } from './time-sheet';

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function EventNewPage() {
  const s = useStore();
  const t = useT(messages);
  const create = useCreateEvent();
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
          s.showToast(t.added(startAt.getMonth() + 1, startAt.getDate()));
          back();
        },
        onError: () => s.showToast(t.addFailed),
      },
    );
  };

  return (
    <>
      <Screen
        header={<AppBar title={t.title} onBack={back} />}
        footer={
          <BottomCTA>
            <Cta disabled={!title.trim() || !s.calendarLinked || create.isPending} onPress={submit}>
              {t.submit}
            </Cta>
          </BottomCTA>
        }>
        <View className="gap-3">
          {!s.calendarLinked && <Note>{t.needCalendar}</Note>}
          <View className="rounded-card bg-card p-5">
            <Field
              label={t.event}
              value={title}
              onChangeText={setTitle}
              placeholder={t.eventPlaceholder}
            />
            <Text variant="meta" tone="text3" className="mt-5">
              {t.date}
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
                      {t.week[dt.getDay()]}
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
                  {t.time}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t.time}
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
                  label={t.place}
                  value={place}
                  onChangeText={setPlace}
                  placeholder={t.placePlaceholder}
                />
              </View>
            </View>
          </View>
        </View>
      </Screen>
      <TimeSheet
        key={timeKey}
        visible={timeOpen}
        title={t.time}
        value={time}
        onSave={setTime}
        onClose={() => setTimeOpen(false)}
      />
    </>
  );
}
