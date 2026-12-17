// 디자인 확인용 목데이터. 기준일: 2026-12-04 (금)

export const TODAY_LABEL = '12월 4일 금요일';

export const user = {
  name: '한국',
  since: '독립 8개월차',
  region: '서울 마포구',
};

export type StyleId = 'gentle' | 'careful' | 'cheerful' | 'practical';

export const styles: { id: StyleId; name: string; desc: string; sample: string }[] = [
  {
    id: 'gentle',
    name: '부드러운 안내',
    desc: '다정하게, 부담 없이',
    sample: '오늘 오후에 비 온대. 나갈 때 우산 하나 챙겨 가면 좋겠어.',
  },
  {
    id: 'careful',
    name: '꼼꼼형',
    desc: '빠짐없이 하나씩',
    sample: '오후 3시부터 강수확률 60%야. 우산, 여벌 양말, 휴대폰 충전 확인하자.',
  },
  {
    id: 'cheerful',
    name: '유쾌형',
    desc: '가볍고 재밌게',
    sample: '오늘의 패션 완성템은 우산! 비 맞은 생쥐 모드는 사양할게.',
  },
  {
    id: 'practical',
    name: '실용형',
    desc: '짧고 핵심만',
    sample: '15시 이후 비 60%. 우산 챙기기.',
  },
];

export type CalEvent = {
  id: string;
  day: number;
  time: string;
  title: string;
  place?: string;
  note?: string;
};

export const events: CalEvent[] = [
  { id: 'e1', day: 4, time: '10:00', title: '팀 회의', place: '온라인' },
  {
    id: 'e2',
    day: 4,
    time: '19:00',
    title: '강현이랑 저녁',
    place: '홍대입구역',
    note: '귀가 늦어지면 분리수거 전에 하고 나가기',
  },
  { id: 'e3', day: 5, time: '13:00', title: '자전거 수리 맡기기', place: '동네 자전거포' },
  {
    id: 'e4',
    day: 7,
    time: '08:30',
    title: '건강검진',
    place: '마포 연세내과',
    note: '전날 21시 이후 금식',
  },
  { id: 'e5', day: 10, time: '18:00', title: '관리비 납부 마감' },
  { id: 'e6', day: 13, time: '12:00', title: '엄마 생신', note: '선물 준비' },
  { id: 'e7', day: 19, time: '15:00', title: '집주인 계약 연장 통화' },
];

export type Basis = 'observed' | 'estimated';

export type Pattern = { id: string; label: string; value: string; basis: Basis };

export const patterns: Pattern[] = [
  { id: 'p1', label: '평일 기상', value: '오전 7시 30분 전후', basis: 'observed' },
  { id: 'p2', label: '빨래 주기', value: '6~7일에 한 번, 주로 주말', basis: 'estimated' },
  { id: 'p3', label: '장보기', value: '수요일 퇴근길', basis: 'estimated' },
  { id: 'p4', label: '분리수거', value: '화·금 아침 (지난주 금요일 건너뜀)', basis: 'observed' },
  { id: 'p5', label: '집밥', value: '주 3회, 저녁 위주', basis: 'estimated' },
];

export const pantryCheck = [
  { id: 'k1', name: '김치', note: '김치찌개에 필요해요' },
  { id: 'k2', name: '고춧가루', note: '김치찌개에 필요해요' },
  { id: 'k3', name: '참기름', note: '지난달 구매 · 남았을까요?' },
];

/** checked: 출처 내용을 마지막으로 확인한 날짜 (서버 KnowledgeResDto.lastVerifiedAt) */
export type Source = { type: 'common' | 'family' | 'community'; label: string; checked?: string };

export type Recipe = {
  id: string;
  title: string;
  by: string;
  minutes: number;
  serves: string;
  ingredients: { name: string; qty: string; have: boolean }[];
  steps: string[];
  memo?: string;
  source: Source;
};

export type Tip = {
  id: string;
  author: string;
  title: string;
  body: string;
  category: string;
  saves: number;
  verified: boolean;
  saved?: boolean;
};

export type Person = {
  id: string;
  name: string;
  relation: string;
  status: 'connected' | 'invited';
  clone?: 'active' | 'interview' | 'none';
  voice?: boolean;
  share: string;
  /** 공유 권한: 내 소식 보기 · 질문 주고받기 · 가족 노하우 보기 */
  perms: { feed: boolean; ask: boolean; knowhow: boolean };
  since: string;
};

export type Post = {
  id: string;
  author: string;
  mine?: boolean;
  time: string;
  text: string;
  photo?: { label: string };
  audience: string;
  reactions: { name: string; text: string }[];
};

