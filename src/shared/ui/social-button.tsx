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

/** 바탕·외곽선은 공급자 가이드의 색. 브랜드 색은 이 버튼에서만 쓴다 */
const BG: Record<SocialProvider, string> = {
  kakao: 'bg-kakao',
  apple: 'bg-apple',
  // Google 버튼은 바탕이 흰색이라 가이드대로 1px 외곽선을 둔다
  google: 'bg-google border border-google-line',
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
  /** 기본 "{공급자}로 시작하기" */
  children?: string;
  disabled?: boolean;
  className?: string;
};

/** 소셜 로그인 버튼 (전체 폭, Cta와 같은 높이·라운드). 색·로고는 공급자 가이드를 따른다 */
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
