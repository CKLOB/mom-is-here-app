import { useState } from 'react';
import { View } from 'react-native';

import type { CalEvent } from '@/entities/demo';
import { cn } from '@/shared/lib/cn';
import { Text } from '@/shared/ui';

/** 일정 한 줄: 시간 + 제목 · 장소 · 엄빠 메모 */
export function EventRow({ e, divider }: { e: CalEvent; divider?: boolean }) {
  return (
    <View
      className={cn(
        'flex-row gap-4 px-5 py-4',
        // ds-ok: 리스트 행 구분선
        divider && 'border-t border-divider',
      )}>
      <Text weight="semibold" className="w-11 shrink-0 tabular-nums">
        {e.time}
      </Text>
      <View className="min-w-0 flex-1">
        <Text weight="medium">{e.title}</Text>
        {!!e.place && (
          <Text variant="sub" tone="text2">
            {e.place}
          </Text>
        )}
        {!!e.note && (
          <Text variant="sub" tone="accentInk" className="mt-1.5">
            엄빠 · {e.note}
          </Text>
        )}
      </View>
    </View>
  );
}

/** 마지막으로 null이 아니었던 값. 시트가 닫히는 동안 내용이 비지 않게 한다 */
export function useLast<T>(v: T | null): T | null {
  const [last, setLast] = useState<T | null>(v);
  if (v !== null && v !== last) setLast(v);
  return v ?? last;
}
