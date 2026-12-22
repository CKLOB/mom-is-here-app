import { useState, type ReactNode } from 'react';
import { Linking, View } from 'react-native';

import { permInfo, useStore, type PermKey } from '@/entities/demo';
import { Cta, IconDot, Note, Sheet, Text } from '@/shared/ui';

const ALT: Record<PermKey, string> = {
  mic: '키보드로 할게요',
  calendar: '직접 넣을게요',
  push: '나중에 할게요',
};

type Pending = { ok: () => void; alt?: () => void };

export function usePermission(k: PermKey) {
  const state = useStore((s) => s.perms[k]);
  const setPerm = useStore((s) => s.setPerm);
  const showToast = useStore((s) => s.showToast);
  const [pending, setPending] = useState<Pending | null>(null);
  const request = (ok: () => void, alt?: () => void) =>
    state === 'granted' ? ok() : setPending({ ok, alt });
  const info = permInfo[k];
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
            {info.title} 권한이 꺼져 있어요
          </Text>
          <Text variant="sub" tone="text2" className="mt-1.5">
            휴대폰 설정 › 엄마왔다 › {info.title}에서 켤 수 있어요. {info.without}.
          </Text>
          <View className="mt-6 gap-2">
            <Cta
              onPress={() => {
                close();
                Linking.openSettings().catch(() => showToast('설정을 열지 못했어요'));
              }}>
              휴대폰 설정 열기
            </Cta>
            <Cta tone="fill" onPress={() => run(pending?.alt)}>
              {ALT[k]}
            </Cta>
          </View>
        </>
      ) : (
        <>
          <Text variant="head" weight="bold" className="mt-4">
            {info.title} 권한이 필요해요
          </Text>
          <Text variant="sub" tone="text2" className="mt-1.5">
            {`${info.why}.\n다음 화면에서 휴대폰이 한 번 더 물어봐요.`}
          </Text>
          <Note className="mt-4">{`허용하지 않아도 괜찮아요.\n${info.without}.`}</Note>
          <View className="mt-6 gap-2">
            <Cta
              onPress={() => {
                setPerm(k, 'granted');
                run(pending?.ok);
              }}>
              계속하기
            </Cta>
            <Cta
              tone="fill"
              onPress={() => {
                run(pending?.alt);
              }}>
              {ALT[k]}
            </Cta>
          </View>
        </>
      )}
    </Sheet>
  );
  return { request, sheet, state };
}
