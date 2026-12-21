import * as WebBrowser from 'expo-web-browser';

import { WEB_BASE_URL, type WebDoc } from '@/shared/config';

export function openWebDoc(doc: WebDoc) {
  return WebBrowser.openBrowserAsync(`${WEB_BASE_URL}/${doc}`).catch(() => {});
}
