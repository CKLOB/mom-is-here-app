import * as Clipboard from 'expo-clipboard';
import { Linking, Platform } from 'react-native';

import type { MapAppId } from '@/entities/demo';

import type { OpenAppCommand, TrainQuery } from '../model/commands';

export type Filled = 'route' | 'search' | 'app';

export type OpenResult =
  { ok: true; filled: Filled; copied?: string } | { ok: false; reason: 'NOT_INSTALLED' | 'FAILED' };

const APP_NAME = 'com.cklob.momishere';
const enc = encodeURIComponent;

type Link = { url: string; filled: Filled };

export const MAP_APPS: readonly MapAppId[] =
  Platform.OS === 'ios' ? ['naver', 'kakao', 'google', 'apple'] : ['naver', 'kakao', 'google'];

const mapLinks = (app: MapAppId, cmd: OpenAppCommand): Link[] => {
  const route = cmd.app === 'MAP_ROUTE';
  const q = (route ? cmd.destination : cmd.query) ?? cmd.query ?? cmd.destination ?? '';
  switch (app) {
    case 'naver':
      return [
        { url: `nmap://search?query=${enc(q)}&appname=${APP_NAME}`, filled: 'search' },
        { url: `https://map.naver.com/p/search/${enc(q)}`, filled: 'search' },
      ];
    case 'kakao':
      return [
        { url: `kakaomap://search?q=${enc(q)}`, filled: 'search' },
        { url: `https://map.kakao.com/?q=${enc(q)}`, filled: 'search' },
      ];
    case 'google':
      return [
        route
          ? {
              url: `https://www.google.com/maps/dir/?api=1&destination=${enc(q)}&travelmode=transit`,
              filled: 'route',
            }
          : { url: `https://www.google.com/maps/search/?api=1&query=${enc(q)}`, filled: 'search' },
      ];
    case 'apple':
      return [
        route
          ? { url: `maps://?daddr=${enc(q)}&dirflg=r`, filled: 'route' }
          : { url: `maps://?q=${enc(q)}`, filled: 'search' },
      ];
  }
};

export const trainSummary = (
  t: TrainQuery | null | undefined,
  format: (t: TrainQuery) => string,
) => (t ? format(t) : '');

const tryOpen = async (links: Link[]): Promise<OpenResult> => {
  for (const l of links) {
    try {
      await Linking.openURL(l.url);
      return { ok: true, filled: l.filled };
    } catch {}
  }
  return { ok: false, reason: 'NOT_INSTALLED' };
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
    case 'TAXI':
      return tryOpen([{ url: 'kakaot://', filled: 'app' }]);
    case 'VIDEO':
      return tryOpen([
        { url: `https://www.youtube.com/results?search_query=${enc(q)}`, filled: 'search' },
      ]);
    case 'SHOPPING':
      return tryOpen([{ url: `https://www.coupang.com/np/search?q=${enc(q)}`, filled: 'search' }]);
    case 'TRAIN': {
      const copied = trainSummary(cmd.train, formatTrain);
      if (copied) await Clipboard.setStringAsync(copied).catch(() => {});
      const res = await tryOpen([{ url: 'https://www.letskorail.com/', filled: 'app' }]);
      return res.ok ? { ...res, copied: copied || undefined } : res;
    }
  }
}
