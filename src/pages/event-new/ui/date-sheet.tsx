import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import { Icon, Sheet, Text } from '@/shared/ui';

import { dateKey, parseDate } from './date';
import { dateSheetMessages } from './messages';

const RANGE_MONTHS = 12;

type Props = {
  visible: boolean;
  title: string;
  value: string;
  onSave: (v: string) => void;
  onClose: () => void;
};

export function DateSheet({ visible, title, value, onSave, onClose }: Props) {
  const t = useT(dateSheetMessages);
  const init = parseDate(value);
  const [ym, setYm] = useState({ year: init.getFullYear(), month: init.getMonth() });
  const now = new Date();
  const offset = (ym.year - now.getFullYear()) * 12 + ym.month - now.getMonth();
  const firstDow = new Date(ym.year, ym.month, 1).getDay();
  const lastDay = new Date(ym.year, ym.month + 1, 0).getDate();
  const cells = [
    ...Array.from({ length: firstDow }, () => null),
    ...Array.from({ length: lastDay }, (_, i) => i + 1),
  ];
  const move = (delta: number) => {
    const d = new Date(ym.year, ym.month + delta, 1);
    setYm({ year: d.getFullYear(), month: d.getMonth() });
  };

  return (
    <Sheet visible={visible} onClose={onClose}>
      <View className="flex-row items-center justify-between">
        <Text variant="head">{title}</Text>
        <View className="flex-row items-center gap-1">
          <Text weight="medium" tone="text2" className="mr-1">
            {t.monthTitle(ym.year, ym.month + 1)}
          </Text>
          {([-1, 1] as const).map((delta) => {
            const disabled = Math.abs(offset + delta) > RANGE_MONTHS;
            return (
              <Pressable
                key={delta}
                accessibilityRole="button"
                accessibilityLabel={delta < 0 ? t.prevMonth : t.nextMonth}
                accessibilityState={{ disabled }}
                disabled={disabled}
                hitSlop={8}
                onPress={() => move(delta)}
                className={cn(
                  'size-9 items-center justify-center rounded-inset active:bg-inset',
                  disabled && 'opacity-30',
                )}>
                <Icon
                  name={delta < 0 ? 'chevronLeft' : 'chevronRight'}
                  size={20}
                  className="text-text-2"
                />
              </Pressable>
            );
          })}
        </View>
      </View>
      <View className="mt-4 flex-row">
        {t.week.map((w) => (
          <Text key={w} variant="meta" tone="text3" className="flex-1 pb-2 text-center">
            {w}
          </Text>
        ))}
      </View>
      <View className="flex-row flex-wrap gap-y-1">
        {cells.map((d, i) => {
          const key = d === null ? '' : dateKey(new Date(ym.year, ym.month, d));
          const on = key === value;
          return (
            <View key={d === null ? 'x' + i : d} className="w-[14.2857%] items-center">
              {d !== null && (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ selected: on }}
                  onPress={() => {
                    onSave(key);
                    onClose();
                  }}
                  className={cn(
                    'h-11 w-10 items-center justify-center rounded-inset active:bg-inset',
                    on && 'bg-toast',
                  )}>
                  <Text weight={on ? 'semibold' : undefined} tone={on ? 'onAccent' : 'text1'}>
                    {d}
                  </Text>
                </Pressable>
              )}
            </View>
          );
        })}
      </View>
    </Sheet>
  );
}
