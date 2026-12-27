import { Linking } from 'react-native';

export function openExternalUrl(url: string) {
  if (!/^https?:\/\//i.test(url)) return Promise.reject(new Error('blocked-scheme'));
  return Linking.openURL(url);
}
