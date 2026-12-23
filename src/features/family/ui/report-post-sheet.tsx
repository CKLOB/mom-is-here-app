import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useStore } from '@/entities/demo';
import { useSharedPostActions } from '@/entities/shared-post';
import { ApiError } from '@/shared/api';
import { useT } from '@/shared/lib/i18n';
import { Cta, Icon, Pill, Sheet, Text } from '@/shared/ui';

import { reportMessages } from './report-messages';

const REASONS = ['photo', 'words', 'personal', 'other'] as const;
type Reason = (typeof REASONS)[number];

export function ReportPostSheet({
  postId,
  onClose,
}: {
  postId: number | null;
  onClose: () => void;
}) {
  const t = useT(reportMessages);
  const { report } = useSharedPostActions();
  const showToast = useStore((s) => s.showToast);
  const [reason, setReason] = useState<Reason | null>(null);
  const [seen, setSeen] = useState(postId);
  if (postId !== seen) {
    setSeen(postId);
    setReason(null);
  }

  const submit = () => {
    if (postId === null || !reason) return;
    report.mutate(
      { id: postId, reason: t.reasons[reason] },
      {
        onSuccess: () => {
          showToast(t.reported);
          onClose();
        },
        onError: (e) => {
          const status = e instanceof ApiError ? e.status : 0;
          showToast(status === 409 ? t.already : status === 404 ? t.gone : t.failed);
          if (status === 409 || status === 404) onClose();
        },
      },
    );
  };

  return (
    <Sheet visible={postId !== null} onClose={() => !report.isPending && onClose()}>
      <Text variant="head">{t.title}</Text>
      <Text variant="sub" tone="text2" className="mt-1.5">
        {t.body}
      </Text>
      <View className="mt-4 flex-row flex-wrap gap-2">
        {REASONS.map((k) => (
          <Pill key={k} size="md" on={reason === k} onPress={() => setReason(k)}>
            {t.reasons[k]}
          </Pill>
        ))}
      </View>
      <View className="mt-6 flex-row gap-2">
        <View className="flex-1">
          <Cta tone="fill" onPress={onClose}>
            {t.cancel}
          </Cta>
        </View>
        <View className="flex-1">
          <Cta tone="danger" disabled={!reason || report.isPending} onPress={submit}>
            {t.report}
          </Cta>
        </View>
      </View>
    </Sheet>
  );
}

export function ReportPostButton({ onPress }: { onPress: () => void }) {
  const t = useT(reportMessages);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t.reportPost}
      onPress={onPress}
      hitSlop={6}
      className="-mr-2 size-10 items-center justify-center active:opacity-70">
      <Icon name="flag" size={18} className="text-text-off" />
    </Pressable>
  );
}
