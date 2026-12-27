import type { WebDoc } from '@/shared/config';
import { defineMessages, useT } from '@/shared/lib/i18n';

import type { PermKey, StyleId } from './mock';

type Style = { id: StyleId; name: string; desc: string; sample: string };
type CloneStep = { key: 'invite' | 'interview' | 'review' | 'active'; title: string; desc: string };
type Term = { id: string; doc?: WebDoc; label: string; required: boolean; body: string };
type PermText = { title: string; why: string; without: string };

export const PERM_ICON: Record<PermKey, 'microphone' | 'clock' | 'bell'> = {
  mic: 'microphone',
  calendar: 'clock',
  push: 'bell',
};

const STYLE_IDS: StyleId[] = ['gentle', 'careful', 'cheerful', 'practical'];
const CLONE_KEYS: CloneStep['key'][] = ['invite', 'interview', 'review', 'active'];
const TERM_META: { id: string; doc?: WebDoc; required: boolean }[] = [
  { id: 'service', doc: 'terms', required: true },
  { id: 'privacy', doc: 'privacy', required: true },
  { id: 'age', required: true },
  { id: 'ai', doc: 'ai-notice', required: true },
];

const m = defineMessages({
  ko: {
    styles: [
      [
        '부드러운 안내',
        '다정하게, 부담 없이',
        '오늘 오후에 비 온대. 나갈 때 우산 하나 챙겨 가면 좋겠어.',
      ],
      [
        '꼼꼼형',
        '빠짐없이 하나씩',
        '오후 3시부터 강수확률 60%야. 우산, 여벌 양말, 휴대폰 충전 확인하자.',
      ],
      ['유쾌형', '가볍고 재밌게', '오늘의 패션 완성템은 우산! 비 맞은 생쥐 모드는 사양할게.'],
      ['실용형', '짧고 핵심만', '15시 이후 비 60%. 우산 챙기기.'],
    ],
    quickAsks: [
      '흰 옷이 누렇게 변했어',
      '오늘 뭐 해야 돼?',
      '이불 빨래 주기',
      '무생채 물 안 생기게',
      '열 나고 어지러워',
    ],
    cloneSteps: [
      ['초대·동의', '부모가 초대를 수락하고 이용 범위에 동의해요'],
      ['AI 인터뷰', '생활 방식, 자주 하는 조언, 말투를 질문으로 정리해요'],
      ['프로필 검토', '분석된 내용을 부모가 직접 보고 고치거나 지워요'],
      ['활성화', '승인된 내용만 답변에 쓰여요'],
    ],
    terms: [
      [
        '서비스 이용약관',
        '엄마왔다는 1인 가구의 생활 관리를 돕는 서비스예요. 서비스 안의 정보는 참고용이며, 결제·의료·법률 판단은 앱 밖의 전문 기관을 이용해 주세요.',
      ],
      [
        '개인정보 수집·이용',
        '로그인한 소셜 계정의 회원 번호·이름(이메일은 동의한 경우만), 생활 루틴, 할 일 완료 기록을 수집해 오늘 할 일과 알림을 만드는 데만 써요. AI 답변을 위해 질문과 대화 내용, 그리고 일정·할 일·장보기·집에 있는 재료·날씨 같은 생활 정보가 OpenGateway를 거쳐 OpenAI(미국)로 전달돼요. 냉장고 사진은 AI Hub(국내)로 가고, OpenAI가 처리하지 못할 때도 AI Hub가 대신 처리해요. 음성으로 묻거나 들을 때는 음성과 글이 ElevenLabs(미국)로 전달돼요. 탈퇴하면 소셜 계정 연결을 끊고 30일 안에 모두 지워요.',
      ],
      ['만 14세 이상이에요', '만 14세 미만은 보호자 동의 없이 가입할 수 없어요.'],
      [
        'AI 답변 안내 확인',
        '엄빠 AI는 AI예요. 실제 부모를 대신하지 않고, 틀릴 수 있어요. 질문과 대화 내용, 내 생활에 맞게 답하기 위한 일정·할 일·장보기 같은 생활 정보는 답변을 만드는 AI 서비스 업체(OpenGateway를 거쳐 OpenAI(미국), 실패하면 AI Hub, 음성은 ElevenLabs(미국))로 전달돼요. 건강·응급 상황은 119나 전문 기관에 먼저 연락해 주세요.',
      ],
    ],
    perms: {
      mic: ['마이크', '음성 질문을 할 때만 써요', '키보드로 물어볼 수 있어요'],
      calendar: ['캘린더', '일정 제목과 시간만 읽어 준비물을 챙겨요', '일정을 직접 넣을 수 있어요'],
      push: [
        '알림',
        '할 일 차례, 날씨, 가족 답장을 알려줘요',
        '앱을 열면 알림 목록에서 볼 수 있어요',
      ],
    },
    regions: {
      서울: '서울',
      부산: '부산',
      대구: '대구',
      인천: '인천',
      광주: '광주',
      대전: '대전',
      울산: '울산',
      세종: '세종',
      경기: '경기',
      강원: '강원',
      충북: '충북',
      충남: '충남',
      전북: '전북',
      전남: '전남',
      경북: '경북',
      경남: '경남',
      제주: '제주',
    },
    basisObserved: '기록',
    basisEstimated: '추정 · 확인해줘',
    sourceFamily: '가족',
    sourceCommon: '공통',
    sourceCommunity: '사용자',
    sourceWeb: '웹',
    checked: (d: string) => `· ${d} 확인`,
  },
  en: {
    styles: [
      [
        'Gentle',
        'Warm and easygoing',
        "It's going to rain this afternoon. Maybe take an umbrella when you head out.",
      ],
      [
        'Thorough',
        'Every detail, one by one',
        '60% chance of rain from 3 PM. Check your umbrella, spare socks and phone charge.',
      ],
      [
        'Cheerful',
        'Light and fun',
        "Today's must-have accessory: an umbrella! Let's skip the drowned-rat look.",
      ],
      ['Practical', 'Short and to the point', 'Rain 60% after 3 PM. Bring an umbrella.'],
    ],
    quickAsks: [
      'My white shirt turned yellow',
      'What should I do today?',
      'How often to wash bedding',
      'Keep radish salad from getting watery',
      "I have a fever and I'm dizzy",
    ],
    cloneSteps: [
      ['Invite & consent', 'Your parent accepts the invite and agrees to how it will be used'],
      ['AI interview', 'Questions capture their lifestyle, favorite advice and way of talking'],
      ['Profile review', 'Your parent reviews the results and edits or deletes anything'],
      ['Activate', 'Only approved content is used in answers'],
    ],
    terms: [
      [
        'Terms of Service',
        'Mom Is Here helps people who live alone manage daily life. Information in the app is for reference only. For payments, medical or legal decisions, please consult a professional outside the app.',
      ],
      [
        'Collection and use of personal information',
        'We collect your social account ID and name (email only if you agree), your routines and task history, and use them only to build your daily tasks and notifications. For AI answers, your questions and conversations, along with life info such as your schedule, tasks, shopping list, ingredients at home and weather, are sent to OpenAI (USA) through OpenGateway. Fridge photos go to AI Hub (Korea), which also steps in when OpenAI cannot respond. When you ask or listen by voice, the audio and text are sent to ElevenLabs (USA). When you delete your account, we disconnect your social account and erase everything within 30 days.',
      ],
      ['I am 14 or older', 'Users under 14 cannot sign up without a guardian’s consent.'],
      [
        'AI answer notice',
        'Mom & Dad AI is an AI. It does not replace your real parents and can make mistakes. Your questions and conversations, plus life info such as your schedule, tasks and shopping list so answers fit your life, are sent to the AI providers that create answers (OpenAI in the USA through OpenGateway, AI Hub if that fails, and ElevenLabs in the USA for voice). In a health emergency, contact emergency services or a professional first.',
      ],
    ],
    perms: {
      mic: ['Microphone', 'Used only when you ask by voice', 'You can type your question instead'],
      calendar: [
        'Calendar',
        'Reads only event titles and times to help you prepare',
        'You can add events yourself',
      ],
      push: [
        'Notifications',
        'Lets you know about tasks, weather and family replies',
        'You can see them in the notification list in the app',
      ],
    },
    regions: {
      서울: 'Seoul',
      부산: 'Busan',
      대구: 'Daegu',
      인천: 'Incheon',
      광주: 'Gwangju',
      대전: 'Daejeon',
      울산: 'Ulsan',
      세종: 'Sejong',
      경기: 'Gyeonggi',
      강원: 'Gangwon',
      충북: 'North Chungcheong',
      충남: 'South Chungcheong',
      전북: 'North Jeolla',
      전남: 'South Jeolla',
      경북: 'North Gyeongsang',
      경남: 'South Gyeongsang',
      제주: 'Jeju',
    },
    basisObserved: 'Logged',
    basisEstimated: 'Estimated · please check',
    sourceFamily: 'Family',
    sourceCommon: 'General',
    sourceCommunity: 'Community',
    sourceWeb: 'Web',
    checked: (d: string) => `· checked ${d}`,
  },
  ja: {
    styles: [
      [
        'やさしく案内',
        '親しみやすく、気軽に',
        '今日の午後は雨だって。出かけるとき傘を持っていくといいよ。',
      ],
      [
        '几帳面タイプ',
        '漏れなくひとつずつ',
        '午後3時から降水確率60%だよ。傘、替えの靴下、スマホの充電を確認しよう。',
      ],
      ['陽気タイプ', '軽く楽しく', '今日のコーデの決め手は傘！濡れネズミモードはお断り。'],
      ['実用タイプ', '短く要点だけ', '15時以降 雨60%。傘を持つこと。'],
    ],
    quickAsks: [
      '白い服が黄ばんじゃった',
      '今日は何をすればいい？',
      '布団を洗う頻度',
      '大根なますが水っぽくならないように',
      '熱があってめまいがする',
    ],
    cloneSteps: [
      ['招待・同意', '親が招待を受け入れ、利用範囲に同意します'],
      ['AIインタビュー', '暮らし方、よくするアドバイス、話し方を質問でまとめます'],
      ['プロフィール確認', '分析された内容を親が自分で確認し、修正・削除します'],
      ['有効化', '承認された内容だけが回答に使われます'],
    ],
    terms: [
      [
        '利用規約',
        'ママが来たは一人暮らしの生活管理を手伝うサービスです。サービス内の情報は参考用です。支払い・医療・法律の判断は、アプリ外の専門機関をご利用ください。',
      ],
      [
        '個人情報の収集・利用',
        'ログインしたソーシャルアカウントの会員番号・名前（メールは同意した場合のみ）、生活ルーティン、タスクの完了記録を収集し、今日のタスクと通知を作るためだけに使います。AIの回答のため、質問と会話の内容と、予定・タスク・買い物リスト・家にある食材・天気などの生活情報がOpenGatewayを経由してOpenAI（米国）に送られます。冷蔵庫の写真はAI Hub（韓国）に送られ、OpenAIが処理できないときもAI Hubが代わりに処理します。音声で質問・再生するときは音声とテキストがElevenLabs（米国）に送られます。退会するとソーシャルアカウントの連携を解除し、30日以内にすべて削除します。',
      ],
      ['14歳以上です', '14歳未満の方は保護者の同意なしに登録できません。'],
      [
        'AI回答についての確認',
        'ママパパAIはAIです。実際の親の代わりではなく、間違えることもあります。質問と会話の内容と、生活に合わせて答えるための予定・タスク・買い物リストなどの生活情報は、回答を作るAIサービス事業者（OpenGateway経由でOpenAI（米国）、失敗したときはAI Hub、音声はElevenLabs（米国））に送られます。健康上の緊急時は、まず救急や専門機関に連絡してください。',
      ],
    ],
    perms: {
      mic: ['マイク', '音声で質問するときだけ使います', 'キーボードで質問できます'],
      calendar: [
        'カレンダー',
        '予定のタイトルと時間だけを読んで準備物を確認します',
        '予定を自分で入力できます',
      ],
      push: [
        '通知',
        'タスクの時間、天気、家族からの返信をお知らせします',
        'アプリを開くとお知らせ一覧で確認できます',
      ],
    },
    regions: {
      서울: 'ソウル',
      부산: '釜山',
      대구: '大邱',
      인천: '仁川',
      광주: '光州',
      대전: '大田',
      울산: '蔚山',
      세종: '世宗',
      경기: '京畿',
      강원: '江原',
      충북: '忠清北道',
      충남: '忠清南道',
      전북: '全羅北道',
      전남: '全羅南道',
      경북: '慶尚北道',
      경남: '慶尚南道',
      제주: '済州',
    },
    basisObserved: '記録',
    basisEstimated: '推定 · 確認してね',
    sourceFamily: '家族',
    sourceCommon: '共通',
    sourceCommunity: 'ユーザー',
    sourceWeb: 'ウェブ',
    checked: (d: string) => `· ${d} 確認`,
  },
});

