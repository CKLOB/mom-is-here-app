import { useFocusEffect, router } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert, Platform, View } from 'react-native';

import { useStore } from '@/entities/demo';
import {
  alarmSupported,
  alarmTimeLabel,
  askAlarmPermission,
  cancelAlarm,
  listAlarms,
  refreshAlarmReady,
  reminderSupported,
  useAlarmReady,
} from '@/features/phone-agent';
import type { NativeAlarm } from '@/shared/lib/alarm-native';
import { useT } from '@/shared/lib/i18n';
import {
  AppBar,
  Cta,
  EmptyState,
  IconDot,
  ListCard,
  MiniBtn,
  Note,
  Row,
  Screen,
  SectionTitle,
  Tag,
  Text,
} from '@/shared/ui';

import { messages } from './messages';
import { Reminders } from './reminders';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/my'));

export function AlarmsPage() {
  const t = useT(messages);
  if (!reminderSupported()) return <Alarms />;
  return (
    <Screen header={<AppBar title={t.reminderTitle} onBack={goBack} />} contentClassName="pt-1">
      <Reminders />
    </Screen>
  );
}

function Alarms() {
  const t = useT(messages);
  const showToast = useStore((s) => s.showToast);
  const ready = useAlarmReady((s) => s.ready);
  const supported = alarmSupported();
  const [alarms, setAlarms] = useState<NativeAlarm[] | null>(null);

  const load = useCallback(() => {
    void refreshAlarmReady();
    void listAlarms().then(setAlarms);
  }, []);

  useFocusEffect(load);

  const allow = async () => {
    await askAlarmPermission();
    load();
  };

  const remove = (a: NativeAlarm) =>
    Alert.alert(t.removeTitle, alarmTimeLabel(a.at), [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.removeConfirm,
        style: 'destructive',
        onPress: async () => {
          const ok = await cancelAlarm(a.id);
          showToast(ok ? t.removed : t.failed);
          load();
        },
      },
    ]);

  return (
    <Screen header={<AppBar title={t.title} onBack={goBack} />} contentClassName="pt-1">
      <Note>{t.intro}</Note>
      {!supported ? (
        <Text variant="sub" tone="text2" className="mt-4 px-1">
          {t.unsupported}
        </Text>
      ) : (
        !ready && (
          <ListCard className="mt-4">
            <Row
              title={t.needPermission}
              sub={Platform.OS === 'ios' ? t.needPermissionSubIos : t.needPermissionSub}
            />
            <Cta className="mx-5 mb-5" onPress={() => void allow()}>
              {t.allow}
            </Cta>
          </ListCard>
        )
      )}
      {supported && (
        <>
          <SectionTitle>{t.section}</SectionTitle>
          {alarms && alarms.length === 0 ? (
            <EmptyState art="calendar" title={t.emptyTitle} sub={t.emptySub} />
          ) : (
            <ListCard>
              {(alarms ?? []).map((a, i) => (
                <Row
                  key={a.id}
                  left={<IconDot name="clock" />}
                  title={alarmTimeLabel(a.at)}
                  sub={
                    a.voice ? (
                      <View className="mt-1 gap-1">
                        {!!a.title && (
                          <Text variant="sub" tone="text2">
                            {a.title}
                          </Text>
                        )}
                        <Tag>{t.syntheticVoice}</Tag>
                      </View>
                    ) : (
                      a.title || undefined
                    )
                  }
                  right={<MiniBtn onPress={() => remove(a)}>{t.remove}</MiniBtn>}
                  divider={i > 0}
                />
              ))}
            </ListCard>
          )}
          <Text variant="meta" tone="text3" className="mt-2 px-1">
            {t.note}
          </Text>
        </>
      )}
    </Screen>
  );
}
