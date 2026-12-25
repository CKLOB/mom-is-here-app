import { View } from 'react-native';

import { useStore } from '@/entities/demo';
import {
  useLifePatternActions,
  useLifePatterns,
  useRefreshLifePatterns,
} from '@/entities/life-pattern';
import { useRoutineActions, type Routine } from '@/entities/routine';
import { ApiError } from '@/shared/api';
import { useT } from '@/shared/lib/i18n';
import { isTempId } from '@/shared/lib/temp-id';
import { Cta, Text } from '@/shared/ui';

import { messages } from './messages';

type CardProps = {
  title: string;
  reason?: string | null;
  keep: string;
  accept: string;
  busy: boolean;
  onKeep: () => void;
  onAccept: () => void;
};

function SuggestionCard({ title, reason, keep, accept, busy, onKeep, onAccept }: CardProps) {
  return (
    <View className="mt-3 rounded-card bg-card p-5">
      <Text variant="head">{title}</Text>
      {!!reason && (
        <Text variant="sub" tone="text3" className="mt-1.5">
          {reason}
        </Text>
      )}
      <View className="mt-5 flex-row gap-2">
        <Cta tone="fill" className="flex-1" disabled={busy} onPress={onKeep}>
          {keep}
        </Cta>
        <Cta className="flex-1" disabled={busy} onPress={onAccept}>
          {accept}
        </Cta>
      </View>
    </View>
  );
}

export function CycleSuggestionCard({ routines }: { routines: Routine[] }) {
  const t = useT(messages);
  const showToast = useStore((s) => s.showToast);
  const { acceptSuggestion, rejectSuggestion } = useRoutineActions();
  const patterns = useLifePatterns();
  const refreshPatterns = useRefreshLifePatterns();
  const { acceptBusy, rejectBusy, acceptBuy, rejectBuy } = useLifePatternActions();
  const onError = (e: Error) => {
    showToast(e instanceof ApiError && e.status === 409 ? t.suggestionChanged : t.tempError);
    void refreshPatterns();
  };
  const busy =
    acceptSuggestion.isPending ||
    rejectSuggestion.isPending ||
    acceptBusy.isPending ||
    rejectBusy.isPending ||
    acceptBuy.isPending ||
    rejectBuy.isPending;

  if (patterns.isPending) return null;

  if (patterns.isSuccess) {
    const s = patterns.data.enabled ? patterns.data.suggestion : null;
    if (!s || routines.some((r) => r.id === s.routineId && isTempId(r.id))) return null;
    if (s.type === 'REPURCHASE') {
      const { purchaseId, itemName } = s;
      if (purchaseId == null || !itemName) return null;
      return (
        <SuggestionCard
          title={s.message}
          reason={s.reason}
          keep={t.repurchaseKeep}
          accept={t.repurchaseAccept}
          busy={busy}
          onKeep={() => rejectBuy.mutate(purchaseId, { onError })}
          onAccept={() =>
            acceptBuy.mutate(purchaseId, {
              onSuccess: () => showToast(t.repurchaseAccepted(itemName)),
              onError,
            })
          }
        />
      );
    }
    const routineId = s.routineId;
    const routineName = s.routineName ?? '';
    if (routineId == null) return null;
    if (s.type === 'BUSY_DAY')
      return (
        <SuggestionCard
          title={s.message}
          reason={s.reason}
          keep={t.suggestionKeep}
          accept={t.busyAccept}
          busy={busy}
          onKeep={() => rejectBusy.mutate(undefined, { onError })}
          onAccept={() =>
            acceptBusy.mutate(routineId, {
              onSuccess: () => showToast(t.busyAccepted(routineName)),
              onError,
            })
          }
        />
      );
    const days = s.suggestedCycleDays;
    if ((s.type !== 'CYCLE' && s.type !== 'POSTPONE') || !days) return null;
    return (
      <SuggestionCard
        title={s.message}
        reason={s.reason}
        keep={t.suggestionKeep}
        accept={t.suggestionAccept}
        busy={busy}
        onKeep={() => rejectSuggestion.mutate(routineId, { onSettled: refreshPatterns, onError })}
        onAccept={() => {
          showToast(t.suggestionAccepted(routineName, days));
          acceptSuggestion.mutate(
            { id: routineId, cycleDays: days },
            { onSettled: refreshPatterns, onError },
          );
        }}
      />
    );
  }

  const routine = routines.find((r) => r.cycleSuggestion && !isTempId(r.id));
  const suggestion = routine?.cycleSuggestion;
  if (!routine || !suggestion) return null;
  const { suggestedCycleDays: days } = suggestion;
  return (
    <SuggestionCard
      title={t.suggestionTitle(routine.name, days)}
      reason={t.suggestionReason(suggestion.intervalCount + 1, suggestion.currentCycleDays)}
      keep={t.suggestionKeep}
      accept={t.suggestionAccept}
      busy={busy}
      onKeep={() => rejectSuggestion.mutate(routine.id, { onError })}
      onAccept={() => {
        showToast(t.suggestionAccepted(routine.name, days));
        acceptSuggestion.mutate({ id: routine.id, cycleDays: days }, { onError });
      }}
    />
  );
}
