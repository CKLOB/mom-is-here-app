import { useState } from 'react';
import { View } from 'react-native';

import { useT } from '@/shared/lib/i18n';
import { Cta, Pill, Sheet, Text, TextArea } from '@/shared/ui';

import { messages } from './messages';

const REASONS = ['wrong', 'risky', 'tone', 'source', 'offTopic'] as const;
type Reason = (typeof REASONS)[number];

type Props = { visible: boolean; onClose: () => void; onSend: () => void };

export function ReportSheet({ visible, onClose, onSend }: Props) {
  const t = useT(messages);
  const [picked, setPicked] = useState<Reason[]>([]);
  const [note, setNote] = useState('');
  const done = (fn: () => void) => {
    setPicked([]);
    setNote('');
    fn();
  };
  return (
    <Sheet visible={visible} onClose={() => done(onClose)}>
      <Text variant="head">{t.reportTitle}</Text>
      <Text variant="sub" tone="text2" className="mt-1">
        {t.reportSub}
      </Text>
      <View className="mt-4 flex-row flex-wrap gap-2">
        {REASONS.map((r) => {
          const on = picked.includes(r);
          return (
            <Pill
              key={r}
              on={on}
              onPress={() => setPicked(on ? picked.filter((x) => x !== r) : [...picked, r])}>
              {t.reasons[r]}
            </Pill>
          );
        })}
      </View>
      <TextArea
        value={note}
        onChangeText={setNote}
        placeholder={t.reportPlaceholder}
        className="mt-4"
      />
      {picked.includes('risky') && (
        <Text variant="sub" tone="text2" className="mt-2">
          {t.riskyNote}
        </Text>
      )}
      <Cta className="mt-5" disabled={!picked.length} onPress={() => done(onSend)}>
        {t.send}
      </Cta>
    </Sheet>
  );
}
