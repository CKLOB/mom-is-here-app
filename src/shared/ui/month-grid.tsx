import { Pressable, View } from 'react-native';

import { cn } from '@/shared/lib/cn';

import { Text } from './text';

const DAYS = 7;

type Props = {
  year: number;
  month: number;
  week: readonly string[];
  selected?: number;
  today?: number;
  marked?: (day: number) => boolean;
  disabled?: (day: number) => boolean;
  dayLabel: (day: number) => string;
  onSelect: (day: number) => void;
};

export function MonthGrid({
  year,
  month,
  week,
  selected,
  today,
  marked,
  disabled,
  dayLabel,
  onSelect,
}: Props) {
  const first = new Date(year, month - 1, 1).getDay();
  const last = new Date(year, month, 0).getDate();
  const rows = Array.from({ length: Math.ceil((first + last) / DAYS) }, (_, r) =>
    Array.from({ length: DAYS }, (_, c) => {
      const d = r * DAYS + c - first + 1;
      return d >= 1 && d <= last ? d : null;
    }),
  );

  return (
    <View>
      <View className="flex-row">
        {week.map((w) => (
          <Text key={w} variant="meta" tone="text3" className="flex-1 pb-1 text-center">
            {w}
          </Text>
        ))}
      </View>
      {rows.map((row, r) => (
        <View key={r} className="flex-row">
          {row.map((d, c) => {
            if (d === null) return <View key={c} className="flex-1" />;
            const on = d === selected;
            const off = !!disabled?.(d);
            return (
              <Pressable
                key={c}
                accessibilityRole="button"
                accessibilityLabel={dayLabel(d)}
                accessibilityState={{ selected: on, disabled: off }}
                disabled={off}
                onPress={() => onSelect(d)}
                className="h-12 flex-1 items-center pt-1 active:opacity-60">
                <View
                  className={cn(
                    'size-9 items-center justify-center rounded-chip',
                    on && 'bg-chip-on',
                  )}>
                  <Text
                    weight={on || d === today ? 'semibold' : undefined}
                    tone={on ? 'onAccent' : off ? 'textOff' : d === today ? 'accent' : 'text1'}
                    maxFontSizeMultiplier={1.1}
                    className="text-center">
                    {d}
                  </Text>
                </View>
                {marked?.(d) && <View className="mt-0.5 size-1 rounded-chip bg-text-3" />}
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}
