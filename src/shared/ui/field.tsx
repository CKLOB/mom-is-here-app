import { useState, type ReactNode } from 'react';
import { TextInput, View, type TextInputProps } from 'react-native';

import { cn } from '@/shared/lib/cn';
import { hasBlankGlyph, systemFontFallback } from '@/shared/lib/font-gaps';
import { useT } from '@/shared/lib/i18n';
import { useTheme } from '@/shared/lib/theme';

import { Icon } from './icon';
import { uiMessages } from './messages';
import { PressableScale } from './motion';
import { Text, TextOrNode } from './text';

function useField(error: string | undefined, props: TextInputProps, multiline = false) {
  const { colors, type, font } = useTheme();
  return {
    className: cn(
      'w-full rounded-inset border-[1.5px] bg-inset px-4 text-text-1',
      error ? 'border-danger' : 'border-transparent',
    ),
    style: [
      multiline
        ? type.body
        : { fontSize: type.body.fontSize, letterSpacing: type.body.letterSpacing },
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
  unit: string;
  caption?: string;
  decLabel: string;
  incLabel: string;
};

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
  const t = useT(uiMessages);
  const [text, setText] = useState(String(value));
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
            accessibilityLabel={t.unitNumber(unit)}
            value={text}
            keyboardType="number-pad"
            maxLength={String(max).length}
            selectTextOnFocus
            onChangeText={(t) => {
              const digits = t.replace(/\D/g, '');
              setText(digits);
              if (digits) onChange(clamp(Number(digits)));
            }}
            onBlur={() => setText(String(value))}
            className="py-0 text-center text-text-1"
            style={[
              {
                fontSize: type.title.fontSize,
                letterSpacing: type.title.letterSpacing,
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
