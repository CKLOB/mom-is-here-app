import { View } from 'react-native';

import { brandImages } from '@/shared/config';
import { cn } from '@/shared/lib/cn';
import { useTheme } from '@/shared/lib/theme';

import { Icon, type IconName } from './icon';
import { Image } from './image';
import { Text } from './text';

type IconDotProps = { name: IconName; size?: number; dim?: boolean };

/** 무채색 아이콘 원 (리스트 행 왼쪽) */
export function IconDot({ name, size = 40, dim }: IconDotProps) {
  return (
    <View
      className="shrink-0 items-center justify-center rounded-chip bg-fill"
      style={{ width: size, height: size }}>
      <Icon
        name={name}
        size={Math.round(size / 2)}
        className={dim ? 'text-text-off' : 'text-text-2'}
      />
    </View>
  );
}

type AvatarProps = { name: string; size?: number; ai?: boolean };

/** 사람 아바타: 무채색 이니셜, 엄빠 AI만 캐릭터 이미지 + 강조색 */
export function Avatar({ name, size = 40, ai }: AvatarProps) {
  const { font } = useTheme();
  const box = { width: size, height: size };
  const base = 'shrink-0 items-center justify-center overflow-hidden rounded-chip';
  if (ai) {
    return (
      <View className={cn(base, 'bg-accent-soft')} style={box}>
        <Image
          source={brandImages.avatar}
          style={box}
          contentFit="cover"
          accessibilityLabel="엄빠 AI"
        />
      </View>
    );
  }
  const label = name.length > 2 ? name.slice(-2) : name;
  const fontSize = Math.max(10, size * 0.3);
  return (
    <View className={cn(base, 'bg-muted')} style={box} accessibilityLabel={name}>
      <Text
        tone="text2"
        style={[
          font('semibold'),
          { fontSize, lineHeight: fontSize * 1.3, letterSpacing: fontSize * -0.04 },
        ]}>
        {label}
      </Text>
    </View>
  );
}

type TagProps = {
  children: string;
  /** fill = 채움(기록·공통), line = 강조 외곽선(추정·가족) */
  tone?: 'fill' | 'line';
  size?: 'sm' | 'md';
};

/** 작은 태그: 상태 구분을 색 대신 채움 vs 외곽선으로 */
export function Tag({ children, tone = 'fill', size = 'sm' }: TagProps) {
  return (
    <View
      className={cn(
        'flex-row items-center gap-1 self-start rounded-tag',
        size === 'md' ? 'h-6 px-2' : 'h-5 px-1.5',
        tone === 'fill' ? 'bg-fill' : 'border border-accent-line',
      )}>
      <Text variant="tiny" weight="medium" tone={tone === 'fill' ? 'text2' : 'accentInk'}>
        {children}
      </Text>
    </View>
  );
}
