import { useState, type ReactNode } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { radius, size, space } from '@/shared/config';
import { useTheme } from '@/shared/lib/theme';

import { Text } from './text';

/** 카드 안 입력칸 공통: inset 면, 포커스는 진한 1.5 외곽선 */
function useFieldStyle(error?: string) {
  const { colors, type, font } = useTheme();
  const [focused, setFocused] = useState(false);
  const outline = error ? colors.danger : focused ? colors.text1 : 'transparent';
  return {
    colors,
    style: [
      styles.field,
      type.body,
      font('medium'),
      {
        color: colors.text1,
        backgroundColor: colors.inset,
        borderColor: outline,
      },
    ],
    handlers: {
      onFocus: () => setFocused(true),
      onBlur: () => setFocused(false),
    },
  };
}

type FieldProps = TextInputProps & {
  label?: string;
  error?: string;
  hint?: ReactNode;
};

export function Field({ label, error, hint, style, onFocus, onBlur, ...props }: FieldProps) {
  const { colors, style: base, handlers } = useFieldStyle(error);
  return (
    <View>
      {!!label && (
        <Text variant="meta" tone="text3" style={styles.label}>
          {label}
        </Text>
      )}
      <TextInput
        placeholderTextColor={colors.textOff}
        accessibilityLabel={label}
        {...props}
        onFocus={(e) => {
          handlers.onFocus();
          onFocus?.(e);
        }}
        onBlur={(e) => {
          handlers.onBlur();
          onBlur?.(e);
        }}
        style={[base, styles.single, style]}
      />
      {error ? (
        <Text variant="sub" weight="medium" tone="danger" style={styles.below}>
          {error}
        </Text>
      ) : (
        !!hint &&
        (typeof hint === 'string' ? (
          <Text variant="meta" tone="text3" style={styles.below}>
            {hint}
          </Text>
        ) : (
          hint
        ))
      )}
    </View>
  );
}

export function TextArea({ style, onFocus, onBlur, ...props }: TextInputProps) {
  const { colors, style: base, handlers } = useFieldStyle();
  return (
    <TextInput
      multiline
      textAlignVertical="top"
      placeholderTextColor={colors.textOff}
      {...props}
      onFocus={(e) => {
        handlers.onFocus();
        onFocus?.(e);
      }}
      onBlur={(e) => {
        handlers.onBlur();
        onBlur?.(e);
      }}
      style={[base, styles.multi, style]}
    />
  );
}

const styles = StyleSheet.create({
  field: {
    width: '100%',
    borderRadius: radius.inset,
    borderWidth: 1.5,
    paddingHorizontal: space[4],
  },
  single: { height: size.control, paddingVertical: 0 },
  multi: { minHeight: 120, paddingVertical: space[3.5] },
  label: { marginBottom: space[2] },
  below: { marginTop: space[2] },
});
