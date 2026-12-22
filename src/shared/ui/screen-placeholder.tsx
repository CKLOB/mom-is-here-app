import { useT } from '@/shared/lib/i18n';

import { EmptyState } from './states';
import { Screen } from './layout';
import { uiMessages } from './messages';

type Props = {
  title: string;
};

export function ScreenPlaceholder({ title }: Props) {
  const t = useT(uiMessages);
  return (
    <Screen contentClassName="grow justify-center">
      <EmptyState art="list" title={title} sub={t.preparing} />
    </Screen>
  );
}
