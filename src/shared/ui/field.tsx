import { useState, type ReactNode } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';

import { cn } from '@/shared/lib/cn';
import { useTheme } from '@/shared/lib/theme';

import { Text, TextOrNode } from './text';

/** 카드 안 입력칸 공통: inset 면, 포커스는 진한 1.5 외곽선 */
function useField(error: string | undefined, props: TextInputProps, multiline = false) {
  const { colors, type, font } = useTheme();
  const [focused, setFocused] = useState(false);
  return {
    className: cn(
      'w-full rounded-inset border-[1.5px] bg-inset px-4 text-text-1',
      error ? 'border-danger' : focused ? 'border-text-1' : 'border-transparent',
    ),
    // 한 줄 입력칸에 lineHeight를 주면 iOS에서 글자가 아래로 밀린다
    style: [
      multiline
        ? type.body
        : { fontSize: type.body.fontSize, letterSpacing: type.body.letterSpacing },
      font('medium'),
    ],
    placeholderTextColor: colors.textOff,
    onFocus: ((e) => {
      setFocused(true);
      props.onFocus?.(e);
    }) satisfies TextInputProps['onFocus'],
    onBlur: ((e) => {
      setFocused(false);
      props.onBlur?.(e);
    }) satisfies TextInputProps['onBlur'],
  };
}

type FieldProps = Omit<TextInputProps, 'style'> & {
  label?: string;
  error?: string;
  hint?: ReactNode;
  className?: string;
};

/** 한 줄 입력칸 */
export function Field({ label, error, hint, className, ...props }: FieldProps) {
  const f = useField(error, props);
  return (
    <View>
      {!!label && (
        <Text variant="meta" tone="text3" className="mb-2">
          {label}
        </Text>
      )}
      <TextInput
        placeholderTextColor={f.placeholderTextColor}
        accessibilityLabel={label}
        {...props}
        onFocus={f.onFocus}
        onBlur={f.onBlur}
        className={cn(f.className, 'h-[52px] py-0', className)}
        style={f.style}
      />
      {error ? (
        <Text variant="sub" weight="medium" tone="danger" className="mt-2">
          {error}
        </Text>
      ) : (
        !!hint && (
          <TextOrNode variant="meta" tone="text3" className="mt-2">
            {hint}
          </TextOrNode>
        )
      )}
    </View>
  );
}

type TextAreaProps = Omit<TextInputProps, 'style'> & { className?: string };

/** 여러 줄 입력칸 */
export function TextArea({ className, ...props }: TextAreaProps) {
  const f = useField(undefined, props, true);
  return (
    <TextInput
      multiline
      textAlignVertical="top"
      placeholderTextColor={f.placeholderTextColor}
      {...props}
      onFocus={f.onFocus}
      onBlur={f.onBlur}
      className={cn(f.className, 'min-h-[120px] py-3.5', className)}
      style={f.style}
    />
  );
}
