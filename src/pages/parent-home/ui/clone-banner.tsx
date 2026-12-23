import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { useConsentClone, useInterview } from '@/entities/clone';
import { useUpdateConsent } from '@/entities/consent';
import { useStore } from '@/entities/demo';
import { useParentClone } from '@/features/parent-clone';
import { useT } from '@/shared/lib/i18n';
import { Banner, Cta, Note, Sheet, Text } from '@/shared/ui';

import { messages } from './messages';

export function CloneBanner() {
  const t = useT(messages).banner;
  const { clone } = useParentClone();
  const showToast = useStore((s) => s.showToast);
  const interviewing =
    clone?.status === 'CONSENTED' || clone?.status === 'INTERVIEWING' || clone?.status === 'ACTIVE';
  const interview = useInterview(interviewing ? clone?.id : undefined);
  const [asking, setAsking] = useState(false);
  const setConsent = useUpdateConsent();
  const accept = useConsentClone(clone?.id ?? 0);
  const busy = setConsent.isPending || accept.isPending;

  if (!clone) return null;

  const agree = async () => {
    try {
      await setConsent.mutateAsync({ type: 'CLONE', agreed: true });
      await accept.mutateAsync();
      useStore.getState().set({ consents: { ...useStore.getState().consents, clone: true } });
      setAsking(false);
      showToast(t.agreed);
      router.push('/parent/interview');
    } catch (e) {
      showToast(e instanceof Error && e.message ? e.message : t.agreeFailed);
    }
  };

  if (clone.status === 'INVITED')
    return (
      <>
        <Banner
          icon="sparkleFill"
          title={t.invitedTitle}
          sub={t.invitedSub}
          onPress={() => setAsking(true)}
        />
        <Sheet visible={asking} onClose={() => setAsking(false)}>
          <Text variant="head">{t.askTitle}</Text>
          <View className="mt-3 gap-1.5">
            {t.askBullets.map((b) => (
              <Text key={b} variant="sub" tone="text2">
                {b}
              </Text>
            ))}
          </View>
          <Note className="mt-4">{t.askNote}</Note>
          <View className="mt-6 flex-row gap-2">
            <View className="flex-1">
              <Cta tone="fill" onPress={() => setAsking(false)}>
                {t.later}
              </Cta>
            </View>
            <View className="flex-1">
              <Cta disabled={busy} onPress={agree}>
                {t.agree}
              </Cta>
            </View>
          </View>
        </Sheet>
      </>
    );

  if (clone.status === 'REVIEWING')
    return (
      <Banner
        icon="sparkleFill"
        title={t.reviewingTitle}
        sub={t.reviewingSub}
        onPress={() => router.push('/parent/review')}
      />
    );

  const questions = interview.data?.questions ?? [];

  if (clone.status === 'ACTIVE') {
    const unanswered = questions.filter((q) => !q.answer).length;
    const pending = questions.some((q) => q.pending);
    return (
      <Banner
        icon="sparkleFill"
        title={t.activeTitle}
        sub={pending ? t.activePending : unanswered ? t.activeMore(unanswered) : t.activeSub}
        onPress={() => router.push(pending || unanswered ? '/parent/interview' : '/parent/review')}
      />
    );
  }

  const answered = questions.filter((q) => q.answer).length;
  return (
    <Banner
      icon="sparkleFill"
      title={questions.length ? t.interviewProgress(answered, questions.length) : t.interview}
      sub={questions.length && answered >= questions.length ? t.interviewDone : t.interviewSub}
      onPress={() => router.push('/parent/interview')}
    />
  );
}
