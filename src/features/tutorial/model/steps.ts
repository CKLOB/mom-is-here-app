export type TabId = 'index' | 'parents' | 'knowhow' | 'family' | 'my';

export type TutorialStep = {
  tab?: TabId;
  tap?: boolean;
};

export const STEPS: TutorialStep[] = [
  {},
  { tab: 'index' },
  { tab: 'parents', tap: true },
  { tab: 'knowhow', tap: true },
  { tab: 'family', tap: true },
  { tab: 'my', tap: true },
  {},
];
