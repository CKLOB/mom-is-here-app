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

export const weather = {
  temp: 3,
  low: -2,
  high: 6,
  summary: '흐리고 오후 비',
  rain: 60,
  hourly: [
    { t: '9시', temp: 1, rain: 10 },
    { t: '12시', temp: 5, rain: 20 },
    { t: '15시', temp: 6, rain: 60 },
    { t: '18시', temp: 4, rain: 70 },
    { t: '21시', temp: 2, rain: 30 },
  ],
};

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

export type Briefing = {
  id: string;
  kind: 'prep' | 'chore' | 'schedule';
  title: string;
  reason: string;
  basis: Basis;
  priority: 1 | 2 | 3;
};

export const briefings: Briefing[] = [
  {
    id: 'b1',
    kind: 'prep',
    title: '우산 챙기기',
    reason: '15시부터 강수확률 60% · 19시 홍대 약속',
    basis: 'observed',
    priority: 1,
  },
  {
    id: 'b2',
    kind: 'chore',
    title: '분리수거 내놓기',
    reason: '금요일 배출일 · 지난주 건너뜀',
    basis: 'observed',
    priority: 1,
  },
  {
    id: 'b3',
    kind: 'chore',
    title: '빨래 돌리기',
    reason: '마지막 세탁 7일 전 · 평소 주기 6~7일',
    basis: 'estimated',
    priority: 2,
  },
  {
    id: 'b4',
    kind: 'schedule',
    title: '일요일 21시부터 금식',
    reason: '12월 7일 월요일 건강검진',
    basis: 'observed',
    priority: 3,
  },
];

export type Chore = {
  id: string;
  name: string;
  cycle: string;
  last: string;
  next: string;
  dday: number;
  basis: Basis;
  area: '세탁' | '청소' | '주방' | '생활';
};

export const chores: Chore[] = [
  {
    id: 'c1',
    name: '분리수거',
    cycle: '매주 화·금',
    last: '12월 1일',
    next: '오늘',
    dday: 0,
    basis: 'observed',
    area: '생활',
  },
  {
    id: 'c2',
    name: '빨래',
    cycle: '7일마다',
    last: '11월 27일',
    next: '오늘',
    dday: 0,
    basis: 'estimated',
    area: '세탁',
  },
  {
    id: 'c3',
    name: '화장실 청소',
    cycle: '14일마다',
    last: '11월 21일',
    next: '내일',
    dday: 1,
    basis: 'observed',
    area: '청소',
  },
  {
    id: 'c4',
    name: '냉장고 정리',
    cycle: '14일마다',
    last: '11월 23일',
    next: '12월 7일',
    dday: 3,
    basis: 'observed',
    area: '주방',
  },
  {
    id: 'c5',
    name: '수건 교체',
    cycle: '3일마다',
    last: '12월 2일',
    next: '12월 5일',
    dday: 1,
    basis: 'estimated',
    area: '세탁',
  },
  {
    id: 'c6',
    name: '이불 빨래',
    cycle: '30일마다',
    last: '11월 10일?',
    next: '12월 10일',
    dday: 6,
    basis: 'estimated',
    area: '세탁',
  },
  {
    id: 'c7',
    name: '화분 물 주기',
    cycle: '5일마다',
    last: '12월 1일',
    next: '12월 6일',
    dday: 2,
    basis: 'observed',
    area: '생활',
  },
];

export type Pattern = { id: string; label: string; value: string; basis: Basis };

export const patterns: Pattern[] = [
  { id: 'p1', label: '평일 기상', value: '오전 7시 30분 전후', basis: 'observed' },
  { id: 'p2', label: '빨래 주기', value: '6~7일에 한 번, 주로 주말', basis: 'estimated' },
  { id: 'p3', label: '장보기', value: '수요일 퇴근길', basis: 'estimated' },
  { id: 'p4', label: '분리수거', value: '화·금 아침 (지난주 금요일 건너뜀)', basis: 'observed' },
  { id: 'p5', label: '집밥', value: '주 3회, 저녁 위주', basis: 'estimated' },
];