export const useDemoText = () => useT(m);

export function useStyles(): Style[] {
  return useT(m).styles.map(([name, desc, sample], i) => ({
    id: STYLE_IDS[i],
    name,
    desc,
    sample,
  }));
}

export const useQuickAsks = (): readonly string[] => useT(m).quickAsks;

export function useCloneSteps(): CloneStep[] {
  return useT(m).cloneSteps.map(([title, desc], i) => ({ key: CLONE_KEYS[i], title, desc }));
}

export function useTerms(): Term[] {
  return useT(m).terms.map(([label, body], i) => ({ ...TERM_META[i], label, body }));
}

export function usePermInfo(): Record<PermKey, PermText & { icon: (typeof PERM_ICON)[PermKey] }> {
  const p = useT(m).perms;
  const one = (k: PermKey) => {
    const [title, why, without] = p[k];
    return { title, why, without, icon: PERM_ICON[k] };
  };
  return { mic: one('mic'), calendar: one('calendar'), push: one('push') };
}

/** '서울' 또는 '서울 마포구' 같은 날씨 지역 코드를 보여줄 이름으로 바꾼다. 구·군 이름은 서버가 한국어로만 준다. */
export function useRegionLabel(): (region: string) => string {
  const r = useT(m).regions as Record<string, string>;
  return (region) => {
    const [sido = '', ...rest] = region.trim().split(/\s+/);
    const name = rest.join(' ');
    const sidoLabel = r[sido] ?? sido;
    return name && name !== '전체' ? `${sidoLabel} ${name}` : sidoLabel;
  };
}
