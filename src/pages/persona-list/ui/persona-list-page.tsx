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

const back = () => (router.canGoBack() ? router.back() : router.replace('/my'));

function Row({ p, active }: { p: AiPersona; active: boolean }) {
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
          대화 중
        </Text>
      )}
      <Icon name="chevronRight" size={20} className="text-text-off" />
    </Pressable>
  );
}

/** 내가 만든 AI 엄마 목록. 눌러서 고치거나 지운다 */
export function PersonaListPage() {
  const { data, isPending, isError, refetch } = usePersonas();
  const selected = useStore((s) => s.personaId);
  const count = data?.length ?? 0;

  return (
    <Screen header={<AppBar title="내 AI 엄마" onBack={back} />} contentClassName="gap-3">
      {isPending && <Skeleton variant="list" />}
      {isError && <ErrorState onRetry={() => refetch()} />}
      {data && count === 0 && (
        <EmptyState
          art="bubble"
          title="아직 만든 AI 엄마가 없어요"
          sub="이름과 사진, 특징을 정하면 엄빠 탭에서 그 엄마와 이야기할 수 있어요"
        />
      )}
      {data && count > 0 && (
        <ListCard>
          {data.map((p, i) => (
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
            {count >= PERSONA_LIMIT ? `${PERSONA_LIMIT}개까지 만들 수 있어요` : '새 AI 엄마 만들기'}
          </Cta>
          <Note>내가 만든 가상의 인물이에요. 실제 그 사람이 한 말이 아니라 AI가 쓴 말이에요.</Note>
        </>
      )}
    </Screen>
  );
}