export type ShopItem = {
  id: string;
  name: string;
  qty: string;
  group: '식재료' | '생필품';
  from?: string;
  done?: boolean;
};

export const shopping: ShopItem[] = [
  { id: 's1', name: '돼지고기 앞다리살', qty: '300g', group: '식재료', from: '엄마 김치찌개' },
  { id: 's2', name: '두부', qty: '1모', group: '식재료', from: '엄마 김치찌개' },
  { id: 's3', name: '대파', qty: '1단', group: '식재료', from: '엄마 김치찌개' },
  { id: 's4', name: '계란', qty: '10구', group: '식재료' },
  { id: 's5', name: '우유', qty: '900ml', group: '식재료', done: true },
  { id: 's6', name: '종량제 봉투 20L', qty: '10매', group: '생필품', from: '분리수거' },
  { id: 's7', name: '세탁 세제', qty: '리필 1개', group: '생필품', from: '빨래' },
  { id: 's8', name: '휴지', qty: '30롤', group: '생필품', done: true },
];

export const pantryCheck = [
  { id: 'k1', name: '김치', note: '김치찌개에 필요해요' },
  { id: 'k2', name: '고춧가루', note: '김치찌개에 필요해요' },
  { id: 'k3', name: '참기름', note: '지난달 구매 · 남았을까요?' },
];

/** checked: 출처 내용을 마지막으로 확인한 날짜 (서버 KnowledgeResDto.lastVerifiedAt) */
export type Source = { type: 'common' | 'family' | 'community'; label: string; checked?: string };

export type Guide = {
  id: string;
  title: string;
  category: '요리' | '세탁' | '청소' | '주거' | '장보기';
  minutes: number;
  summary: string;
  tools: string[];
  steps: { title: string; body: string }[];
  source: Source;
  updated: string;
};

