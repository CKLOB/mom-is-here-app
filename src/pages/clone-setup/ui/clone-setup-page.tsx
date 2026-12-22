import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import {
  parentName,
  useClones,
  useReleaseClone,
  useRequestClone,
  type Clone,
  type ParentLabel,
} from '@/entities/clone';
import { useUpdateConsent } from '@/entities/consent';
import { cloneSteps, useStore } from '@/entities/demo';
import { useParents } from '@/features/family';
import { InviteSheet } from '@/features/invite';
import { motion } from '@/shared/config';
import { cn } from '@/shared/lib/cn';
import {
  AppBar,
  Check,
  Chips,
  Cta,
  EmptyState,
  Icon,
  Illust,
  ListCard,
  Note,
  Screen,
  SectionTitle,
  Sheet,
  Skeleton,
  Text,
} from '@/shared/ui';

const STATUS: Record<Clone['status'], { label: string; step: number }> = {
  INVITED: { label: '동의 기다리는 중', step: 1 },
  CONSENTED: { label: '인터뷰 전', step: 2 },
  INTERVIEWING: { label: '인터뷰 중', step: 2 },
  REVIEWING: { label: '프로필 검토 중', step: 3 },
  ACTIVE: { label: '활성', step: 5 },
  RELEASED: { label: '해제됨', step: 0 },
};
const LABELS = [
  ['MOM', '엄마'],
  ['DAD', '아빠'],
] as const;

function RequestSheet({
  visible,
  onClose,
  onInvite,
}: {
  visible: boolean;
  onClose: () => void;
  onInvite: () => void;
}) {
  const showToast = useStore((s) => s.showToast);
  const { parents } = useParents();
  const request = useRequestClone();
  const consented = useStore((s) => s.consents.clone);
  const setConsent = useUpdateConsent();
  const [agree, setAgree] = useState(false);
  const [picked, setPicked] = useState<number | null>(null);
  const [label, setLabel] = useState<ParentLabel>('MOM');
  const target = parents.find((x) => x.connectionId === picked) ?? parents[0];
  return (
    <Sheet visible={visible} onClose={onClose}>
      <Text variant="head">부모 AI 클론 요청</Text>
      <Text variant="sub" tone="text2" className="mt-1">
        부모님이 수락하고 인터뷰를 마치면 승인한 내용만 답변에 써요.
      </Text>
      {parents.length === 0 ? (
        <>
          <Note className="mt-4">연결된 부모님이 없어요. 먼저 부모님을 초대해 주세요.</Note>
          <Cta className="mt-5" onPress={onInvite}>
            부모님 초대하기
          </Cta>
        </>
      ) : (
        <>
          {parents.length > 1 && (
            <View className="-mx-4 mt-3">
              <Chips
                items={parents.map((x) => [String(x.connectionId), x.name] as const)}
                value={String(target?.connectionId)}
                onChange={(v) => setPicked(Number(v))}
              />
            </View>
          )}
          <Text variant="meta" tone="text3" className="mt-4">
            부모님 호칭
          </Text>
          <View className="-mx-4">
            <Chips items={LABELS} value={label} onChange={setLabel} />
          </View>
          <Text variant="meta" tone="text3" className="mt-1">
            호칭에 따라 AI가 “엄마가 알려준”, “아빠가 알려준”처럼 출처를 밝혀요.
          </Text>
          {!consented && (
            <View className="mt-4 flex-row items-center gap-3.5 rounded-inset bg-inset py-1 pl-4 pr-3">
              <Check on={agree} onPress={() => setAgree(!agree)} label="부모 AI 클론 동의" />
              <Pressable
                accessibilityRole="button"
                onPress={() => setAgree(!agree)}
                className="flex-1 py-2.5 active:opacity-70">
                <Text variant="sub">
                  <Text variant="sub" weight="medium" tone="text3">
                    필수{' '}
                  </Text>
                  부모님의 말투와 노하우로 AI 클론을 만드는 데 동의해요. 마이에서 언제든 철회할 수
                  있어요.
                </Text>
              </Pressable>
            </View>
          )}
          <Cta
            className="mt-5"
            disabled={
              !target || request.isPending || setConsent.isPending || (!consented && !agree)
            }
            onPress={async () => {
              if (!target) return;
              try {
                if (!consented) {
                  await setConsent.mutateAsync({ type: 'CLONE', agreed: true });
                  useStore.getState().set({
                    consents: { ...useStore.getState().consents, clone: true },
                  });
                }
                await request.mutateAsync({
                  connectionId: target.connectionId,
                  parentLabel: label,
                });
                showToast(`${parentName(label)}에게 클론을 요청했어요`);
                onClose();
              } catch (e) {
                showToast(e instanceof Error && e.message ? e.message : '요청하지 못했어요');
              }
            }}>
            요청 보내기
          </Cta>
        </>
      )}
    </Sheet>
  );
}

