import { Contact, ContactField } from 'expo-contacts';
import { Linking } from 'react-native';

export type ContactMatch = { name: string; number: string };

const EMERGENCY =
  /^(112|119|110|113|117|118|122|125|127|1301|1330|1366|1388|1393|1577-0199|109|129|182)$/;

const clean = (n: string) => n.replace(/[^0-9+]/g, '');

export const isBlockedNumber = (n: string) => {
  const c = clean(n);
  return c.length < 8 || EMERGENCY.test(c);
};

export async function findContacts(name: string): Promise<ContactMatch[]> {
  const list = await Contact.getAllDetails([ContactField.FULL_NAME, ContactField.PHONES], {
    name,
    limit: 20,
  });
  const out: ContactMatch[] = [];
  for (const c of list) {
    for (const p of c.phones ?? []) {
      if (!p.number || isBlockedNumber(p.number)) continue;
      out.push({ name: c.fullName ?? name, number: p.number });
    }
  }
  return out;
}

export const lastDigits = (n: string) => clean(n).slice(-4);

export const dial = (n: string) => Linking.openURL(`tel:${clean(n)}`);
