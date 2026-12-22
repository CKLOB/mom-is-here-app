import { Redirect, router, useLocalSearchParams } from 'expo-router';
import { Pressable, View } from 'react-native';

import { useStore } from '@/entities/demo';
import { useKnowledgeDocs, useKnowledgeLabel, type KnowledgeCategory } from '@/entities/knowledge';
import { tr, useT } from '@/shared/lib/i18n';
import { openExternalUrl } from '@/shared/lib/open-external-url';
import {
  AppBar,
  ErrorState,
  Icon,
  Illust,
  Screen,
  Skeleton,
  Text,
  type IllustName,
} from '@/shared/ui';

import { messages } from './messages';

const CAT_ART: Record<KnowledgeCategory, IllustName> = {
  COOKING: 'pot',
  LAUNDRY: 'shirt',
  CLEANING: 'spray',
  HOUSING: 'house',
  GROCERY: 'basket',
};

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

const dateLabel = (d: string) => {
  const [, m, day] = d.split('-').map(Number);
  return m && day ? tr(messages).date(m, day) : d;
};

export function GuideDetailPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const t = useT(messages);
  const knowledgeLabel = useKnowledgeLabel();
  const showToast = useStore((s) => s.showToast);
  const docs = useKnowledgeDocs(undefined);
  const g = docs.data?.find((x) => String(x.id) === id);

  if (docs.isPending)
    return (
      <Screen header={<AppBar onBack={goBack} />}>
        <Skeleton variant="list" />
      </Screen>
    );
  if (docs.isError)
    return (
      <Screen header={<AppBar onBack={goBack} />}>
        <ErrorState onRetry={() => docs.refetch()} />
      </Screen>
    );
  if (!g) return <Redirect href="/knowhow" />;

  const paragraphs = g.body.split(/\n{2,}/).filter((p) => p.trim());
  const openSource = () => openExternalUrl(g.sourceUrl).catch(() => showToast(t.openFailed));

  return (
    <Screen
      header={<AppBar title={knowledgeLabel[g.category]} onBack={goBack} />}
      contentClassName="pb-6">
      <View className="rounded-card bg-card px-5 pb-6 pt-4">
        <View className="items-center">
          <Illust name={CAT_ART[g.category]} size={104} glow />
        </View>
        <Text variant="meta" tone="text3" className="mt-2">
          {knowledgeLabel[g.category]}
        </Text>
        <Text variant="title" accessibilityRole="header" className="mt-1">
          {g.title}
        </Text>
        <View className="mt-4 flex-row items-center gap-3 rounded-inset bg-inset py-2 pl-4 pr-2">
          <View className="min-w-0 flex-1">
            <Text variant="meta" tone="text3">
              {t.verified(dateLabel(g.lastVerifiedAt))}
            </Text>
            <Text variant="sub" weight="medium" numberOfLines={1}>
              {g.sourceName}
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={openSource}
            className="h-9 shrink-0 flex-row items-center gap-1 rounded-inset bg-card px-3 active:opacity-70">
            <Icon name="externalLink" size={14} className="text-text-2" />
            <Text variant="sub" weight="medium" tone="text2">
              {t.source}
            </Text>
          </Pressable>
        </View>
      </View>

      <View className="mt-3 gap-3 rounded-card bg-card px-5 py-5">
        {paragraphs.map((p, i) => (
          <Text key={i}>{p}</Text>
        ))}
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => router.push('/parents')}
        className="mt-3 w-full items-center py-3 active:opacity-70">
        <Text variant="sub" tone="text3">
          {t.askParents}
        </Text>
      </Pressable>
    </Screen>
  );
}