export const posts: Post[] = [
  {
    id: 'f1',
    author: '한국',
    mine: true,
    time: '어제 저녁',
    text: '엄마 레시피로 김치찌개 처음 성공! 김치가 덜 시어서 식초 반 숟갈 넣었어.',
    photo: { label: '김치찌개' },
    audience: '엄마, 아빠, 문강현',
    reactions: [
      { name: '엄마', text: '오 색 잘 나왔네. 두부는 나중에 넣었지?' },
      { name: '문강현', text: '다음에 해줘' },
    ],
  },
  {
    id: 'f2',
    author: '엄마',
    time: '2일 전',
    text: '베란다 국화 폈다. 너 이사 간 집에도 화분 하나 들여.',
    photo: { label: '국화 화분' },
    audience: '가족',
    reactions: [{ name: '한국', text: '나 화분 있어! 물 잘 주고 있음' }],
  },
  {
    id: 'f3',
    author: '한국',
    mine: true,
    time: '5일 전',
    text: '처음으로 이불 빨래 함. 건조기 없이 말리는 데 이틀 걸림…',
    audience: '엄마',
    reactions: [],
  },
];

export type Question = {
  id: string;
  to: string;
  text: string;
  status: 'waiting' | 'answered';
  asked: string;
  answer?: string;
  addedToFamily?: boolean;
  /** 자녀가 가족 노하우 저장을 요청했고 답한 부모의 동의를 기다리는 중 (CON-03) */
  familyRequested?: boolean;
};

export const quickAsks = [
  '흰 옷이 누렇게 변했어',
  '오늘 뭐 해야 돼?',
  '이불 빨래 주기',
  '무생채 물 안 생기게',
  '열 나고 어지러워',
];

export const pastChats = [
  {
    id: 'h1',
    title: '김치찌개 재료 · 장보기',
    last: '돼지고기 앞다리살 300g, 두부 반 모…',
    when: '오늘',
  },
  {
    id: 'h2',
    title: '패딩 세탁기에 돌려도 돼?',
    last: '울 코스에 중성세제, 지퍼는 다 잠가',
    when: '11월 28일',
  },
  {
    id: 'h3',
    title: '이사 첫 주 체크리스트',
    last: '전입신고는 14일 안에 해야 해',
    when: '11월 20일',
  },
  {
    id: 'h4',
    title: '곰팡이 제거 방법',
    last: '락스는 꼭 환기하면서 물에 희석해서',
    when: '11월 12일',
  },
];

export const cloneSteps = [
  { key: 'invite', title: '초대·동의', desc: '부모가 초대를 수락하고 이용 범위에 동의해요' },
  {
    key: 'interview',
    title: 'AI 인터뷰',
    desc: '생활 방식, 자주 하는 조언, 말투를 질문으로 정리해요',
  },
  { key: 'review', title: '프로필 검토', desc: '분석된 내용을 부모가 직접 보고 고치거나 지워요' },
  { key: 'active', title: '활성화', desc: '승인된 내용만 답변에 쓰여요' },
];

export type Noti = {
  id: string;
  group: '오늘' | '어제' | '이번 주';
  kind: 'care' | 'family' | 'ai' | 'routine';
  title: string;
  body: string;
  time: string;
  to: string;
};

export const notis: Noti[] = [
  {
    id: 'n1',
    group: '오늘',
    kind: 'care',
    title: '15시부터 비가 와요',
    body: '저녁 약속 갈 때 우산 챙겨. 현관에 미리 꺼내 두자.',
    time: '오전 8:00',
    to: '/',
  },
  {
    id: 'n2',
    group: '오늘',
    kind: 'routine',
    title: '오늘은 분리수거 배출일',
    body: '금요일 배출이라 약속 가기 전에 내놓으면 돼요.',
    time: '오전 8:00',
    to: '/?tab=routine',
  },
  {
    id: 'n3',
    group: '오늘',
    kind: 'family',
    title: '문강현님이 댓글을 남겼어요',
    body: '"다음에 해줘" · 김치찌개 글',
    time: '오전 7:42',
    to: '/family?tab=feed',
  },
  {
    id: 'n4',
    group: '어제',
    kind: 'family',
    title: '엄마가 노하우 저장에 동의했어요',
    body: '패딩 세탁 방법이 가족 노하우에 저장됐어요.',
    time: '오후 9:10',
    to: '/knowhow?tab=recipe',
  },
  {
    id: 'n5',
    group: '어제',
    kind: 'routine',
    title: '빨래 돌린 지 7일째예요',
    body: '아직 괜찮으면 내일로 미뤄도 돼요.',
    time: '오후 7:30',
    to: '/?tab=routine',
  },
  {
    id: 'n6',
    group: '이번 주',
    kind: 'ai',
    title: '아빠 AI 인터뷰가 멈춰 있어요',
    body: '12/20 답함 · 이어하기 알림을 보내볼까요?',
    time: '12월 2일',
    to: '/family/clone',
  },
  {
    id: 'n7',
    group: '이번 주',
    kind: 'family',
    title: '엄마가 답장했어요',
    body: '무생채 할 때 물이 많이 나와요',
    time: '12월 2일',
    to: '/family',
  },
];