export const guides: Guide[] = [
  {
    id: 'g1',
    title: '흰 옷이 누렇게 변했을 때',
    category: '세탁',
    minutes: 40,
    summary: '과탄산소다로 불렸다가 세탁기에 돌리면 대부분 돌아와요.',
    tools: ['과탄산소다 2스푼', '40~60℃ 물', '대야', '고무장갑'],
    steps: [
      {
        title: '라벨부터 확인',
        body: '울·실크는 과탄산소다를 쓰면 상해요. 면·폴리 소재인지 확인해요.',
      },
      { title: '따뜻한 물에 녹이기', body: '40~60℃ 물 4L에 과탄산소다 2스푼을 완전히 녹여요.' },
      { title: '30분 담가두기', body: '옷이 물에 다 잠기게 눌러 두세요. 1시간을 넘기지 않아요.' },
      { title: '헹군 뒤 평소처럼 세탁', body: '가볍게 헹구고 세탁기에 넣어 일반 코스로 돌려요.' },
    ],
    source: { type: 'common', label: '한국소비자원 생활정보' },
    updated: '2026.10',
  },
  {
    id: 'g2',
    title: '욕실 실리콘 곰팡이 지우기',
    category: '청소',
    minutes: 20,
    summary: '락스 젤을 바르고 랩으로 덮어 두는 게 핵심이에요.',
    tools: ['락스 젤 또는 곰팡이 제거제', '키친타월', '랩', '마스크', '고무장갑'],
    steps: [
      { title: '환기부터', body: '창문을 열고 환풍기를 켜요. 다른 세제와 절대 섞지 않아요.' },
      { title: '제거제 바르기', body: '곰팡이 핀 실리콘 줄을 따라 제거제를 발라요.' },
      { title: '랩으로 덮기', body: '키친타월을 올리고 랩으로 덮어 2시간 둬요.' },
      { title: '물로 씻고 말리기', body: '충분히 헹군 뒤 마른 수건으로 물기를 닦아요.' },
    ],
    source: { type: 'common', label: '질병관리청 실내환경 안내' },
    updated: '2026.08',
  },
  {
    id: 'g3',
    title: '헷갈리는 분리수거 품목 정리',
    category: '주거',
    minutes: 5,
    summary: '컵라면 용기, 아이스팩, 영수증처럼 헷갈리는 것만 모았어요.',
    tools: ['종량제 봉투', '투명 페트 전용 봉투'],
    steps: [
      {
        title: '컵라면 용기',
        body: '씻어서 말리면 플라스틱 또는 스티로폼, 기름이 안 지워지면 일반쓰레기.',
      },
      {
        title: '아이스팩',
        body: '물 성분이면 물은 하수구에, 비닐은 비닐류로. 젤 타입은 통째로 종량제.',
      },
      { title: '영수증', body: '감열지라 재활용이 안 돼요. 일반쓰레기로.' },
      { title: '투명 페트병', body: '라벨을 떼고 찌그러뜨려 뚜껑을 닫아 전용 봉투로.' },
    ],
    source: { type: 'common', label: '환경부 분리배출 가이드' },
    updated: '2026.11',
  },
  {
    id: 'g4',
    title: '자취 첫 장보기 체크리스트',
    category: '장보기',
    minutes: 10,
    summary: '처음엔 오래가는 기본 양념부터. 신선식품은 3일치만.',
    tools: ['장바구니', '냉장고 사진'],
    steps: [
      {
        title: '냉장고 사진 찍기',
        body: '마트 가기 전에 냉장고 안을 찍어 두면 중복 구매가 줄어요.',
      },
      { title: '기본 양념', body: '간장, 고추장, 된장, 식용유, 소금, 설탕부터.' },
      { title: '오래가는 식재료', body: '계란, 양파, 감자, 냉동만두, 김.' },
      { title: '신선식품은 조금만', body: '채소·고기는 3일 안에 먹을 양만 사요.' },
    ],
    source: { type: 'common', label: '식품의약품안전처 식생활 정보' },
    updated: '2026.09',
  },
  {
    id: 'g5',
    title: '전기요금 아끼는 겨울 난방',
    category: '주거',
    minutes: 5,
    summary: '보일러는 외출 모드, 문풍지와 러그로 체감 온도를 올려요.',
    tools: ['문풍지', '러그', '내복'],
    steps: [
      {
        title: '외출 모드 활용',
        body: '잠깐 나갈 땐 끄지 말고 외출 모드로. 다시 데우는 데 더 들어요.',
      },
      { title: '바닥 러그 깔기', body: '바닥 냉기를 막으면 설정 온도를 1~2도 낮춰도 따뜻해요.' },
      { title: '창틀 문풍지', body: '외풍이 들어오는 창틀과 현관에 붙여요.' },
    ],
    source: { type: 'common', label: '한국에너지공단' },
    updated: '2026.11',
  },
];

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

export const recipes: Recipe[] = [
  {
    id: 'r1',
    title: '엄마 김치찌개',
    by: '엄마',
    minutes: 30,
    serves: '2인분',
    ingredients: [
      { name: '신김치', qty: '1/4포기', have: true },
      { name: '돼지고기 앞다리살', qty: '300g', have: false },
      { name: '두부', qty: '1/2모', have: false },
      { name: '대파', qty: '1/2대', have: false },
      { name: '고춧가루', qty: '1큰술', have: true },
      { name: '설탕', qty: '1/2작은술', have: true },
    ],
    steps: [
      '냄비에 기름 조금 두르고 돼지고기를 먼저 볶아.',
      '고기 겉이 하얘지면 김치 넣고 5분 더 볶아. 여기서 설탕 조금.',
      '물 2컵 붓고 센 불에서 끓으면 중불로 15분.',
      '두부, 대파 넣고 5분만 더. 간은 김치 국물로 맞춰.',
    ],
    memo: '김치가 덜 시었으면 식초 반 숟갈. 이건 외할머니 방식이야.',
    source: { type: 'family', label: '엄마가 승인한 레시피' },
  },
  {
    id: 'r2',
    title: '아빠 계란말이',
    by: '아빠',
    minutes: 15,
    serves: '1~2인분',
    ingredients: [
      { name: '계란', qty: '4개', have: false },
      { name: '당근', qty: '1/4개', have: true },
      { name: '쪽파', qty: '2대', have: false },
      { name: '소금', qty: '한 꼬집', have: true },
    ],
    steps: [
      '계란 풀고 다진 채소, 소금 넣어 섞기.',
      '약불 팬에 1/3만 붓고 반쯤 익으면 말기.',
      '남은 계란 나눠 부으며 같은 방법으로 말기.',
    ],
    memo: '불은 무조건 약불. 급하면 다 탄다.',
    source: { type: 'family', label: '아빠 답변에서 추가됨' },
  },
  {
    id: 'r3',
    title: '간장 계란밥',
    by: '공통 레시피',
    minutes: 5,
    serves: '1인분',
    ingredients: [
      { name: '밥', qty: '1공기', have: true },
      { name: '계란', qty: '1개', have: false },
      { name: '간장', qty: '1큰술', have: true },
      { name: '참기름', qty: '1작은술', have: true },
    ],
    steps: ['계란 프라이를 반숙으로 부쳐요.', '따뜻한 밥 위에 올리고 간장, 참기름을 둘러요.'],
    source: { type: 'common', label: '공통 레시피' },
  },
];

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

