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
// 로컬은 저장소 루트의 google-services.json(커밋하지 않음)을 쓴다. 로컬 prebuild에 이 파일이 없으면 실패한다.
const GOOGLE_SERVICES_FILE = process.env.GOOGLE_SERVICES_JSON ?? './google-services.json';

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...(config as ExpoConfig),
  android: {
    ...config.android,
    googleServicesFile: GOOGLE_SERVICES_FILE,
    blockedPermissions: ['android.permission.WRITE_CALENDAR'],
  },
  plugins: [
    // 플러그인은 나중에 등록된 것부터 실행되므로, 가장 먼저 등록해야 image-picker가 지운 마이크 권한을 마지막에 되살린다
    './plugins/with-keep-record-audio',
    ...(config.plugins ?? []),
    // 기기 캘린더는 일정 제목·시각을 읽기만 한다. 쓰기 권한은 받지 않는다
    [
      'expo-calendar',
      {
        remindersPermission: false,
        calendarPermission:
          '오늘 일정과 준비물을 챙겨 드리려고 캘린더의 일정 제목과 시간을 읽어요.',
      },
    ],
    // 카카오 SDK는 Maven 저장소가 따로 필요하다
    [
      'expo-build-properties',
      { android: { extraMavenRepos: ['https://devrepo.kakao.com/nexus/content/groups/public/'] } },
    ],
    ['@react-native-seoul/kakao-login', { kakaoAppKey: KAKAO_NATIVE_APP_KEY ?? 'missing' }],
    // SDK 58 AppDelegate에는 카카오 라이브러리 플러그인이 끼워 넣을 함수가 없어서, 카카오톡 로그인 콜백을 직접 연결한다
    './plugins/with-kakao-open-url',
    // iosUrlScheme = iOS 클라이언트 ID를 뒤집은 값 (com.googleusercontent.apps.xxx)
    [
      '@react-native-google-signin/google-signin',
      { iosUrlScheme: GOOGLE_IOS_URL_SCHEME ?? 'com.googleusercontent.apps.missing' },
    ],
  ],
});
