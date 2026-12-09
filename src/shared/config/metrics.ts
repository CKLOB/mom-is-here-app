export const radius = {
  chip: 9999,
  /** 태그 (예외) */
  tag: 6,
  /** 카드 안 면, 작은 버튼 */
  inset: 12,
  cta: 14,
  tile: 18,
  /** 배너, 히어로, 리스트 카드, 말풍선 */
  card: 20,
  sheet: 24,
} as const;

/** 4pt 그리드. 키 × 4 = 값 */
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

/** 화면 좌우 여백 */
export const gutter = space[5];

export const size = {
  /** 전체 폭 CTA, 입력칸 높이 */
  control: 52,
  /** 헤더·앱바 높이 */
  header: 56,
  topTab: 44,
  chip: 32,
  chipMd: 40,
  /** 카드 안 작은 버튼 */
  mini: 36,
  /** 터치 영역 최소 */
  hit: 44,
} as const;

export const motion = {
  rise: 220,
  /** 시트가 닫히며 내려가는 시간 */
  fall: 200,
} as const;

/**
 * 스프링 (Reanimated withSpring 설정). 손가락을 따라오는 쫀득한 느낌을 낸다.
 * press: 눌릴 때는 빠르고 단단하게 · release: 뗄 때 살짝 튕기며 돌아온다
 * sheet: 시트가 올라올 때 끝에서 아주 조금 튕긴다 · snap: 드래그를 놓았을 때 제자리로
 */
export const spring = {
  press: { damping: 20, stiffness: 520, mass: 0.6 },
  release: { damping: 11, stiffness: 300, mass: 0.6 },
  sheet: { damping: 24, stiffness: 260, mass: 0.9 },
  snap: { damping: 18, stiffness: 320, mass: 0.7 },
} as const;
