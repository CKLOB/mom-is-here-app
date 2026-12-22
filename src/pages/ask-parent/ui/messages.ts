import { defineMessages } from '@/shared/lib/i18n';

export const messages = defineMessages({
  ko: {
    parents: '부모님',
    title: '질문 보내기',
    sent: (to: string) => `${to}에게 질문을 보냈어요`,
    sendFailed: '질문을 보내지 못했어요',
    sendTo: (to: string) => `${to}에게 보내기`,
    noParents:
      '부모님으로 연결된 사람이 없어요. 가족으로 연결했다면 연결을 끊고 부모님으로 다시 초대해 주세요.',
    inviteParents: '부모님 초대하기',
    question: '질문',
    placeholder: '예: 무생채 할 때 무에서 물이 너무 많이 나오는데 어떻게 해?',
  },
  en: {
    parents: 'your parent',
    title: 'Send a question',
    sent: (to: string) => `Question sent to ${to}`,
    sendFailed: "Couldn't send your question",
    sendTo: (to: string) => `Send to ${to}`,
    noParents:
      'No one is connected as your parent. If you connected them as family, disconnect and invite them again as a parent.',
    inviteParents: 'Invite parents',
    question: 'Question',
    placeholder: 'e.g. My radish salad gets so watery. What should I do?',
  },
  ja: {
    parents: '親',
    title: '質問を送る',
    sent: (to: string) => `${to}に質問を送りました`,
    sendFailed: '質問を送れませんでした',
    sendTo: (to: string) => `${to}に送る`,
    noParents:
      '親として連携している人がいません。家族として連携した場合は、連携を解除して親として招待し直してください。',
    inviteParents: '親を招待する',
    question: '質問',
    placeholder: '例：大根のなますを作ると水がたくさん出るんだけど、どうしたらいい？',
  },
});
