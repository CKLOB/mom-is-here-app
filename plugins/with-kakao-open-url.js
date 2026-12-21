const { withAppDelegate } = require('@expo/config-plugins');

/**
 * @react-native-seoul/kakao-login의 config plugin은 AppDelegate의 application(_:open:options:)를
 * 찾아 카카오 콜백 처리를 끼워 넣는데, SDK 58 템플릿의 AppDelegate에는 이 함수가 없어서 아무것도 넣지 않는다.
 * 그러면 카카오톡에서 돌아온 주소가 카카오 SDK에 전달되지 않아 로그인이 끝나지 않는다.
 * 그래서 함수를 직접 추가한다 (카카오 주소가 아니면 기존 처리로 넘긴다).
 */
const IMPORT = 'import KakaoSDKAuth';
const MARKER = '// kakao-login: 카카오톡 로그인 콜백';
const OVERRIDE = `
  ${MARKER}
  public override func application(
    _ app: UIApplication,
    open url: URL,
    options: [UIApplication.OpenURLOptionsKey: Any] = [:]
  ) -> Bool {
    // 카카오 SDK가 초기화된 뒤(KAKAO_APP_KEY가 있을 때)에만 카카오 주소를 넘긴다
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
      // AppDelegate 클래스의 첫 함수 앞에 넣는다
      const at = src.indexOf('  public override func application(');
      if (at < 0)
        throw new Error('[with-kakao-open-url] AppDelegate에서 삽입 위치를 찾지 못했어요');
      src = src.slice(0, at) + OVERRIDE.trimStart().replace(/^/, '  ') + '\n' + src.slice(at);
    }
    c.modResults.contents = src;
    return c;
  });
