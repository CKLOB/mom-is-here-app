import { defineMessages } from '@/shared/lib/i18n';

export const messages = defineMessages({
  ko: {
    failure: {
      ticket: '통화 연결 시간이 지났어요. 다시 전화해 주세요.',
      context: '통화를 준비하지 못했어요. 다시 시도해 주세요.',
      provider: '지금 AI 연결이 불안정해요. 잠시 후 다시 시도해 주세요.',
      internal: '통화 중 문제가 생겼어요.',
      network: '네트워크 연결이 끊겼어요.',
    },
    mic: '마이크 권한이 필요해요. 설정에서 허용해 주세요.',
    expired: '이미 지난 전화예요. 다음 전화를 기다려 주세요.',
    startFailed: '통화를 시작하지 못했어요. 잠시 후 다시 시도해 주세요.',
  },
  en: {
    failure: {
      ticket: 'The call connection timed out. Please call again.',
      context: "Couldn't set up the call. Please try again.",
      provider: 'The AI connection is unstable right now. Please try again in a bit.',
      internal: 'Something went wrong during the call.',
      network: 'The network connection dropped.',
    },
    mic: 'Microphone access is needed. Please allow it in Settings.',
    expired: 'This call has already passed. Please wait for the next one.',
    startFailed: "Couldn't start the call. Please try again in a bit.",
  },
  ja: {
    failure: {
      ticket: '通話の接続時間が過ぎました。もう一度かけてください。',
      context: '通話を準備できませんでした。もう一度お試しください。',
      provider: '今AIとの接続が不安定です。少ししてからもう一度お試しください。',
      internal: '通話中に問題が発生しました。',
      network: 'ネットワーク接続が切れました。',
    },
    mic: 'マイクの許可が必要です。設定で許可してください。',
    expired: 'すでに過ぎた電話です。次の電話をお待ちください。',
    startFailed: '通話を開始できませんでした。少ししてからもう一度お試しください。',
  },
});
