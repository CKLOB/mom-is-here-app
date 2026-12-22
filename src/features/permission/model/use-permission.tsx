import { useState, type ReactNode } from 'react';
import { Linking, View } from 'react-native';

import { usePermInfo, useStore, type PermKey } from '@/entities/demo';
import { useT } from '@/shared/lib/i18n';
import { Cta, IconDot, Note, Sheet, Text } from '@/shared/ui';

import { messages } from './messages';

type Pending = { ok: () => void; alt?: () => void };

export function usePermission(k: PermKey) {
  const state = useStore((s) => s.perms[k]);
  const setPerm = useStore((s) => s.setPerm);
  const showToast = useStore((s) => s.showToast);
  const [pending, setPending] = useState<Pending | null>(null);
  const request = (ok: () => void, alt?: () => void) =>
    state === 'granted' ? ok() : setPending({ ok, alt });
  const t = useT(messages);
  const info = usePermInfo()[k];
  const close = () => setPending(null);
  const run = (fn?: () => void) => {
    close();
    fn?.();
  };

  const sheet: ReactNode = (
    <Sheet visible={!!pending} onClose={close}>
      <IconDot name={info.icon} size={56} />
      {state === 'denied' ? (
        <>
          <Text variant="head" weight="bold" className="mt-4">
            {t.offTitle(info.title)}
          </Text>
          <Text variant="sub" tone="text2" className="mt-1.5">
            {t.offBody(info.title, info.without)}
          </Text>
          <View className="mt-6 gap-2">
            <Cta
              onPress={() => {
                close();
                Linking.openSettings().catch(() => showToast(t.openSettingsFailed));
              }}>
              {t.openSettings}
            </Cta>
            <Cta tone="fill" onPress={() => run(pending?.alt)}>
              {t.alt[k]}
            </Cta>
          </View>
        </>
      ) : (
        <>
          <Text variant="head" weight="bold" className="mt-4">
            {t.needTitle(info.title)}
          </Text>
          <Text variant="sub" tone="text2" className="mt-1.5">
            {t.needBody(info.why)}
          </Text>
          <Note className="mt-4">{t.okWithout(info.without)}</Note>
          <View className="mt-6 gap-2">
            <Cta
              onPress={() => {
                setPerm(k, 'granted');
                run(pending?.ok);
              }}>
              {t.continue}
            </Cta>
            <Cta
              tone="fill"
              onPress={() => {
                run(pending?.alt);
              }}>
              {t.alt[k]}
            </Cta>
          </View>
        </>
      )}
    </Sheet>
  );
  return { request, sheet, state };
}
