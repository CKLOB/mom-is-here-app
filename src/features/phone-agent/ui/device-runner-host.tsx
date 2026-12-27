import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, AppState, Pressable, View } from 'react-native';

import { useStore, type MapAppId, type PhoneAgentKey } from '@/entities/demo';
import { motion } from '@/shared/config';
import { tr, useT } from '@/shared/lib/i18n';
import { Cta, Field, Icon, Sheet, Text } from '@/shared/ui';

import { lastDigits, type ContactMatch } from '../lib/call-contact';
import { openDeliveryCartSettings } from '../lib/delivery-cart';
import { deviceMessages } from '../lib/messages';
import { MAP_APPS } from '../lib/open-app';
import { sendsDirectly } from '../lib/send-sms';
import { checkAlarmVoices } from '../model/alarm-voice';
import type { ContactKey } from '../model/capabilities';
import type { DeliveryCartCommand } from '../model/commands';
import { flushReports } from '../model/report';
import { setPrompter, type Prompter } from '../model/runner';

const SMS_MAX = 2000;
const SHEET_GONE_MS = motion.fall + 200;

type Ask<K extends string, D, R> = { kind: K; answer: (r: R | null) => void } & D;

type Prompt =
  | Ask<'people', { people: ContactMatch[]; purpose: ContactKey }, ContactMatch>
  | Ask<'sms', { to: ContactMatch; body: string }, string>
  | Ask<'call', { to: ContactMatch }, true>
  | Ask<'map', object, MapAppId>
  | Ask<'cart', { cart: DeliveryCartCommand }, true>;

export function DeviceRunnerHost() {
  const qc = useQueryClient();
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const open = useRef<Prompt | null>(null);

  useEffect(() => {
    const ask = <R,>(make: (answer: (r: R | null) => void) => Prompt) =>
      new Promise<R | null>((resolve) => {
        const next = make((r) => {
          if (open.current !== next) return;
          open.current = null;
          setPrompt(null);
          resolve(r);
        });
        open.current = next;
        setPrompt(next);
      });
    const sheetGone = () => new Promise((resolve) => setTimeout(resolve, SHEET_GONE_MS));
    const say = (text: string) => useStore.getState().showToast(text);
    const refresh = () => {
      void qc.invalidateQueries({ queryKey: ['ai-chat'] });
      void qc.invalidateQueries({ queryKey: ['wake-up-proposal'] });
    };

    const prompter: Prompter = {
      pickPerson: (people, purpose) =>
        ask<ContactMatch>((answer) => ({ kind: 'people', people, purpose, answer })),
      reviewSms: async (to, body) => {
        const text = await ask<string>((answer) => ({ kind: 'sms', to, body, answer }));
        await sheetGone();
        return text;
      },
      confirmCall: async (to) => !!(await ask<true>((answer) => ({ kind: 'call', to, answer }))),
      pickMap: () => ask<MapAppId>((answer) => ({ kind: 'map', answer })),
      confirmCart: async (cart) =>
        !!(await ask<true>((answer) => ({ kind: 'cart', cart, answer }))),
      needSetting: (key) => {
        const t = tr(deviceMessages);
        const label: Record<PhoneAgentKey, string> = {
          sms: t.smsLabel,
          call: t.callLabel,
          aiCall: t.aiCallLabel,
          openApp: t.openAppLabel,
          deliveryCart: t.cartLabel,
        };
        Alert.alert(t.offTitle(label[key]), t.offBody, [
          { text: t.cancel, style: 'cancel' },
          { text: t.goSettings, onPress: () => router.push('/my/phone-agent') },
        ]);
      },
      needAlarm: () => {
        const t = tr(deviceMessages);
        Alert.alert(t.alarmTitle, t.alarmBody, [
          { text: t.cancel, style: 'cancel' },
          { text: t.alarmAllow, onPress: () => router.push('/my/alarms') },
        ]);
      },
      needCart: (ready) => {
        const t = tr(deviceMessages);
        if (ready !== 'SERVICE_OFF')
          return say(ready === 'NOT_INSTALLED' ? t.cartNoApp : t.cartReasonOther);
        Alert.alert(t.cartServiceTitle, t.cartServiceBody, [
          { text: t.cancel, style: 'cancel' },
          { text: t.cartOpenSettings, onPress: openDeliveryCartSettings },
        ]);
      },
      cartDone: (r) => {
        const t = tr(deviceMessages);
        if (r.status === 'ADDED') {
          const lines = (r.lines ?? []).map((l) => t.cartLine(l.menu, l.quantity, l.price));
          return Alert.alert(t.cartAddedTitle, [...lines, t.cartAddedNote].join('\n'));
        }
        Alert.alert(
          r.status === 'STOPPED' ? t.cartStoppedTitle : t.cartFailedTitle,
          (r.reason && t.cartReasons[r.reason]) || t.cartReasonOther,
        );
      },
      formatTrain: (train) => tr(deviceMessages).train(train),
      alarmTitle: () => tr(deviceMessages).alarmDefault,
      finished: ({ expired, copied, quiet, numberUnsent, action }) => {
        const t = tr(deviceMessages);
        if (expired) say(t.expired);
        else if (copied) say(t.copied);
        else if (numberUnsent) say(t.numberUnsent);
        else if (!quiet) say(action?.text ?? t.notReported);
        refresh();
      },
    };

    const flush = () => {
      void flushReports().then((sent) => sent && refresh());
      void checkAlarmVoices();
    };
    setPrompter(prompter);
    flush();
    const sub = AppState.addEventListener('change', (s) => s === 'active' && flush());
    return () => {
      sub.remove();
      setPrompter(null);
      open.current?.answer(null);
    };
  }, [qc]);

  return (
    <Sheet visible={!!prompt} onClose={() => prompt?.answer(null)}>
      {prompt && <PromptView prompt={prompt} />}
    </Sheet>
  );
}

