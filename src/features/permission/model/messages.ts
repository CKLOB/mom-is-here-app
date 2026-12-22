import { defineMessages } from '@/shared/lib/i18n';

export const messages = defineMessages({
  ko: {
    alt: { mic: '키보드로 할게요', calendar: '직접 넣을게요', push: '나중에 할게요' },
    offTitle: (title: string) => `${title} 권한이 꺼져 있어요`,
    offBody: (title: string, without: string) =>
      `휴대폰 설정 › 엄마왔다 › ${title}에서 켤 수 있어요. ${without}.`,
    openSettingsFailed: '설정을 열지 못했어요',
    openSettings: '휴대폰 설정 열기',
    needTitle: (title: string) => `${title} 권한이 필요해요`,
    needBody: (why: string) => `${why}.\n다음 화면에서 휴대폰이 한 번 더 물어봐요.`,
    okWithout: (without: string) => `허용하지 않아도 괜찮아요.\n${without}.`,
    continue: '계속하기',
  },
  en: {
    alt: { mic: "I'll type", calendar: "I'll add it myself", push: 'Maybe later' },
    offTitle: (title: string) => `${title} access is off`,
    offBody: (title: string, without: string) =>
      `You can turn it on in Settings › Mom Is Here › ${title}. ${without}.`,
    openSettingsFailed: "Couldn't open Settings",
    openSettings: 'Open Settings',
    needTitle: (title: string) => `${title} access needed`,
    needBody: (why: string) => `${why}.\nYour phone will ask once more on the next screen.`,
    okWithout: (without: string) => `It's okay not to allow it.\n${without}.`,
    continue: 'Continue',
  },
  ja: {
    alt: { mic: 'キーボードで入力', calendar: '自分で入力します', push: 'あとで' },
    offTitle: (title: string) => `${title}へのアクセスがオフです`,
    offBody: (title: string, without: string) =>
      `端末の設定 › ママが来た › ${title}でオンにできます。${without}。`,
    openSettingsFailed: '設定を開けませんでした',
    openSettings: '端末の設定を開く',
    needTitle: (title: string) => `${title}へのアクセスが必要です`,
    needBody: (why: string) => `${why}。\n次の画面で端末からもう一度確認されます。`,
    okWithout: (without: string) => `許可しなくても大丈夫です。\n${without}。`,
    continue: '続ける',
  },
});
