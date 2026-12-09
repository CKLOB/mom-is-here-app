# 0002. 화면 상태를 zustand 스토어와 목데이터로 둔다

- 상태: 제안
- 날짜: 2026-12-09

## Context

웹 프로토타입(`temp/web`)의 화면 전체를 앱으로 옮긴다. 서버 API가 아직 없어서 화면은 목데이터로 움직여야 하고, 체크·저장·답장 같은 상호작용이 화면을 넘나들며 이어져야 한다(생활 탭에서 담은 재료가 장보기 화면에 보이는 식). 웹은 zustand 스토어 하나에 목데이터와 행동을 두고 localStorage에 저장한다.

## Decision

- 상태는 zustand v5 스토어 하나(`src/entities/demo`)에 두고, `persist` 미들웨어로 AsyncStorage(`@react-native-async-storage/async-storage`)에 저장한다. 웹 스토어의 모양과 행동 이름을 그대로 옮긴다.
- 목데이터(`mock.ts`)도 같은 slice에 두고 public API로 내보낸다. 화면은 `@/entities/demo`만 import한다.
- 루트 레이아웃은 스토어를 다 읽은 뒤에 스플래시를 내리고, `onboarded`로 `Stack.Protected` 가드를 건다. 화면 모드·글자 크기 설정도 스토어 값을 `ThemeProvider`에 넘긴다.
- 버린 대안: 화면마다 `useState`만. 의존성은 없지만 화면을 벗어나면 상태가 사라져 웹과 같은 흐름을 보여줄 수 없다.
- 버린 대안: React Context + `useReducer`. 행동이 40개 가까이라 보일러플레이트가 많고, 저장·복원을 직접 짜야 한다.
- 버린 대안: `expo-sqlite/kv-store`. 쓸 수 있지만 키 하나를 JSON으로 저장하는 데는 AsyncStorage로 충분하다.

## Consequences

- 웹 화면 코드의 `useStore` 호출을 거의 그대로 옮길 수 있다.
- `entities/demo`는 도메인별로 나뉘지 않은 데모용 slice다. 서버 API가 생기면 `entities/user`, `entities/family` 같은 slice로 나누고 이 slice를 걷어내는 새 ADR을 쓴다.
- AsyncStorage와 함께 쓰는 `expo-clipboard`(초대 링크 복사), `expo-image-picker`(소식 사진 첨부)는 모두 Expo Go에 들어 있어 개발 빌드가 필요 없다.