export const terms = [
  {
    id: 'service',
    label: '서비스 이용약관',
    required: true,
    body: '엄마왔다는 1인 가구의 생활 관리를 돕는 서비스예요. 서비스 안의 정보는 참고용이며, 결제·의료·법률 판단은 앱 밖의 전문 기관을 이용해 주세요.',
  },
  {
    id: 'privacy',
    label: '개인정보 수집·이용',
    required: true,
    body: '로그인한 소셜 계정의 회원 번호·이름(이메일은 동의한 경우만), 생활 루틴, 할 일 완료 기록을 수집해 오늘 할 일과 알림을 만드는 데만 써요. 탈퇴하면 소셜 계정 연결을 끊고 30일 안에 모두 지워요.',
  },
  {
    id: 'age',
    label: '만 14세 이상이에요',
    required: true,
    body: '만 14세 미만은 보호자 동의 없이 가입할 수 없어요.',
  },
  {
    id: 'ai',
    label: 'AI 답변 안내 확인',
    required: true,
    body: '엄빠 AI는 AI예요. 실제 부모를 대신하지 않고, 틀릴 수 있어요. 건강·응급 상황은 119나 전문 기관에 먼저 연락해 주세요.',
  },
  {
    id: 'marketing',
    label: '혜택·이벤트 알림 받기',
    required: false,
    body: '새 기능과 이벤트 소식을 알림으로 보내요. 언제든 끌 수 있어요.',
  },
] as const;

/** 내가 쓴 생활 팁: 운영자 검토 상태 (서버 KNW-04 · 검토 전/게시/숨김) */
export type MyTip = {
  id: string;
  title: string;
  body: string;
  category: string;
  status: 'review' | 'posted' | 'hidden';
  when: string;
  reason?: string;
  saves?: number;
};

export const myTips: MyTip[] = [
  {
    id: 'mt1',
    title: '수건 쉰내는 식초 한 컵',
    body: '헹굼 단계에 식초 한 컵 넣으면 냄새가 빠져요.',
    category: '세탁',
    status: 'posted',
    when: '11월 20일',
    saves: 41,
  },
  {
    id: 'mt2',
    title: '원룸 결로엔 가구를 벽에서 띄우기',
    body: '벽에서 5cm만 띄워도 곰팡이가 덜 생겨요.',
    category: '주거',
    status: 'review',
    when: '어제',
  },
  {
    id: 'mt3',
    title: '우리 동네 분리수거 요일 정리',
    body: '○○빌라 앞은 화·금 저녁 8시 이후에 내놓으면 돼요.',
    category: '주거',
    status: 'hidden',
    when: '11월 29일',
    reason: '사는 곳을 알 수 있는 내용이 있어서 숨겼어요',
  },
];

/** 음성 데이터: 기본은 글로 바꾼 뒤 음성을 바로 지움. 남는 건 글 기록뿐 */
export type VoiceLog = { id: string; kind: string; text: string; when: string };
export const voiceLogs: VoiceLog[] = [
  { id: 'v1', kind: '음성 질문', text: '“패딩 세탁기에 돌려도 돼?”', when: '오늘 오전 8:12' },
  {
    id: 'v2',
    kind: '음성 질문',
    text: '“김치볶음밥 어떻게 해?”',
    when: '어제 오후 7:40',
  },
  { id: 'v3', kind: '음성 질문', text: '“이불 빨래 얼마나 자주 해?”', when: '12월 1일' },
];

export const districts = [
  '서울 마포구',
  '서울 서대문구',
  '서울 은평구',
  '서울 관악구',
  '경기 고양시',
  '광주 광산구',
];

/** 휴대폰 권한: 필요한 순간에 하나씩 요청, 거절해도 대체 경로가 있음 */
export type Perm = 'ask' | 'granted' | 'denied';
export type PermKey = 'mic' | 'calendar' | 'push';
export const permInfo: Record<
  PermKey,
  { title: string; icon: 'microphone' | 'clock' | 'bell'; why: string; without: string }
> = {
  mic: {
    title: '마이크',
    icon: 'microphone',
    why: '음성 질문을 할 때만 써요',
    without: '키보드로 물어볼 수 있어요',
  },
  calendar: {
    title: '캘린더',
    icon: 'clock',
    why: '일정 제목과 시간만 읽어 준비물을 챙겨요',
    without: '일정을 직접 넣을 수 있어요',
  },
  push: {
    title: '알림',
    icon: 'bell',
    why: '할 일 차례, 날씨, 가족 답장을 알려줘요',
    without: '앱을 열면 알림 목록에서 볼 수 있어요',
  },
};
