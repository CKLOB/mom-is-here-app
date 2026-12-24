import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { useStore, type MapAppId } from '@/entities/demo';
import {
  MAP_APPS,
  dial,
  findContacts,
  hasContactsPermission,
  isPhoneAgentOn,
  lastDigits,
  openApp,
  type ContactMatch,
  type DeviceCommand,
  type OpenAppCommand,
  type OpenResult,
} from '@/features/phone-agent';
import { useT } from '@/shared/lib/i18n';
import { Icon, MiniBtn, Sheet, Text } from '@/shared/ui';

import { deviceMessages } from './messages';

export function DeviceAction({ command }: { command: DeviceCommand }) {
  const t = useT(deviceMessages);
  const showToast = useStore((s) => s.showToast);
  const mapApp = useStore((s) => s.mapApp);
  const set = useStore((s) => s.set);
  const [busy, setBusy] = useState(false);
  const [pickMap, setPickMap] = useState<OpenAppCommand | null>(null);
  const [people, setPeople] = useState<ContactMatch[]>([]);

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
      { text: t.callNow, onPress: () => void dial(p.number).catch(() => showToast(t.failed)) },
    ]);

  const start = async () => {
    if (command.kind === 'OPEN_APP') {
      if (!isPhoneAgentOn('openApp')) return needSetting(t.openAppLabel);
      const isMap = command.app === 'MAP_ROUTE' || command.app === 'MAP_SEARCH';
      if (isMap && !mapApp) return setPickMap(command);
      return runOpen(command, mapApp ?? 'google');
    }
    if (!isPhoneAgentOn('call')) return needSetting(t.callLabel);
    if (!(await hasContactsPermission())) return needSetting(t.callLabel);
    setBusy(true);
    try {
      const found = await findContacts(command.name);
      if (found.length === 0) return showToast(t.noContact(command.name));
      if (found.length === 1) return confirmCall(found[0]);
      setPeople(found);
    } catch {
      showToast(t.failed);
    } finally {
      setBusy(false);
    }
  };

  const label =
    command.kind === 'CALL_CONTACT' ? t.callButton(command.name) : t.openButton[command.app];

  return (
    <>
      <View className="mt-2.5 flex-row gap-2 pl-[22px]">
        <MiniBtn
          icon={command.kind === 'CALL_CONTACT' ? 'phoneFill' : 'externalLink'}
          active
          onPress={() => !busy && void start()}>
          {label}
        </MiniBtn>
      </View>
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
                confirmCall(p);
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
    </>
  );
}
