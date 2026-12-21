import { router } from 'expo-router';

import { FamilyRecipeForm } from '@/features/family-recipe-form';

/** 부모가 가족 레시피를 직접 등록 (KNW-03). 부모가 쓴 것 = 제공자 승인, 공개 범위는 부모가 고름 */
export function ParentRecipePage() {
  return (
    <FamilyRecipeForm
      title="레시피 남기기"
      cta="자녀에게 레시피 보내기"
      memoLabel="자녀에게 한마디 (선택)"
      footnote="자녀에게만 보여요. 다른 사람에게 공개되지 않아요."
      successToast="자녀의 레시피에 올렸어요"
      onSaved={() => router.replace('/parent')}
    />
  );
}
