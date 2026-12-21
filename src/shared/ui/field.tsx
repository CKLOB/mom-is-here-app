import { useState, type ReactNode } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';

import { cn } from '@/shared/lib/cn';
import { hasBlankGlyph, systemFontFallback } from '@/shared/lib/font-gaps';
import { useTheme } from '@/shared/lib/theme';

import { Icon } from './icon';
import { PressableScale } from './motion';
import { Text, TextOrNode } from './text';

/** 카드 안 입력칸 공통: inset 면. 포커스 외곽선은 없고, 오류일 때만 빨간 외곽선 */
function useField(error: string | undefined, props: TextInputProps, multiline = false) {
  const { colors, type, font } = useTheme();
  return {
    className: cn(
      'w-full rounded-inset border-[1.5px] bg-inset px-4 text-text-1',
      error ? 'border-danger' : 'border-transparent',
    ),
    // 한 줄 입력칸에 lineHeight를 주면 iOS에서 글자가 아래로 밀린다
    style: [
      multiline
        ? type.body
        : { fontSize: type.body.fontSize, letterSpacing: type.body.letterSpacing },
      // 글꼴에 모양이 없는 글자(예: "묹")를 치면 시스템 글꼴로 바꿔 보이게 한다
      typeof props.value === 'string' && hasBlankGlyph(props.value)
        ? systemFontFallback(font('medium').fontFamily)
        : font('medium'),
    ],
    placeholderTextColor: colors.textOff,
    onFocus: props.onFocus,
    onBlur: props.onBlur,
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

type NumberStepperProps = {
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  /** 숫자 뒤에 붙는 단위 (예: 일) */
  unit: string;
  /** 숫자 아래 보조 문구 */
  caption?: string;
  decLabel: string;
  incLabel: string;
};

/** 숫자 고르기: − 숫자 + . 버튼으로 1씩 바꾸고, 숫자를 눌러 직접 입력해도 된다 */
export function NumberStepper({
  value,
  onChange,
  min,
  max,
  unit,
  caption,
  decLabel,
  incLabel,
}: NumberStepperProps) {
  const { type, font } = useTheme();
  const [text, setText] = useState(String(value));
  // 버튼이나 범위 보정으로 값이 바뀌면 입력칸도 맞춘다
  const [seen, setSeen] = useState(value);
  if (seen !== value) {
    setSeen(value);
    setText(String(value));
  }
  const clamp = (n: number) => Math.min(max, Math.max(min, n));
  const step = (d: number) => onChange(clamp(value + d));
  return (
    <View className="flex-row items-center justify-between rounded-inset bg-fill px-2 py-2">
      <StepButton label={decLabel} disabled={value <= min} onPress={() => step(-1)}>
        <Text variant="title" tone="text2">
          −
        </Text>
      </StepButton>
      <View className="items-center">
        <View className="flex-row items-center">
          <TextInput
            accessibilityLabel={`${unit} 단위 숫자`}
            value={text}
            keyboardType="number-pad"
            maxLength={String(max).length}
            selectTextOnFocus
            onChangeText={(t) => {
              const digits = t.replace(/\D/g, '');
              setText(digits);
              if (digits) onChange(clamp(Number(digits)));
            }}
            // 비워 두고 나가면 원래 값으로 돌린다
            onBlur={() => setText(String(value))}
            className="py-0 text-center text-text-1"
            style={[
              {
                fontSize: type.title.fontSize,
                letterSpacing: type.title.letterSpacing,
                // 자릿수만큼만 차지해서 뒤의 단위가 숫자에 붙어 보이게 한다
                width: Math.max(1, text.length) * type.title.fontSize * 0.62 + 6,
              },
              font('bold'),
            ]}
          />
          <Text variant="title">{unit}</Text>
        </View>
        {!!caption && (
          <Text variant="meta" tone="text3">
            {caption}
          </Text>
        )}
      </View>
      <StepButton label={incLabel} disabled={value >= max} onPress={() => step(1)}>
        <Icon name="plus" size={22} className="text-text-2" />
      </StepButton>
    </View>
  );
}

function StepButton({
  label,
  disabled,
  onPress,
  children,
}: {
  label: string;
  disabled: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      scaleTo={0.9}
      className={cn(
        'size-12 items-center justify-center rounded-chip bg-card',
        disabled && 'opacity-35',
      )}>
      {children}
    </PressableScale>
  );
}
