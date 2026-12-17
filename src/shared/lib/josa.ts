/** 받침이 있으면 '이', 없으면 '가'를 붙인 이름. 한글이 아니면 '가'로 본다 */
export function withGa(name: string): string {
  const code = name.trim().charCodeAt(name.trim().length - 1);
  const hasFinal = code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 !== 0;
  return `${name}${hasFinal ? '이' : '가'}`;
}
