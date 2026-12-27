export type ClonedAlarm = {
  ownerId: number;
  createdAt: string | null;
  savedAt: number;
  at: number;
};

const RING_MS = 15 * 60_000;

export const isStaleClone = (
  clone: ClonedAlarm,
  status: { usable: boolean; createdAt: string | null },
) => {
  if (!status.usable || !status.createdAt) return true;
  const createdAt = Date.parse(status.createdAt);
  return clone.createdAt ? Date.parse(clone.createdAt) !== createdAt : createdAt > clone.savedAt;
};

export const isUnusedClone = (clone: ClonedAlarm, now = Date.now()) =>
  now < clone.at || now > clone.at + RING_MS;
