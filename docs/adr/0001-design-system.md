# 0001. 디자인 시스템을 NativeWind와 shared 레이어에 둔다

- 상태: 제안
- 날짜: 2026-12-08

## Context

화면을 만들기 전에 토큰·폰트·아이콘·공용 컴포넌트를 한곳에 정해 두지 않으면 화면마다 값이 흩어진다. 디자인 기준은 Figma다.

## Decision

- 스타일은 NativeWind v4.2.7(Tailwind CSS v3)의 `className`으로 쓴다.
  - 토큰은 TS 객체(`src/shared/config/`의 `colors.ts`, `typography.ts`, `metrics.ts`)가 기준이고, `tailwind.config.ts`가 이를 읽어 클래스를 만든다. 색·라운드는 Tailwind 기본값을 덮어써 토큰 밖의 값을 막는다.
  - 라이트·다크는 `ThemeProvider`가 색 CSS 변수를 `vars()`로 앱 루트에 넣어 바꾼다. 앱 안 설정(시스템/라이트/다크)을 그대로 따르기 위해 `dark:` 변형은 쓰지 않는다.
  - 버린 대안: NativeWind v5. Tailwind v4 기반이지만 아직 RC이고 문서에 프로덕션용이 아니라고 적혀 있다.
  - 버린 대안: `StyleSheet` + 토큰 객체만. 의존성은 적지만 Figma·Tailwind 클래스와 표현이 달라 화면 작업이 느리다.
- 글자 크기·굵기는 `Text` 컴포넌트가 테마(JS)에서 정한다. 앱 안 글자 크기 설정과 폰트 로딩 실패 시 시스템 폰트 대체를 처리하기 위해서다.
- 아이콘과 일러스트는 `react-native-svg`로 그린다. Figma에서 export한 path를 그대로 쓰므로 모양이 같다. 아이콘 색은 `cssInterop`으로 글자색 클래스를 받는다.
  - 버린 대안: `@expo/vector-icons`, `expo-symbols`. 플랫폼마다 모양이 달라지고 Wanted DS 세트와 섞인다.
- 폰트는 SUIT 정적 TTF 5종(Medium~Heavy)을 `expo-font` `useFonts`로 불러오고, 굵기는 `fontFamily`로 고른다.
  - 버린 대안: SUIT Variable 하나. Android에서 `fontWeight`로 축을 고르려면 config plugin과 개발 빌드가 필요하고, NativeWind 문서도 정적 폰트만 지원한다고 적는다.
- 디자인 규칙은 `scripts/ds-check.mjs`(`npm run check:ds`)로 검사한다.

## Consequences

- 화면은 `@/shared/ui` 조합과 토큰 클래스로 만들고, 규칙 위반은 스크립트가 잡는다.
- NativeWind v4 문서는 Expo SDK 57까지만 명시한다. SDK 58에서 iOS·Android·웹 번들이 만들어지는 것은 확인했지만, 기기에서 동작은 따로 확인해야 한다.
- `babel.config.js`, `metro.config.js`, `global.css`, `tailwind.config.ts`, `nativewind-env.d.ts`가 생긴다.
- `react-native-svg`는 Expo Go에 포함돼 있어 개발 빌드가 필요 없다.
- 폰트 5개(약 3MB)가 번들에 들어간다. 용량이 문제가 되면 서브셋 폰트로 바꾸는 새 ADR을 쓴다.
- 디자인을 바꿀 때는 Figma와 `src/shared/config/` 토큰을 함께 고친다. 클래스는 토큰에서 자동으로 따라온다.
- NativeWind v5가 정식 출시되면 Tailwind v4로 옮길지 새 ADR로 정한다.
- 후속: `check:ds`를 lint-staged나 CI에 넣을지 정한다.
