import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import { Icon, MonthGrid, Sheet, Text } from '@/shared/ui';

import { dateKey, parseDate } from './date';
import { dateSheetMessages } from './messages';

const RANGE_MONTHS = 12;

type Props = {
  visible: boolean;
  title: string;
  value: string;
  min?: string;
  onSave: (v: string) => void;
  onClose: () => void;
};

export function DateSheet({ visible, title, value, min, onSave, onClose }: Props) {
  const t = useT(dateSheetMessages);
  const init = parseDate(value);
  const [ym, setYm] = useState({ year: init.getFullYear(), month: init.getMonth() });
  const now = new Date();
  const offset = (ym.year - now.getFullYear()) * 12 + ym.month - now.getMonth();
  const keyOf = (d: number) => dateKey(new Date(ym.year, ym.month, d));
  const dayIn = (key: string) => {
    const d = parseDate(key);
    return d.getFullYear() === ym.year && d.getMonth() === ym.month ? d.getDate() : undefined;
  };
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
      <View className="mt-3">
        <MonthGrid
          year={ym.year}
          month={ym.month + 1}
          week={t.week}
          selected={dayIn(value)}
          today={dayIn(dateKey(now))}
          disabled={(d) => !!min && keyOf(d) < min}
          dayLabel={(d) => `${t.monthTitle(ym.year, ym.month + 1)} ${d}`}
          onSelect={(d) => {
            onSave(keyOf(d));
            onClose();
          }}
        />
      </View>
    </Sheet>
  );
}
