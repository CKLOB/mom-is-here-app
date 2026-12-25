import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { useWeatherRegions } from '@/entities/calendar-setting';
import { regions, useRegionLabel, useStore } from '@/entities/demo';
import { useT } from '@/shared/lib/i18n';
import { Cta, Field, Pill, Sheet, Text } from '@/shared/ui';

import { messages } from './messages';

type Props = { visible: boolean; onClose: () => void };

const sidoOf = (code: string) => code.trim().split(/\s+/)[0] ?? code;

export function RegionSheet({ visible, onClose }: Props) {
  const t = useT(messages);
  const regionLabel = useRegionLabel();
  const region = useStore((s) => s.region);
  const set = useStore((s) => s.set);
  const showToast = useStore((s) => s.showToast);
  // 목록을 못 받으면 시·도만 고를 수 있다. 서버는 시·도 이름만 보내도 그 지역 날씨를 준다.
  const all = useWeatherRegions().data ?? [];
  const [q, setQ] = useState('');
  const [pick, setPick] = useState(region);
  const [sido, setSido] = useState(sidoOf(region));
  const districts = all.filter((r) => r.sido === sido && r.name !== '전체').map((r) => r.code);
  const query = q.trim().toLowerCase();
  const found = query
    ? [...regions, ...all.filter((r) => r.name !== '전체').map((r) => r.code)].filter((code) =>
        regionLabel(code).toLowerCase().includes(query),
      )
    : [];

  const pill = (code: string, label = regionLabel(code)) => (
    <Pill key={code} size="md" on={pick === code} onPress={() => setPick(code)}>
      {label}
    </Pill>
  );

  return (
    <Sheet visible={visible} onClose={onClose} dragArea="handle">
      <Text variant="head">{t.regionTitle}</Text>
      <Text variant="sub" tone="text2" className="mt-1">
        {t.regionSub}
      </Text>
      <View className="mt-4">
        <Field value={q} onChangeText={setQ} placeholder={t.regionPlaceholder} />
      </View>
      <ScrollView className="mt-3 max-h-80" keyboardShouldPersistTaps="handled">
        {query ? (
          <View className="flex-row flex-wrap gap-2">
            {found.map((code) => pill(code))}
            {found.length === 0 && (
              <Text variant="sub" tone="text3" className="py-2">
                {t.regionEmpty}
              </Text>
            )}
          </View>
        ) : (
          <>
            <View className="flex-row flex-wrap gap-2">
              {regions.map((d) => (
                <Pill
                  key={d}
                  size="md"
                  on={sido === d}
                  onPress={() => {
                    setSido(d);
                    setPick(d);
                  }}>
                  {regionLabel(d)}
                </Pill>
              ))}
            </View>
            {districts.length > 0 && (
              <>
                <Text variant="meta" tone="text3" className="mt-5">
                  {t.regionDistrict(regionLabel(sido))}
                </Text>
                <View className="mt-2 flex-row flex-wrap gap-2">
                  {pill(sido, t.regionWhole)}
                  {districts.map((code) => pill(code, code.slice(sido.length).trim()))}
                </View>
              </>
            )}
          </>
        )}
      </ScrollView>
      <Cta
        className="mt-6"
        onPress={() => {
          set({ region: pick });
          showToast(t.regionSaved(regionLabel(pick)));
          onClose();
        }}>
        {t.save}
      </Cta>
    </Sheet>
  );
}
