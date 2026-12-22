import { useState } from 'react';
import { View } from 'react-native';

import { regions, toRegion, useRegionLabel, useStore } from '@/entities/demo';
import { useT } from '@/shared/lib/i18n';
import { Cta, Field, Pill, Sheet, Text } from '@/shared/ui';

import { messages } from './messages';

type Props = { visible: boolean; onClose: () => void };

export function RegionSheet({ visible, onClose }: Props) {
  const t = useT(messages);
  const regionLabel = useRegionLabel();
  const region = useStore((s) => s.region);
  const set = useStore((s) => s.set);
  const showToast = useStore((s) => s.showToast);
  const [q, setQ] = useState('');
  const [pick, setPick] = useState(toRegion(region));
  const list = regions.filter((d) => regionLabel(d).toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Sheet visible={visible} onClose={onClose}>
      <Text variant="head">{t.regionTitle}</Text>
      <Text variant="sub" tone="text2" className="mt-1">
        {t.regionSub}
      </Text>
      <View className="mt-4">
        <Field value={q} onChangeText={setQ} placeholder={t.regionPlaceholder} />
      </View>
      <View className="mt-3 flex-row flex-wrap gap-2">
        {list.map((d) => (
          <Pill key={d} size="md" on={pick === d} onPress={() => setPick(d)}>
            {regionLabel(d)}
          </Pill>
        ))}
        {list.length === 0 && (
          <Text variant="sub" tone="text3" className="py-2">
            {t.regionEmpty}
          </Text>
        )}
      </View>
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
