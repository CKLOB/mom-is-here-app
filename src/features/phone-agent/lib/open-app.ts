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

const MAP_NAMES: Record<MapAppId, RegExp> = {
  naver: /네이버|naver|ネイバー/i,
  kakao: /카카오|kakao|カカオ/i,
  google: /구글|google|グーグル/i,
  apple: /애플|apple|アップル/i,
};
const MAP_WORD = /지도|맵|map|地図|マップ/i;

export const namedMapApp = (said?: string): MapAppId | null => {
  if (!said || !MAP_WORD.test(said)) return null;
  const named = MAP_APPS.filter((id) => MAP_NAMES[id].test(said));
  return named.length === 1 ? named[0] : null;
};

const MAP_HOME: Record<MapAppId, string[]> = {
  naver: [`nmap://map?appname=${APP_NAME}`, 'https://map.naver.com/'],
  kakao: ['kakaomap://open', 'https://map.kakao.com/'],
  google: ['https://www.google.com/maps/@?api=1&map_action=map'],
  apple: ['maps://'],
};

const mapLinks = (app: MapAppId, cmd: OpenAppCommand): string[] => {
  const route = cmd.app === 'MAP_ROUTE';
  const q = (route ? cmd.destination : cmd.query) ?? cmd.query ?? cmd.destination;
  if (!q) return MAP_HOME[app];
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
  const q = cmd.query ?? cmd.destination;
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
      return tryOpen([
        q ? `https://www.youtube.com/results?search_query=${enc(q)}` : 'https://www.youtube.com/',
      ]);
    case 'SHOPPING':
      return tryOpen([
        q ? `https://www.coupang.com/np/search?q=${enc(q)}` : 'https://www.coupang.com/',
      ]);
    case 'TRAIN': {
      const summary = cmd.train ? formatTrain(cmd.train) : '';
      const copied =
        !!summary && (await Clipboard.setStringAsync(summary).then(Boolean, () => false));
      const res = await tryOpen(['https://www.letskorail.com/']);
      return res.ok ? { ok: true, copied } : res;
    }
  }
}
