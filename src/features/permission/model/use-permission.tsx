import { useState, type ReactNode } from 'react';
import { View } from 'react-native';

import { permInfo, useStore, type PermKey } from '@/entities/demo';
import { Cta, IconDot, Note, Sheet, Text } from '@/shared/ui';

const ALT: Record<PermKey, string> = {
  camera: '직접 입력할게요',
  mic: '키보드로 할게요',
  calendar: '직접 넣을게요',
  push: '나중에 할게요',
};

type Pending = { ok: () => void; alt?: () => void };

/**
 * 휴대폰 권한 안내: 기능을 처음 쓰는 순간에 하나씩 묻는다.
 * ask → 왜 필요한지 + 허용 안 해도 되는 길 → (허용) 휴대폰 시스템 창
 * denied → 휴대폰 설정에서 켜는 법 + 대체 경로
 * 반환된 sheet를 화면 어딘가에 그려 둔다.
 */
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
                setPerm(k, 'granted');
                showToast(`${info.title} 권한을 켰어요 (데모)`);
                run(pending?.ok);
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
            {info.why}. 다음 화면에서 휴대폰이 한 번 더 물어봐요.
          </Text>
          <Note className="mt-4">허용하지 않아도 괜찮아요. {info.without}.</Note>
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
                setPerm(k, 'denied');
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
