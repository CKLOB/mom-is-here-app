export function withGa(name: string): string {
  const code = name.trim().charCodeAt(name.trim().length - 1);
  const hasFinal = code >= 0xac00 && code <= 0xd7a3 && (code - 0xac00) % 28 !== 0;
  return `${name}${hasFinal ? '이' : '가'}`;
}
