import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';

import { useStore } from '@/entities/demo';
import { cn } from '@/shared/lib/cn';
import { AppBar, BottomCTA, Cta, Field, Note, Screen, Text } from '@/shared/ui';

import { TimeSheet } from './time-sheet';

/* ── 일정 직접 넣기 (LIV-05 연동 해제 시 대체) ───────── */

const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function EventNewPage() {
  const params = useLocalSearchParams<{ day?: string }>();
  const s = useStore();
  const start = Number(params.day) || 4;
  const [day, setDay] = useState(start);
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('19:00');
  const [place, setPlace] = useState('');
  const [note, setNote] = useState('');
  const [timeOpen, setTimeOpen] = useState(false);
  const [timeKey, setTimeKey] = useState(0);
  const range = Array.from({ length: 7 }, (_, i) =>
    Math.min(31, Math.max(4, start - 3) + i),
  ).filter((d, i, a) => a.indexOf(d) === i);

  return (
    <KeyboardAvoidingView
      className="flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        header={<AppBar title="일정 넣기" onBack={back} />}
        footer={
          <BottomCTA>
            <Cta
              disabled={!title.trim()}
              onPress={() => {
                s.addEvent({
                  id: 'me' + Date.now(),
                  day,
                  time,
                  title: title.trim(),
                  place: place.trim() || undefined,
                  note: note.trim() ? `${note.trim()} 챙기기` : undefined,
                });
                s.showToast(`12월 ${day}일에 일정을 넣었어요`);
                back();
              }}>
              일정 넣기
            </Cta>
          </BottomCTA>
        }>
        <View className="gap-3">
          {!s.calendarLinked && (
            <Note>캘린더를 연결하지 않아도 여기 넣은 일정으로 날씨와 준비물을 챙겨줘요.</Note>
          )}
          <View className="rounded-card bg-card p-5">
            <Field
              label="일정"
              value={title}
              onChangeText={setTitle}
              placeholder="예: 친구 생일 저녁"
            />
            <Text variant="meta" tone="text3" className="mt-5">
              날짜 · 12월
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="-mx-1 mt-2 grow-0"
              contentContainerClassName="gap-1.5 px-1">
              {range.map((d) => {
                const on = day === d;
                return (
                  <Pressable
                    key={d}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    onPress={() => setDay(d)}
                    className={cn(
                      'h-14 w-12 shrink-0 items-center justify-center rounded-inset active:opacity-70',
                      on ? 'bg-toast' : 'bg-fill',
                    )}>
                    <Text variant="tiny" weight="medium" tone={on ? 'onAccent' : 'text3'}>
                      {WEEK[(d + 1) % 7]}
                    </Text>
                    <Text weight="semibold" tone={on ? 'onAccent' : 'text2'}>
                      {d}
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
            <View className="mt-3">
              <Field
                label="챙길 것 (선택)"
                value={note}
                onChangeText={setNote}
                placeholder="예: 선물, 우산"
                hint="적어두면 전날 저녁과 나가기 전에 알려줘요"
              />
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
    </KeyboardAvoidingView>
  );
}
