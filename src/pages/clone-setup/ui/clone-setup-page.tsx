import { router, useLocalSearchParams } from 'expo-router';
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
import { useCloneSteps, useStore } from '@/entities/demo';
import { useParents } from '@/features/family';
import { InviteSheet } from '@/features/invite';
import { motion } from '@/shared/config';
import { cn } from '@/shared/lib/cn';
import { useT } from '@/shared/lib/i18n';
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

import { messages } from './messages';

const STEP: Record<Clone['status'], number> = {
  INVITED: 1,
  CONSENTED: 2,
  INTERVIEWING: 2,
  REVIEWING: 3,
  ACTIVE: 5,
  RELEASED: 0,
};
const LABEL_KEYS: ParentLabel[] = ['MOM', 'DAD'];

function RequestSheet({
  visible,
  initial,
  onClose,
  onInvite,
}: {
  visible: boolean;
  initial: number | null;
  onClose: () => void;
  onInvite: () => void;
}) {
  const t = useT(messages);
  const showToast = useStore((s) => s.showToast);
  const { parents } = useParents();
  const request = useRequestClone();
  const consented = useStore((s) => s.consents.clone);
  const setConsent = useUpdateConsent();
  const [agree, setAgree] = useState(false);
  const [picked, setPicked] = useState(initial);
  const [label, setLabel] = useState<ParentLabel>('MOM');
  const target = parents.find((x) => x.connectionId === picked) ?? parents[0];
  return (
    <Sheet visible={visible} onClose={onClose}>
      <Text variant="head">{t.requestTitle}</Text>
      <Text variant="sub" tone="text2" className="mt-1">
        {t.requestSub}
      </Text>
      {parents.length === 0 ? (
        <>
          <Note className="mt-4">{t.noParents}</Note>
          <Cta className="mt-5" onPress={onInvite}>
            {t.inviteParent}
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
            {t.labelTitle}
          </Text>
          <View className="-mx-4">
            <Chips
              items={LABEL_KEYS.map((k) => [k, parentName(k)] as const)}
              value={label}
              onChange={setLabel}
            />
          </View>
          <Text variant="meta" tone="text3" className="mt-1">
            {t.labelHint}
          </Text>
          {!consented && (
            <View className="mt-4 flex-row items-center gap-3.5 rounded-inset bg-inset py-1 pl-4 pr-3">
              <Check on={agree} onPress={() => setAgree(!agree)} label={t.consentLabel} />
              <Pressable
                accessibilityRole="button"
                onPress={() => setAgree(!agree)}
                className="flex-1 py-2.5 active:opacity-70">
                <Text variant="sub">
                  <Text variant="sub" weight="medium" tone="text3">
                    {t.required}{' '}
                  </Text>
                  {t.consentBody}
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
                showToast(t.requested(parentName(label)));
                onClose();
              } catch (e) {
                showToast(e instanceof Error && e.message ? e.message : t.requestFailed);
              }
            }}>
            {t.send}
          </Cta>
        </>
      )}
    </Sheet>
  );
}

export function CloneSetupPage() {
  const t = useT(messages);
  const cloneSteps = useCloneSteps();
  const clones = useClones();
  const list = (clones.data ?? []).filter((c) => c.status !== 'RELEASED');
  const [pickedId, setPickedId] = useState<number | null>(null);
  const clone = list.find((c) => c.id === pickedId) ?? list[0];
  const params = useLocalSearchParams<{ ask?: string; parent?: string }>();
  const [asking, setAsking] = useState(params.ask === '1');
  const [invite, setInvite] = useState<string | null>(null);
  const name = clone ? parentName(clone.parentLabel) : t.parents;
  const active = clone?.status === 'ACTIVE';
  const showToast = useStore((s) => s.showToast);
  const release = useReleaseClone();
  const [del, setDel] = useState(false);
  const current = clone ? STEP[clone.status] : 0;
  return (
    <Screen
      header={
        <AppBar
          title={t.title}
          onBack={() => (router.canGoBack() ? router.back() : router.replace('/'))}
        />
      }>
      <View className="rounded-card bg-card px-5 pb-6 pt-4">
        <View className="items-center">
          <Illust name="bubble" size={100} glow />
        </View>
        <Text variant="title" accessibilityRole="header" className="mt-2">
          {t.heroTitle}
        </Text>
        <Text variant="sub" tone="text2" className="mt-2">
          {t.heroSub}
        </Text>
      </View>
      {clones.isPending ? (
        <View className="mt-4">
          <Skeleton variant="list" />
        </View>
      ) : list.length === 0 ? (
        <EmptyState className="mt-4" art="bubble" title={t.emptyTitle} sub={t.emptySub}>
          <Cta onPress={() => setAsking(true)}>{t.requestCta}</Cta>
        </EmptyState>
      ) : (
        <>
          <View className="-mx-4">
            <Chips
              items={list.map((c) => [
                String(c.id),
                `${parentName(c.parentLabel)} · ${c.status === 'ACTIVE' && c.enabled === false ? t.paused : t.status[c.status]}`,
              ])}
              value={String(clone?.id)}
              onChange={(v) => setPickedId(Number(v))}
            />
          </View>
          {list.some((c) => c.parentLabel === 'MOM') && (
            <Note className="mb-3">{t.legacyNote}</Note>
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
              {clone.enabled === false ? t.pausedNote(name) : t.activeNote(name)}
            </Note>
          ) : (
            <Note className="mt-3">{t.pendingNote(name)}</Note>
          )}
          <SectionTitle>{t.dataSection}</SectionTitle>
          <ListCard>
            <Pressable
              accessibilityRole="button"
              onPress={() => setDel(true)}
              className="flex-row items-center gap-3 px-5 py-4 active:bg-inset">
              <View className="flex-1">
                <Text weight="medium" tone="danger">
                  {active ? t.release : t.cancelRequest}
                </Text>
                <Text variant="sub" tone="text2">
                  {t.releaseSub}
                </Text>
              </View>
              <Icon name="chevronRight" size={20} className="text-text-off" />
            </Pressable>
          </ListCard>
          <Text variant="meta" tone="text3" className="mt-2 px-1">
            {t.parentCanRelease(name)}
          </Text>
          <Sheet visible={del} onClose={() => setDel(false)}>
            <Text variant="head">{t.releaseTitle(name)}</Text>
            <View className="mt-3 gap-1.5">
              {[...t.releaseBullets, t.releaseKeeps(name)].map((b) => (
                <Text key={b} variant="sub" tone="text2">
                  {b}
                </Text>
              ))}
            </View>
            <View className="mt-6 flex-row gap-2">
              <View className="flex-1">
                <Cta tone="fill" onPress={() => setDel(false)}>
                  {t.cancel}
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
                        showToast(t.released(name));
                      },
                      onError: (e: Error) => showToast(e.message || t.releaseFailed),
                    })
                  }>
                  {t.releaseConfirm}
                </Cta>
              </View>
            </View>
          </Sheet>
        </>
      )}
      {list.length > 0 && (
        <View className="mt-3">
          <Cta tone="fill" onPress={() => setAsking(true)}>
            {t.requestAgain}
          </Cta>
        </View>
      )}
      <RequestSheet
        visible={asking}
        initial={params.parent ? Number(params.parent) : null}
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
