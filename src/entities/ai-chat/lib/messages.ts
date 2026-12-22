import { defineMessages } from '@/shared/lib/i18n';

export const messages = defineMessages({
  ko: {
    timeout: '답이 너무 오래 걸려서 멈췄어요. 잠시 뒤에 다시 물어봐 주세요.',
    busy: '질문이 몰려서 잠깐 쉬어야 해요. 조금 뒤에 다시 물어봐 주세요.',
    server: 'AI가 지금 답하기 어려워요. 잠시 뒤에 다시 시도해 주세요.',
    sendFailed: '질문을 보내지 못했어요.',
    offline: '연결이 잠깐 끊겼어요. 질문은 그대로 있어요.',
  },
  en: {
    timeout: 'The answer took too long, so we stopped. Please ask again in a bit.',
    busy: 'Lots of questions right now. Please ask again in a moment.',
    server: "The AI can't answer right now. Please try again in a bit.",
    sendFailed: "Couldn't send your question.",
    offline: 'The connection dropped for a moment. Your question is still here.',
  },
  ja: {
    timeout: '回答に時間がかかりすぎたので止めました。少ししてからもう一度聞いてください。',
    busy: '質問が集中しているので少しお休み中です。少ししてからもう一度聞いてください。',
    server: 'AIが今は答えられません。少ししてからもう一度お試しください。',
    sendFailed: '質問を送れませんでした。',
    offline: '接続が一瞬切れました。質問はそのまま残っています。',
  },
});