function PromptView({ prompt }: { prompt: Prompt }) {
  switch (prompt.kind) {
    case 'people':
      return <PeoplePrompt {...prompt} />;
    case 'sms':
      return <SmsPrompt {...prompt} />;
    case 'call':
      return <CallPrompt {...prompt} />;
    case 'map':
      return <MapPrompt {...prompt} />;
    case 'cart':
      return <CartPrompt {...prompt} />;
  }
}

type Of<K extends Prompt['kind']> = Extract<Prompt, { kind: K }>;

function Buttons({
  label,
  disabled,
  onCancel,
  onPress,
}: {
  label: string;
  disabled?: boolean;
  onCancel: () => void;
  onPress: () => void;
}) {
  const t = useT(deviceMessages);
  return (
    <View className="mt-5 flex-row gap-2">
      <Cta tone="fill" className="flex-1" onPress={onCancel}>
        {t.cancel}
      </Cta>
      <Cta className="flex-1" disabled={disabled} onPress={onPress}>
        {label}
      </Cta>
    </View>
  );
}

function PeoplePrompt({ people, purpose, answer }: Of<'people'>) {
  const t = useT(deviceMessages);
  const title = { sms: t.pickSms, call: t.pickPerson, aiCall: t.pickAiCall }[purpose];
  return (
    <>
      <Text variant="head">{title}</Text>
      {purpose === 'aiCall' && (
        <Text variant="sub" tone="text2" className="mt-1">
          {t.pickAiCallSub}
        </Text>
      )}
      <View className="mt-4 gap-2">
        {people.map((p) => (
          <Pressable
            key={`${p.name}${p.number}`}
            accessibilityRole="button"
            onPress={() => answer(p)}
            className="flex-row items-center justify-between rounded-inset bg-inset px-4 py-3.5 active:opacity-70">
            <Text weight="medium">{p.name}</Text>
            <Text variant="sub" tone="text3">
              {t.endsWith(lastDigits(p.number))}
            </Text>
          </Pressable>
        ))}
      </View>
    </>
  );
}

function SmsPrompt({ to, body, answer }: Of<'sms'>) {
  const t = useT(deviceMessages);
  const [draft, setDraft] = useState(body);
  const text = draft.trim();
  return (
    <>
      <Text variant="head">{t.smsTitle(to.name)}</Text>
      <Text variant="sub" tone="text3" className="mt-1">
        {t.endsWith(lastDigits(to.number))}
      </Text>
      <View className="mt-4">
        <Field
          label={t.smsBody}
          value={draft}
          onChangeText={(v) => setDraft(v.slice(0, SMS_MAX))}
          multiline
        />
      </View>
      <Text variant="meta" tone="text3" className="mt-2">
        {sendsDirectly() ? t.smsDirectNote : t.smsNote}
      </Text>
      <Buttons
        label={t.smsSend}
        disabled={!text}
        onCancel={() => answer(null)}
        onPress={() => answer(text)}
      />
    </>
  );
}

function CallPrompt({ to, answer }: Of<'call'>) {
  const t = useT(deviceMessages);
  return (
    <>
      <Text variant="head">{t.callTitle(to.name)}</Text>
      <Text variant="sub" tone="text2" className="mt-1.5">
        {t.callBody(lastDigits(to.number))}
      </Text>
      <Buttons label={t.callNow} onCancel={() => answer(null)} onPress={() => answer(true)} />
    </>
  );
}

function MapPrompt({ answer }: Of<'map'>) {
  const t = useT(deviceMessages);
  return (
    <>
      <Text variant="head">{t.pickMap}</Text>
      <Text variant="sub" tone="text2" className="mt-1">
        {t.pickMapSub}
      </Text>
      <View className="mt-4 gap-2">
        {MAP_APPS.map((id) => (
          <Pressable
            key={id}
            accessibilityRole="button"
            onPress={() => answer(id)}
            className="flex-row items-center justify-between rounded-inset bg-inset px-4 py-3.5 active:opacity-70">
            <Text weight="medium">{t.maps[id]}</Text>
            <Icon name="chevronRight" size={18} className="text-text-off" />
          </Pressable>
        ))}
      </View>
    </>
  );
}

function CartPrompt({ cart, answer }: Of<'cart'>) {
  const t = useT(deviceMessages);
  const rows = [[t.cartStore, cart.store], ...cart.items.map((i) => [i.name, `× ${i.quantity}`])];
  return (
    <>
      <Text variant="head">{t.cartTitle}</Text>
      <View className="mt-4 gap-2">
        {rows.map(([k, v], i) => (
          <View
            key={`${k}${i}`}
            className="flex-row items-center justify-between gap-3 rounded-inset bg-inset px-4 py-3.5">
            <Text tone={i ? 'text1' : 'text3'} className="shrink">
              {k}
            </Text>
            <Text weight="medium">{v}</Text>
          </View>
        ))}
      </View>
      <Text variant="meta" tone="text3" className="mt-3">
        {t.cartNote}
      </Text>
      <Buttons label={t.cartStart} onCancel={() => answer(null)} onPress={() => answer(true)} />
    </>
  );
}
