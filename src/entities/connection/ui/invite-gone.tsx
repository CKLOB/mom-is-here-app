import { View } from 'react-native';

import { defineMessages, useT } from '@/shared/lib/i18n';
import { Cta, EmptyState, Screen } from '@/shared/ui';

const messages = defineMessages({
  ko: {
    title: '초대를 열 수 없어요',
    sub: '링크가 만료됐거나 이미 처리된 초대예요. 초대한 사람에게 새 링크를 요청해 주세요.',
    home: '홈으로 가기',
  },
  en: {
    title: "This invite can't be opened",
    sub: 'The link has expired or the invite was already handled. Ask the person who invited you for a new link.',
    home: 'Go to home',
  },
  ja: {
    title: '招待を開けません',
    sub: 'リンクの期限が切れたか、すでに処理された招待です。招待した人に新しいリンクを頼んでください。',
    home: 'ホームへ',
  },
});

/** 없는 코드·만료·이미 처리된 초대 링크를 열었을 때 */
export function InviteGone({ onHome }: { onHome: () => void }) {
  const t = useT(messages);
  return (
    <Screen scroll={false} contentClassName="pt-16">
      <View className="px-1">
        <EmptyState art="envelope" title={t.title} sub={t.sub}>
          <Cta tone="fill" onPress={onHome}>
            {t.home}
          </Cta>
        </EmptyState>
      </View>
    </Screen>
  );
}
