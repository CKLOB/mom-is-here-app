import { useQueryClient } from '@tanstack/react-query';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Linking, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';

import { useConversation, useUpdateWebSearch, useWebSearch } from '@/entities/ai-chat';
import { usePermInfo, useAppStore, useTerms, type PermKey } from '@/entities/demo';
import { deleteAccount, signOut } from '@/features/auth';
import { clearAlarmVoices } from '@/features/phone-agent';
import { unregisterPushTokens } from '@/features/push-token';
import { cn } from '@/shared/lib/cn';
import { useLangStore, useT, type LangPreference } from '@/shared/lib/i18n';
import { openWebDoc } from '@/shared/lib/open-web-doc';
import {
  AppBar,
  BrandMark,
  Chips,
  Cta,
  Field,
  Icon,
  LinkRow,
  ListCard,
  Screen,
  SectionTitle,
  Sheet,
  Text,
  Toggle,
  useSocialLabel,
} from '@/shared/ui';

import { messages } from './messages';

type SheetKind = 'logout' | 'leave' | 'terms';

const THEME_KEYS = ['system', 'light', 'dark'] as const;
const FONT_KEYS = ['md', 'lg', 'xl'] as const;
const DEMO_KEYS = ['normal', 'empty', 'loading', 'error'] as const;
const CONSENT_KEYS = ['family', 'calendar', 'voice', 'clone'] as const;
const ACCOUNT_KEYS = ['terms', 'logout', 'leave'] as const;
const LANG_NAMES = [
  ['ko', '한국어'],
  ['en', 'English'],
  ['ja', '日本語'],
] as const;

const pairs = <K extends string>(keys: readonly K[], labels: Record<K, string>) =>
  keys.map((k) => [k, labels[k]] as const);

const goBack = () => (router.canGoBack() ? router.back() : router.replace('/my'));

