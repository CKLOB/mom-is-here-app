import { useState } from 'react';
import { View } from 'react-native';

import { regions, toRegion, useStore } from '@/entities/demo';
import { Cta, Field, Pill, Sheet, Text } from '@/shared/ui';

type Props = { visible: boolean; onClose: () => void };

/** 날씨 지역 고르기 (LIV-05 지역 설정). 열 때마다 key를 바꿔 새로 시작한다 */
export function RegionSheet({ visible, onClose }: Props) {
  const region = useStore((s) => s.region);
  const set = useStore((s) => s.set);
  const showToast = useStore((s) => s.showToast);
  const [q, setQ] = useState('');
  const [pick, setPick] = useState(toRegion(region));
  const list = regions.filter((d) => d.includes(q.trim()));
  return (
    <Sheet visible={visible} onClose={onClose}>
      <Text variant="head">날씨 볼 지역</Text>
      <Text variant="sub" tone="text2" className="mt-1">
        위치 권한 없이 고른 지역의 날씨로 챙겨요.
      </Text>
      <View className="mt-4">
        <Field value={q} onChangeText={setQ} placeholder="시 · 도 이름으로 찾기" />
      </View>
      <View className="mt-3 flex-row flex-wrap gap-2">
        {list.map((d) => (
          <Pill key={d} size="md" on={pick === d} onPress={() => setPick(d)}>
            {d}
          </Pill>
        ))}
        {list.length === 0 && (
          <Text variant="sub" tone="text3" className="py-2">
            찾는 지역이 없어요
          </Text>
        )}
      </View>
      <Cta
        className="mt-6"
        onPress={() => {
          set({ region: pick });
          showToast(`${pick} 날씨로 바꿨어요`);
          onClose();
        }}>
        저장
      </Cta>
    </Sheet>
  );
}
