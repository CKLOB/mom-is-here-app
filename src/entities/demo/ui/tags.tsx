import { View } from 'react-native';

import { cn } from '@/shared/lib/cn';
import { Tag, Text } from '@/shared/ui';

import type { Basis, Source } from '../model/mock';

/** 기록 vs 추정: 색 대신 채움/외곽선 */
export function BasisTag({ basis }: { basis: Basis }) {
  return basis === 'observed' ? <Tag>기록</Tag> : <Tag tone="line">추정 · 확인해줘</Tag>;
}

/** 출처: 공통은 채움, 가족은 강조 외곽선 */
export function SourceTag({ source }: { source: Source }) {
  const fam = source.type === 'family';
  const tone = fam ? 'accentInk' : 'text2';
  return (
    <View
      className={cn(
        'h-6 flex-row items-center gap-1 self-start rounded-tag px-2',
        // ds-ok: 출처 태그는 Tag와 같은 외곽선 규칙 (가족 = 강조 외곽선)
        fam ? 'border border-accent-line' : 'bg-fill',
      )}>
      <Text variant="tiny" weight="medium" tone={tone} className="opacity-60">
        {fam ? '가족' : source.type === 'common' ? '공통' : '사용자'}
      </Text>
      <Text variant="tiny" weight="medium" tone={tone} numberOfLines={1} className="shrink">
        {source.label}
      </Text>
      {!!source.checked && (
        <Text variant="tiny" weight="medium" tone={tone} className="opacity-60">
          · {source.checked} 확인
        </Text>
      )}
    </View>
  );
}
