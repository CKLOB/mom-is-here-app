import { defineMessages } from '@/shared/lib/i18n';

export const messages = defineMessages({
  ko: {
    title: '레시피 남기기',
    cta: '자녀에게 레시피 보내기',
    memoLabel: '자녀에게 한마디 (선택)',
    footnote: '자녀에게만 보여요. 다른 사람에게 공개되지 않아요.',
    success: '자녀의 레시피에 올렸어요',
  },
  en: {
    title: 'Save a recipe',
    cta: 'Send recipe to your child',
    memoLabel: 'A note to your child (optional)',
    footnote: "Only your child can see it. It isn't shared with anyone else.",
    success: "Added to your child's recipes",
  },
  ja: {
    title: 'レシピを残す',
    cta: '子どもにレシピを送る',
    memoLabel: '子どもにひとこと（任意）',
    footnote: '子どもだけに表示されます。他の人には公開されません。',
    success: '子どものレシピに追加しました',
  },
});
