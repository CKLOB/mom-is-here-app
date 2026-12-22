import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Share, View } from 'react-native';

import { useInviteActions, type RelationType } from '@/entities/connection';
import { useStore } from '@/entities/demo';
import { useT } from '@/shared/lib/i18n';
import { Cta, Note, Pill, Sheet, Text } from '@/shared/ui';

import { messages } from './messages';

type Props = {
  who: string | null;
  onClose: () => void;
};

type Choice = Exclude<RelationType, 'OTHER'>;

const fixedOf = (name: string | null): Choice | null => {
  if (name === '부모님' || name === '엄마' || name === '아빠') return 'PARENT';
  if (name === '형제자매') return 'SIBLING';
  if (name === '친구') return 'FRIEND';
  return null;
};

const NAME_KEY: Record<string, 'mom' | 'dad'> = { 엄마: 'mom', 아빠: 'dad' };

const choicesOf = (name: string | null): Choice[] =>
  fixedOf(name)
    ? []
    : name?.includes('형제') || name?.includes('친구')
      ? ['SIBLING', 'FRIEND']
      : ['PARENT', 'SIBLING', 'FRIEND'];

export function InviteSheet({ who, onClose }: Props) {
  const sharing = useRef(false);
  const t = useT(messages);
  const showToast = useStore((s) => s.showToast);
  const [shown, setShown] = useState(who);
  const [relation, setRelation] = useState<Choice | null>(fixedOf(who));
  const [wasOpen, setWasOpen] = useState(!!who);
  if (!!who !== wasOpen) {
    setWasOpen(!!who);
    if (who) {
      setShown(who);
      setRelation(fixedOf(who));
    }
  }
  const name = who ?? shown;
  const choices = choicesOf(name);
  const parent = relation === 'PARENT';
  const { create: invite } = useInviteActions();
  const open = !!who;
  useEffect(() => {
    if (!open || !relation) return;
    invite.reset();
    invite.mutate(relation);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, relation]);
  const code = invite.data?.code;
  const type = parent ? 'parent' : relation === 'SIBLING' ? 'sibling' : 'friend';
  const shareUrl = invite.data?.shareUrl;
  const link = code
    ? shareUrl
      ? `${shareUrl}?type=${type}`
      : `ummawatda://invite/${code}?type=${type}`
    : '';
  return (
    <Sheet visible={!!who} onClose={onClose}>
      <Text variant="head" weight="bold">
        {choices.length
          ? relation
            ? t.inviteWho(t.relation[relation])
            : t.pickWho
          : t.inviteWho(
              name && NAME_KEY[name]
                ? t.names[NAME_KEY[name]]
                : t.relation[fixedOf(name) ?? 'PARENT'],
            )}
      </Text>
      <Text variant="sub" tone="text2" className="mt-1">
        {choices.length && !relation ? t.pickHint : t.linkHint}
      </Text>
      {choices.length > 0 && (
        <View className="mt-4 flex-row gap-2">
          {choices.map((c) => (
            <Pill key={c} on={relation === c} onPress={() => setRelation(c)}>
              {t.relation[c]}
            </Pill>
          ))}
        </View>
      )}
      {!!relation && (
        <>
          <View className="mt-5 flex-row items-center gap-2 rounded-inset bg-inset py-1.5 pl-4 pr-1.5">
            <Text weight="medium" numberOfLines={1} className="min-w-0 flex-1">
              {link || (invite.isError ? t.codeFailed : t.codeMaking)}
            </Text>
            <Pressable
              accessibilityRole="button"
              disabled={!link}
              onPress={() => {
                Clipboard.setStringAsync(link).catch(() => {});
                showToast(t.copied);
              }}
              className="h-10 shrink-0 justify-center rounded-inset bg-card px-3.5 active:opacity-60">
              <Text variant="sub" weight="medium">
                {t.copy}
              </Text>
            </Pressable>
          </View>
          <Note className="mt-3">
            <View>
              <Text variant="meta" tone="text3">
                {t.visibleTitle}
              </Text>
              <Text variant="sub" tone="text2" className="mt-1">
                {parent ? t.visibleParent : t.visibleOther}
              </Text>
            </View>
          </Note>
          <View className="mt-5 gap-2">
            <Cta
              icon="send"
              disabled={!link}
              onPress={async () => {
                if (sharing.current) return;
                sharing.current = true;
                const result = await Share.share({
                  message: t.shareMessage(link),
                })
                  .catch(() => null)
                  .finally(() => {
                    sharing.current = false;
                  });
                if (result?.action === Share.sharedAction) onClose();
              }}>
              {t.send}
            </Cta>
            <Cta
              tone="fill"
              onPress={() => {
                onClose();
                router.push(
                  parent
                    ? '/invite/dad'
                    : {
                        pathname: '/invite/friend',
                        params: relation === 'SIBLING' ? { type: 'sibling' } : {},
                      },
                );
              }}>
              {t.preview}
            </Cta>
          </View>
        </>
      )}
    </Sheet>
  );
}
