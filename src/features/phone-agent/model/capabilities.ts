import * as Contacts from 'expo-contacts';

import { useStore, type PhoneAgentKey } from '@/entities/demo';

import { deliveryCartReady } from '../lib/delivery-cart';
import { alarmGranted } from './alarm';

export type DeviceCapability = 'ALARM' | 'SMS' | 'CALL' | 'AI_CALL' | 'OPEN_APP' | 'DELIVERY_CART';

export const DEMO_BUILD = process.env.EXPO_PUBLIC_DEMO_BUILD === '1';

export const PHONE_AGENT_KEYS: readonly PhoneAgentKey[] = DEMO_BUILD
  ? ['sms', 'call', 'aiCall', 'openApp', 'deliveryCart']
  : ['sms', 'call', 'aiCall', 'openApp'];

const CAPABILITY: Record<PhoneAgentKey, DeviceCapability> = {
  sms: 'SMS',
  call: 'CALL',
  aiCall: 'AI_CALL',
  openApp: 'OPEN_APP',
  deliveryCart: 'DELIVERY_CART',
};

export type ContactKey = Extract<PhoneAgentKey, 'sms' | 'call' | 'aiCall'>;

export const needsContacts = (k: PhoneAgentKey): k is ContactKey =>
  k === 'sms' || k === 'call' || k === 'aiCall';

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

export async function deviceCapabilities(): Promise<DeviceCapability[]> {
  const usesContacts = PHONE_AGENT_KEYS.some((k) => needsContacts(k) && isPhoneAgentOn(k));
  const [alarm, contacts] = await Promise.all([
    alarmGranted(),
    usesContacts ? hasContactsPermission() : false,
  ]);
  const allowed = (k: PhoneAgentKey) =>
    needsContacts(k) ? contacts : k !== 'deliveryCart' || deliveryCartReady() === 'READY';
  return [
    ...(alarm ? (['ALARM'] as const) : []),
    ...PHONE_AGENT_KEYS.filter((k) => isPhoneAgentOn(k) && allowed(k)).map((k) => CAPABILITY[k]),
  ];
}
