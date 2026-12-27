import { View } from 'react-native';

import { cn } from '@/shared/lib/cn';
import { Tag, Text } from '@/shared/ui';

import type { Basis, Source } from '../model/mock';
import { useDemoText } from '../model/texts';

export function BasisTag({ basis }: { basis: Basis }) {
  const t = useDemoText();
  return basis === 'observed' ? (
    <Tag>{t.basisObserved}</Tag>
  ) : (
    <Tag tone="line">{t.basisEstimated}</Tag>
  );
}

export function SourceTag({ source }: { source: Source }) {
  const t = useDemoText();
  const fam = source.type === 'family';
  const origin = {
    family: t.sourceFamily,
    common: t.sourceCommon,
    community: t.sourceCommunity,
    web: t.sourceWeb,
  }[source.type];
  const tone = fam ? 'accentInk' : 'text2';
  return (
    <View
      className={cn(
        'h-6 flex-row items-center gap-1 self-start rounded-tag px-2',
        // ds-ok: 출처 태그는 Tag와 같은 외곽선 규칙 (가족 = 강조 외곽선)
        fam ? 'border border-accent-line' : 'bg-fill',
      )}>
      <Text variant="tiny" weight="medium" tone={tone} className="opacity-60">
        {origin}
      </Text>
      <Text variant="tiny" weight="medium" tone={tone} numberOfLines={1} className="shrink">
        {source.label}
      </Text>
      {!!source.checked && (
        <Text variant="tiny" weight="medium" tone={tone} className="opacity-60">
          {t.checked(source.checked)}
        </Text>
      )}
    </View>
  );
}
