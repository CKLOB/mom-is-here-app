export type DeviceInstance = { id: string; startAt: string; recurring: boolean };

const timed = (e: DeviceInstance) => `${e.id}@${Date.parse(e.startAt)}`;

const deviceIdOf = (externalId: string) => externalId.replace(/@-?\d+$/, '');

export function assignExternalIds<T extends DeviceInstance>(
  events: readonly T[],
  uploaded: readonly string[],
  from: Date,
): (T & { externalId: string })[] {
  const known = new Set(uploaded);
  const count = new Map<string, number>();
  for (const e of events) count.set(e.id, (count.get(e.id) ?? 0) + 1);

  const pick = (e: T) => {
    if (e.recurring || count.get(e.id) !== 1) return timed(e);
    if (known.has(e.id)) return e.id;
    if (known.has(timed(e))) return timed(e);
    const moved = uploaded.find((x) => x !== e.id && deviceIdOf(x) === e.id);
    if (moved) return moved;
    return Date.parse(e.startAt) < from.getTime() ? timed(e) : e.id;
  };
  return events.map((e) => ({ ...e, externalId: pick(e) }));
}
