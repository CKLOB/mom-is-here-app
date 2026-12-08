import type { ReactNode } from 'react';
import { Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { gutter, motion, radius, space } from '@/shared/config';
import { useThemeColors } from '@/shared/lib/theme';

import { Text } from './text';

type SheetProps = {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
};

/** 바텀시트: 딤 + 아래에서 올라오는 카드 면 */
export function Sheet({ visible, onClose, children }: SheetProps) {
  const colors = useThemeColors();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="닫기"
        style={[styles.scrim, { backgroundColor: colors.scrim }]}
        onPress={onClose}
      />
      <Animated.View
        entering={SlideInDown.duration(motion.rise)}
        style={[
          styles.sheet,
          {
            backgroundColor: colors.card,
            paddingBottom: Math.max(insets.bottom, space[3]) + space[4],
          },
        ]}>
        <View style={[styles.handle, { backgroundColor: colors.control }]} />
        {children}
      </Animated.View>
    </Modal>
  );
}

/** 토스트: 하단 탭 위에 잠깐 뜨는 한 줄. 표시 여부는 부르는 쪽이 정한다 */
export function Toast({ message, bottom = 112 }: { message: string; bottom?: number }) {
  const colors = useThemeColors();
  return (
    <Animated.View
      entering={FadeIn.duration(motion.rise)}
      exiting={FadeOut.duration(motion.rise)}
      pointerEvents="none"
      style={[styles.toastWrap, { bottom }]}
      accessibilityLiveRegion="polite">
      <View style={[styles.toast, { backgroundColor: colors.toast }]}>
        <Text variant="sub" weight="medium" tone="onAccent">
          {message}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  scrim: { ...StyleSheet.absoluteFill },
  sheet: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    borderTopLeftRadius: radius.sheet,
    borderTopRightRadius: radius.sheet,
    paddingHorizontal: gutter,
    paddingTop: space[3],
  },
  handle: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: radius.chip,
    marginBottom: space[5],
  },
  toastWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: space[6],
    zIndex: 50,
  },
  toast: {
    borderRadius: radius.cta,
    paddingHorizontal: space[4],
    paddingVertical: space[3],
  },
});
