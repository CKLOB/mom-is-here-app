export type StyleId = 'gentle' | 'careful' | 'cheerful' | 'practical';

export type CalEvent = {
  id: string;
  time: string;
  title: string;
  place?: string;
  note?: string;
  manual?: boolean;
};

export type Basis = 'observed' | 'estimated';

export type Source = { type: 'common' | 'family' | 'community'; label: string; checked?: string };

export type Recipe = {
  id: string;
  title: string;
  by: string;
  minutes: number;
  serves: string;
  ingredients: { name: string; qty: string; have: boolean }[];
  steps: string[];
  memo?: string;
  source: Source;
};

export type Tip = {
  id: string;
  author: string;
  title: string;
  body: string;
  category: string;
  saves: number;
  verified: boolean;
  saved?: boolean;
};

export type Person = {
  id: string;
  name: string;
  relation: string;
  status: 'connected' | 'invited';
  clone?: 'active' | 'interview' | 'none';
  voice?: boolean;
  share: string;
  perms: { feed: boolean; ask: boolean; knowhow: boolean };
  since: string;
};

export type Question = {
  id: string;
  to: string;
  from?: string;
  text: string;
  status: 'waiting' | 'answered';
  asked: string;
  answer?: string;
  addedToFamily?: boolean;
  familyRequested?: boolean;
};

export const regions = [
  '서울',
  '부산',
  '대구',
  '인천',
  '광주',
  '대전',
  '울산',
  '세종',
  '경기',
  '강원',
  '충북',
  '충남',
  '전북',
  '전남',
  '경북',
  '경남',
  '제주',
] as const;

export const toRegion = (v: string): string => regions.find((r) => v.startsWith(r)) ?? v;

export type Perm = 'ask' | 'granted' | 'denied';
export type PermKey = 'mic' | 'calendar' | 'push';
