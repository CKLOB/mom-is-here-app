import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { useStore, type MapAppId } from '@/entities/demo';
import {
  MAP_APPS,
  alreadyRan,
  composeSms,
  deliveryCartReady,
  openDeliveryCartSettings,
  startDeliveryCart,
  markRan,
  dial,
  findContacts,
  hasContactsPermission,
  isPhoneAgentOn,
  lastDigits,
  openApp,
  type CartResult,
  type ContactMatch,
  type DeliveryCartCommand,
  type DeviceCommand,
  type OpenAppCommand,
  type OpenResult,
  type SmsResult,
} from '@/features/phone-agent';
import { useT } from '@/shared/lib/i18n';
import { Cta, Field, Icon, MiniBtn, Sheet, Text } from '@/shared/ui';

import { deviceMessages } from './messages';

const SMS_MAX = 1000;

export function DeviceAction({
  command,
  actionId,
}: {
  command: DeviceCommand;
  actionId?: number | null;
}) {
  const t = useT(deviceMessages);
  const showToast = useStore((s) => s.showToast);
  const mapApp = useStore((s) => s.mapApp);
  const set = useStore((s) => s.set);
  const [busy, setBusy] = useState(false);
  const [pickMap, setPickMap] = useState<OpenAppCommand | null>(null);
  const [people, setPeople] = useState<ContactMatch[]>([]);
  const [draft, setDraft] = useState<{ to: ContactMatch; body: string } | null>(null);
  const [cartAsk, setCartAsk] = useState<DeliveryCartCommand | null>(null);
  const [ran, setRan] = useState(() => alreadyRan(actionId));
  const finish = () => {
    markRan(actionId);
    setRan(true);
  };

  const needSetting = (label: string) =>
    Alert.alert(t.offTitle(label), t.offBody, [
      { text: t.cancel, style: 'cancel' },
      { text: t.goSettings, onPress: () => router.push('/my/phone-agent') },
    ]);

  const report = (r: OpenResult) => {
    if (!r.ok) return showToast(t.notInstalled);
    if (r.copied) return showToast(t.copied);
    showToast(
      r.filled === 'route' ? t.openedRoute : r.filled === 'search' ? t.openedSearch : t.openedApp,
    );
  };

  const runOpen = async (cmd: OpenAppCommand, map: MapAppId) => {
    setBusy(true);
    try {
      report(await openApp(cmd, map, t.train));
    } finally {
      setBusy(false);
    }
  };

  const confirmCall = (p: ContactMatch) =>
    Alert.alert(t.callTitle(p.name), t.callBody(lastDigits(p.number)), [
      { text: t.cancel, style: 'cancel' },
      {
        text: t.callNow,
        onPress: () =>
          void dial(p.number)
            .then(finish)
            .catch(() => showToast(t.failed)),
      },
    ]);

  const pickPerson = (p: ContactMatch) =>
    command.kind === 'SEND_SMS' ? setDraft({ to: p, body: command.body }) : confirmCall(p);

  const smsToast: Record<SmsResult, string> = {
    SENT: t.smsSent,
    CANCELLED: t.smsCancelled,
    OPENED: t.smsOpened,
    NO_SMS: t.smsUnavailable,
    FAILED: t.failed,
  };

  const sendSms = async () => {
    if (!draft || busy || ran) return;
    if (!isPhoneAgentOn('sms')) {
      setDraft(null);
      return needSetting(t.smsLabel);
    }
    setBusy(true);
    const result = await composeSms(draft.to.number, draft.body.trim());
    setBusy(false);
    setDraft(null);
    if (result === 'SENT' || result === 'OPENED') finish();
    showToast(smsToast[result]);
  };

  const cartReason = (r: CartResult) => (r.reason && t.cartReasons[r.reason]) || t.cartReasonOther;

  const checkCart = () => {
    const ready = deliveryCartReady();
    if (ready === 'UNSUPPORTED') return showToast(t.cartUnsupported);
    if (ready === 'NOT_INSTALLED') return showToast(t.cartNoApp);
    if (ready === 'SERVICE_OFF')
      return Alert.alert(t.cartServiceTitle, t.cartServiceBody, [
        { text: t.cancel, style: 'cancel' },
        { text: t.cartOpenSettings, onPress: openDeliveryCartSettings },
      ]);
    return true;
  };

  const runCart = async () => {
    const cmd = cartAsk;
    setCartAsk(null);
    if (!cmd || busy || ran) return;
    if (!isPhoneAgentOn('deliveryCart')) return needSetting(t.cartLabel);
    if (checkCart() !== true) return;
    setBusy(true);
    finish();
    const r = await startDeliveryCart(cmd.store, cmd.menu, cmd.quantity);
    setBusy(false);
    if (r.status === 'ADDED')
      return Alert.alert(
        t.cartAddedTitle,
        t.cartAddedBody(r.menu ?? cmd.menu, r.quantity ?? cmd.quantity, r.price ?? ''),
      );
    Alert.alert(r.status === 'STOPPED' ? t.cartStoppedTitle : t.cartFailedTitle, cartReason(r));
  };

  const start = async () => {
    if (command.kind === 'FILL_DELIVERY_CART') {
      if (!isPhoneAgentOn('deliveryCart')) return needSetting(t.cartLabel);
      if (checkCart() === true) setCartAsk(command);
      return;
    }
    if (command.kind === 'OPEN_APP') {
      if (!isPhoneAgentOn('openApp')) return needSetting(t.openAppLabel);
      const isMap = command.app === 'MAP_ROUTE' || command.app === 'MAP_SEARCH';
      if (isMap && !mapApp) return setPickMap(command);
      return runOpen(command, mapApp ?? 'google');
    }
    const key = command.kind === 'SEND_SMS' ? 'sms' : 'call';
    const keyLabel = command.kind === 'SEND_SMS' ? t.smsLabel : t.callLabel;
    if (!isPhoneAgentOn(key)) return needSetting(keyLabel);
    if (!(await hasContactsPermission())) return needSetting(keyLabel);
    setBusy(true);
    try {
      const found = await findContacts(command.name);
      if (found.length === 0) return showToast(t.noContact(command.name));
      if (found.length === 1) return pickPerson(found[0]);
      setPeople(found);
    } catch {
      showToast(t.failed);
    } finally {
      setBusy(false);
    }
  };

  const label =
    command.kind === 'FILL_DELIVERY_CART'
      ? t.cartButton(command.menu)
      : command.kind === 'CALL_CONTACT'
        ? t.callButton(command.name)
        : command.kind === 'SEND_SMS'
          ? t.smsButton(command.name)
          : t.openButton[command.app];

  if (ran && (command.kind === 'SEND_SMS' || command.kind === 'FILL_DELIVERY_CART'))
    return (
      <Text variant="meta" tone="text3" className="mt-2 pl-[22px]">
        {command.kind === 'SEND_SMS' ? t.smsDone : t.cartDone}
      </Text>
    );

  return (
    <>
      <View className="mt-2.5 flex-row gap-2 pl-[22px]">
        <MiniBtn
          icon={
            command.kind === 'CALL_CONTACT'
              ? 'phoneFill'
              : command.kind === 'SEND_SMS'
                ? 'send'
                : command.kind === 'FILL_DELIVERY_CART'
                  ? 'pouch'
                  : 'externalLink'
          }
          active
          onPress={() => !busy && void start()}>
          {label}
        </MiniBtn>
      </View>
      <Sheet visible={!!cartAsk} onClose={() => setCartAsk(null)}>
        {cartAsk && (
          <>
            <Text variant="head">{t.cartTitle}</Text>
            <View className="mt-4 gap-2">
              {[
                [t.cartStore, cartAsk.store],
                [t.cartMenu, cartAsk.menu],
                [t.cartQty, t.cartQtyValue(cartAsk.quantity)],
              ].map(([k, v]) => (
                <View
                  key={k}
                  className="flex-row items-center justify-between rounded-inset bg-inset px-4 py-3.5">
                  <Text tone="text3">{k}</Text>
                  <Text weight="medium">{v}</Text>
                </View>
              ))}
            </View>
            <Text variant="meta" tone="text3" className="mt-3">
              {t.cartNote}
            </Text>
            <View className="mt-5 flex-row gap-2">
              <Cta tone="fill" className="flex-1" onPress={() => setCartAsk(null)}>
                {t.cancel}
              </Cta>
              <Cta className="flex-1" disabled={busy} onPress={() => void runCart()}>
                {t.cartStart}
              </Cta>
            </View>
          </>
        )}
      </Sheet>
      <Sheet visible={!!pickMap} onClose={() => setPickMap(null)}>
        <Text variant="head">{t.pickMap}</Text>
        <Text variant="sub" tone="text2" className="mt-1">
          {t.pickMapSub}
        </Text>
        <View className="mt-4 gap-2">
          {MAP_APPS.map((id) => (
            <Pressable
              key={id}
              accessibilityRole="button"
              onPress={() => {
                const cmd = pickMap;
                set({ mapApp: id });
                setPickMap(null);
                if (cmd) void runOpen(cmd, id);
              }}
              className="flex-row items-center justify-between rounded-inset bg-inset px-4 py-3.5 active:opacity-70">
              <Text weight="medium">{t.maps[id]}</Text>
              <Icon name="chevronRight" size={18} className="text-text-off" />
            </Pressable>
          ))}
        </View>
      </Sheet>
      <Sheet visible={people.length > 0} onClose={() => setPeople([])}>
        <Text variant="head">{t.pickPerson}</Text>
        <View className="mt-4 gap-2">
          {people.map((p) => (
            <Pressable
              key={`${p.name}${p.number}`}
              accessibilityRole="button"
              onPress={() => {
                setPeople([]);
                pickPerson(p);
              }}
              className="flex-row items-center justify-between rounded-inset bg-inset px-4 py-3.5 active:opacity-70">
              <Text weight="medium">{p.name}</Text>
              <Text variant="sub" tone="text3">
                {t.endsWith(lastDigits(p.number))}
              </Text>
            </Pressable>
          ))}
        </View>
      </Sheet>
      <Sheet visible={!!draft} onClose={() => setDraft(null)}>
        {draft && (
          <>
            <Text variant="head">{t.smsTitle(draft.to.name)}</Text>
            <Text variant="sub" tone="text3" className="mt-1">
              {t.endsWith(lastDigits(draft.to.number))}
            </Text>
            <View className="mt-4">
              <Field
                label={t.smsBody}
                value={draft.body}
                onChangeText={(body) => setDraft({ ...draft, body: body.slice(0, SMS_MAX) })}
                multiline
              />
            </View>
            <Text variant="meta" tone="text3" className="mt-2">
              {t.smsNote}
            </Text>
            <View className="mt-5 flex-row gap-2">
              <Cta tone="fill" className="flex-1" onPress={() => setDraft(null)}>
                {t.cancel}
              </Cta>
              <Cta
                className="flex-1"
                disabled={!draft.body.trim() || busy}
                onPress={() => void sendSms()}>
                {t.smsSend}
              </Cta>
            </View>
          </>
        )}
      </Sheet>
    </>
  );
}
