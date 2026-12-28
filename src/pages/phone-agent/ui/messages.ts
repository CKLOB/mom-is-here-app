import { defineMessages } from '@/shared/lib/i18n';

export const messages = defineMessages({
  ko: {
    title: '폰에서 대신 해주기',
    intro:
      '엄빠 AI가 이 폰에서 대신 해 줄 일을 골라요. 켠 것만 하고, 말로는 켤 수 없어요. 켜 둬도 문자와 전화는 매번 확인을 받아요.',
    section: '할 수 있는 일',
    items: {
      sms: [
        '문자 보내기',
        '말한 내용으로 문자를 써서 보여 주고, 확인하면 보내요. 받는 사람은 이 폰의 연락처에서 찾고 번호는 밖으로 보내지 않아요.',
      ],
      call: [
        '전화 걸기',
        '이름을 말하면 연락처에서 찾아 확인한 뒤 전화 화면을 열어요. 번호는 밖으로 보내지 않아요.',
      ],
      aiCall: [
        'AI가 대신 전화하기',
        'AI가 전화해서 말을 전하고 답을 알려 줘요. 이 폰으로 걸지 않아요. 고른 사람의 번호, 전할 말, 대화 내용이 서버와 전화 업체(한국AI통신)로 가요. 녹음은 하지 않고, 업체가 받아 적은 글은 30일 동안 보관돼요.',
      ],
      openApp: [
        '다른 앱 열기',
        '길찾기·택시·기차·영상·쇼핑·맛집 앱의 필요한 화면을 열어요. 목적지나 검색어만 넘기고, 예매·호출·결제는 직접 눌러요.',
      ],
      deliveryCart: [
        '배달 메뉴 담기 (시연용)',
        '배달 앱 장바구니에 메뉴를 담고 주문 직전에 멈춰요. 주문과 결제는 누르지 않아요.',
      ],
    },
    confirmTitle: (name: string) => `'${name}' 켤까요?`,
    turnOn: '켜기',
    cancel: '취소',
    turnedOn: (name: string) => `'${name}' 켰어요`,
    deniedTitle: '연락처 권한이 필요해요',
    deniedBody: '권한이 없어 켜지 않았어요. 설정에서 연락처를 허용한 뒤 다시 켜 주세요.',
    openSettings: '설정 열기',
    a11yTitle: '접근성 권한도 켜 주세요',
    a11yBody:
      "설정 > 접근성에서 '엄마왔다 배달 메뉴 담기'를 켜야 담을 수 있어요. 배달의민족 화면만, 담는 동안에만 읽어요.",
    a11yOpen: '접근성 설정 열기',
    noBaemin: '배달의민족 앱을 설치해야 담을 수 있어요',
    footnote: '이 설정은 이 폰에만 저장되고, 로그아웃하면 모두 꺼져요.',
    allOff: '모두 끄기',
    allOffDone: '모두 껐어요. 기다리던 일도 하지 않아요',
  },
  en: {
    title: 'Let AI do it on my phone',
    intro:
      "Choose what Mom & Dad AI can do on this phone. It only does what you turn on, and you can't turn things on by voice. Texts and calls still ask you every time.",
    section: 'What it can do',
    items: {
      sms: [
        'Send texts',
        "Writes a text from what you said and sends it after you confirm. The recipient is found in this phone's contacts, and numbers never leave the phone.",
      ],
      call: [
        'Make calls',
        'Say a name and it finds the contact, checks with you, then opens the call screen. Numbers never leave the phone.',
      ],
      aiCall: [
        'Let AI make the call',
        "AI calls, passes on your message, and tells you the answer. This phone doesn't place the call. The person's number, your message, and what is said go to our server and the calling provider (한국AI통신). Calls aren't recorded, but the provider keeps a transcript for 30 days.",
      ],
      openApp: [
        'Open other apps',
        'Opens the right screen in maps, taxi, train, video, shopping, and restaurant apps. Only the destination or search words are passed on. You book, hail, or pay yourself.',
      ],
      deliveryCart: [
        'Add delivery menu items (demo)',
        "Adds items to a delivery app's cart and stops right before ordering. It never presses order or pay.",
      ],
    },
    confirmTitle: (name: string) => `Turn on '${name}'?`,
    turnOn: 'Turn on',
    cancel: 'Cancel',
    turnedOn: (name: string) => `'${name}' is on`,
    deniedTitle: 'Contacts access needed',
    deniedBody:
      "It wasn't turned on because contacts access is off. Allow contacts in Settings, then try again.",
    openSettings: 'Open Settings',
    a11yTitle: 'Turn on accessibility too',
    a11yBody:
      "Turn on '엄마왔다 배달 메뉴 담기' in Settings > Accessibility to add items. It reads only Baemin, and only while adding.",
    a11yOpen: 'Open accessibility settings',
    noBaemin: 'Install Baemin to add items',
    footnote: 'These settings stay on this phone only and all turn off when you log out.',
    allOff: 'Turn all off',
    allOffDone: "All off. Anything waiting won't run",
  },
  ja: {
    title: 'スマホで代わりにやる',
    intro:
      'ママパパAIがこのスマホで代わりにすることを選びます。オンにしたことだけを行い、声ではオンにできません。オンでもメッセージと電話は毎回確認します。',
    section: 'できること',
    items: {
      sms: [
        'メッセージを送る',
        '話した内容でメッセージを書いて見せ、確認したら送ります。宛先はこのスマホの連絡先から探し、番号は外に送りません。',
      ],
      call: [
        '電話をかける',
        '名前を言うと連絡先から探し、確認してから電話画面を開きます。番号は外に送りません。',
      ],
      aiCall: [
        'AIが代わりに電話',
        'AIが電話して用件を伝え、返事を知らせます。このスマホからはかけません。選んだ人の番号、伝える内容、会話の内容がサーバーと電話会社（한국AI통신）に送られます。録音はしませんが、会社が書き起こした文章は30日間保管されます。',
      ],
      openApp: [
        'ほかのアプリを開く',
        '経路・タクシー・電車・動画・ショッピング・お店探しアプリの必要な画面を開きます。目的地や検索語だけを渡し、予約・配車・支払いはご自身で押します。',
      ],
      deliveryCart: [
        'デリバリーのメニューを入れる（デモ用）',
        'デリバリーアプリのカートにメニューを入れ、注文の直前で止まります。注文と支払いは押しません。',
      ],
    },
    confirmTitle: (name: string) => `「${name}」をオンにしますか？`,
    turnOn: 'オンにする',
    cancel: 'キャンセル',
    turnedOn: (name: string) => `「${name}」をオンにしました`,
    deniedTitle: '連絡先の許可が必要です',
    deniedBody:
      '許可がないためオンにしませんでした。設定で連絡先を許可してから、もう一度オンにしてください。',
    openSettings: '設定を開く',
    a11yTitle: 'ユーザー補助もオンにしてください',
    a11yBody:
      '設定 > ユーザー補助で「엄마왔다 배달 메뉴 담기」をオンにすると入れられます。ペミンの画面だけを、入れている間だけ読みます。',
    a11yOpen: 'ユーザー補助の設定を開く',
    noBaemin: 'ペミンのアプリをインストールすると入れられます',
    footnote: 'この設定はこのスマホにだけ保存され、ログアウトするとすべてオフになります。',
    allOff: 'すべてオフ',
    allOffDone: 'すべてオフにしました。待っていたことも実行しません',
  },
});
