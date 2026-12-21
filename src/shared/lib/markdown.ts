/**
 * AI 답변에 섞여 오는 간단한 마크다운을 정리한다 (임시 대응: 서버가 마크다운 없이 보내면 필요 없다).
 * 목록 기호는 "·"로, 제목 기호(#)는 지우고, 굵게(**)는 따로 처리한다.
 */
export function cleanMarkdown(text: string): string {
  return text
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s*[-*•]\s+/gm, '· ')
    .replace(/`([^`]*)`/g, '$1');
}

export type MarkdownPart = { text: string; bold: boolean };

/** `**굵게**`를 조각으로 나눈다. 짝이 안 맞는 `**`는 지운다 */
export function splitBold(text: string): MarkdownPart[] {
  const parts: MarkdownPart[] = [];
  text.split(/(\*\*[^*]+\*\*)/g).forEach((chunk) => {
    if (!chunk) return;
    if (/^\*\*[^*]+\*\*$/.test(chunk)) parts.push({ text: chunk.slice(2, -2), bold: true });
    else parts.push({ text: chunk.replace(/\*\*/g, ''), bold: false });
  });
  return parts;
}

/** 읽어 주기(TTS)용: 기호를 모두 지운 순수 글자 */
export function stripMarkdown(text: string): string {
  return cleanMarkdown(text).replace(/\*\*/g, '').replace(/^· /gm, '');
}