export function SettingsPage() {
  const s = useAppStore();
  const t = useT(messages);
  const permInfo = usePermInfo();
  const terms = useTerms();
  const socialLabel = useSocialLabel();
  const langPreference = useLangStore((l) => l.preference);
  const setLangPreference = useLangStore((l) => l.setPreference);
  const langItems: (readonly [LangPreference, string])[] = [
    ['system', t.langSystem],
    ...LANG_NAMES,
  ];
  const queryClient = useQueryClient();
  const webSearch = useWebSearch().data;
  const updateWebSearch = useUpdateWebSearch();
  const [sheet, setSheet] = useState<SheetKind | null>(null);
  const { height } = useWindowDimensions();
  const [leaveText, setLeaveText] = useState('');
  const close = () => {
    setSheet(null);
    setLeaveText('');
  };
  const go = (to: Href) => router.push(to);
  const toggleConsent = (k: (typeof CONSENT_KEYS)[number]) => {
    s.toggleConsent(k);
    if (k === 'calendar' && s.consents.calendar && s.calendarLinked) {
      s.set({ calendarLinked: false });
      s.showToast(t.calendarOff);
    }
  };

  return (
    <Screen header={<AppBar title={t.title} onBack={goBack} />} contentClassName="pt-1">
      <SectionTitle>{t.consentSection}</SectionTitle>
      <ListCard>
        {CONSENT_KEYS.map((k, i) => (
          <View
            key={k}
            className={cn(
              'flex-row items-center gap-3 px-5 py-4',
              i > 0 && 'border-t border-divider', // ds-ok: 리스트 행 구분선
            )}>
            <View className="flex-1">
              <Text weight="medium">{t.consents[k][0]}</Text>
              <Text variant="sub" tone="text3">
                {t.consents[k][1]}
              </Text>
            </View>
            <Toggle label={t.consents[k][0]} on={s.consents[k]} onChange={() => toggleConsent(k)} />
          </View>
        ))}
        {webSearch?.available && (
          // ds-ok: 리스트 행 구분선
          <View className="flex-row items-center gap-3 border-t border-divider px-5 py-4">
            <View className="flex-1">
              <Text weight="medium">{t.webSearch}</Text>
              <Text variant="sub" tone="text3">
                {t.webSearchSub}
              </Text>
            </View>
            <Toggle
              label={t.webSearch}
              on={webSearch.enabled}
              onChange={() =>
                updateWebSearch.mutate(!webSearch.enabled, {
                  onError: () => s.showToast(t.webSearchFailed),
                })
              }
            />
          </View>
        )}
        <LinkRow title={t.voiceData} sub={t.voiceDataSub} onPress={() => go('/my/voice')} divider />
        <LinkRow title={t.cloneVoice} onPress={() => go('/family/clone')} divider />
        <LinkRow
          title={t.phoneAgent}
          sub={t.phoneAgentSub}
          onPress={() => go('/my/phone-agent')}
          divider
        />
      </ListCard>

      <SectionTitle>{t.permSection}</SectionTitle>
      <ListCard>
        {(Object.keys(permInfo) as PermKey[]).map((k, i) => (
          <Pressable
            key={k}
            accessibilityRole="button"
            onPress={() =>
              k === 'push'
                ? go('/my/nag')
                : Linking.openSettings().catch(() => s.showToast(t.openSettingsFailed))
            }
            className={cn(
              'flex-row items-center gap-3 px-5 py-4 active:opacity-70',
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
                ? t.permGranted
                : s.perms[k] === 'denied'
                  ? t.permDenied
                  : t.permAsk}
            </Text>
            <Icon name="chevronRight" size={20} className="text-text-off" />
          </Pressable>
        ))}
      </ListCard>
      <Text variant="meta" tone="text3" className="mt-2 px-1">
        {t.permNote}
      </Text>

      <SectionTitle>{t.screenSection}</SectionTitle>
      <View className="rounded-card bg-card pb-1">
        <View className="flex-row items-center gap-1.5 px-5 pt-4">
          <Icon name={s.theme === 'dark' ? 'moon' : 'sun'} size={18} className="text-text-3" />
          <Text weight="medium">{t.theme}</Text>
        </View>
        <Chips
          wrap
          items={pairs(THEME_KEYS, t.themes)}
          value={s.theme}
          onChange={(v) => s.set({ theme: v })}
        />
        {/* ds-ok: 카드 안 구역 구분선 */}
        <View className="border-t border-divider">
          <Text weight="medium" className="px-5 pt-4">
            {t.fontSize}
          </Text>
          <Chips
            wrap
            items={pairs(FONT_KEYS, t.fontScales)}
            value={s.fontScale}
            onChange={(v) => s.set({ fontScale: v })}
          />
          <Text variant="sub" tone="text2" className="-mt-2 px-5 pb-4">
            {t.fontPreview}
          </Text>
        </View>
        {/* ds-ok: 카드 안 구역 구분선 */}
        <View className="border-t border-divider">
          <Text weight="medium" className="px-5 pt-4">
            {t.language}
          </Text>
          <Chips wrap items={langItems} value={langPreference} onChange={setLangPreference} />
        </View>
      </View>

      <SectionTitle>{t.helpSection}</SectionTitle>
      <ListCard>
        <LinkRow
          title={t.replayTutorial}
          onPress={() => {
            s.set({ tutorialPending: true });
            router.navigate('/');
          }}
        />
        <LinkRow title={t.support} onPress={() => openWebDoc('support')} divider />
        <LinkRow title={t.privacy} onPress={() => openWebDoc('privacy')} divider />
        <LinkRow title={t.termsOfUse} onPress={() => openWebDoc('terms')} divider />
      </ListCard>

      <SectionTitle>{t.accountSection}</SectionTitle>
      <ListCard>
        <Pressable
          accessibilityRole="button"
          onPress={() => router.push('/my/account')}
          className="flex-row items-center gap-3 px-5 py-4 active:bg-inset">
          <Text weight="medium" className="flex-1">
            {t.loginAccount}
          </Text>
          <BrandMark provider={s.loginProvider ?? 'kakao'} size={16} className="text-text-3" />
          <Text variant="sub" tone="text3">
            {t.loggedInWith(socialLabel[s.loginProvider ?? 'kakao'])}
          </Text>
          <Icon name="chevronRight" size={20} className="text-text-off" />
        </Pressable>
        {ACCOUNT_KEYS.map((k) => (
          <LinkRow
            key={k}
            title={t.account[k]}
            onPress={() => setSheet(k)}
            divider
            danger={k === 'leave'}
          />
        ))}
      </ListCard>

      {__DEV__ && (
        <>
          <SectionTitle>{t.demoSection}</SectionTitle>
          <View className="rounded-card bg-card pb-2">
            <Text variant="sub" tone="text2" className="px-5 pt-4">
              {t.demoHint}
            </Text>
            <Chips
              wrap
              items={pairs(DEMO_KEYS, t.demoStates)}
              value={s.demoState}
              onChange={(v) => {
                s.setDemoState(v);
                s.showToast(v === 'normal' ? t.demoBack : t.demoApplied);
              }}
            />
          </View>
          <ListCard className="mt-3">
            <LinkRow title={t.demoInvitedParent} sub={t.dad} onPress={() => go('/invite/dad')} />
            <LinkRow title={t.demoParentHome} sub={t.dad} onPress={() => go('/parent')} divider />
            <LinkRow
              title={t.demoInvitedFriend}
              sub={t.friend}
              onPress={() => go('/invite/friend')}
              divider
            />
          </ListCard>

          <View className="mt-6 flex-row justify-center gap-6">
            <Pressable accessibilityRole="button" onPress={() => go('/design-system')}>
              <Text variant="sub" tone="text3">
                {t.designSystem}
              </Text>
            </Pressable>
            <Pressable accessibilityRole="button" onPress={() => s.reset()}>
              <Text variant="sub" tone="text3">
                {t.demoReset}
              </Text>
            </Pressable>
          </View>
        </>
      )}

      <Sheet visible={sheet === 'logout'} onClose={close}>
        <Text variant="head">{t.logoutTitle}</Text>
        <Text variant="sub" tone="text2" className="mt-1.5">
          {t.logoutBody}
        </Text>
        <View className="mt-6 flex-row gap-2">
          <Cta tone="fill" onPress={close} className="flex-1">
            {t.cancel}
          </Cta>
          <Cta
            className="flex-1"
            onPress={async () => {
              close();
              // 서버가 토큰을 지우려면 로그인 상태여야 해서 로그아웃보다 먼저 한다
              await unregisterPushTokens();
              await clearAlarmVoices();
              await signOut(s.loginProvider);
              queryClient.clear();
              useConversation.getState().clear();
              s.clearAccount();
            }}>
            {t.logout}
          </Cta>
        </View>
      </Sheet>

      <Sheet visible={sheet === 'leave'} onClose={close}>
        <Text variant="head">{t.leaveTitle}</Text>
        <View className="mt-3 gap-1.5">
          {t.leaveBullets.map((b) => (
            <Text key={b} variant="sub" tone="text2">
              {b}
            </Text>
          ))}
        </View>
        <Field
          className="mt-4"
          label={t.leaveLabel(t.leaveWord)}
          value={leaveText}
          onChangeText={setLeaveText}
          placeholder={t.leaveWord}
          autoCorrect={false}
          autoCapitalize="none"
        />
        <View className="mt-6 flex-row gap-2">
          <Cta tone="fill" onPress={close} className="flex-1">
            {t.keepUsing}
          </Cta>
          <Cta
            tone="danger"
            className="flex-1"
            disabled={leaveText.trim() !== t.leaveWord}
            onPress={async () => {
              try {
                await deleteAccount(s.loginProvider);
              } catch {
                s.showToast(t.leaveFailed);
                return;
              }
              await clearAlarmVoices();
              close();
              queryClient.clear();
              useConversation.getState().clear();
              s.clearAccount();
              s.showToast(t.leaveDone);
            }}>
            {t.leave}
          </Cta>
        </View>
      </Sheet>

      <Sheet visible={sheet === 'terms'} onClose={close} dragArea="handle">
        <Text variant="head">{t.termsTitle}</Text>
        <ScrollView
          className="mt-4 grow-0"
          style={{ maxHeight: height * 0.5 }}
          contentContainerClassName="gap-4"
          showsVerticalScrollIndicator={false}>
          {terms.map((term) => (
            <View key={term.id}>
              <Text weight="medium">
                {term.label}{' '}
                <Text variant="meta" weight="medium" tone="text3">
                  {term.required ? t.required : t.optional}
                </Text>
              </Text>
              <Text variant="sub" tone="text2" className="mt-1">
                {term.body}
              </Text>
              {!!term.doc && (
                <Pressable
                  accessibilityRole="link"
                  onPress={() => openWebDoc(term.doc!)}
                  hitSlop={8}
                  className="mt-1.5 self-start active:opacity-60">
                  <Text variant="sub" weight="medium" tone="accent">
                    {t.readFull}
                  </Text>
                </Pressable>
              )}
            </View>
          ))}
        </ScrollView>
        <Cta tone="fill" className="mt-6" onPress={close}>
          {t.close}
        </Cta>
      </Sheet>
    </Screen>
  );
}
