import { useState } from 'react';

import { useStore } from '@/entities/demo';
import { useUpdateDisplayName } from '@/entities/member';
import { useT } from '@/shared/lib/i18n';
import { Cta, Field, Sheet, Text } from '@/shared/ui';

import { messages } from './messages';

type Props = { visible: boolean; name: string; onClose: () => void };

export function NameSheet({ visible, name, onClose }: Props) {
  const t = useT(messages);
  const showToast = useStore((s) => s.showToast);
  const update = useUpdateDisplayName();
  const [value, setValue] = useState(name);
  const trimmed = value.trim();
  const save = () =>
    update.mutate(trimmed, {
      onSuccess: () => {
        showToast(t.nameSaved);
        onClose();
      },
      onError: () => showToast(t.nameFailed),
    });
  return (
    <Sheet visible={visible} onClose={onClose}>
      <Text variant="head">{t.nameTitle}</Text>
      <Text variant="sub" tone="text2" className="mt-1">
        {t.nameSub}
      </Text>
      <Field
        className="mt-4"
        value={value}
        onChangeText={setValue}
        maxLength={50}
        placeholder={t.namePlaceholder}
        autoFocus
      />
      <Cta
        className="mt-6"
        disabled={!trimmed || trimmed === name || update.isPending}
        onPress={save}>
        {t.save}
      </Cta>
    </Sheet>
  );
}
