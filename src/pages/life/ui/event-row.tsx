import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { useDeleteEvent } from '@/entities/calendar';
import { useStore, type CalEvent } from '@/entities/demo';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import { Icon, Text } from '@/shared/ui';

import { messages } from './messages';

export function useConfirmDeleteEvent() {
  const t = useT(messages);
  const del = useDeleteEvent();
  const showToast = useStore((s) => s.showToast);
  return (e: CalEvent) =>
    Alert.alert(t.deleteEventTitle(e.title), t.deleteEventBody, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.delete,
        style: 'destructive',
        onPress: () =>
          del.mutate(Number(e.id), {
            onSuccess: () => showToast(t.eventDeleted),
            onError: () => showToast(t.deleteFailed),
          }),
      },
    ]);
}

export function EventRow({
  e,
  divider,
  onDelete,
}: {
  e: CalEvent;
  divider?: boolean;
  onDelete?: () => void;
}) {
  const t = useT(messages);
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
            {t.momDadNote(e.note)}
          </Text>
        )}
      </View>
      {onDelete && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t.deleteEventLabel(e.title)}
          hitSlop={8}
          onPress={onDelete}
          className="size-8 shrink-0 items-center justify-center rounded-inset active:bg-inset">
          <Icon name="trash" size={18} className="text-text-off" />
        </Pressable>
      )}
    </View>
  );
}

export function useLast<T>(v: T | null): T | null {
  const [last, setLast] = useState<T | null>(v);
  if (v !== null && v !== last) setLast(v);
  return v ?? last;
}
