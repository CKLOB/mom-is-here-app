import { router } from 'expo-router';
import { Pressable, View } from 'react-native';

import { PERSONA_LIMIT, PersonaAvatar, usePersonas, type AiPersona } from '@/entities/ai-persona';
import {
  AppBar,
  Cta,
  EmptyState,
  ErrorState,
  Icon,
  ListCard,
  Note,
  Screen,
  Skeleton,
  Text,
} from '@/shared/ui';
import { useStore } from '@/entities/demo';
import { useT } from '@/shared/lib/i18n';

import { messages } from './messages';

const back = () => (router.canGoBack() ? router.back() : router.replace('/my'));

function Row({ p, active }: { p: AiPersona; active: boolean }) {
  const t = useT(messages);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push({ pathname: '/my/persona-edit', params: { id: String(p.id) } })}
      className="flex-row items-center gap-3 px-5 py-4 active:bg-inset">
      <PersonaAvatar persona={p} size={48} />
      <View className="min-w-0 flex-1">
        <Text weight="medium" numberOfLines={1}>
          {p.name}
        </Text>
        <Text variant="sub" tone="text3" numberOfLines={1}>
          {p.relationLabel}
          {p.traits ? ` · ${p.traits}` : ''}
        </Text>
      </View>
      {active && (
        <Text variant="meta" weight="semibold" tone="accentInk">
          {t.chatting}
        </Text>
      )}
      <Icon name="chevronRight" size={20} className="text-text-off" />
    </Pressable>
  );
}

export function PersonaListPage() {
  const t = useT(messages);
  const { data, isPending, isError, refetch } = usePersonas();
  const selected = useStore((s) => s.personaId);
  const count = data?.length ?? 0;

  return (
    <Screen header={<AppBar title={t.title} onBack={back} />} contentClassName="gap-3">
      {isPending && <Skeleton variant="list" />}
      {isError && <ErrorState onRetry={() => refetch()} />}
      {data && count === 0 && <EmptyState art="bubble" title={t.emptyTitle} sub={t.emptySub} />}
      {data && count > 0 && (
        <ListCard>
          {data.map((p) => (
            <Row key={p.id} p={p} active={selected === p.id} />
          ))}
        </ListCard>
      )}
      {data && (
        <>
          <Cta
            tone={count === 0 ? 'accent' : 'fill'}
            disabled={count >= PERSONA_LIMIT}
            onPress={() => router.push('/my/persona-edit')}>
            {count >= PERSONA_LIMIT ? t.limit(PERSONA_LIMIT) : t.create}
          </Cta>
          <Note>{t.note}</Note>
        </>
      )}
    </Screen>
  );
}
