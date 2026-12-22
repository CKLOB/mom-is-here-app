import { router } from 'expo-router';

import { useT } from '@/shared/lib/i18n';
import { Cta, EmptyState, Screen } from '@/shared/ui';

import { messages } from './messages';

export function NotFoundPage() {
  const t = useT(messages);
  return (
    <Screen scroll={false} contentClassName="grow justify-center">
      <EmptyState art="list" title={t.title} sub={t.sub}>
        <Cta onPress={() => router.replace('/')}>{t.home}</Cta>
      </EmptyState>
    </Screen>
  );
}
