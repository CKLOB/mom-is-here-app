import * as WebBrowser from 'expo-web-browser';

import { WEB_BASE_URL, type WebDoc } from '@/shared/config';

/** 약관 전문을 앱 안 브라우저(iOS Safari 보기·Android 커스텀 탭)로 연다. 닫으면 보던 화면으로 돌아온다 */
export function openWebDoc(doc: WebDoc) {
  return WebBrowser.openBrowserAsync(`${WEB_BASE_URL}/${doc}`).catch(() => {});
}
