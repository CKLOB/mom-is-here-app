import { defineMessages } from '@/shared/lib/i18n';

export const messages = defineMessages({
  ko: {
    failed: '처리하지 못했어요',
    names: { parent: '부모님', mom: '엄마', dad: '아빠' },
    declinedTitle: '초대를 거절했어요',
    declinedCode: '다시 연결하려면 초대한 사람에게 새 링크를 요청해 주세요.',
    declinedDemo:
      "자녀에게는 '아직 수락하지 않음'으로만 보여요. 링크는 7일 동안 다시 열 수 있어요.",
    lookAgain: '다시 볼게요',
    goHome: '홈으로 가기',
    perks: {
      send: ['질문에 답장하기', '자녀가 보낸 생활 질문에 글이나 말로 답해요'],
      image: ['소식 보기', (name: string) => `자녀가 ${name}에게 공유한 글만 보여요`],
      sparkle: [
        'AI 인터뷰 (선택)',
        (name: string) => `${name}의 노하우와 말투를 남겨요. 승인한 것만 쓰여요`,
      ],
    },
    accept: '수락하고 시작하기',
    decline: '거절할게요',
    invitedMeta: '부모님으로 초대받았어요 · 7일 뒤 만료',
    invitedTitle: {
      parent: '자녀가 부모님을\n초대했어요',
      mom: '자녀가 엄마를\n초대했어요',
      dad: '자녀가 아빠를\n초대했어요',
    },
    intro: (name: string) =>
      `혼자 사는 자녀가 모르는 걸 ${name}에게 직접 물어보고, 답장은 가족 노하우로 남겨요.`,
    canDo: '수락하면 할 수 있어요',
    hidden: '보이지 않는 것 · 자녀의 할 일, 일정, 위치, AI와 나눈 대화',
    agreeLabel: '초대 수락 및 이용 범위 동의',
    required: '필수',
    agreeText: '초대 수락 · 이용 범위 동의',
    optional: '선택',
    interview: 'AI 인터뷰 참여',
  },
  en: {
    failed: "Couldn't do that",
    names: { parent: 'Parent', mom: 'Mom', dad: 'Dad' },
    declinedTitle: 'Invite declined',
    declinedCode: 'To connect again, ask the person who invited you for a new link.',
    declinedDemo: 'Your child only sees "not accepted yet." You can reopen the link for 7 days.',
    lookAgain: 'Look again',
    goHome: 'Go to home',
    perks: {
      send: ['Reply to questions', 'Answer life questions from your child in writing or by voice'],
      image: ['See updates', (name: string) => `Only posts your child shared with ${name}`],
      sparkle: [
        'AI interview (optional)',
        (name: string) =>
          `Save ${name}'s know-how and way of talking. Only what you approve is used`,
      ],
    },
    accept: 'Accept and start',
    decline: 'Decline',
    invitedMeta: 'Invited as a parent · Expires in 7 days',
    invitedTitle: {
      parent: 'Your child\ninvited you',
      mom: 'Your child\ninvited Mom',
      dad: 'Your child\ninvited Dad',
    },
    intro: (name: string) =>
      `Your child, living on their own, can ask ${name} directly, and your replies are saved as family know-how.`,
    canDo: 'What you can do',
    hidden: "Not shown · Your child's tasks, schedule, location, and AI chats",
    agreeLabel: 'Accept invite and agree to the scope of use',
    required: 'Required',
    agreeText: 'Accept invite · Agree to scope of use',
    optional: 'Optional',
    interview: 'Join AI interview',
  },
  ja: {
    failed: '処理できませんでした',
    names: { parent: '親', mom: 'お母さん', dad: 'お父さん' },
    declinedTitle: '招待を断りました',
    declinedCode: 'もう一度つながるには、招待した人に新しいリンクを頼んでください。',
    declinedDemo:
      '子どもには「まだ承認していない」とだけ表示されます。リンクは7日間もう一度開けます。',
    lookAgain: 'もう一度見る',
    goHome: 'ホームへ',
    perks: {
      send: ['質問に返事する', '子どもからの生活の質問に、文字や声で答えます'],
      image: ['近況を見る', (name: string) => `子どもが${name}に共有した投稿だけ見えます`],
      sparkle: [
        'AIインタビュー（任意）',
        (name: string) => `${name}のノウハウと話し方を残します。承認したものだけ使われます`,
      ],
    },
    accept: '承認してはじめる',
    decline: '断ります',
    invitedMeta: '親として招待されました · 7日後に期限切れ',
    invitedTitle: {
      parent: '子どもがあなたを\n招待しました',
      mom: '子どもがお母さんを\n招待しました',
      dad: '子どもがお父さんを\n招待しました',
    },
    intro: (name: string) =>
      `一人暮らしの子どもがわからないことを${name}に直接聞き、返事は家族のノウハウとして残ります。`,
    canDo: '承認するとできること',
    hidden: '見えないもの · 子どものタスク、予定、位置情報、AIとの会話',
    agreeLabel: '招待の承認と利用範囲への同意',
    required: '必須',
    agreeText: '招待の承認 · 利用範囲への同意',
    optional: '任意',
    interview: 'AIインタビューに参加',
  },
});
