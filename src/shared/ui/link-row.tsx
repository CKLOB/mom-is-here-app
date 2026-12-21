import { Pressable } from 'react-native';

import { cn } from '@/shared/lib/cn';

import { Icon } from './icon';
import { Text } from './text';

type LinkRowProps = {
  title: string;
  sub?: string;
  onPress: () => void;
  /** 첫 행이 아니면 위에 구분선 */
  divider?: boolean;
  danger?: boolean;
};

/** 눌러서 다른 화면·시트로 가는 목록 행 */
export function LinkRow({ title, sub, onPress, divider, danger }: LinkRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={cn(
        'flex-row items-center gap-3 px-5 py-4 active:bg-inset',
        divider && 'border-t border-divider', // ds-ok: 리스트 행 구분선
      )}>
      <Text weight="medium" tone={danger ? 'danger' : 'text1'} className="flex-1">
        {title}
      </Text>
      {!!sub && (
        <Text variant="sub" tone="text3">
          {sub}
        </Text>
      )}
      <Icon name="chevronRight" size={20} className="text-text-off" />
    </Pressable>
  );
}
