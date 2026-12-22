import { router } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { useStore } from '@/entities/demo';
import { TIP_CATEGORIES, useCreateTip, useTipCategoryLabel } from '@/entities/tip';
import { packTipSource } from '@/features/knowledge';
import { useT } from '@/shared/lib/i18n';
import { useTheme } from '@/shared/lib/theme';
import { AppBar, BottomCTA, Chips, Cta, Screen, Text, TextArea } from '@/shared/ui';

import { messages } from './messages';

const SOURCES = {
  direct: '직접 해봄',
  family: '가족에게 배움',
  article: '책 · 기사',
} as const;
type Source = keyof typeof SOURCES;
const SOURCE_KEYS = Object.keys(SOURCES) as Source[];

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

export function TipWritePage() {
  const t = useT(messages);
  const categoryLabel = useTipCategoryLabel();
  const categories = TIP_CATEGORIES.map((c) => [c, categoryLabel(c)] as const);
  const sources = SOURCE_KEYS.map((k) => [k, t.sources[k]] as const);
  const showToast = useStore((s) => s.showToast);
  const create = useCreateTip();
  const { type, font, colors } = useTheme();
  const [cat, setCat] = useState<(typeof TIP_CATEGORIES)[number]>('요리');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [src, setSrc] = useState<Source>('direct');

  return (
    <>
      <Screen
        header={<AppBar title={t.title} onBack={back} />}
        footer={
          <BottomCTA>
            <Cta
              disabled={!title.trim() || !body.trim() || create.isPending}
              onPress={() =>
                create.mutate(
                  {
                    title: title.trim(),
                    body: body.trim(),
                    source: packTipSource(cat, SOURCES[src]),
                  },
                  {
                    onSuccess: () => {
                      showToast(t.requested);
                      router.replace({
                        pathname: '/knowhow',
                        params: { tab: 'tips', mine: '1' },
                      });
                    },
                    onError: () => showToast(t.failed),
                  },
                )
              }>
              {t.submit}
            </Cta>
          </BottomCTA>
        }>
        <View className="gap-3">
          <View className="rounded-card bg-card pb-1">
            <Text variant="meta" tone="text3" className="px-5 pt-5">
              {t.category}
            </Text>
            <Chips items={categories} value={cat} onChange={setCat} />
          </View>
          <View className="rounded-card bg-card p-2">
            <TextInput
              value={title}
              onChangeText={setTitle}
              placeholder={t.tipTitle}
              placeholderTextColor={colors.textOff}
              accessibilityLabel={t.tipTitle}
              className="h-12 w-full px-3 py-0 text-text-1"
              style={[
                { fontSize: type.body.fontSize, letterSpacing: type.body.letterSpacing },
                font('medium'),
              ]}
            />
            <TextArea
              value={body}
              onChangeText={setBody}
              placeholder={t.bodyPlaceholder}
              accessibilityLabel={t.body}
              className="min-h-[160px]"
            />
          </View>
          <View className="rounded-card bg-card pb-1">
            <Text variant="meta" tone="text3" className="px-5 pt-5">
              {t.source}
            </Text>
            <Chips items={sources} value={src} onChange={setSrc} />
          </View>
          <Text variant="meta" tone="text3" className="px-1">
            {t.note}
          </Text>
        </View>
      </Screen>
    </>
  );
}
