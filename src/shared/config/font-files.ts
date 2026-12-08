import type { fonts } from './typography';

/** SUIT 정적 폰트 파일. 키는 PostScript 이름 = fontFamily */
export const fontFiles = {
  'SUIT-Medium': require('../../../assets/fonts/SUIT-Medium.ttf'),
  'SUIT-SemiBold': require('../../../assets/fonts/SUIT-SemiBold.ttf'),
  'SUIT-Bold': require('../../../assets/fonts/SUIT-Bold.ttf'),
  'SUIT-ExtraBold': require('../../../assets/fonts/SUIT-ExtraBold.ttf'),
  'SUIT-Heavy': require('../../../assets/fonts/SUIT-Heavy.ttf'),
} as const satisfies Record<(typeof fonts)[keyof typeof fonts], number>;
