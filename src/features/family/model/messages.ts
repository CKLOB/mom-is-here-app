import { defineMessages } from '@/shared/lib/i18n';

export const messages = defineMessages({
  ko: {
    name: { CHILD: '자녀', PARENT: '부모님', SIBLING: '형제자매', FRIEND: '친구', OTHER: '가족' },
    relation: { CHILD: '자녀', PARENT: '부모', SIBLING: '형제자매', FRIEND: '친구', OTHER: '가족' },
    shareDaily: '내 소식 공유 중',
    shareNone: '내 소식 공유 안 함',
    parent: '부모님',
    date: (m: number, d: number) => `${m}월 ${d}일`,
    justNow: '방금',
    minAgo: (n: number) => `${n}분 전`,
    hourAgo: (n: number) => `${n}시간 전`,
    yesterday: '어제',
    photo: '소식 사진',
  },
  en: {
    name: {
      CHILD: 'Child',
      PARENT: 'Parent',
      SIBLING: 'Sibling',
      FRIEND: 'Friend',
      OTHER: 'Family',
    },
    relation: {
      CHILD: 'Child',
      PARENT: 'Parent',
      SIBLING: 'Sibling',
      FRIEND: 'Friend',
      OTHER: 'Family',
    },
    shareDaily: 'Sharing my updates',
    shareNone: 'Not sharing my updates',
    parent: 'Parent',
    date: (m: number, d: number) => `${MONTHS[m - 1]} ${d}`,
    justNow: 'Just now',
    minAgo: (n: number) => `${n}m ago`,
    hourAgo: (n: number) => `${n}h ago`,
    yesterday: 'Yesterday',
    photo: 'Post photo',
  },
  ja: {
    name: { CHILD: '子ども', PARENT: '親', SIBLING: 'きょうだい', FRIEND: '友だち', OTHER: '家族' },
    relation: {
      CHILD: '子ども',
      PARENT: '親',
      SIBLING: 'きょうだい',
      FRIEND: '友だち',
      OTHER: '家族',
    },
    shareDaily: '自分の近況を共有中',
    shareNone: '自分の近況は共有しない',
    parent: '親',
    date: (m: number, d: number) => `${m}月${d}日`,
    justNow: 'たった今',
    minAgo: (n: number) => `${n}分前`,
    hourAgo: (n: number) => `${n}時間前`,
    yesterday: '昨日',
    photo: '投稿の写真',
  },
});

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
