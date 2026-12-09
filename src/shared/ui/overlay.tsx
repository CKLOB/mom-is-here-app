import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, SlideInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { motion } from '@/shared/config';
import { useTheme } from '@/shared/lib/theme';

import { Text } from './text';

type SheetProps = {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
};

/** 바텀시트: 딤 + 아래에서 올라오는 카드 면 */
export function Sheet({ visible, onClose, children }: SheetProps) {
  const { colors, cssVars } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}>
      {/* 웹에서 Modal은 포털이라 앱 루트의 색 변수를 이어받지 못한다 */}
      <View style={[StyleSheet.absoluteFill, cssVars]}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="닫기"
          style={[StyleSheet.absoluteFill, { backgroundColor: colors.scrim }]}
          onPress={onClose}
        />
        {/* 시트 안 입력칸이 키보드에 가리지 않게 시트를 키보드 위로 올린다 */}
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.sheetPosition}>
          <Animated.View entering={SlideInDown.duration(motion.rise)}>
            <View
              className="rounded-t-sheet bg-card px-5 pt-3"
              style={{ paddingBottom: Math.max(insets.bottom, 12) + 16 }}>
              <View className="mb-5 h-1 w-9 self-center rounded-chip bg-control" />
              {children}
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

/** 토스트: 하단 탭 위에 잠깐 뜨는 한 줄. 표시 여부는 부르는 쪽이 정한다 */
export function Toast({ message, bottom = 112 }: { message: string; bottom?: number }) {
  return (
    <Animated.View
      entering={FadeIn.duration(motion.rise)}
      exiting={FadeOut.duration(motion.rise)}
      style={[styles.toastPosition, { bottom }]}
      accessibilityLiveRegion="polite">
      <View className="rounded-cta bg-toast px-4 py-3">
        <Text variant="sub" weight="medium" tone="onAccent">
          {message}
        </Text>
      </View>
    </Animated.View>
  );
}

// Animated.View는 className을 받지 않아 위치만 style로 둔다
const styles = StyleSheet.create({
  sheetPosition: { position: 'absolute', left: 0, right: 0, bottom: 0 },
  toastPosition: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    paddingHorizontal: 24,
    zIndex: 50,
    pointerEvents: 'none',
  },
});
