import { cleanMarkdown, splitBold } from '@/shared/lib/markdown';

import { Text } from './text';

/** AI 답변 본문: `**굵게**`는 굵은 글씨로, 목록·제목 기호는 읽기 좋게 바꿔 보여준다 */
export function RichText({ children }: { children: string }) {
  const parts = splitBold(cleanMarkdown(children));
  return (
    <Text>
      {parts.map((p, i) =>
        p.bold ? (
          <Text key={i} weight="bold">
            {p.text}
          </Text>
        ) : (
          p.text
        ),
      )}
    </Text>
  );
}
