import type { ConfigContext, ExpoConfig } from 'expo/config';

const KAKAO_NATIVE_APP_KEY = process.env.KAKAO_NATIVE_APP_KEY;
const GOOGLE_IOS_URL_SCHEME = process.env.GOOGLE_IOS_URL_SCHEME;

if (!KAKAO_NATIVE_APP_KEY || !GOOGLE_IOS_URL_SCHEME) {
  console.warn(
    '[app.config] KAKAO_NATIVE_APP_KEY 또는 GOOGLE_IOS_URL_SCHEME이 없어요. 로그인은 이 값 없이 빌드한 앱에서 동작하지 않아요.',
  );
}

const DEMO_BUILD = process.env.EXPO_PUBLIC_DEMO_BUILD === '1';

const GOOGLE_SERVICES_FILE = process.env.GOOGLE_SERVICES_JSON ?? './google-services.json';

const ANDROID_ARCHS_BY_PROFILE: Record<string, string[]> = {
  development: ['arm64-v8a', 'x86_64'],
  preview: ['arm64-v8a'],
  production: ['armeabi-v7a', 'arm64-v8a'],
};
const ANDROID_ARCHS = ANDROID_ARCHS_BY_PROFILE[process.env.EAS_BUILD_PROFILE ?? ''];

export default ({ config }: ConfigContext): ExpoConfig => ({
  ...(config as ExpoConfig),
  android: {
    ...config.android,
    googleServicesFile: GOOGLE_SERVICES_FILE,
    blockedPermissions: ['android.permission.WRITE_CALENDAR', 'android.permission.WRITE_CONTACTS'],
  },
  plugins: [
    './plugins/with-keep-record-audio',
    ...(config.plugins ?? []),
    [
      'expo-calendar',
      {
        remindersPermission: false,
        calendarPermission:
          '오늘 일정과 준비물을 챙겨 드리려고 캘린더의 일정 제목과 시간을 읽어요.',
      },
    ],
    [
      'expo-contacts',
      {
        contactsPermission:
          '문자나 전화를 부탁하면 받는 사람을 이 폰의 연락처에서 찾아요. AI가 대신 전화할 때만 고른 사람의 번호를 보내고, 연락처 목록은 밖으로 보내지 않아요.',
      },
    ],
    [
      'expo-build-properties',
      {
        android: {
          extraMavenRepos: ['https://devrepo.kakao.com/nexus/content/groups/public/'],
          ...(ANDROID_ARCHS && { buildArchs: ANDROID_ARCHS }),
        },
      },
    ],
    ['@react-native-seoul/kakao-login', { kakaoAppKey: KAKAO_NATIVE_APP_KEY ?? 'missing' }],
    './plugins/with-kakao-open-url',
    './plugins/with-alarm-intents',
    [
      '@react-native-google-signin/google-signin',
      { iosUrlScheme: GOOGLE_IOS_URL_SCHEME ?? 'com.googleusercontent.apps.missing' },
    ],
    ...(DEMO_BUILD ? ['./plugins/with-delivery-cart-demo'] : []),
  ],
});
