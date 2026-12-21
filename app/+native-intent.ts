/**
 * 카카오 로그인이 끝나고 앱으로 돌아올 때 `kakao<앱키>://oauth?code=...` 주소가 들어온다.
 * 카카오 SDK가 처리하는 주소인데 라우터가 화면 경로로 읽어 "Unmatched Route"가 뜨므로,
 * 화면 이동 없이 지금 화면에 그대로 둔다.
 */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    if (/^kakao[0-9a-z]+:\/\/oauth/i.test(path) || /^\/*oauth(\?|$)/i.test(path)) return null;
    return path;
  } catch {
    return path;
  }
}
