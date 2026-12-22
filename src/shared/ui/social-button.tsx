import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import { useThemeColors } from '@/shared/lib/theme';

import { BrandMark, type SocialProvider } from './icon/brand-mark';
import { uiMessages } from './messages';
import { PressableScale } from './motion';
import { Text } from './text';

export const SOCIAL_PROVIDERS: SocialProvider[] = ['kakao', 'google', 'apple'];

export function useSocialLabel(): Record<SocialProvider, string> {
  return useT(uiMessages).social;
}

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
  const t = useT(uiMessages);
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
        {children ?? t.startWith(t.social[provider])}
      </Text>
    </PressableScale>
  );
}
