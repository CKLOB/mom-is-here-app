import { ApiError } from '@/shared/api';

export type InviteLinkType = 'parent' | 'sibling' | 'friend';
export type InviteLink = { code: string; type: InviteLinkType };

/** app/invite 아래에 실제 화면으로 있는 이름. 초대 코드로 보지 않는다 */
const ROUTES = new Set(['mom', 'dad', 'parent', 'friend']);

/**
 * 서버가 공유하는 초대 링크(`https://…/invite/<코드>?type=…`)와
 * 웹 안내 페이지의 앱 열기 링크(`ummawatda://invite/<코드>?type=…`)를 읽는다.
 * 시스템이 넘기는 값이 전체 URL일 수도, 경로만일 수도 있어 둘 다 받는다.
 */
export function parseInviteLink(url: string): InviteLink | null {
  let rest = url.trim();
  const scheme = /^([a-z][a-z0-9+.-]*):\/\//i.exec(rest);
  if (scheme) {
    rest = rest.slice(scheme[0].length);
    // https 링크는 호스트를 떼고, 커스텀 스킴은 `invite`가 호스트 자리에 온다
    if (/^https?$/i.test(scheme[1])) rest = rest.replace(/^[^/?#]*/, '');
  }
  const m = /^\/*invite\/([^/?#]+)\/?(?:\?([^#]*))?(?:#.*)?$/i.exec(rest);
  if (!m) return null;
  const code = decodeURIComponent(m[1]);
  const query = m[2] ?? '';
  if (ROUTES.has(code.toLowerCase()) || /(?:^|&)code=/.test(query)) return null;
  const type = /(?:^|&)type=([^&]*)/.exec(query)?.[1];
  return { code, type: type === 'sibling' || type === 'friend' ? type : 'parent' };
}

/** 초대 수락 화면 경로. 부모님 초대와 형제자매·친구 초대는 화면이 다르다 */
export function inviteHref({ code, type }: InviteLink) {
  const c = encodeURIComponent(code);
  return type === 'parent' ? `/invite/parent?code=${c}` : `/invite/friend?code=${c}&type=${type}`;
}

/** 없는 코드(404)나 만료·이미 처리된 초대(410)라 더 쓸 수 없는지 */
export const isInviteGone = (e: unknown) =>
  e instanceof ApiError && (e.status === 404 || e.status === 410);
