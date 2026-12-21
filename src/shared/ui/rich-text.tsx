import { cleanMarkdown, splitBold } from '@/shared/lib/markdown';

import { Text } from './text';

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
