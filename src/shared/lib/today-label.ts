const WEEK = ['일', '월', '화', '수', '목', '금', '토'];

export function todayLabel(now = new Date()): string {
  return `${now.getMonth() + 1}월 ${now.getDate()}일 ${WEEK[now.getDay()]}요일`;
}
