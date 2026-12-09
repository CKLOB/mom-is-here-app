import type { ReactNode } from 'react';
import { View } from 'react-native';

import { cn } from '@/shared/lib/cn';
import { ErrorState, Skeleton } from '@/shared/ui';

import { useStore } from '../model/store';

type Props = {
  empty?: ReactNode;
  skeleton?: 'feed' | 'tiles' | 'list';
  children: ReactNode;
  className?: string;
};

/** 데모 상태(마이 > 화면 상태 미리보기)에 따라 본문을 바꿔 보여준다 */
export function StateGate({ empty, skeleton = 'feed', children, className = 'pt-4' }: Props) {
  const demoState = useStore((s) => s.demoState);
  const setDemoState = useStore((s) => s.setDemoState);
  if (demoState === 'loading')
    return (
      <View className={cn(className)}>
        <Skeleton variant={skeleton} />
      </View>
    );
  if (demoState === 'error')
    return (
      <View className={cn(className)}>
        <ErrorState
          onRetry={() => {
            setDemoState('loading');
            setTimeout(() => setDemoState('normal'), 900);
          }}
        />
      </View>
    );
  if (demoState === 'empty' && empty) return <View className={cn(className)}>{empty}</View>;
  return <>{children}</>;
}
