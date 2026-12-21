import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { useDeleteEvent } from '@/entities/calendar';
import { useStore, type CalEvent } from '@/entities/demo';
import { cn } from '@/shared/lib/cn';
import { Icon, Text } from '@/shared/ui';

/** 직접 넣은 일정을 지운다. 되돌릴 수 없어 한 번 더 묻는다 */
export function useConfirmDeleteEvent() {
  const del = useDeleteEvent();
  const showToast = useStore((s) => s.showToast);
  return (e: CalEvent) =>
    Alert.alert(
      `'${e.title}' 일정을 지울까요?`,
      '앱에 넣어 둔 일정만 지워지고, 되돌릴 수 없어요.',
      [
        { text: '취소', style: 'cancel' },
        {
          text: '지우기',
          style: 'destructive',
          onPress: () =>
            del.mutate(Number(e.id), {
              onSuccess: () => showToast('일정을 지웠어요'),
              onError: () => showToast('지우지 못했어요. 다시 시도해 주세요'),
            }),
        },
      ],
    );
}

/** 일정 한 줄: 시간 + 제목 · 장소 · 엄빠 메모 */
export function EventRow({
  e,
  divider,
  onDelete,
}: {
  e: CalEvent;
  divider?: boolean;
  /** 직접 넣은 일정에만 넘긴다 */
  onDelete?: () => void;
}) {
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
      {onDelete && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${e.title} 일정 지우기`}
          hitSlop={8}
          onPress={onDelete}
          className="size-8 shrink-0 items-center justify-center rounded-inset active:bg-inset">
          <Icon name="trash" size={18} className="text-text-off" />
        </Pressable>
      )}
    </View>
  );
}

/** 마지막으로 null이 아니었던 값. 시트가 닫히는 동안 내용이 비지 않게 한다 */
export function useLast<T>(v: T | null): T | null {
  const [last, setLast] = useState<T | null>(v);
  if (v !== null && v !== last) setLast(v);
  return v ?? last;
}
