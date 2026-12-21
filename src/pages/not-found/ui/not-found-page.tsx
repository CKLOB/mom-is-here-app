import { router } from 'expo-router';

import { Cta, EmptyState, Screen } from '@/shared/ui';

export function NotFoundPage() {
  return (
    <Screen scroll={false} contentClassName="grow justify-center">
      <EmptyState
        art="list"
        title="찾는 화면이 없어요"
        sub="링크가 오래됐거나 잘못된 것 같아요. 처음 화면으로 돌아가 주세요.">
        <Cta onPress={() => router.replace('/')}>처음으로</Cta>
      </EmptyState>
    </Screen>
  );
}
