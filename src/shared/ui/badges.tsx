import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';

import { brandImages, radius, space } from '@/shared/config';
import { useTheme, useThemeColors } from '@/shared/lib/theme';

import { Icon, type IconName } from './icon';
import { Text } from './text';

type IconDotProps = { name: IconName; size?: number; dim?: boolean };

/** 무채색 아이콘 원 (리스트 행 왼쪽) */
export function IconDot({ name, size = 40, dim }: IconDotProps) {
  const colors = useThemeColors();
  return (
    <View style={[styles.round, { width: size, height: size, backgroundColor: colors.fill }]}>
      <Icon name={name} size={Math.round(size / 2)} color={dim ? colors.textOff : colors.text2} />
    </View>
  );
}

type AvatarProps = { name: string; size?: number; ai?: boolean };

/** 사람 아바타: 무채색 이니셜, 엄빠 AI만 캐릭터 이미지 + 강조색 */
export function Avatar({ name, size = 40, ai }: AvatarProps) {
  const { colors, font } = useTheme();
  const label = name.length > 2 ? name.slice(-2) : name;
  const box = { width: size, height: size };
  if (ai) {
    return (
      <View style={[styles.round, box, { backgroundColor: colors.accentSoft }]}>
        <Image
          source={brandImages.avatar}
          style={box}
          contentFit="cover"
          accessibilityLabel="엄빠 AI"
        />
      </View>
    );
  }
  const fontSize = Math.max(10, size * 0.3);
  return (
    <View style={[styles.round, box, { backgroundColor: colors.muted }]} accessibilityLabel={name}>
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
  const colors = useThemeColors();
  return (
    <View
      style={[
        styles.tag,
        {
          height: size === 'md' ? 24 : 20,
          paddingHorizontal: size === 'md' ? space[2] : space[1.5],
        },
        tone === 'fill'
          ? { backgroundColor: colors.fill }
          : { borderWidth: 1, borderColor: colors.accentLine },
      ]}>
      <Text variant="tiny" weight="medium" tone={tone === 'fill' ? 'text2' : 'accentInk'}>
        {children}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  round: {
    flexShrink: 0,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderRadius: radius.chip,
  },
  tag: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space[1],
    borderRadius: radius.tag,
  },
});
