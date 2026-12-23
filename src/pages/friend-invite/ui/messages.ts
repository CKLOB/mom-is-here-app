import { defineMessages } from '@/shared/lib/i18n';

export const messages = defineMessages({
  ko: {
    rel: { sibling: '형제자매', friend: '친구' },
    perks: {
      image: ['소식 보기', (rel: string) => `${rel}가 나를 골라 공유한 글만 보여요`],
      send: ['내 소식 공유 (선택)', '내가 고른 사람에게만, 원할 때만 올려요'],
    },
    loginFirst: '로그인하면 이 초대를 이어서 수락할 수 있어요',
    failed: '처리하지 못했어요',
    declinedTitle: '초대를 거절했어요',
    declinedCode: '다시 연결하려면 초대한 사람에게 새 링크를 요청해 주세요.',
    declinedDemo: (rel: string) =>
      `${rel}에게는 '아직 수락하지 않음'으로만 보여요. 링크는 7일 동안 다시 열 수 있어요.`,
    lookAgain: '다시 볼게요',
    goHome: '홈으로 가기',
    startApp: '나도 엄마왔다 시작하기',
    previewOnly: '미리보기예요. 실제로 연결되지는 않아요',
    connectedTitle: (rel: string) => `${rel}와 연결됐어요`,
    connectedSub: (rel: string) =>
      `${rel}가 나에게 공유한 소식이 오면 알려드려요. 내 소식은 내가 고른 사람에게만 보여요.`,
    accept: '수락하고 연결하기',
    decline: '거절할게요',
    invitedMeta: (rel: string) => `${rel}로 초대받았어요 · 7일 뒤 만료`,
    invitedTitle: (rel: string) => `${rel}가 나를\n초대했어요`,
    intro: (rel: string) => `혼자 사는 ${rel}의 일상 소식을 받아보고, 나도 원하면 소식을 나눠요.`,
    whenConnected: '연결하면',
    hidden: (rel: string) =>
      `보이지 않는 것 · ${rel}의 할 일, 일정, 위치, AI와 나눈 대화, 가족 노하우`,
    agreeLabel: '초대 수락 및 이용 범위 동의',
    required: '필수',
    agreeText: '초대 수락 · 이용 범위 동의',
    signupNote:
      '엄마왔다 계정이 없으면 카카오·Google·Apple 계정으로 바로 만들어요. 연결은 언제든 끊을 수 있어요.',
  },
  en: {
    rel: { sibling: 'your sibling', friend: 'your friend' },
    perks: {
      image: ['See updates', (rel: string) => `Only posts ${rel} chose to share with you`],
      send: ['Share my updates (optional)', 'Only with people you pick, only when you want'],
    },
    loginFirst: 'Log in to continue with this invite',
    failed: "Couldn't do that",
    declinedTitle: 'Invite declined',
    declinedCode: 'To connect again, ask the person who invited you for a new link.',
    declinedDemo: (rel: string) =>
      `Only "not accepted yet" is shown to ${rel}. You can reopen the link for 7 days.`,
    lookAgain: 'Look again',
    goHome: 'Go to home',
    startApp: 'Start using Mom Is Here',
    previewOnly: "This is a preview. You won't be connected",
    connectedTitle: (rel: string) => `Connected with ${rel}`,
    connectedSub: (rel: string) =>
      `We'll let you know when ${rel} shares news with you. Your news is only shown to people you pick.`,
    accept: 'Accept and connect',
    decline: 'Decline',
    invitedMeta: (rel: string) => `Invited by ${rel} · Expires in 7 days`,
    invitedTitle: (rel: string) => `You were invited\nby ${rel}`,
    intro: (rel: string) =>
      `Get daily updates from ${rel} who lives alone, and share yours if you want.`,
    whenConnected: 'Once connected',
    hidden: (rel: string) =>
      `Not shown · ${rel}'s tasks, schedule, location, AI chats, and family know-how`,
    agreeLabel: 'Accept invite and agree to the scope of use',
    required: 'Required',
    agreeText: 'Accept invite · Agree to scope of use',
    signupNote:
      'No Mom Is Here account? Create one right away with Kakao, Google, or Apple. You can disconnect anytime.',
  },
  ja: {
    rel: { sibling: 'きょうだい', friend: '友だち' },
    perks: {
      image: ['近況を見る', (rel: string) => `${rel}があなたを選んで共有した投稿だけ見えます`],
      send: ['自分の近況を共有（任意）', '選んだ人にだけ、好きなときだけ投稿します'],
    },
    loginFirst: 'ログインすると、この招待の続きから承認できます',
    failed: '処理できませんでした',
    declinedTitle: '招待を断りました',
    declinedCode: 'もう一度つながるには、招待した人に新しいリンクを頼んでください。',
    declinedDemo: (rel: string) =>
      `${rel}には「まだ承認していない」とだけ表示されます。リンクは7日間もう一度開けます。`,
    lookAgain: 'もう一度見る',
    goHome: 'ホームへ',
    startApp: '「ママが来た」をはじめる',
    previewOnly: 'プレビューのため、実際にはつながりません',
    connectedTitle: (rel: string) => `${rel}とつながりました`,
    connectedSub: (rel: string) =>
      `${rel}があなたに近況を共有したらお知らせします。自分の近況は選んだ人にだけ見えます。`,
    accept: '承認してつながる',
    decline: '断ります',
    invitedMeta: (rel: string) => `${rel}として招待されました · 7日後に期限切れ`,
    invitedTitle: (rel: string) => `${rel}があなたを\n招待しました`,
    intro: (rel: string) =>
      `一人暮らしの${rel}の日々の近況を受け取り、自分も好きなときに近況をシェアできます。`,
    whenConnected: 'つながると',
    hidden: (rel: string) =>
      `見えないもの · ${rel}のタスク、予定、位置情報、AIとの会話、家族のノウハウ`,
    agreeLabel: '招待の承認と利用範囲への同意',
    required: '必須',
    agreeText: '招待の承認 · 利用範囲への同意',
    signupNote:
      '「ママが来た」のアカウントがなければ、カカオ・Google・Appleアカウントですぐ作れます。接続はいつでも解除できます。',
  },
});
