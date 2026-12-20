import { existsSync } from 'node:fs';

import type { ConfigContext, ExpoConfig } from 'expo/config';

// 키가 필요한 로그인 SDK 플러그인은 값을 환경변수로 받아 여기서 넣는다 (키를 저장소에 두지 않는다).
// 로컬은 .env, EAS 빌드는 EAS 환경변수/시크릿에 설정한다. .env.example 참고.
const KAKAO_NATIVE_APP_KEY = process.env.KAKAO_NATIVE_APP_KEY;
const GOOGLE_IOS_URL_SCHEME = process.env.GOOGLE_IOS_URL_SCHEME;

if (!KAKAO_NATIVE_APP_KEY || !GOOGLE_IOS_URL_SCHEME) {
  console.warn(
    '[app.config] KAKAO_NATIVE_APP_KEY 또는 GOOGLE_IOS_URL_SCHEME이 없어요. 로그인은 이 값 없이 빌드한 앱에서 동작하지 않아요.',
  );
}

// 푸시(FCM)용 Firebase 설정 파일. EAS 빌드는 파일 환경변수 GOOGLE_SERVICES_JSON(파일 경로가 들어온다)을 쓰고,
// 로컬은 저장소 루트의 google-services.json(커밋하지 않음)을 쓴다. 둘 다 없으면 푸시 토큰을 받지 못한다.
const GOOGLE_SERVICES_FILE =
  process.env.GOOGLE_SERVICES_JSON ??
  (existsSync('./google-services.json') ? './google-services.json' : undefined);

if (!GOOGLE_SERVICES_FILE) {
  console.warn('[app.config] google-services.json이 없어요. 이 빌드는 푸시 토큰을 받지 못해요.');
}

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...(config as ExpoConfig),
  android: { ...config.android, googleServicesFile: GOOGLE_SERVICES_FILE },
  plugins: [
    ...(config.plugins ?? []),
    // 카카오 SDK는 Maven 저장소가 따로 필요하다
    [
      'expo-build-properties',
      { android: { extraMavenRepos: ['https://devrepo.kakao.com/nexus/content/groups/public/'] } },
    ],
    ['@react-native-seoul/kakao-login', { kakaoAppKey: KAKAO_NATIVE_APP_KEY ?? 'missing' }],
    // iosUrlScheme = iOS 클라이언트 ID를 뒤집은 값 (com.googleusercontent.apps.xxx)
    [
      '@react-native-google-signin/google-signin',
      { iosUrlScheme: GOOGLE_IOS_URL_SCHEME ?? 'com.googleusercontent.apps.missing' },
    ],
  ],
});
