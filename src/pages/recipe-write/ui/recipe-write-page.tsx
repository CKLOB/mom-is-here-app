import { router } from 'expo-router';

import { FamilyRecipeForm } from '@/features/family-recipe-form';

export function RecipeWritePage() {
  return (
    <FamilyRecipeForm
      title="레시피 적기"
      cta="레시피 올리기"
      memoLabel="한마디 (선택)"
      footnote="가족 한 명이 확인하면 가족 레시피에 올라와요. 다른 사람에게 공개되지 않아요."
      successToast="레시피를 올렸어요. 가족이 확인하면 보여요"
      onSaved={() => router.replace({ pathname: '/knowhow', params: { tab: 'recipe' } })}
    />
  );
}
