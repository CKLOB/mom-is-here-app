import { defineMessages } from '@/shared/lib/i18n';

export const messages = defineMessages({
  ko: {
    title: '음성 데이터',
    heroTitle: '목소리는 글로 바꾼 뒤 바로 지워요',
    heroSub: '목소리 파일과 변환한 글은 서버에 저장하지 않아요. 남는 음성 기록이 없어요.',
    voiceChat: '음성 대화',
    useVoice: '음성 대화 쓰기',
    useVoiceSub: '끄면 음성 질문과 AI 통화를 쓰지 않아요',
    aiVoice: '엄빠 AI 목소리',
    defaultVoice: '기본 합성 음성',
    defaultVoiceSub: '답변을 읽어 줄 때 쓰는 목소리예요. 항상 합성 음성이라고 표시돼요.',
    parentVoice: '부모님 목소리',
    parentVoiceSub:
      '부모님이 본인 확인과 별도 동의로 등록하면 그 목소리를 본뜬 합성 음성으로 들려줘요',
  },
  en: {
    title: 'Voice data',
    heroTitle: 'Your voice is deleted right after it becomes text',
    heroSub: "Voice files and transcripts aren't saved on our servers. No voice records remain.",
    voiceChat: 'Voice chat',
    useVoice: 'Use voice chat',
    useVoiceSub: 'Turn off to stop voice questions and AI calls',
    aiVoice: 'Mom & Dad AI voice',
    defaultVoice: 'Default synthetic voice',
    defaultVoiceSub: "The voice used to read answers aloud. It's always marked as synthetic.",
    parentVoice: "Parent's voice",
    parentVoiceSub:
      'If your parent verifies their identity and consents, answers are read in a synthetic voice modeled on theirs',
  },
  ja: {
    title: '音声データ',
    heroTitle: '声は文字に変換したあと、すぐに削除します',
    heroSub: '音声ファイルや変換した文字はサーバーに保存しません。音声の記録は残りません。',
    voiceChat: '音声会話',
    useVoice: '音声会話を使う',
    useVoiceSub: 'オフにすると音声の質問とAI通話を使いません',
    aiVoice: 'ママパパAIの声',
    defaultVoice: '標準の合成音声',
    defaultVoiceSub: '回答を読み上げるときの声です。常に合成音声と表示されます。',
    parentVoice: '親の声',
    parentVoiceSub:
      '親が本人確認と個別の同意で登録すると、その声をもとにした合成音声で読み上げます',
  },
});
