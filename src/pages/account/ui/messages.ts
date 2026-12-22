import { defineMessages } from '@/shared/lib/i18n';

export const messages = defineMessages({
  ko: {
    title: '로그인 계정',
    method: '로그인 방식',
    loggedInWith: (p: string) => `${p}로 로그인`,
    name: '이름',
    email: '이메일',
    notProvided: '제공되지 않았어요',
  },
  en: {
    title: 'Login account',
    method: 'Login method',
    loggedInWith: (p: string) => `Logged in with ${p}`,
    name: 'Name',
    email: 'Email',
    notProvided: 'Not provided',
  },
  ja: {
    title: 'ログインアカウント',
    method: 'ログイン方法',
    loggedInWith: (p: string) => `${p}でログイン`,
    name: '名前',
    email: 'メール',
    notProvided: '提供されていません',
  },
});
