import { View } from 'react-native';

import { brandImages } from '@/shared/config';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import { useTheme } from '@/shared/lib/theme';

import { Icon, type IconName } from './icon';
import { Image } from './image';
import { uiMessages } from './messages';
import { Text } from './text';

type IconDotProps = { name: IconName; size?: number; dim?: boolean };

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

type AvatarProps = { name: string; size?: number; ai?: boolean; dad?: boolean };

export function Avatar({ name, size = 40, ai, dad }: AvatarProps) {
  const { font } = useTheme();
  const t = useT(uiMessages);
  const box = { width: size, height: size };
  const base = 'shrink-0 items-center justify-center overflow-hidden rounded-chip';
  if (ai) {
    return (
      <View className={cn(base, 'bg-accent-soft')} style={box}>
        <Image
          source={dad ? brandImages.dadAvatar : brandImages.avatar}
          style={box}
          contentFit="cover"
          accessibilityLabel={t.aiName}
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
  tone?: 'fill' | 'line';
  size?: 'sm' | 'md';
};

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