export function CloneSetupPage() {
  const clones = useClones();
  const list = (clones.data ?? []).filter((c) => c.status !== 'RELEASED');
  const [pickedId, setPickedId] = useState<number | null>(null);
  const clone = list.find((c) => c.id === pickedId) ?? list[0];
  const [asking, setAsking] = useState(false);
  const [invite, setInvite] = useState<string | null>(null);
  const name = clone ? parentName(clone.parentLabel) : '부모님';
  const active = clone?.status === 'ACTIVE';
  const showToast = useStore((s) => s.showToast);
  const release = useReleaseClone();
  const [del, setDel] = useState(false);
  const current = clone ? STATUS[clone.status].step : 0;
  return (
    <Screen
      header={
        <AppBar
          title="부모 AI 클론"
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
      }>
      <View className="rounded-card bg-card px-5 pb-6 pt-4">
        <View className="items-center">
          <Illust name="bubble" size={100} glow />
        </View>
        <Text variant="title" accessibilityRole="header" className="mt-2">
          {'부모님이 승인한 것만\n답변에 써요'}
        </Text>
        <Text variant="sub" tone="text2" className="mt-2">
          클론을 꺼도 기본 엄빠 AI로 모든 기능을 그대로 쓸 수 있어요.
        </Text>
      </View>
      {clones.isPending ? (
        <View className="mt-4">
          <Skeleton variant="list" />
        </View>
      ) : list.length === 0 ? (
        <EmptyState
          className="mt-4"
          art="bubble"
          title="아직 요청한 클론이 없어요"
          sub={'부모님께 요청하면 인터뷰를 거쳐\n승인한 내용만 답변에 써요'}>
          <Cta onPress={() => setAsking(true)}>부모 AI 클론 요청하기</Cta>
        </EmptyState>
      ) : (
        <>
          <View className="-mx-4">
            <Chips
              items={list.map((c) => [
                String(c.id),
                `${parentName(c.parentLabel)} · ${STATUS[c.status].label}`,
              ])}
              value={String(clone?.id)}
              onChange={(v) => setPickedId(Number(v))}
            />
          </View>
          {list.some((c) => c.parentLabel === 'MOM') && (
            <Note className="mb-3">
              예전에 만든 클론은 모두 엄마로 표시돼요. 아빠 클론이면 아빠로 새로 요청해 주세요.
            </Note>
          )}
        </>
      )}
      {clone && (
        <ListCard>
          {cloneSteps.map((s, i) => {
            const n = i + 1;
            const done = n < current;
            const now = n === current;
            return (
              <View
                key={s.key}
                // ds-ok: 리스트 행 구분선
                className={cn('flex-row gap-3.5 px-5 py-4', i > 0 && 'border-t border-divider')}>
                <View
                  className={cn(
                    'size-6 shrink-0 items-center justify-center rounded-chip',
                    done ? 'bg-accent' : now ? 'border-2 border-accent' : 'bg-fill', // ds-ok: 현재 단계 표시 외곽선
                  )}>
                  <Text
                    variant="meta"
                    weight="semibold"
                    tone={done ? 'onAccent' : now ? 'accent' : 'textOff'}>
                    {n}
                  </Text>
                </View>
                <View className="flex-1">
                  <Text weight="medium" tone={!done && !now ? 'textOff' : 'text1'}>
                    {s.title}
                  </Text>
                  <Text variant="sub" tone="text2" className="mt-0.5">
                    {s.desc}
                  </Text>
                </View>
              </View>
            );
          })}
        </ListCard>
      )}

      {clone && (
        <>
          {active ? (
            <Note className="mt-3">
              {name}가 승인한 내용만 AI 답변에 쓰여요. 승인한 내용은 {name}만 볼 수 있어요.
            </Note>
          ) : (
            <Note className="mt-3">
              {name}가 인터뷰를 마치고 프로필을 승인하면 켜져요. 인터뷰는 {name} 화면에서 진행해요.
            </Note>
          )}
          <SectionTitle>데이터 · 동의 철회</SectionTitle>
          <ListCard>
            <Pressable
              accessibilityRole="button"
              onPress={() => setDel(true)}
              className="flex-row items-center gap-3 px-5 py-4 active:bg-inset">
              <View className="flex-1">
                <Text weight="medium" tone="danger">
                  {active ? '클론 해제하기' : '클론 요청 취소하기'}
                </Text>
                <Text variant="sub" tone="text2">
                  인터뷰 답변과 프로필을 지우고 기본 엄빠 AI로 돌아가요
                </Text>
              </View>
              <Icon name="chevronRight" size={20} className="text-text-off" />
            </Pressable>
          </ListCard>
          <Text variant="meta" tone="text3" className="mt-2 px-1">
            {name}도 {name} 화면에서 언제든 클론을 해제할 수 있어요. 해제하면 바로 반영돼요.
          </Text>
          <Sheet visible={del} onClose={() => setDel(false)}>
            <Text variant="head">{name} 클론을 해제할까요?</Text>
            <View className="mt-3 gap-1.5">
              <Text variant="sub" tone="text2">
                · AI 인터뷰 답변과 승인한 프로필을 지워요
              </Text>
              <Text variant="sub" tone="text2">
                · 이후 AI 답변은 기본 엄빠 AI로 바뀌어요
              </Text>
              <Text variant="sub" tone="text2">
                · {name}가 직접 쓴 답장과 가족 노하우는 남아요
              </Text>
            </View>
            <View className="mt-6 flex-row gap-2">
              <View className="flex-1">
                <Cta tone="fill" onPress={() => setDel(false)}>
                  취소
                </Cta>
              </View>
              <View className="flex-1">
                <Cta
                  tone="danger"
                  disabled={release.isPending}
                  onPress={() =>
                    release.mutate(clone.id, {
                      onSuccess: () => {
                        setDel(false);
                        setPickedId(null);
                        showToast(`${name} 클론을 해제했어요`);
                      },
                      onError: (e: Error) => showToast(e.message || '해제하지 못했어요'),
                    })
                  }>
                  해제하기
                </Cta>
              </View>
            </View>
          </Sheet>
        </>
      )}
      {list.length > 0 && (
        <View className="mt-3">
          <Cta tone="fill" onPress={() => setAsking(true)}>
            부모 AI 클론 새로 요청하기
          </Cta>
        </View>
      )}
      <RequestSheet
        visible={asking}
        onClose={() => setAsking(false)}
        onInvite={() => {
          setAsking(false);
          setTimeout(() => setInvite('부모님'), motion.fall + 80);
        }}
      />
      <InviteSheet who={invite} onClose={() => setInvite(null)} />
    </Screen>
  );
}
