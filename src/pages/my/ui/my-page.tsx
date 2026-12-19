import { useQueryClient } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, useWindowDimensions, View } from 'react-native';

import { permInfo, styles, terms, useStore, type PermKey } from '@/entities/demo';
import { useMyProfile } from '@/entities/member';
import { dailyLimit, useNotificationSetting } from '@/entities/notification';
import { deleteAccount, signOut } from '@/features/auth';
import { usePermission } from '@/features/permission';
import { cn } from '@/shared/lib/cn';
import { openWebDoc } from '@/shared/lib/open-web-doc';
import {
  Avatar,
  BrandMark,
  Chips,
  Cta,
  Icon,
  ListCard,
  Screen,
  SectionTitle,
  SOCIAL_LABEL,
  Sheet,
  Text,
  Toggle,
} from '@/shared/ui';

import { NameSheet } from './name-sheet';
import { RegionSheet } from './region-sheet';

type SheetKind = 'logout' | 'leave' | 'terms' | 'region' | 'name';

const THEMES = [
  ['system', '기기 설정'],
  ['light', '밝게'],
  ['dark', '어둡게'],
] as const;
const FONT_SCALES = [
  ['md', '보통'],
  ['lg', '크게'],
  ['xl', '아주 크게'],
] as const;
const DEMO_STATES = [
  ['normal', '평소'],
  ['empty', '처음 사용'],
  ['loading', '불러오는 중'],
  ['error', '오류'],
] as const;
const CONSENTS = [
  ['family', '가족 연결', '고른 것만 공유'],
  ['calendar', '외부 일정 연동', '일정 제목 · 시간만 읽어요'],
  ['voice', '음성 대화', '변환 후 음성은 바로 지워요'],
  ['clone', '부모 AI 클론', '부모님 말투·노하우를 AI 답변에 써요'],
  ['share', '노하우 공개 게시', '내 팁을 다른 사람에게 공개'],
] as const;
const ACCOUNT = [
  ['terms', '약관 · 개인정보처리방침'],
  ['logout', '로그아웃'],
  ['leave', '회원 탈퇴'],
] as const;

type LinkRowProps = {
  title: string;
  sub?: string;
  onPress: () => void;
  divider?: boolean;
  dim?: boolean;
};

function LinkRow({ title, sub, onPress, divider, dim }: LinkRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={cn(
        'flex-row items-center gap-3 px-5 py-4 active:bg-inset',
        divider && 'border-t border-divider', // ds-ok: 리스트 행 구분선
      )}>
      <Text weight="medium" tone={dim ? 'text3' : 'text1'} className="flex-1">
        {title}
      </Text>
      {!!sub && (
        <Text variant="sub" tone="text3">
          {sub}
        </Text>
      )}
      <Icon name="chevronRight" size={20} className="text-text-off" />
    </Pressable>
  );
}

