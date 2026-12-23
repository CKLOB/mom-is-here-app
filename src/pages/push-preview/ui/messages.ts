import { defineMessages } from '@/shared/lib/i18n';

export const messages = defineMessages({
  ko: {
    pushTitle: '엄빠',
    appName: '엄마왔다',
    nags: {
      1: ['분리수거, 시간 되면 살펴봐 줘.', '빨래 돌린 지 일주일 됐어. 여유 될 때 해 줘.'],
      2: ['분리수거 할 때가 됐어. 오늘 내놓자.', '빨래 돌릴 때 됐어. 저녁에 돌려 두자.'],
      3: ['분리수거 아직이지? 지금 내놓고 와!', '빨래 사흘째 밀렸어. 오늘은 꼭 돌려!'],
    },
    levels: { 1: '살살', 2: '적당히', 3: '확실히' },
    times: { am9: '오전 9:00', am10: '오전 10:00', pm910: '오후 9:10', pm840: '오후 8:40' },
    title: '알림 미리보기',
    offNote:
      '지금은 알림 받기가 꺼져 있어 아무 알림도 오지 않아요. 켜면 잠금 화면에 이렇게 보여요.',
    onNote: '잠금 화면에 이렇게 보여요.',
    intensity: '잔소리 강도',
    nagSection: '잔소리',
    nagNote: (limit: number) =>
      `매시 정각에 할 때가 지난 반복 일정을 살펴보고 알려줘요. 같은 반복 일정은 하루 한 번, 하루 최대 ${limit}회까지만 보내요.`,
    quiet: (from: string, to: string) => `조용한 시간 ${from}~${to}`,
    quietNote:
      '이 시간에는 잔소리를 보내지 않아요. 그때까지 반복 일정이 남아 있으면 조용한 시간이 끝난 뒤에 보내요.',
    familySection: '가족',
    parentAnswered: '부모님이 질문에 답했어요.',
    childAsked: '자녀가 생활 질문을 보냈어요. 답변을 남겨 주세요.',
    familyNote: '조용한 시간에 온 질문과 답변 알림은 휴대폰에 울리지 않고 알림함에만 남아요.',
  },
  en: {
    pushTitle: 'Mom & Dad',
    appName: 'Mom Is Here',
    nags: {
      1: [
        'Recycling — take a look when you have time.',
        "It's been a week since laundry. Do it when you can.",
      ],
      2: ["Recycling's due. Let's take it out today.", 'Laundry time. Run it this evening.'],
      3: ['Recycling still not done? Take it out now!', 'Laundry is 3 days late. Do it today!'],
    },
    levels: { 1: 'Gentle', 2: 'Moderate', 3: 'Firm' },
    times: { am9: '9:00 AM', am10: '10:00 AM', pm910: '9:10 PM', pm840: '8:40 PM' },
    title: 'Notification preview',
    offNote:
      "Notifications are off, so nothing will arrive. When on, they'll look like this on your lock screen.",
    onNote: "Here's how they look on your lock screen.",
    intensity: 'Nudge strength',
    nagSection: 'Nudges',
    nagNote: (limit: number) =>
      `Every hour on the hour, we check for overdue repeating events. Each repeating event is sent once a day, up to ${limit} a day.`,
    quiet: (from: string, to: string) => `Quiet hours ${from}–${to}`,
    quietNote:
      "No nudges during this time. If a repeating event is still undone, we'll send it after quiet hours end.",
    familySection: 'Family',
    parentAnswered: 'Your parent answered your question.',
    childAsked: 'Your child sent a question. Please leave an answer.',
    familyNote:
      "Question and answer notifications during quiet hours won't alert your phone. They stay in your inbox.",
  },
  ja: {
    pushTitle: 'ママパパ',
    appName: 'ママが来た',
    nags: {
      1: [
        'ゴミの分別、時間があるときに見てね。',
        '洗濯してから一週間たったよ。余裕があるときにしてね。',
      ],
      2: ['ゴミ出しの時期だよ。今日出そう。', '洗濯の時期だよ。夜に回しておこう。'],
      3: ['ゴミ出しまだでしょ？今すぐ出してきて！', '洗濯3日もたまってるよ。今日こそ回して！'],
    },
    levels: { 1: 'やさしく', 2: 'ほどほど', 3: 'しっかり' },
    times: { am9: '午前9:00', am10: '午前10:00', pm910: '午後9:10', pm840: '午後8:40' },
    title: '通知プレビュー',
    offNote: '今は通知がオフなので、何も届きません。オンにするとロック画面にこう表示されます。',
    onNote: 'ロック画面にこう表示されます。',
    intensity: 'リマインドの強さ',
    nagSection: 'リマインド',
    nagNote: (limit: number) =>
      `毎時ちょうどに、期限を過ぎた繰り返しの予定を確認してお知らせします。同じ繰り返しの予定は1日1回、1日最大${limit}回まで送ります。`,
    quiet: (from: string, to: string) => `おやすみ時間 ${from}〜${to}`,
    quietNote:
      'この時間はリマインドを送りません。繰り返しの予定が残っていれば、おやすみ時間が終わってから送ります。',
    familySection: '家族',
    parentAnswered: '親が質問に答えました。',
    childAsked: '子どもが生活の質問を送りました。回答を残してください。',
    familyNote:
      'おやすみ時間に届いた質問と回答の通知は、スマホには鳴らさず通知一覧にだけ残ります。',
  },
});
