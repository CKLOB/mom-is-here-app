import { router } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, View } from 'react-native';

import { useStore } from '@/entities/demo';
import { useDeleteVoice, useMyVoice } from '@/entities/voice-clone';
import { cn } from '@/shared/lib/cn';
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
  const [keep, setKeep] = useState(true);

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
            {me} 연결 끊기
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
                deleteVoice.mutate(undefined, {
                  onSuccess: () => showToast('목소리 데이터를 지웠어요'),
                  onError: () => showToast('지우지 못했어요. 다시 시도해 주세요'),
                });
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
            'AI 인터뷰 내용과 목소리 데이터는 바로 지워요',
            `자녀의 엄빠 AI는 ${me} 말투를 더 쓰지 않아요`,
            '언제든 새 초대를 받아 다시 연결할 수 있어요',
          ]}
        />
        <Pressable
          accessibilityRole="checkbox"
          accessibilityState={{ checked: keep }}
          onPress={() => setKeep(!keep)}
          className="mt-4 flex-row items-center gap-3 rounded-inset bg-inset px-4 py-3 active:opacity-70">
          <View
            className={cn(
              'size-6 shrink-0 items-center justify-center rounded-chip',
              // ds-ok: 체크 원 꺼짐 상태 외곽선 (Check와 같은 모양)
              keep ? 'bg-accent' : 'border-2 border-control',
            )}>
            {keep && <Icon name="checkThick" size={14} className="text-on-accent" />}
          </View>
          <Text variant="sub" className="flex-1">
            이미 보낸 답장은 자녀에게 남겨두기
          </Text>
        </Pressable>
        <View className="mt-6 flex-row gap-2">
          <View className="flex-1">
            <Cta tone="fill" onPress={() => setLeave(false)}>
              취소
            </Cta>
          </View>
          <View className="flex-1">
            <Cta
              tone="danger"
              onPress={() => {
                setLeave(false);
                showToast(
                  keep ? '연결을 끊었어요. 답장은 남겨뒀어요' : '연결을 끊고 모두 지웠어요',
                );
                router.push('/my');
              }}>
              연결 끊기
            </Cta>
          </View>
        </View>
      </Sheet>
    </>
  );
}
