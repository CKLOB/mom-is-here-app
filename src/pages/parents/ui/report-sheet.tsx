import { useState } from 'react';
import { View } from 'react-native';

import { Cta, Pill, Sheet, Text, TextArea } from '@/shared/ui';

const REASONS = [
  '사실과 달라요',
  '위험할 수 있어요',
  '말투가 불편해요',
  '출처가 이상해요',
  '질문과 상관없어요',
];

type Props = { visible: boolean; onClose: () => void; onSend: () => void };

/** AI 답변 신고: 이유 고르기 → 자세히(선택) → 보내기 */
export function ReportSheet({ visible, onClose, onSend }: Props) {
  const [picked, setPicked] = useState<string[]>([]);
  const [note, setNote] = useState('');
  // 웹은 열 때마다 새로 그려 비어 있다. 닫을 때 비워 다음에 열 때 같게 한다
  const done = (fn: () => void) => {
    setPicked([]);
    setNote('');
    fn();
  };
  return (
    <Sheet visible={visible} onClose={() => done(onClose)}>
      <Text variant="head">어떤 점이 아쉬웠어요?</Text>
      <Text variant="sub" tone="text2" className="mt-1">
        알려주면 같은 실수를 줄일게요. 여러 개 골라도 돼요.
      </Text>
      <View className="mt-4 flex-row flex-wrap gap-2">
        {REASONS.map((r) => {
          const on = picked.includes(r);
          return (
            <Pill
              key={r}
              on={on}
              onPress={() => setPicked(on ? picked.filter((x) => x !== r) : [...picked, r])}>
              {r}
            </Pill>
          );
        })}
      </View>
      <TextArea
        value={note}
        onChangeText={setNote}
        placeholder="자세히 알려주기 (선택)"
        className="mt-4"
      />
      {picked.includes('위험할 수 있어요') && (
        <Text variant="sub" tone="text2" className="mt-2">
          위험한 답변은 바로 확인하고, 필요하면 비슷한 답을 막을게요.
        </Text>
      )}
      <Cta className="mt-5" disabled={!picked.length} onPress={() => done(onSend)}>
        보내기
      </Cta>
    </Sheet>
  );
}
