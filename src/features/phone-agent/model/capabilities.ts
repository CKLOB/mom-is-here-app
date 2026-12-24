import * as Contacts from 'expo-contacts';

import { useStore, type PhoneAgentKey } from '@/entities/demo';

import { deliveryCartLinked } from '../lib/delivery-cart';
import { useAlarmReady, useAlarmReadyWatcher } from './alarm';

export type DeviceCapability = 'ALARM' | 'SMS' | 'CALL' | 'OPEN_APP' | 'DELIVERY_CART';

export const DEMO_BUILD = process.env.EXPO_PUBLIC_DEMO_BUILD === '1';

export const PHONE_AGENT_KEYS: readonly PhoneAgentKey[] = DEMO_BUILD
  ? ['sms', 'call', 'openApp', 'deliveryCart']
  : ['sms', 'call', 'openApp'];

const CAPABILITY: Record<PhoneAgentKey, DeviceCapability> = {
  sms: 'SMS',
  call: 'CALL',
  openApp: 'OPEN_APP',
  deliveryCart: 'DELIVERY_CART',
};

export const needsContacts = (k: PhoneAgentKey) => k === 'sms' || k === 'call';

export const hasContactsPermission = async () => {
  try {
    return (await Contacts.getPermissionsAsync()).granted;
  } catch {
    return false;
  }
};

export const requestContactsPermission = async () => {
  try {
    return (await Contacts.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
};

export const isPhoneAgentOn = (k: PhoneAgentKey) =>
  PHONE_AGENT_KEYS.includes(k) && useStore.getState().phoneAgent[k];

const capabilitiesOf = (
  on: Record<PhoneAgentKey, boolean>,
  alarmReady: boolean,
): DeviceCapability[] => [
  ...(alarmReady ? (['ALARM'] as const) : []),
  ...PHONE_AGENT_KEYS.filter((k) => on[k] && (k !== 'deliveryCart' || deliveryCartLinked)).map(
    (k) => CAPABILITY[k],
  ),
];

export const deviceCapabilities = () =>
  capabilitiesOf(useStore.getState().phoneAgent, useAlarmReady.getState().ready);

export function useDeviceCapabilities(): DeviceCapability[] {
  const on = useStore((s) => s.phoneAgent);
  const alarmReady = useAlarmReady((s) => s.ready);
  useAlarmReadyWatcher();
  return capabilitiesOf(on, alarmReady);
}
