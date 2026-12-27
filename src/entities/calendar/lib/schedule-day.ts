import type { Schedule } from '../api/schedule';

const pad = (n: number) => String(n).padStart(2, '0');

export const dayKey = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const isOn = (s: Schedule, from: Date, to: Date) => {
  if (s.kind === 'REPEAT') return s.date === dayKey(from);
  const start = Date.parse(s.startAt);
  return start < to.getTime() && Math.max(Date.parse(s.endAt), start + 1) > from.getTime();
};

const timeOn = (s: Schedule, from: Date) => {
  if (s.kind === 'REPEAT') return s.repeatTime ?? '';
  const start = new Date(s.startAt);
  return s.allDay || start < from ? '' : `${pad(start.getHours())}:${pad(start.getMinutes())}`;
};

export function schedulesOn(list: readonly Schedule[], day: Date): Schedule[] {
  const from = new Date(day.getFullYear(), day.getMonth(), day.getDate());
  const to = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1);
  return list
    .filter((s) => isOn(s, from, to))
    .sort((a, b) => timeOn(a, from).localeCompare(timeOn(b, from)));
}
