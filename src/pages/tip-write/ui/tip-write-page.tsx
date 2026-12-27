import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { useStore } from '@/entities/demo';
import {
  TIP_CATEGORIES,
  useCreateTip,
  useMyTips,
  useTipCategoryLabel,
  useUpdateTip,
  type MyTipItem,
} from '@/entities/tip';
import { packTipSource } from '@/features/knowledge';
import { ApiError } from '@/shared/api';
import { useT } from '@/shared/lib/i18n';
import { useTheme } from '@/shared/lib/theme';
import { AppBar, BottomCTA, Chips, Cta, Screen, Skeleton, Text, TextArea } from '@/shared/ui';

import { messages } from './messages';

const SOURCES = {
  direct: '직접 해봄',
  family: '가족에게 배움',
  article: '책 · 기사',
} as const;
type Source = keyof typeof SOURCES;
const SOURCE_KEYS = Object.keys(SOURCES) as Source[];

type Category = (typeof TIP_CATEGORIES)[number];

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

function unpack(tip?: MyTipItem) {
  const [cat, src] = tip?.source?.split(' · ') ?? [];
  return {
    cat: (TIP_CATEGORIES as readonly string[]).includes(cat) ? (cat as Category) : '요리',
    src: SOURCE_KEYS.find((k) => SOURCES[k] === src) ?? 'direct',
    title: tip?.title ?? '',
    body: tip?.body ?? '',
  };
}

export function TipWritePage() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const t = useT(messages);
  const mine = useMyTips();
  if (!id) return <TipForm />;
  const tip = mine.data?.find((x) => String(x.id) === id);
  if (!tip && mine.isPending)
    return (
      <Screen header={<AppBar title={t.editTitle} onBack={back} />}>
        <Skeleton variant="list" />
      </Screen>
    );
  return <TipForm tip={tip} />;
}

function TipForm({ tip }: { tip?: MyTipItem }) {
  const t = useT(messages);
  const categoryLabel = useTipCategoryLabel();
  const categories = TIP_CATEGORIES.map((c) => [c, categoryLabel(c)] as const);
  const sources = SOURCE_KEYS.map((k) => [k, t.sources[k]] as const);
  const showToast = useStore((s) => s.showToast);
  const create = useCreateTip();
  const update = useUpdateTip();
  const { type, font, colors } = useTheme();
  const [init] = useState(() => unpack(tip));
  const [cat, setCat] = useState<Category>(init.cat);
  const [title, setTitle] = useState(init.title);
  const [body, setBody] = useState(init.body);
  const [src, setSrc] = useState<Source>(init.src);
  const busy = create.isPending || update.isPending;
  const submit = () => {
    const payload = {
      title: title.trim(),
      body: body.trim(),
      source: packTipSource(cat, SOURCES[src]),
    };
    const done = {
      onSuccess: () => {
        showToast(t.requested);
        router.replace({ pathname: '/knowhow', params: { tab: 'tips', mine: '1' } });
      },
      onError: (e: Error) =>
        showToast(e instanceof ApiError && e.status === 400 ? e.message : t.failed),
    };
    if (tip) update.mutate({ id: tip.id, body: payload }, done);
    else create.mutate(payload, done);
  };

  return (
    <>
      <Screen
        header={<AppBar title={tip ? t.editTitle : t.title} onBack={back} />}
        footer={
          <BottomCTA>
            <Cta disabled={!title.trim() || !body.trim() || busy} onPress={submit}>
              {tip ? t.resubmit : t.submit}
            </Cta>
          </BottomCTA>
        }>
        <View className="gap-3">
          <View className="rounded-card bg-card pb-1">
            <Text variant="meta" tone="text3" className="px-5 pt-5">
              {t.category}
            </Text>
            <Chips wrap items={categories} value={cat} onChange={setCat} />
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
            <Chips wrap items={sources} value={src} onChange={setSrc} />
          </View>
          <Text variant="meta" tone="text3" className="px-1">
            {t.note}
          </Text>
        </View>
      </Screen>
    </>
  );
}
