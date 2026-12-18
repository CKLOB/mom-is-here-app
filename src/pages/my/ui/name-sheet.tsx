import { useState } from 'react';

import { useStore } from '@/entities/demo';
import { useUpdateDisplayName } from '@/entities/member';
import { Cta, Field, Sheet, Text } from '@/shared/ui';

type Props = { visible: boolean; name: string; onClose: () => void };

/** 가족에게 보이는 이름 바꾸기. 열 때마다 key를 바꿔 새로 시작한다 */
export function NameSheet({ visible, name, onClose }: Props) {
  const showToast = useStore((s) => s.showToast);
  const update = useUpdateDisplayName();
  const [value, setValue] = useState(name);
  const trimmed = value.trim();
  const save = () =>
    update.mutate(trimmed, {
      onSuccess: () => {
        showToast('이름을 바꿨어요');
        onClose();
      },
      onError: () => showToast('이름을 바꾸지 못했어요. 다시 시도해 주세요'),
    });
  return (
    <Sheet visible={visible} onClose={onClose}>
      <Text variant="head">가족에게 보이는 이름</Text>
      <Text variant="sub" tone="text2" className="mt-1">
        연결된 가족의 질문, 소식, 답장에 이 이름으로 보여요.
      </Text>
      <Field
        className="mt-4"
        value={value}
        onChangeText={setValue}
        maxLength={50}
        placeholder="예: 민지"
        autoFocus
      />
      <Cta
        className="mt-6"
        disabled={!trimmed || trimmed === name || update.isPending}
        onPress={save}>
        저장
      </Cta>
    </Sheet>
  );
}
