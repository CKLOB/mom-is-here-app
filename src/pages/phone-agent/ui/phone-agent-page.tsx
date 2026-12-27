import { useFocusEffect, router } from 'expo-router';
import { useCallback } from 'react';
import { Alert, Linking, View } from 'react-native';

import { useStore, type PhoneAgentKey } from '@/entities/demo';
import {
  PHONE_AGENT_KEYS,
  deliveryCartReady,
  openDeliveryCartSettings,
  hasContactsPermission,
  needsContacts,
  requestContactsPermission,
  requestDirectSms,
} from '@/features/phone-agent';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import { AppBar, Cta, ListCard, Note, Screen, SectionTitle, Text, Toggle } from '@/shared/ui';

import { messages } from './messages';

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/my/settings'));

export function PhoneAgentPage() {
  const t = useT(messages);
  const on = useStore((s) => s.phoneAgent);
  const set = useStore((s) => s.set);
  const showToast = useStore((s) => s.showToast);
  const anyOn = PHONE_AGENT_KEYS.some((k) => on[k]);

  const change = (k: PhoneAgentKey, v: boolean) =>
    set({ phoneAgent: { ...useStore.getState().phoneAgent, [k]: v } });

  useFocusEffect(
    useCallback(() => {
      const current = useStore.getState().phoneAgent;
      if (!PHONE_AGENT_KEYS.some((k) => needsContacts(k) && current[k])) return;
      void hasContactsPermission().then((granted) => {
        if (granted) return;
        set({
          phoneAgent: {
            ...useStore.getState().phoneAgent,
            sms: false,
            call: false,
            aiCall: false,
          },
        });
      });
    }, [set]),
  );

  const checkCart = () => {
    const ready = deliveryCartReady();
    if (ready === 'NOT_INSTALLED') return showToast(t.noBaemin);
    if (ready !== 'SERVICE_OFF') return;
    Alert.alert(t.a11yTitle, t.a11yBody, [
      { text: t.cancel, style: 'cancel' },
      { text: t.a11yOpen, onPress: openDeliveryCartSettings },
    ]);
  };

  const turnOn = (k: PhoneAgentKey) => {
    const [title, body] = t.items[k];
    Alert.alert(t.confirmTitle(title), body, [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.turnOn,
        onPress: async () => {
          if (needsContacts(k) && !(await requestContactsPermission())) {
            Alert.alert(t.deniedTitle, t.deniedBody, [
              { text: t.cancel, style: 'cancel' },
              { text: t.openSettings, onPress: () => void Linking.openSettings() },
            ]);
            return;
          }
          if (k === 'sms') await requestDirectSms();
          change(k, true);
          showToast(t.turnedOn(title));
          if (k === 'deliveryCart') checkCart();
        },
      },
    ]);
  };

  const allOff = () => {
    set({
      phoneAgent: { sms: false, call: false, aiCall: false, openApp: false, deliveryCart: false },
    });
    showToast(t.allOffDone);
  };

  return (
    <Screen header={<AppBar title={t.title} onBack={goBack} />} contentClassName="pt-1">
      <Note>{t.intro}</Note>
      <SectionTitle>{t.section}</SectionTitle>
      <ListCard>
        {PHONE_AGENT_KEYS.map((k, i) => (
          <View
            key={k}
            className={cn(
              'flex-row items-center gap-3 px-5 py-4',
              i > 0 && 'border-t border-divider', // ds-ok: 리스트 행 구분선
            )}>
            <View className="flex-1">
              <Text weight="medium">{t.items[k][0]}</Text>
              <Text variant="sub" tone="text3" className="mt-0.5">
                {t.items[k][1]}
              </Text>
            </View>
            <Toggle
              label={t.items[k][0]}
              on={on[k]}
              onChange={() => (on[k] ? change(k, false) : turnOn(k))}
            />
          </View>
        ))}
      </ListCard>
      <Text variant="meta" tone="text3" className="mt-2 px-1">
        {t.footnote}
      </Text>
      <Cta tone="fill" className="mt-6" disabled={!anyOn} onPress={allOff}>
        {t.allOff}
      </Cta>
    </Screen>
  );
}
