import { Contact, ContactField } from 'expo-contacts';
import { Linking } from 'react-native';

export type ContactMatch = { name: string; number: string };

export type ContactSearch = { matches: ContactMatch[]; blocked: boolean };

const MIN_DIGITS = 8;
const PAID = /^060/;

const clean = (n: string) => n.replace(/[^0-9+]/g, '');

export const local = (n: string) => clean(n).replace(/^(\+|00)820?/, '0');

export const isBlockedNumber = (n: string) => {
  const c = local(n);
  return c.length < MIN_DIGITS || PAID.test(c);
};

const plain = (s: string) => s.replace(/\s+/g, '').toLowerCase();

export async function findContacts(name: string): Promise<ContactSearch> {
  const list = await Contact.getAllDetails([ContactField.FULL_NAME, ContactField.PHONES], {
    name,
    limit: 20,
  });
  const exact = list.filter((c) => plain(c.fullName ?? '') === plain(name));
  const seen = new Set<string>();
  const matches: ContactMatch[] = [];
  let blocked = false;
  for (const c of exact.length ? exact : list) {
    for (const p of c.phones ?? []) {
      if (!p.number) continue;
      if (isBlockedNumber(p.number)) {
        blocked = true;
        continue;
      }
      const match = { name: c.fullName ?? name, number: p.number };
      const key = `${match.name}${local(p.number)}`;
      if (seen.has(key)) continue;
      seen.add(key);
      matches.push(match);
    }
  }
  return { matches, blocked };
}

export const lastDigits = (n: string) => clean(n).slice(-4);

export const dial = (n: string) => Linking.openURL(`tel:${clean(n)}`);
