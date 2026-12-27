import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

import { useStore } from '@/entities/demo';
import {
  alarmTimeLabel,
  listReminders,
  nextTimeAt,
  removeReminder,
  setReminder,
  type Reminder,
} from '@/features/phone-agent';
import { useT } from '@/shared/lib/i18n';
import {
  Cta,
  EmptyState,
  IconDot,
  ListCard,
  MiniBtn,
  Note,
  Row,
  SectionTitle,
  TimeSheet,
} from '@/shared/ui';

import { messages } from './messages';

export function Reminders() {
  const t = useT(messages);
  const showToast = useStore((s) => s.showToast);
  const [items, setItems] = useState<Reminder[] | null>(null);
  const [picking, setPicking] = useState(false);

  const load = useCallback(() => void listReminders().then(setItems), []);

  useFocusEffect(load);

  const add = async (time: string) => {
    const result = await setReminder(nextTimeAt(time), t.reminderPush);
    showToast(
      result === 'SCHEDULED'
        ? t.reminderAdded
        : result === 'NO_PERMISSION'
          ? t.reminderNeedPermission
          : t.reminderFailed,
    );
    load();
  };

  const remove = async (id: string) => {
    showToast((await removeReminder(id)) ? t.reminderRemoved : t.failed);
    load();
  };

  return (
    <>
      <Note>{t.reminderIntro}</Note>
      <SectionTitle>{t.reminderSection}</SectionTitle>
      {items?.length === 0 ? (
        <EmptyState art="calendar" title={t.reminderEmpty} />
      ) : (
        <ListCard>
          {(items ?? []).map((r, i) => (
            <Row
              key={r.id}
              left={<IconDot name="clock" />}
              title={alarmTimeLabel(r.at)}
              right={<MiniBtn onPress={() => void remove(r.id)}>{t.remove}</MiniBtn>}
              divider={i > 0}
            />
          ))}
        </ListCard>
      )}
      <Cta className="mt-4" onPress={() => setPicking(true)}>
        {t.reminderAdd}
      </Cta>
      <TimeSheet
        visible={picking}
        title={t.reminderPick}
        value="07:00"
        onSave={(time) => void add(time)}
        onClose={() => setPicking(false)}
      />
    </>
  );
}
