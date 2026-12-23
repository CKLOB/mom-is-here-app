import { View } from 'react-native';

import { useT } from '@/shared/lib/i18n';
import { Cta, Note, Sheet, Text } from '@/shared/ui';

import { messages } from './messages';

type Props = { visible: boolean; busy: boolean; onAgree: () => void; onClose: () => void };

export function ConsentSheet({ visible, busy, onAgree, onClose }: Props) {
  const t = useT(messages);
  return (
    <Sheet visible={visible} onClose={onClose}>
      <Text variant="head">{t.consentTitle}</Text>
      <View className="mt-4 gap-3">
        {t.consentRows.map(([label, body]) => (
          <View key={label}>
            <Text variant="meta" tone="text3">
              {label}
            </Text>
            <Text variant="sub" tone="text2" className="mt-0.5">
              {body}
            </Text>
          </View>
        ))}
      </View>
      <Note className="mt-4">{t.consentWarn}</Note>
      <View className="mt-5 gap-2">
        <Cta onPress={onAgree} disabled={busy}>
          {t.agree}
        </Cta>
        <Cta tone="fill" onPress={onClose}>
          {t.notNow}
        </Cta>
      </View>
    </Sheet>
  );
}
