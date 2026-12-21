import type { TextStyle } from 'react-native';

/**
 * SUIT 글꼴은 한글 11,172자 모두 글자 번호는 갖고 있지만, 그중 8,504자(예: "묹")는 모양이 비어 있다.
 * 번호가 있으니 OS가 다른 글꼴로 바꿔 그려 주지도 않아 아무것도 안 보인다.
 * 그런 글자가 들어간 글은 시스템 글꼴로 그려서 보이게 한다.
 * 아래 값은 SUIT 5종의 글자 모양을 검사해 만든 표로, 한글 음절(U+AC00~U+D7A3) 순서대로 모양이 빈 글자는 1이다.
 */
const BLANK_BITS =
  'bPAAweZP/Oz+1+/u3/9s+oTh7k/8aH7E7e5f/2xqlM+uT/yu+s3P7k/97v7Uz4ZH+ez+z+//b/7s/tTv7u//bHjU5+///2z6hIuuT9xs/sSPz////v//j+5P1Oz/1u/uf9z+///P4k/R/P7Pz////O7+3O/v///ofpTv7v/87Hzs7+7P//7+78+qR93//v/P7k/9aPgExeZP/Gz+1O////9k8sTD5k/8bP7M7v7//ez41OHu//7+/+/v7k/97P7Uz8ZP3f7/7+//z/3u/vzP58/9bPgU6+7v/Wz61IsGR1Ds/sTv7u/9////jyZPtez+xO/u//zu///Ppk7V7v7/7/5//O7+xO////9s+tTv///+/v/d7+5f/e7+3s+mT/3+///P5k+4bP7Ex+5P/P7//+////3s8sTH7k/8/v/v/////+z+1M/u/3/+/8/v/v//////z27n/f///+/////u/tz///f/bPaU7+7P/+z+1M/mTzhs/sTL7n/97///z+JPfOz+xM/mT/zu//XP5k/97P7f7////u7+1O/uX/3s/tTv///+7v//z+5v/ez+1M/uT5n////P7k/9LPgExeZP+Oz+3//////s+pTH7k/87P5H7////+T41O/+//z+/+/v7l/97v71j4ZPXe7+1e/////q/v/v7m/97P7W7////2z6RA0GT91s/sTN/s/9////z6ZP+Wz8xM/uT9zu//+PZk/97v/H79///uz+/O/+7/1s+NTp7v/u/P3/z+7//e7+1s/uT/3+///Ppk/xbPrEx+5P/Oz/3u////9s/sbv3//9/P/E/////+z+1O////3////v/////P7fz85P/f/////f///+///v/+/97v7c/////+z+1E+GT9xs/sTP7k+97P7eDyZPvGz6xM/uT/zs/tyPpk/d7P7f7+5v/u7+1M/uT71s/lTp/9/+7H7ez+5P/ez+1M7OT/3////PxkelZP7Mx+7P/P7+3+/////s+sTv7s/97v/f7/7//2z63M/u//7+/+/v7s///v7fz+7P/f7/7s//7//u/9/v/v/97Hr07+7v/ez+VM+AR4zs/sTHbk9d7v7Nz4QPqOz+1I8uDxxu/sSPhkb17P7Ezu5P7Oz+1M/uT/1s+FTP7k/87PzUz+5P/ez+VI/mCwHu/tSPhkeILPqEz+5P/Kz+3O/u3/9s+JTP7k/97v7M7////+z6FMfuX/3u/8/v7k/97P7fz45P/f7/78/+///s/tTv7u/97PrU7/7//2z6lMliT/js/sTv7v/9/v//z+5P/P7/3+////7////P5k/x/P7v7////u7+/O/7//3s/tzv///8///37/////7//+//T/3////P5k95rP6Ez+5P/K7+3v/////s/sTP7k/97v/t7/7//ez+1O/u//3+///P7k/9/v/+z+5P/f7/78/+X//u/tTv7s/97P7U/////2z4lM7mT+3s/sSO7v/t////z+ZP/Oz+1O7uT/z+///P5k/97P7W7////f7+/+/+/+/s/tTP7u/97v7fz+5P/e7+/o/qT+3////P7k/9bPzEz+5P/P7/3//////s8sTP7k/97v/v7/7//2z+1Ov+///+///v9n/9/v//z65P/f7/7+//f//s/tzv7u/9bPr07+7P/+z+1I+mT8xs/sTP////////z+5P/Oz+1M/uz/z+/vXP7k/9/P/f/////+7//+/uX/9s+tTv///9/v//7+5v/+7+1u/uT//////P7k/97N7UxOZPfO7f1//////setTE7kd97P7E7+7f/+ze1M3uT/zs/9fP7l/97v7Vx+5N/e7+3s/u//3s/tTP7m/9LNzU7e7P/ez+1Ac=';

let table: Uint8Array | null = null;

function decode(): Uint8Array {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const out: number[] = [];
  let buf = 0;
  let bits = 0;
  for (const ch of BLANK_BITS) {
    const v = chars.indexOf(ch);
    if (v < 0) continue;
    buf = (buf << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out.push((buf >> bits) & 0xff);
    }
  }
  return Uint8Array.from(out);
}

/** 글꼴에 모양이 없어 안 보일 글자가 하나라도 있는지 */
export function hasBlankGlyph(text: string): boolean {
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    if (c < 0xac00 || c > 0xd7a3) continue;
    table ??= decode();
    const n = c - 0xac00;
    if (table[n >> 3] & (1 << (n & 7))) return true;
  }
  return false;
}

const WEIGHT_OF: Record<string, TextStyle['fontWeight']> = {
  'SUIT-Medium': '500',
  'SUIT-SemiBold': '600',
  'SUIT-Bold': '700',
  'SUIT-ExtraBold': '800',
  'SUIT-Heavy': '900',
};

/** 시스템 글꼴로 바꾸는 스타일. 굵기는 원래 SUIT 단계와 같게 맞춘다 */
export function systemFontFallback(family: string | undefined): TextStyle {
  // ds-ok: 시스템 글꼴로 바꾸는 예외라 SUIT 파일 대신 fontWeight로 굵기를 고른다
  return { fontFamily: undefined, fontWeight: (family && WEIGHT_OF[family]) || '500' };
}
