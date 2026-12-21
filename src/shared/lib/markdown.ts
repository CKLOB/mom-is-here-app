export function cleanMarkdown(text: string): string {
  return text
    .replace(/^\s{0,3}#{1,6}\s+/gm, '')
    .replace(/^\s*[-*•]\s+/gm, '· ')
    .replace(/`([^`]*)`/g, '$1');
}

export type MarkdownPart = { text: string; bold: boolean };

export function splitBold(text: string): MarkdownPart[] {
  const parts: MarkdownPart[] = [];
  text.split(/(\*\*[^*]+\*\*)/g).forEach((chunk) => {
    if (!chunk) return;
    if (/^\*\*[^*]+\*\*$/.test(chunk)) parts.push({ text: chunk.slice(2, -2), bold: true });
    else parts.push({ text: chunk.replace(/\*\*/g, ''), bold: false });
  });
  return parts;
}

export function stripMarkdown(text: string): string {
  return cleanMarkdown(text).replace(/\*\*/g, '').replace(/^· /gm, '');
}
