export const radius = {
  chip: 9999,
  tag: 6,
  inset: 12,
  cta: 14,
  tile: 18,
  card: 20,
  sheet: 24,
} as const;

export const space = {
  0.5: 2,
  1: 4,
  1.5: 6,
  2: 8,
  2.5: 10,
  3: 12,
  3.5: 14,
  4: 16,
  5: 20,
  6: 24,
  7: 28,
  8: 32,
  10: 40,
} as const;

export const gutter = space[5];

export const contentMax = 640;

export const size = {
  control: 52,
  header: 56,
  topTab: 44,
  chip: 32,
  chipMd: 40,
  mini: 36,
  hit: 44,
} as const;

export const motion = {
  rise: 220,
  fall: 200,
} as const;

export const spring = {
  press: { damping: 20, stiffness: 520, mass: 0.6 },
  release: { damping: 11, stiffness: 300, mass: 0.6 },
  sheet: { damping: 24, stiffness: 260, mass: 0.9 },
  snap: { damping: 18, stiffness: 320, mass: 0.7 },
} as const;
