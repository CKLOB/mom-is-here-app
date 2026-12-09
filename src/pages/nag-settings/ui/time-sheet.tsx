import { useState } from 'react';
import { View } from 'react-native';

import { Cta, Pill, Sheet, Text } from '@/shared/ui';

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = ['00', '10', '20', '30', '40', '50'];

type Props = {
  visible: boolean;
  title: string;
  /** 'HH:MM' */
  value: string;
  onSave: (v: string) => void;
  onClose: () => void;
};

/** 웹 <input type="time"> 대신: 시 · 분을 알약으로 고른다. 열 때마다 key를 바꿔 value에서 새로 시작한다 */
export function TimeSheet({ visible, title, value, onSave, onClose }: Props) {
  const [h0, m0] = value.split(':');
  const [h, setH] = useState(h0 ?? '00');
  const [m, setM] = useState(m0 ?? '00');
  return (
    <Sheet visible={visible} onClose={onClose}>
      <Text variant="head">{title}</Text>
      <Text variant="meta" tone="text3" className="mt-4">
        시
      </Text>
      <View className="mt-2 flex-row flex-wrap gap-2">
        {HOURS.map((x) => (
          <Pill key={x} on={h === x} onPress={() => setH(x)}>
            {x}
          </Pill>
        ))}
      </View>
      <Text variant="meta" tone="text3" className="mt-5">
        분
      </Text>
      <View className="mt-2 flex-row flex-wrap gap-2">
        {MINUTES.map((x) => (
          <Pill key={x} on={m === x} onPress={() => setM(x)}>
            {x}
          </Pill>
        ))}
      </View>
      <Cta
        className="mt-6"
        onPress={() => {
          onSave(`${h}:${m}`);
          onClose();
        }}>
        저장
      </Cta>
    </Sheet>
  );
}