export function MyPage() {
  const s = useStore();
  const notif = useNotificationSetting().data;
  const nagSub = !notif
    ? '잔소리 강도 · 조용한 시간'
    : notif.enabled
      ? `하루 최대 ${dailyLimit(notif.intensity)}회`
      : '꺼져 있어요';
  const queryClient = useQueryClient();
  const [sheet, setSheet] = useState<SheetKind | null>(null);
  const [regionKey, setRegionKey] = useState(0);
  const [nameKey, setNameKey] = useState(0);
  const profile = useMyProfile().data;
  const myName = profile?.displayName ?? '내 계정';
  const calendar = usePermission('calendar');
  const { height } = useWindowDimensions();
  const close = () => setSheet(null);
  const go = (to: Href) => router.push(to);

  return (
    <Screen
      header={
        <View className="h-14 justify-center px-5">
          <Text variant="title" accessibilityRole="header">
            마이
          </Text>
        </View>
      }>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="가족에게 보이는 이름 바꾸기"
        disabled={!profile}
        onPress={() => {
          setNameKey((k) => k + 1);
          setSheet('name');
        }}
        className="flex-row items-center gap-4 rounded-card bg-card p-5 active:opacity-80">
        <Avatar name={myName} size={52} />
        <View className="min-w-0 flex-1">
          <Text variant="head" numberOfLines={1}>
            {myName}
          </Text>
          <Text variant="sub" tone="text3">
            {s.region}
          </Text>
        </View>
        {!!profile && <Icon name="chevronRight" size={20} className="text-text-off" />}
      </Pressable>

      <SectionTitle>엄빠 AI 말투</SectionTitle>
      <View className="rounded-card bg-card pb-5">
        <Chips
          items={styles.map((x) => [x.id, x.name] as const)}
          value={s.style}
          onChange={s.setStyle}
        />
        <View className="mx-5 flex-row items-start gap-3 rounded-inset bg-inset p-4">
          <Avatar name="엄빠" ai size={28} />
          <Text className="flex-1">{styles.find((x) => x.id === s.style)?.sample}</Text>
        </View>
      </View>

      <SectionTitle>생활 케어</SectionTitle>
      <ListCard>
        <LinkRow title="잔소리 · 알림" sub={nagSub} onPress={() => go('/my/nag')} />
        <LinkRow
          title="짐작한 생활 패턴"
          sub="확인 2개"
          onPress={() => go('/my/patterns')}
          divider
        />
        {/* ds-ok: 리스트 행 구분선 */}
        <View className="flex-row items-center gap-3 border-t border-divider px-5 py-4">
          <Text weight="medium" className="flex-1">
            캘린더 연동
          </Text>
          <Toggle
            label="캘린더 연동"
            on={s.calendarLinked}
            onChange={() => {
              if (s.calendarLinked) {
                s.set({ calendarLinked: false });
                s.showToast('연동을 껐어요. 앱에 넣어둔 일정도 함께 지워졌어요');
              } else {
                calendar.request(
                  () => s.set({ calendarLinked: true }),
                  () => go('/event/new'),
                );
              }
            }}
          />
        </View>
        <LinkRow
          title="날씨 지역"
          sub={s.region}
          onPress={() => {
            setRegionKey((k) => k + 1);
            setSheet('region');
          }}
          divider
        />
      </ListCard>

      <SectionTitle>동의 관리</SectionTitle>
      <ListCard>
        {CONSENTS.map(([k, t, d], i) => (
          <View
            key={k}
            className={cn(
              'flex-row items-center gap-3 px-5 py-4',
              i > 0 && 'border-t border-divider', // ds-ok: 리스트 행 구분선
            )}>
            <View className="flex-1">
              <Text weight="medium">{t}</Text>
              <Text variant="sub" tone="text3">
                {d}
              </Text>
            </View>
            <Toggle label={t} on={s.consents[k]} onChange={() => s.toggleConsent(k)} />
          </View>
        ))}
        <LinkRow
          title="음성 데이터"
          sub="음성 대화 · 부모님 목소리"
          onPress={() => go('/my/voice')}
          divider
        />
        <LinkRow title="부모 AI 클론 · 음성" onPress={() => go('/family/clone')} divider />
      </ListCard>

      <SectionTitle>휴대폰 권한</SectionTitle>
      <ListCard>
        {(Object.keys(permInfo) as PermKey[]).map((k, i) => (
          <View
            key={k}
            className={cn(
              'flex-row items-center gap-3 px-5 py-4',
              i > 0 && 'border-t border-divider', // ds-ok: 리스트 행 구분선
            )}>
            <View className="flex-1">
              <Text weight="medium">{permInfo[k].title}</Text>
              <Text variant="sub" tone="text3">
                {permInfo[k].why}
              </Text>
            </View>
            <Text
              variant="sub"
              weight="medium"
              tone={s.perms[k] === 'granted' ? 'text2' : 'textOff'}
              className="shrink-0">
              {s.perms[k] === 'granted'
                ? '허용'
                : s.perms[k] === 'denied'
                  ? '꺼짐'
                  : '아직 안 물어봄'}
            </Text>
          </View>
        ))}
      </ListCard>
      <Text variant="meta" tone="text3" className="mt-2 px-1">
        기능을 처음 쓸 때 하나씩 물어봐요. 휴대폰 설정에서 언제든 바꿀 수 있어요.
      </Text>

      <SectionTitle>화면</SectionTitle>
      <View className="rounded-card bg-card pb-1">
        <View className="flex-row items-center gap-1.5 px-5 pt-4">
          <Icon name={s.theme === 'dark' ? 'moon' : 'sun'} size={18} className="text-text-3" />
          <Text weight="medium">테마</Text>
        </View>
        <Chips items={THEMES} value={s.theme} onChange={(v) => s.set({ theme: v })} />
        {/* ds-ok: 카드 안 구역 구분선 */}
        <View className="border-t border-divider">
          <Text weight="medium" className="px-5 pt-4">
            글자 크기
          </Text>
          <Chips
            items={FONT_SCALES}
            value={s.fontScale}
            onChange={(v) => s.set({ fontScale: v })}
          />
          <Text variant="sub" tone="text2" className="-mt-2 px-5 pb-4">
            미리보기 · 오늘 15시부터 비가 와요
          </Text>
        </View>
      </View>

      <SectionTitle>계정</SectionTitle>
      <ListCard>
        <View className="flex-row items-center gap-3 px-5 py-4">
          <Text weight="medium" className="flex-1">
            로그인 계정
          </Text>
          <View className="flex-row items-center gap-1.5">
            <BrandMark provider={s.loginProvider ?? 'kakao'} size={16} className="text-text-3" />
            <Text variant="sub" tone="text3">
              {`${SOCIAL_LABEL[s.loginProvider ?? 'kakao']}로 로그인`}
            </Text>
          </View>
        </View>
        {ACCOUNT.map(([k, t]) => (
          <LinkRow key={k} title={t} onPress={() => setSheet(k)} divider dim={k === 'leave'} />
        ))}
      </ListCard>

      <SectionTitle>데모 · 화면 미리보기</SectionTitle>
      <View className="rounded-card bg-card pb-2">
        <Text variant="sub" tone="text2" className="px-5 pt-4">
          탭 화면을 다른 상태로 바꿔 봐요
        </Text>
        <Chips
          items={DEMO_STATES}
          value={s.demoState}
          onChange={(v) => {
            s.setDemoState(v);
            s.showToast(
              v === 'normal'
                ? '평소 화면으로 돌아왔어요'
                : '생활 · 엄빠 · 노하우 · 가족 · 장보기 · 알림에 적용돼요',
            );
          }}
        />
      </View>
      <ListCard className="mt-3">
        <LinkRow title="초대받은 부모님 화면" sub="아빠" onPress={() => go('/invite/dad')} />
        <LinkRow title="부모님 홈 · 답장하기" sub="아빠" onPress={() => go('/parent')} divider />
        <LinkRow
          title="초대받은 친구 화면"
          sub="친구"
          onPress={() => go('/invite/friend')}
          divider
        />
      </ListCard>

      <View className="mt-6 flex-row justify-center gap-6">
        <Pressable accessibilityRole="button" onPress={() => go('/design-system')}>
          <Text variant="sub" tone="text3">
            디자인 시스템
          </Text>
        </Pressable>
        {/* 온보딩 여부가 바뀌면 루트 Stack.Protected가 온보딩으로 보낸다 */}
        <Pressable accessibilityRole="button" onPress={() => s.reset()}>
          <Text variant="sub" tone="text3">
            데모 처음부터
          </Text>
        </Pressable>
      </View>

      {calendar.sheet}
      <NameSheet key={nameKey} visible={sheet === 'name'} name={myName} onClose={close} />
      <RegionSheet key={regionKey} visible={sheet === 'region'} onClose={close} />

      <Sheet visible={sheet === 'logout'} onClose={close}>
        <Text variant="head">로그아웃할까요?</Text>
        <Text variant="sub" tone="text2" className="mt-1.5">
          기록과 가족 연결은 그대로 있어요. 같은 계정으로 다시 로그인하면 이어서 쓸 수 있어요.
        </Text>
        <View className="mt-6 flex-row gap-2">
          <Cta tone="fill" onPress={close} className="flex-1">
            취소
          </Cta>
          <Cta
            className="flex-1"
            onPress={async () => {
              close();
              await signOut(s.loginProvider);
              queryClient.clear(); // 다음 계정에 이 계정의 서버 값이 보이지 않게
              s.set({ onboarded: false });
            }}>
            로그아웃
          </Cta>
        </View>
      </Sheet>

      <Sheet visible={sheet === 'leave'} onClose={close}>
        <Text variant="head">정말 탈퇴할까요?</Text>
        <View className="mt-3 gap-1.5">
          <Text variant="sub" tone="text2">
            · 할 일 기록, 생활 패턴, 대화가 30일 안에 모두 지워져요
          </Text>
          <Text variant="sub" tone="text2">
            · 가족 연결이 끊기고, 부모 AI 클론 데이터도 함께 지워져요
          </Text>
          <Text variant="sub" tone="text2">
            · 가족 노하우는 작성한 부모님 계정에 남아요
          </Text>
        </View>
        <View className="mt-6 flex-row gap-2">
          <Cta tone="fill" onPress={close} className="flex-1">
            더 써볼래요
          </Cta>
          <Cta
            tone="danger"
            className="flex-1"
            onPress={async () => {
              try {
                await deleteAccount(s.loginProvider);
              } catch {
                s.showToast('탈퇴하지 못했어요. 잠시 후 다시 시도해 주세요');
                return;
              }
              close();
              queryClient.clear();
              s.reset();
              s.showToast('탈퇴했어요. 그동안 고마웠어요');
            }}>
            탈퇴하기
          </Cta>
        </View>
      </Sheet>

      <Sheet visible={sheet === 'terms'} onClose={close} dragArea="handle">
        <Text variant="head">약관 · 개인정보처리방침</Text>
        <ScrollView
          className="mt-4 grow-0"
          style={{ maxHeight: height * 0.5 }}
          contentContainerClassName="gap-4"
          showsVerticalScrollIndicator={false}>
          {terms.map((t) => (
            <View key={t.id}>
              <Text weight="medium">
                {t.label}{' '}
                <Text variant="meta" weight="medium" tone="text3">
                  {t.required ? '필수' : '선택'}
                </Text>
              </Text>
              <Text variant="sub" tone="text2" className="mt-1">
                {t.body}
              </Text>
              {'doc' in t && (
                <Pressable
                  accessibilityRole="link"
                  onPress={() => openWebDoc(t.doc)}
                  hitSlop={8}
                  className="mt-1.5 self-start active:opacity-60">
                  <Text variant="sub" weight="medium" tone="accent">
                    전문 보기
                  </Text>
                </Pressable>
              )}
            </View>
          ))}
        </ScrollView>
        <Cta tone="fill" className="mt-6" onPress={close}>
          닫기
        </Cta>
      </Sheet>
    </Screen>
  );
}
