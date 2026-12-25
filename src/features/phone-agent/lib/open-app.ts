import * as Clipboard from 'expo-clipboard';
import { Linking, Platform } from 'react-native';

import type { MapAppId } from '@/entities/demo';

import type { OpenAppCommand, TrainQuery } from '../model/commands';

export type OpenResult = { ok: true; copied: boolean } | { ok: false };

const APP_NAME = 'com.cklob.momishere';
const enc = encodeURIComponent;

const TAXI_INSTALL =
  Platform.OS === 'ios'
    ? 'https://apps.apple.com/kr/app/id981110422'
    : 'market://details?id=com.kakao.taxi';

export const MAP_APPS: readonly MapAppId[] =
  Platform.OS === 'ios' ? ['naver', 'kakao', 'google', 'apple'] : ['naver', 'kakao', 'google'];

const mapLinks = (app: MapAppId, cmd: OpenAppCommand): string[] => {
  const route = cmd.app === 'MAP_ROUTE';
  const q = (route ? cmd.destination : cmd.query) ?? cmd.query ?? cmd.destination ?? '';
  switch (app) {
    case 'naver':
      return [
        `nmap://search?query=${enc(q)}&appname=${APP_NAME}`,
        `https://map.naver.com/p/search/${enc(q)}`,
      ];
    case 'kakao':
      return [`kakaomap://search?q=${enc(q)}`, `https://map.kakao.com/?q=${enc(q)}`];
    case 'google':
      return [
        route
          ? `https://www.google.com/maps/dir/?api=1&destination=${enc(q)}&travelmode=transit`
          : `https://www.google.com/maps/search/?api=1&query=${enc(q)}`,
      ];
    case 'apple':
      return [route ? `maps://?daddr=${enc(q)}&dirflg=r` : `maps://?q=${enc(q)}`];
  }
};

const tryOpen = async (links: string[]): Promise<OpenResult> => {
  for (const url of links) {
    try {
      await Linking.openURL(url);
      return { ok: true, copied: false };
    } catch {}
  }
  return { ok: false };
};

export async function openApp(
  cmd: OpenAppCommand,
  mapApp: MapAppId,
  formatTrain: (t: TrainQuery) => string,
): Promise<OpenResult> {
  const q = cmd.query ?? cmd.destination ?? '';
  switch (cmd.app) {
    case 'MAP_ROUTE':
    case 'MAP_SEARCH':
      return tryOpen(mapLinks(mapApp, cmd));
    case 'TAXI': {
      const res = await tryOpen(['kakaot://']);
      if (!res.ok) await tryOpen([TAXI_INSTALL]);
      return res;
    }
    case 'VIDEO':
      return tryOpen([`https://www.youtube.com/results?search_query=${enc(q)}`]);
    case 'SHOPPING':
      return tryOpen([`https://www.coupang.com/np/search?q=${enc(q)}`]);
    case 'TRAIN': {
      const summary = cmd.train ? formatTrain(cmd.train) : '';
      const copied =
        !!summary && (await Clipboard.setStringAsync(summary).then(Boolean, () => false));
      const res = await tryOpen(['https://www.letskorail.com/']);
      return res.ok ? { ok: true, copied } : res;
    }
  }
}
