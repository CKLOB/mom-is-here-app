import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { useStore } from '@/entities/demo';
import {
  CYCLE_DAYS,
  DEFAULT_CYCLE_DAYS,
  cycleLabel,
  dueLabel,
  nextDueAt,
  useRoutineActions,
  useRoutineCategories,
  type RoutineCategory,
} from '@/entities/routine';
import { motion } from '@/shared/config';
import { useT } from '@/shared/lib/i18n';
import { AppBar, BottomCTA, Cta, Field, Note, Pill, Screen, Text, Toggle } from '@/shared/ui';

import { messages } from './messages';

const LAST = ['0', '1', '3', '7', '?'] as const;

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));
const rise = FadeIn.duration(motion.rise);

export function RoutineEditPage() {
  const params = useLocalSearchParams<{ name?: string; hint?: string; from?: string }>();
  const t = useT(messages);
  const categories = useRoutineCategories();
  const fromChat = params.from === 'chat';
  const showToast = useStore((s) => s.showToast);
  const { create } = useRoutineActions();
  const [name, setName] = useState(params.name ?? '');
  const [area, setArea] = useState<RoutineCategory>('OTHER');
  const [cycle, setCycle] = useState<number>(DEFAULT_CYCLE_DAYS);
  const [last, setLast] = useState<string>('0');
  const [remind, setRemind] = useState(true);

  const save = () => {
    const n = name.trim();
    const now = new Date().toISOString();
    const lastDoneAt =
      last === '?' ? undefined : new Date(Date.now() - Number(last) * 86_400_000).toISOString();
    create
      .mutateAsync({ name: n, category: area, initialCycleDays: cycle, lastDoneAt })
      .catch(() => showToast(t.createFailed(n)));
    showToast(t.created(n, dueLabel(nextDueAt(lastDoneAt ?? now, cycle))));
    if (fromChat && router.canGoBack()) router.back();
    else router.replace({ pathname: '/', params: { tab: 'routine' } });
  };

  return (
    <>
      <Screen
        header={<AppBar title={t.title} onBack={back} />}
        footer={
          <BottomCTA>
            <Cta disabled={!name.trim() || create.isPending} onPress={save}>
              {t.create}
            </Cta>
          </BottomCTA>
        }>
        <View className="gap-3">
          {fromChat && <Note>{params.hint ? t.fromChatHint(params.hint) : t.fromChat}</Note>}
          <View className="rounded-card bg-card p-5">
            <Field
              label={t.nameLabel}
              value={name}
              onChangeText={setName}
              placeholder={t.namePlaceholder}
            />
            <Text variant="meta" tone="text3" className="mt-5">
              {t.category}
            </Text>
            <View className="mt-2 flex-row flex-wrap gap-2">
              {categories.map(([k, l]) => (
                <Pill key={k} size="md" on={area === k} onPress={() => setArea(k)}>
                  {l}
                </Pill>
              ))}
            </View>
          </View>
          <View className="rounded-card bg-card p-5">
            <Text variant="meta" tone="text3">
              {t.cycle}
            </Text>
            <View className="mt-2 flex-row flex-wrap gap-2">
              {CYCLE_DAYS.map((d) => (
                <Pill key={d} size="md" on={cycle === d} onPress={() => setCycle(d)}>
                  {cycleLabel(d)}
                </Pill>
              ))}
            </View>
            <Text variant="meta" tone="text3" className="mt-5">
              {t.lastDone}
            </Text>
            <View className="mt-2 flex-row flex-wrap gap-2">
              {LAST.map((k) => (
                <Pill key={k} size="md" on={last === k} onPress={() => setLast(k)}>
                  {t.last[k]}
                </Pill>
              ))}
            </View>
            {last === '?' && (
              <Animated.View entering={rise}>
                <Note className="mt-3">{t.unknownNote}</Note>
              </Animated.View>
            )}
          </View>
          <View className="flex-row items-center gap-3 rounded-card bg-card px-5 py-4">
            <View className="flex-1">
              <Text weight="medium">{t.remind}</Text>
              <Text variant="sub" tone="text2" className="mt-0.5">
                {t.remindSub}
              </Text>
            </View>
            <Toggle label={t.remindLabel} on={remind} onChange={() => setRemind(!remind)} />
          </View>
        </View>
      </Screen>
    </>
  );
}
