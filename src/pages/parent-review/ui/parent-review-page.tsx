import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import {
  useApproveProfile,
  useCloneProfile,
  useInterview,
  useReleaseClone,
  type CloneCategory,
  type ProfileItem,
} from '@/entities/clone';
import { useStore } from '@/entities/demo';
import { useParentClone } from '@/features/parent-clone';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
import {
  AppBar,
  BottomCTA,
  Cta,
  EmptyState,
  ErrorState,
  ListCard,
  Note,
  Screen,
  SectionTitle,
  Sheet,
  Skeleton,
  StepCard,
  Text,
  Toggle,
} from '@/shared/ui';

import { messages } from './messages';

const ORDER: CloneCategory[] = ['LIFESTYLE', 'ADVICE', 'EXPRESSION'];

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/'));

function Items({
  items,
  isOn,
  onToggle,
}: {
  items: ProfileItem[];
  isOn: (id: number) => boolean;
  onToggle?: (id: number) => void;
}) {
  const t = useT(messages);
  return (
    <>
      {ORDER.map((cat) => {
        const list = items.filter((i) => i.category === cat);
        if (list.length === 0) return null;
        return (
          <View key={cat}>
            <SectionTitle>{t.category[cat]}</SectionTitle>
            <ListCard>
              {list.map((it, i) => (
                <View
                  key={it.id}
                  className={cn(
                    'flex-row items-center gap-3 py-3 pl-5 pr-3',
                    // ds-ok: 리스트 행 구분선
                    i > 0 && 'border-t border-divider',
                  )}>
                  <View className="min-w-0 flex-1">
                    <Text
                      tone={isOn(it.id) ? 'text1' : 'textOff'}
                      className={cn(!isOn(it.id) && 'line-through')}>
                      “{it.quote}”
                    </Text>
                    <Text variant="meta" tone="text3" className="mt-1">
                      {t.aiSummary(it.aiSummary)}
                    </Text>
                  </View>
                  {onToggle && (
                    <Toggle
                      label={t.use(it.quote)}
                      on={isOn(it.id)}
                      onChange={() => onToggle(it.id)}
                    />
                  )}
                </View>
              ))}
            </ListCard>
          </View>
        );
      })}
    </>
  );
}

export function ParentReviewPage() {
  const t = useT(messages);
  const showToast = useStore((s) => s.showToast);
  const { clone, isPending } = useParentClone();
  const reviewing = clone?.status === 'REVIEWING';
  const active = clone?.status === 'ACTIVE';
  const profile = useCloneProfile(clone?.id, reviewing || active);
  const interview = useInterview(active ? clone?.id : undefined);
  const unanswered = (interview.data?.questions ?? []).filter((q) => !q.answer).length;
  const approve = useApproveProfile(clone?.id ?? 0);
  const release = useReleaseClone();
  const [off, setOff] = useState<number[]>([]);
  const [asking, setAsking] = useState(false);

  const fail = (e: unknown) => showToast(e instanceof Error && e.message ? e.message : t.failed);

  const body = () => {
    if (isPending || (clone && (reviewing || active) && profile.isPending))
      return <Skeleton variant="list" />;
    if (!clone || clone.status === 'RELEASED')
      return (
        <EmptyState art="list" title={t.emptyTitle} sub={t.emptySub}>
          <Cta tone="fill" onPress={goBack}>
            {t.back}
          </Cta>
        </EmptyState>
      );
    if (!reviewing && !active)
      return (
        <EmptyState art="bubble" title={t.notDoneTitle} sub={t.notDoneSub}>
          <Cta onPress={() => router.replace('/parent/interview')}>{t.goInterview}</Cta>
        </EmptyState>
      );
    if (profile.isError) return <ErrorState onRetry={() => profile.refetch()} />;

    const data = profile.data;
    const drafts = data?.draftItems ?? [];
    if (active && drafts.length === 0)
      return (
        <>
          <StepCard art="list" title={t.activeTitle} sub={t.activeSub} />
          {unanswered > 0 && (
            <Cta tone="fill" className="mt-3" onPress={() => router.push('/parent/interview')}>
              {t.addAnswers(unanswered)}
            </Cta>
          )}
          <Items items={data?.approvedItems ?? []} isOn={() => true} />
        </>
      );
    return (
      <>
        <StepCard
          art="list"
          title={active ? t.addTitle : t.draftTitle}
          sub={active ? t.addSub : t.draftSub}
        />
        {drafts.length === 0 ? (
          <Note className="mt-3">{t.noDrafts}</Note>
        ) : (
          <>
            <Items
              items={drafts}
              isOn={(id) => !off.includes(id)}
              onToggle={(id) =>
                setOff(off.includes(id) ? off.filter((x) => x !== id) : [...off, id])
              }
            />
            <Text variant="meta" tone="text3" className="mt-2 px-1">
              {t.quoteNote}
            </Text>
          </>
        )}
        {active && (data?.approvedItems.length ?? 0) > 0 && (
          <>
            <Text variant="sub" weight="semibold" tone="text2" className="mt-6 px-1">
              {t.nowUsing}
            </Text>
            <Items items={data?.approvedItems ?? []} isOn={() => true} />
          </>
        )}
      </>
    );
  };

  const drafts = profile.data?.draftItems ?? [];
  const chosen = drafts.filter((d) => !off.includes(d.id)).map((d) => d.id);

  return (
    <>
      <Screen
        header={<AppBar title={t.title} onBack={goBack} />}
        footer={
          (reviewing || active) && drafts.length > 0 ? (
            <BottomCTA>
              <Cta
                disabled={chosen.length === 0 || approve.isPending}
                onPress={() =>
                  approve.mutate(chosen, {
                    onSuccess: () => {
                      showToast(active ? t.added : t.approved);
                      router.replace('/parent');
                    },
                    onError: fail,
                  })
                }>
                {chosen.length === 0 ? t.pickOne : t.approveN(chosen.length)}
              </Cta>
            </BottomCTA>
          ) : active ? (
            <BottomCTA>
              <Cta tone="danger" onPress={() => setAsking(true)}>
                {t.release}
              </Cta>
            </BottomCTA>
          ) : undefined
        }>
        {body()}
      </Screen>
      <Sheet visible={asking} onClose={() => setAsking(false)}>
        <Text variant="head">{t.releaseTitle}</Text>
        <View className="mt-3 gap-1.5">
          {t.releaseBullets.map((b) => (
            <Text key={b} variant="sub" tone="text2">
              {b}
            </Text>
          ))}
        </View>
        <View className="mt-6 flex-row gap-2">
          <View className="flex-1">
            <Cta tone="fill" onPress={() => setAsking(false)}>
              {t.cancel}
            </Cta>
          </View>
          <View className="flex-1">
            <Cta
              tone="danger"
              disabled={release.isPending}
              onPress={() =>
                clone &&
                release.mutate(clone.id, {
                  onSuccess: () => {
                    setAsking(false);
                    showToast(t.released);
                    router.replace('/parent');
                  },
                  onError: fail,
                })
              }>
              {t.releaseConfirm}
            </Cta>
          </View>
        </View>
      </Sheet>
    </>
  );
}
