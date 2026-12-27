import { useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/shared/lib/i18n';

import { Cta, Pill } from './controls';
import { uiMessages } from './messages';
import { Sheet } from './overlay';
import { Text } from './text';

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, '0'));
const MINUTES = ['00', '10', '20', '30', '40', '50'];

type Props = {
  visible: boolean;
  title: string;
  value: string;
  onSave: (v: string) => void;
  onClose: () => void;
};

export function TimeSheet({ visible, title, value, onSave, onClose }: Props) {
  const t = useT(uiMessages);
  const [h0, m0] = value.split(':');
  const [h, setH] = useState(h0 ?? '00');
  const [m, setM] = useState(m0 ?? '00');
  return (
    <Sheet visible={visible} onClose={onClose}>
      <Text variant="head">{title}</Text>
      <Text variant="meta" tone="text3" className="mt-4">
        {t.hour}
      </Text>
      <View className="mt-2 flex-row flex-wrap gap-2">
        {HOURS.map((x) => (
          <Pill key={x} on={h === x} onPress={() => setH(x)}>
            {x}
          </Pill>
        ))}
      </View>
      <Text variant="meta" tone="text3" className="mt-5">
        {t.minute}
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
        {t.save}
      </Cta>
    </Sheet>
  );
}