export const tips: Tip[] = [
  {
    id: 't1',
    author: '자취 3년차',
    title: '양파 썰 때 눈 안 매운 법',
    body: '썰기 전에 10분 냉장고에 넣어 두면 훨씬 덜 매워요. 칼이 잘 들면 더 좋아요.',
    category: '요리',
    saves: 1284,
    verified: true,
  },
  {
    id: 't2',
    author: '원룸살이',
    title: '빨래 냄새는 세탁조 청소부터',
    body: '한 달에 한 번 세탁조 클리너 돌리니까 쉰내가 사라졌어요.',
    category: '세탁',
    saves: 932,
    verified: true,
  },
  {
    id: 't3',
    author: '모락모락',
    title: '밥은 한 번에 지어서 냉동',
    body: '1공기씩 랩으로 싸서 얼려두고 전자레인지 2분. 평일 저녁이 편해져요.',
    category: '요리',
    saves: 2051,
    verified: false,
  },
  {
    id: 't4',
    author: '깔끔쟁이',
    title: '배수구 냄새엔 베이킹소다+식초',
    body: '베이킹소다 반 컵 넣고 식초 한 컵, 30분 뒤 뜨거운 물. 일주일에 한 번.',
    category: '청소',
    saves: 677,
    verified: false,
  },
];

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

export const people: Person[] = [
  {
    id: 'u1',
    name: '엄마',
    relation: '부모',
    status: 'connected',
    clone: 'active',
    voice: false,
    share: '일상 공유, 질문',
    perms: { feed: true, ask: true, knowhow: true },
    since: '2026.04.12',
  },
  {
    id: 'u2',
    name: '아빠',
    relation: '부모',
    status: 'connected',
    clone: 'interview',
    share: '일상 공유, 질문',
    perms: { feed: true, ask: true, knowhow: true },
    since: '2026.04.12',
  },
  {
    id: 'u3',
    name: '문강현',
    relation: '동생',
    status: 'connected',
    share: '일상 공유',
    perms: { feed: true, ask: false, knowhow: false },
    since: '2026.06.03',
  },
  {
    id: 'u4',
    name: '문강현',
    relation: '친구',
    status: 'invited',
    share: '수락 대기 중',
    perms: { feed: true, ask: false, knowhow: false },
    since: '2026.12.03',
  },
];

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
};

