import { View } from 'react-native';

import { useStore } from '@/entities/demo';
import { useRoutineActions, type Routine } from '@/entities/routine';
import { ApiError } from '@/shared/api';
import { useT } from '@/shared/lib/i18n';
import { isTempId } from '@/shared/lib/temp-id';
import { Cta, Text } from '@/shared/ui';

import { messages } from './messages';

export function CycleSuggestionCard({ routines }: { routines: Routine[] }) {
  const t = useT(messages);
  const showToast = useStore((s) => s.showToast);
  const { acceptSuggestion, rejectSuggestion } = useRoutineActions();
  const routine = routines.find((r) => r.cycleSuggestion && !isTempId(r.id));
  const suggestion = routine?.cycleSuggestion;
  if (!routine || !suggestion) return null;
  const { suggestedCycleDays: days } = suggestion;
  const onError = (e: Error) =>
    showToast(e instanceof ApiError && e.status === 409 ? t.suggestionChanged : t.tempError);

  return (
    <View className="mt-3 rounded-card bg-card p-5">
      <Text variant="head">{t.suggestionTitle(routine.name, days)}</Text>
      <Text variant="sub" tone="text3" className="mt-1.5">
        {t.suggestionReason(suggestion.intervalCount + 1, suggestion.currentCycleDays)}
      </Text>
      <View className="mt-5 flex-row gap-2">
        <Cta
          tone="fill"
          className="flex-1"
          onPress={() => rejectSuggestion.mutate(routine.id, { onError })}>
          {t.suggestionKeep}
        </Cta>
        <Cta
          className="flex-1"
          onPress={() => {
            showToast(t.suggestionAccepted(routine.name, days));
            acceptSuggestion.mutate({ id: routine.id, cycleDays: days }, { onError });
          }}>
          {t.suggestionAccept}
        </Cta>
      </View>
    </View>
  );
}
