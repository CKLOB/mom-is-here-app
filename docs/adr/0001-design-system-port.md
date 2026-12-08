# 0001. 웹 디자인 프로토타입의 디자인 시스템을 앱 shared 레이어로 옮긴다

- 상태: 제안
- 날짜: 2026-12-08

## Context

디자인은 웹 프로토타입(Vite + React + Tailwind, 이후 Figma로 옮김)으로 먼저 만들었다. 앱은 Expo/React Native라 Tailwind 클래스와 DOM SVG를 그대로 쓸 수 없다. 화면을 만들기 전에 토큰·폰트·아이콘·공용 컴포넌트를 한곳에 정해 두지 않으면 화면마다 값이 흩어진다.

## Decision

- 토큰은 TS 객체(`src/shared/config/`의 `colors.ts`, `typography.ts`, `metrics.ts`)로 두고, 화면은 `useTheme()`/`useThemeColors()`의 시맨틱 이름만 쓴다. 다크 모드와 글자 크기(md/lg/xl)는 `ThemeProvider`가 고른다.
  - 버린 대안: NativeWind(Tailwind for RN). 웹 클래스를 거의 그대로 옮길 수 있지만 빌드 설정과 의존성이 늘고, 웹에서도 검사 스크립트로 막던 임의 값(`bg-[#..]`)이 다시 열린다.
- 아이콘과 일러스트는 `react-native-svg`로 그린다. 웹 path를 그대로 쓰므로 Figma 원본과 모양이 같다.
  - 버린 대안: `@expo/vector-icons`, `expo-symbols`. 플랫폼마다 모양이 달라지고 Wanted DS 세트와 섞인다.
- 폰트는 SUIT 정적 TTF 5종(Medium~Heavy)을 `expo-font` `useFonts`로 불러오고, 굵기는 `fontFamily`로 고른다.
  - 버린 대안: SUIT Variable 하나. Android에서 `fontWeight`로 축을 고르려면 config plugin과 개발 빌드가 필요하고 Expo Go에서 확인할 수 없다.
- 웹의 `ds-check` 규칙은 `scripts/ds-check.mjs`(`npm run check:ds`)로 옮긴다.

## Consequences

- 화면은 `@/shared/ui` 조합만으로 만들 수 있고, 규칙 위반은 스크립트가 잡는다.
- `react-native-svg`는 네이티브 모듈이지만 Expo Go에 포함돼 있어 개발 빌드가 필요 없다.
- 폰트 5개(약 3MB)가 번들에 들어간다. 나중에 용량이 문제가 되면 서브셋 폰트나 variable 폰트 + config plugin으로 바꾸는 새 ADR을 쓴다.
- 디자인을 바꿀 때는 웹 프로토타입(Figma)과 `src/shared/config/` 토큰을 함께 고쳐야 한다.
- 후속: `check:ds`를 lint-staged나 CI에 넣을지 정한다.