export const questions: Question[] = [
  {
    id: 'q1',
    to: '엄마',
    text: '무생채 할 때 무에서 물 너무 많이 나오는데 어떻게 해?',
    status: 'answered',
    asked: '12월 2일',
    answer: '소금에 10분 절였다가 물기 꽉 짜고 양념해. 식초는 마지막에.',
    addedToFamily: false,
  },
  {
    id: 'q2',
    to: '아빠',
    text: '자전거 체인에서 소리 나는데 기름 아무거나 발라도 돼?',
    status: 'waiting',
    asked: '오늘 오전',
  },
  {
    id: 'q3',
    to: '엄마',
    text: '패딩 세탁기에 돌려도 돼?',
    status: 'answered',
    asked: '11월 28일',
    answer: '울 코스, 중성세제, 지퍼 다 잠그고. 말릴 때 테니스공 넣고 두드려.',
    addedToFamily: true,
  },
];

export type ChatMsg = {
  id: string;
  from: 'me' | 'ai';
  text: string;
  sources?: Source[];
  actions?: { label: string; to: string }[];
  askParent?: boolean;
  failed?: string;
  safety?: boolean;
};

export const initialChat: ChatMsg[] = [
  {
    id: 'm1',
    from: 'ai',
    text: '한국아, 오늘 오후에 비 온대. 저녁 약속 갈 때 우산 꼭 챙겨. 분리수거도 오늘이야.',
    sources: [{ type: 'common', label: '기상청 · 마포구' }],
  },
  { id: 'm2', from: 'me', text: '오늘 저녁에 김치찌개 해먹고 싶은데 뭐 사야 돼?' },
  {
    id: 'm3',
    from: 'ai',
    text: '엄마 레시피 기준으로 김치, 고춧가루, 설탕은 집에 있어. 돼지고기 앞다리살 300g, 두부 반 모, 대파만 사면 돼. 고기를 먼저 볶다가 김치를 넣는 게 엄마 방식이야.',
    sources: [
      { type: 'family', label: '엄마 김치찌개 (엄마 승인)' },
      { type: 'common', label: '보유 물품: 사용자 확인' },
    ],
    actions: [
      { label: '레시피 보기', to: '/knowhow/recipe/r1' },
      { label: '장보기 목록 확인', to: '/shopping' },
    ],
  },
];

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

export const momProfile = {
  advice: [
    '밥은 거르지 마라',
    '빨래는 모아서 하지 말고 자주',
    '추우면 내복 입어, 멋 부리다 감기 걸린다',
  ],
  tone: '다정하지만 짧게 말함 · "~해" 반말 · 걱정을 질문으로 표현',
  knowledge: ['김치찌개', '무생채', '패딩 세탁', '겨울 이불 관리'],
  interview: { done: 20, total: 20 },
};

export const dadInterview = { done: 12, total: 20 };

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
    body: '휴대폰 번호, 생활 루틴, 할 일 완료 기록을 수집해 오늘 할 일과 알림을 만드는 데만 써요. 탈퇴하면 30일 안에 모두 지워요.',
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
    kind: 'AI 통화 요약',
    text: '김치볶음밥 · 내일 치과 예약 확인',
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
export type PermKey = 'camera' | 'mic' | 'calendar' | 'push';
export const permInfo: Record<
  PermKey,
  { title: string; icon: 'camera' | 'microphone' | 'clock' | 'bell'; why: string; without: string }
> = {
  camera: {
    title: '카메라',
    icon: 'camera',
    why: '냉장고 사진으로 재료를 찾을 때만 써요',
    without: '재료를 직접 입력할 수 있어요',
  },
  mic: {
    title: '마이크',
    icon: 'microphone',
    why: '음성 질문과 AI 통화를 할 때만 써요',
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

export const interviewQs = [
  '자전거 체인에서 소리가 나면 어떻게 하라고 알려주고 싶으세요?',
  '자녀가 혼자 살면서 꼭 챙겼으면 하는 게 있나요?',
  '감기 기운이 있을 때 집에서 하는 방법이 있나요?',
  '겨울철 집 관리에서 제일 중요한 건 뭔가요?',
  '돈 관리는 어떻게 하라고 말해주고 싶으세요?',
  '자주 하시는 잔소리 한 가지를 알려주세요.',
  '고장 난 걸 고칠 때 먼저 확인하는 게 있나요?',
  '이사 간 집에서 제일 먼저 해야 할 일은 뭘까요?',
];
