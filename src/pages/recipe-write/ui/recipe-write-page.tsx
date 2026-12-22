import { router } from 'expo-router';

import { FamilyRecipeForm } from '@/features/family-recipe-form';
import { useT } from '@/shared/lib/i18n';

import { messages } from './messages';

export function RecipeWritePage() {
  const t = useT(messages);
  return (
    <FamilyRecipeForm
      title={t.title}
      cta={t.cta}
      memoLabel={t.memoLabel}
      footnote={t.footnote}
      successToast={t.success}
      onSaved={() => router.replace({ pathname: '/knowhow', params: { tab: 'recipe' } })}
    />
  );
}
