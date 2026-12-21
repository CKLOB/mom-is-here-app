export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  try {
    if (/^kakao[0-9a-z]+:\/\/oauth/i.test(path) || /^\/*oauth(\?|$)/i.test(path)) return null;
    return path;
  } catch {
    return path;
  }
}
