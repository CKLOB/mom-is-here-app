import { inviteHref, parseInviteLink } from '@/entities/connection';

export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    if (/^kakao[0-9a-z]+:\/\/oauth/i.test(path) || /^\/*oauth(\?|$)/i.test(path)) return null;
    // 초대 링크는 코드가 경로에 있어 /invite/[who]가 코드를 이름으로 읽는다. 수락 화면 경로로 바꾼다
    const invite = parseInviteLink(path);
    return invite ? inviteHref(invite) : path;
  } catch {
    return path;
  }
}
