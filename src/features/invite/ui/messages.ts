import { defineMessages } from '@/shared/lib/i18n';

export const messages = defineMessages({
  ko: {
    relation: { PARENT: '부모님', SIBLING: '형제자매', FRIEND: '친구' },
    names: { mom: '엄마', dad: '아빠' },
    inviteWho: (who: string) => `${who} 초대하기`,
    pickWho: '누구를 초대할까요?',
    pickHint:
      '관계를 고르면 초대 링크를 만들어요. 부모님으로 초대해야 AI 클론과 질문을 쓸 수 있어요.',
    linkHint: '링크를 받은 사람이 수락해야 연결돼요. 7일 뒤 만료돼요.',
    codeFailed: '초대 코드를 만들지 못했어요',
    codeMaking: '초대 코드를 만드는 중…',
    copied: '초대 링크를 복사했어요',
    copy: '복사',
    visibleTitle: '상대에게 보이는 것',
    visibleParent:
      '이름 · 내가 보낸 질문 · 내가 공유한 소식만 보여요. 할 일과 위치는 보이지 않아요.',
    visibleOther: '내가 공유한 소식만 보여요.',
    shareMessage: (link: string) => `엄마왔다에서 초대했어요. 링크를 열어 수락해 주세요.\n${link}`,
    send: '초대 보내기',
    preview: '받는 사람 화면 미리보기',
  },
  en: {
    relation: { PARENT: 'Parent', SIBLING: 'Sibling', FRIEND: 'Friend' },
    names: { mom: 'Mom', dad: 'Dad' },
    inviteWho: (who: string) => `Invite ${who}`,
    pickWho: 'Who do you want to invite?',
    pickHint:
      'Pick a relationship to make an invite link. Invite as a parent to use the AI clone and questions.',
    linkHint: "They're connected once they accept the link. It expires in 7 days.",
    codeFailed: "Couldn't create an invite code",
    codeMaking: 'Creating invite code…',
    copied: 'Invite link copied',
    copy: 'Copy',
    visibleTitle: 'What they can see',
    visibleParent:
      "Only your name, questions you sent, and news you shared. Your tasks and location aren't shown.",
    visibleOther: 'Only news you shared.',
    shareMessage: (link: string) =>
      `You're invited to Mom Is Here. Open the link to accept.\n${link}`,
    send: 'Send invite',
    preview: "Preview what they'll see",
  },
  ja: {
    relation: { PARENT: '親', SIBLING: 'きょうだい', FRIEND: '友だち' },
    names: { mom: 'お母さん', dad: 'お父さん' },
    inviteWho: (who: string) => `${who}を招待`,
    pickWho: '誰を招待しますか？',
    pickHint: '関係を選ぶと招待リンクを作ります。親として招待すると、AIクローンと質問が使えます。',
    linkHint: 'リンクを受け取った人が承認するとつながります。7日後に期限切れになります。',
    codeFailed: '招待コードを作成できませんでした',
    codeMaking: '招待コードを作成中…',
    copied: '招待リンクをコピーしました',
    copy: 'コピー',
    visibleTitle: '相手に見えるもの',
    visibleParent:
      '名前・送った質問・共有したお知らせだけが見えます。タスクと位置情報は見えません。',
    visibleOther: '共有したお知らせだけが見えます。',
    shareMessage: (link: string) =>
      `「ママが来た」に招待しました。リンクを開いて承認してください。\n${link}`,
    send: '招待を送る',
    preview: '相手の画面をプレビュー',
  },
});
