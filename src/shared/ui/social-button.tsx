import { cn } from '@/shared/lib/cn';
import { useThemeColors } from '@/shared/lib/theme';

import { BrandMark, type SocialProvider } from './icon/brand-mark';
import { PressableScale } from './motion';
import { Text } from './text';

export const SOCIAL_PROVIDERS: SocialProvider[] = ['kakao', 'google', 'apple'];

export const SOCIAL_LABEL: Record<SocialProvider, string> = {
  kakao: '카카오',
  google: 'Google',
  apple: 'Apple',
};

const BG: Record<SocialProvider, string> = {
  kakao: 'bg-kakao',
  apple: 'bg-apple',
  google: 'bg-google',
};
const INK = { kakao: 'onKakao', google: 'onGoogle', apple: 'onApple' } as const;
const MARK: Record<SocialProvider, string | undefined> = {
  kakao: 'text-on-kakao',
  apple: 'text-on-apple',
  google: undefined,
};

type Props = {
  provider: SocialProvider;
  onPress?: () => void;
  children?: string;
  disabled?: boolean;
  className?: string;
};

export function SocialButton({ provider, onPress, children, disabled, className }: Props) {
  const colors = useThemeColors();
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      scaleTo={0.97}
      wrapStyle={{ alignSelf: 'stretch' }}
      className={cn(
        'h-[52px] w-full flex-row items-center justify-center gap-2 rounded-cta active:opacity-80',
        BG[provider],
        disabled && 'opacity-35',
        className,
      )}>
      <BrandMark provider={provider} size={20} className={MARK[provider]} />
      <Text weight="semibold" numberOfLines={1} style={{ color: colors[INK[provider]] }}>
        {children ?? `${SOCIAL_LABEL[provider]}로 시작하기`}
      </Text>
    </PressableScale>
  );
}
