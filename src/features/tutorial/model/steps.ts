export type TabId = 'index' | 'parents' | 'knowhow' | 'family' | 'my';

export type TutorialStep = {
  title: string;
  body: string;
  /** 밝게 보여 줄 하단 탭. 없으면 화면 가운데 카드 */
  tab?: TabId;
  /** true면 그 탭을 직접 눌러야 다음으로 간다. false면 "다음" 버튼 */
  tap?: boolean;
};

/** 엄마가 탭을 하나씩 짚어 준다. 말투는 엄빠 AI와 같은 반말 */
export const STEPS: TutorialStep[] = [
  {
    title: '안녕, 나는 엄마야',
    body: '처음이니까 내가 앱을 구경시켜 줄게. 금방 끝나고, 언제든 건너뛸 수 있어.',
  },
  {
    title: '생활',
    body: '오늘 할 일이랑 일정, 날씨를 여기서 챙겨 줄게. 깜빡하기 쉬운 건 내가 먼저 말해 줄게.',
    tab: 'index',
  },
  {
    title: '엄빠',
    body: '궁금한 건 여기서 물어봐. 글로도 말로도 되고, 전화도 걸 수 있어. 한번 눌러 볼래?',
    tab: 'parents',
    tap: true,
  },
  {
    title: '노하우',
    body: '요리, 세탁, 청소 팁이랑 우리 집 레시피가 여기 모여 있어. 눌러 볼래?',
    tab: 'knowhow',
    tap: true,
  },
  {
    title: '가족',
    body: '부모님이나 형제를 초대하면 소식과 답장을 주고받을 수 있어. 눌러 볼래?',
    tab: 'family',
    tap: true,
  },
  {
    title: '마이',
    body: '말투, 알림, 계정은 여기서 바꿔. 눌러 볼래?',
    tab: 'my',
    tap: true,
  },
  {
    title: '다 봤어!',
    body: '이제 편하게 써 봐. 이 설명은 마이 > 설정에서 다시 볼 수 있어.',
  },
];
