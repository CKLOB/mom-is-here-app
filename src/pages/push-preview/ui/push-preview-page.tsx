import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useAppStore } from '@/entities/demo';
import {
  dailyLimit,
  intensityToLevel,
  levelToIntensity,
  toHM,
  useNotificationSetting,
} from '@/entities/notification';
import { brandImages } from '@/shared/config';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import { AppBar, Image, ListCard, Note, Pill, Screen, SectionTitle, Text } from '@/shared/ui';

import { messages } from './messages';

type Level = 1 | 2 | 3;

const LEVELS: readonly Level[] = [1, 2, 3];

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

function PushCard({ body, time, divider }: { body: string; time: string; divider?: boolean }) {
  const t = useT(messages);
  return (
    <View
      className={cn(
        'px-4 py-3.5',
        divider && 'border-t border-divider', // ds-ok: 리스트 행 구분선
      )}>
      <View className="flex-row items-center gap-2">
        <Image source={brandImages.fav} className="size-5 rounded-tag" />
        <Text variant="meta" tone="text3">
          {t.appName}
        </Text>
        <Text variant="meta" tone="text3" className="ml-auto">
          {time}
        </Text>
      </View>
      <Text weight="semibold" className="mt-1.5">
        {t.pushTitle}
      </Text>
      <Text variant="sub" tone="text2">
        {body}
      </Text>
    </View>
  );
}

export function PushPreviewPage() {
  const s = useAppStore();
  const t = useT(messages);
  const { data: server } = useNotificationSetting();
  const [picked, setPicked] = useState<Level>();
  const level = picked ?? (server ? intensityToLevel(server.intensity) : s.nagLevel);
  const quietFrom = toHM(server?.quietHoursStart) ?? s.quietFrom;
  const quietTo = toHM(server?.quietHoursEnd) ?? s.quietTo;

  return (
    <Screen header={<AppBar title={t.title} onBack={back} />}>
      <Note>{server?.enabled === false ? t.offNote : t.onNote}</Note>
      <View className="mt-3 rounded-card bg-card pb-1">
        <Text variant="meta" tone="text3" className="px-5 pt-4">
          {t.intensity}
        </Text>
        <View className="flex-row gap-2 px-5 py-3">
          {LEVELS.map((v) => (
            <Pill key={v} on={level === v} onPress={() => setPicked(v)}>
              {t.levels[v]}
            </Pill>
          ))}
        </View>
      </View>

      <SectionTitle>{t.nagSection}</SectionTitle>
      <ListCard>
        {t.nags[level].map((body, i) => (
          <PushCard key={body} body={body} time={i ? t.times.am10 : t.times.am9} divider={i > 0} />
        ))}
      </ListCard>
      <Text variant="meta" tone="text3" className="mt-2 px-1">
        {t.nagNote(dailyLimit(levelToIntensity(level)))}
      </Text>

      <SectionTitle>{t.quiet(quietFrom, quietTo)}</SectionTitle>
      <Text variant="sub" tone="text2" className="px-1">
        {t.quietNote}
      </Text>

      <SectionTitle>{t.familySection}</SectionTitle>
      <ListCard>
        <PushCard body={t.parentAnswered} time={t.times.pm910} />
        <PushCard body={t.childAsked} time={t.times.pm840} divider />
      </ListCard>
      <Text variant="meta" tone="text3" className="mt-2 px-1">
        {t.familyNote}
      </Text>
    </Screen>
  );
}
