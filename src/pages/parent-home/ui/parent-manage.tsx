import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Alert, Pressable, View } from 'react-native';

import { useConnectionActions, useConnections } from '@/entities/connection';
import { useStore } from '@/entities/demo';
import { useDeleteVoice, useMyVoice } from '@/entities/voice-clone';
import { Cta, Icon, ListCard, SectionTitle, Sheet, Text, Toggle } from '@/shared/ui';

function Bullets({ items }: { items: string[] }) {
  return (
    <View className="mt-3 gap-1.5">
      {items.map((t) => (
        <Text key={t} variant="sub" tone="text2">
          · {t}
        </Text>
      ))}
    </View>
  );
}

function ManageRow({ title, sub, right }: { title: string; sub: string; right: ReactNode }) {
  return (
    // ds-ok: 리스트 행 구분선
    <View className="flex-row items-center gap-3 border-t border-divider px-5 py-4">
      <View className="flex-1">
        <Text weight="medium">{title}</Text>
        <Text variant="sub" tone="text3">
          {sub}
        </Text>
      </View>
      {right}
    </View>
  );
}

/** 부모 본인의 데이터 · 동의 관리 */
export function ParentManage({ me }: { me: string }) {
  const showToast = useStore((s) => s.showToast);
  const voice = useMyVoice().data;
  const deleteVoice = useDeleteVoice();
  const hasVoice = !!voice?.registered;
  const [useAi, setUseAi] = useState(true);
  const [withdraw, setWithdraw] = useState(false);
  const [leave, setLeave] = useState(false);
  const connections = useConnections().data ?? [];
  const { remove } = useConnectionActions();

  return (
    <>
      <SectionTitle>내 정보 · 동의</SectionTitle>
      <ListCard>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/parent/review')}
          className="flex-row items-center gap-3 px-5 py-4 active:bg-inset">
          <View className="flex-1">
            <Text weight="medium">AI가 정리한 내 프로필</Text>
            <Text variant="sub" tone="text3">
              고치거나 지운 뒤 승인한 것만 쓰여요
            </Text>
          </View>
          <Icon name="chevronRight" size={20} className="text-text-off" />
        </Pressable>
        <ManageRow
          title="엄빠 AI 답변에 쓰기"
          sub="끄면 바로 멈추고, 내 답장만 남아요"
          right={
            <Toggle
              label="엄빠 AI 답변에 쓰기"
              on={useAi}
              onChange={() => {
                setUseAi(!useAi);
                showToast(useAi ? '이제 AI 답변에 쓰지 않아요' : 'AI 답변에 다시 써요');
              }}
            />
          }
        />
        <ManageRow
          title="내 목소리로 읽어주기"
          sub={
            hasVoice
              ? `사용 중 · 자녀의 생활 안내에만 · 합성 음성 표시`
              : '선택 · 녹음 2분과 본인 확인이 필요해요'
          }
          right={
            <Toggle
              label="내 목소리로 읽어주기"
              on={hasVoice}
              onChange={() => (hasVoice ? setWithdraw(true) : router.push('/parent/voice'))}
            />
          }
        />
        <Pressable
          accessibilityRole="button"
          onPress={() => setLeave(true)}
          // ds-ok: 리스트 행 구분선
          className="border-t border-divider px-5 py-4 active:bg-inset">
          <Text weight="medium" tone="text3">
            자녀와 연결 끊기
          </Text>
        </Pressable>
      </ListCard>

      <Sheet visible={withdraw} onClose={() => setWithdraw(false)}>
        <Text variant="head">목소리 사용 동의를 철회할까요?</Text>
        <Bullets
          items={[
            '녹음 파일과 만들어진 목소리를 바로 지워요',
            `자녀의 엄빠 AI는 기본 합성 음성으로 돌아가요`,
            `자녀에게 철회했다고 알려요. 다시 하려면 녹음부터 새로 해요`,
          ]}
        />
        <View className="mt-6 flex-row gap-2">
          <View className="flex-1">
            <Cta tone="fill" onPress={() => setWithdraw(false)}>
              취소
            </Cta>
          </View>
          <View className="flex-1">
            <Cta
              tone="danger"
              onPress={() => {
                setWithdraw(false);
                // 지우면 되돌릴 수 없어서 한 번 더 확인한다
                Alert.alert(
                  '정말 지울까요?',
                  '녹음 파일과 만들어진 목소리가 바로 지워지고 되돌릴 수 없어요. 다시 하려면 녹음부터 새로 해야 해요.',
                  [
                    { text: '취소', style: 'cancel' },
                    {
                      text: '지우기',
                      style: 'destructive',
                      onPress: () =>
                        deleteVoice.mutate(undefined, {
                          onSuccess: () => showToast('목소리 데이터를 지웠어요'),
                          onError: () => showToast('지우지 못했어요. 다시 시도해 주세요'),
                        }),
                    },
                  ],
                );
              }}>
              철회하고 지우기
            </Cta>
          </View>
        </View>
      </Sheet>

      <Sheet visible={leave} onClose={() => setLeave(false)}>
        <Text variant="head">자녀와 연결을 끊을까요?</Text>
        <Bullets
          items={[
            '자녀에게 보내던 소식과 가족 레시피 공유가 멈춰요',
            '목소리 데이터는 연결을 끊어도 남아요. 지우려면 "목소리 사용 동의"를 철회하세요',
            '언제든 새 초대를 받아 다시 연결할 수 있어요',
          ]}
        />
        <View className="mt-6 flex-row gap-2">
          <View className="flex-1">
            <Cta tone="fill" onPress={() => setLeave(false)}>
              취소
            </Cta>
          </View>
          <View className="flex-1">
            <Cta
              tone="danger"
              disabled={remove.isPending}
              onPress={() => {
                setLeave(false);
                const run = async () => {
                  try {
                    // 부모는 연결된 자녀 전부와 끊는다
                    await Promise.all(connections.map((c) => remove.mutateAsync(c.id)));
                    showToast('연결을 끊었어요');
                    router.replace('/my');
                  } catch {
                    showToast('연결을 끊지 못했어요. 다시 시도해 주세요');
                  }
                };
                if (connections.length === 0) return showToast('끊을 연결이 없어요');
                // 끊으면 되돌릴 수 없어서 한 번 더 확인한다
                Alert.alert(
                  '정말 연결을 끊을까요?',
                  '끊은 뒤에는 되돌릴 수 없어요. 다시 이어가려면 새 초대를 받아야 해요.',
                  [
                    { text: '취소', style: 'cancel' },
                    { text: '연결 끊기', style: 'destructive', onPress: run },
                  ],
                );
              }}>
              연결 끊기
            </Cta>
          </View>
        </View>
      </Sheet>
    </>
  );
}
