const { withAppDelegate } = require('@expo/config-plugins');

const IMPORT = 'import KakaoSDKAuth';
const MARKER = '// kakao-login: 카카오톡 로그인 콜백';
const OVERRIDE = `
  ${MARKER}
  public override func application(
    _ app: UIApplication,
    open url: URL,
    options: [UIApplication.OpenURLOptionsKey: Any] = [:]
  ) -> Bool {
    if url.scheme?.hasPrefix("kakao") == true,
      Bundle.main.object(forInfoDictionaryKey: "KAKAO_APP_KEY") != nil,
      AuthApi.isKakaoTalkLoginUrl(url)
    {
      return AuthController.handleOpenUrl(url: url)
    }
    return super.application(app, open: url, options: options)
  }
`;

module.exports = (config) =>
  withAppDelegate(config, (c) => {
    if (c.modResults.language !== 'swift') return c;
    let src = c.modResults.contents;
    if (!src.includes(IMPORT))
      src = src.replace(/(\n\s*)import React\n/, `$1import React\n${IMPORT}\n`);
    if (!src.includes(MARKER)) {
      const at = src.indexOf('  public override func application(');
      if (at < 0)
        throw new Error('[with-kakao-open-url] AppDelegate에서 삽입 위치를 찾지 못했어요');
      src = src.slice(0, at) + OVERRIDE.trimStart().replace(/^/, '  ') + '\n' + src.slice(at);
    }
    c.modResults.contents = src;
    return c;
  });
