import { EmptyState } from './states';
import { Screen } from './layout';

type Props = {
  title: string;
};

export function ScreenPlaceholder({ title }: Props) {
  return (
    <Screen contentStyle={{ flexGrow: 1, justifyContent: 'center' }}>
      <EmptyState art="list" title={title} sub="화면을 준비하고 있어요" />
    </Screen>
  );
}
