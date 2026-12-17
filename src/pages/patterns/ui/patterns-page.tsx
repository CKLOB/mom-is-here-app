import { router } from 'expo-router';
import { View } from 'react-native';

import { BasisTag } from '@/entities/demo';
import { cycleLabel, useRoutines } from '@/entities/routine';
import { AppBar, Cta, EmptyState, ErrorState, Illust, Screen, Skeleton, Text } from '@/shared/ui';

const back = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** 서버가 'YYYY-MM-DDTHH:mm:ss…'로 주는 시각을 '12월 4일'로 */
const dayLabel = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? '' : `${d.getMonth() + 1}월 ${d.getDate()}일`;
};

/** 루틴의 완료 기록으로 서버가 짐작한 반복 주기를 보여준다. 기록이 쌓이면 짐작이 관측으로 바뀐다 */
export function PatternsPage() {
  const routines = useRoutines();
  const list = routines.data ?? [];
  return (
    <Screen header={<AppBar title="짐작한 생활 패턴" onBack={back} />}>
      <View className="rounded-card bg-card px-5 pb-6 pt-4">
        <View className="items-center">
          <Illust name="calendar" size={96} glow />
        </View>
        <Text variant="title" className="mt-2">
          {'완료 기록으로\n생활 패턴을 짐작했어요'}
        </Text>
        <Text variant="sub" tone="text2" className="mt-2">
          기기 없이 동작해서 세탁물 양이나 재고는 볼 수 없어요. ‘관측’은 내가 완료한 기록으로 계산한
          주기이고, ‘짐작’은 아직 기록이 부족해 처음 정한 주기예요.
        </Text>
      </View>
      {routines.isPending ? (
        <View className="pt-3">
          <Skeleton variant="list" />
        </View>
      ) : routines.isError ? (
        <ErrorState onRetry={() => routines.refetch()} />
      ) : list.length === 0 ? (
        <EmptyState
          art="calendar"
          title="아직 짐작할 기록이 없어요"
          sub="루틴을 만들고 할 때마다 완료하면 주기를 계산해요">
          <Cta onPress={() => router.push('/routine/new')}>루틴 만들기</Cta>
        </EmptyState>
      ) : (
        <View className="gap-2.5 pt-3">
          {list.map((r) => (
            <View key={r.id} className="rounded-card bg-card px-5 py-4">
              <View className="flex-row items-center justify-between">
                <Text variant="meta" tone="text3">
                  {r.name}
                </Text>
                <BasisTag basis={r.source === 'OBSERVED' ? 'observed' : 'estimated'} />
              </View>
              <Text weight="medium" className="mt-1">
                {cycleLabel(r.cycleDays)}
              </Text>
              <Text variant="sub" tone="text3" className="mt-0.5">
                {r.lastCompletedAt
                  ? `마지막으로 ${dayLabel(r.lastCompletedAt)}에 했어요`
                  : '아직 한 기록이 없어요'}
              </Text>
            </View>
          ))}
        </View>
      )}
    </Screen>
  );
}
