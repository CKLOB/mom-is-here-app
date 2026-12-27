import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useT } from '@/shared/lib/i18n';
import { Text, TimeSheet, Toggle } from '@/shared/ui';

import { messages } from '../lib/messages';

const DEFAULT_TIME = '18:00';

const firstAlert = (time: string) => {
  const [h, m] = time.split(':').map(Number);
  return `${String((m ? h + 1 : h) % 24).padStart(2, '0')}:00`;
};

type Props = {
  value: string | null;
  onChange: (v: string | null) => void;
  notify?: boolean;
};

export function RepeatTimeField({ value, onChange, notify = true }: Props) {
  const t = useT(messages);
  const [open, setOpen] = useState(false);
  const [sheetKey, setSheetKey] = useState(0);
  return (
    <View>
      <View className="flex-row items-center">
        <Text weight="medium" className="flex-1">
          {t.setTime}
        </Text>
        <Toggle
          label={t.setTime}
          on={value != null}
          onChange={() => onChange(value == null ? DEFAULT_TIME : null)}
        />
      </View>
      {value != null && (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t.timeLabel(value)}
            onPress={() => {
              setSheetKey((n) => n + 1);
              setOpen(true);
            }}
            className="mt-3 h-[52px] justify-center rounded-inset bg-inset px-4 active:opacity-70">
            <Text weight="medium">{value}</Text>
          </Pressable>
          {notify && (
            <Text variant="sub" tone="text3" className="mt-3">
              {t.alertFrom(firstAlert(value))}
            </Text>
          )}
          <TimeSheet
            key={sheetKey}
            visible={open}
            title={t.time}
            value={value}
            onSave={onChange}
            onClose={() => setOpen(false)}
          />
        </>
      )}
    </View>
  );
}
