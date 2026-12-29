# 디자인 시스템

미리보기: 앱에서 `/design-system` 경로 (토큰·아이콘·일러스트·컴포넌트 전체).

## 스타일 쓰는 법: NativeWind

- 스타일은 `className`(NativeWind v4, Tailwind v3)으로 쓴다. 값이 계산될 때(안전 영역, 크기 prop)만 `style`을 쓴다.
- 클래스는 토큰에서 만들어진다(`tailwind.config.ts`). 색·라운드는 토큰만 있고 Tailwind 기본값(`bg-blue-500`, `rounded-lg`)은 없다.
  - 색: `bg-page` `bg-card` `bg-inset` `bg-fill` · `text-text-1` ~ `text-text-off` · `bg-accent` `text-accent-ink` … (토큰 이름 kebab-case)
  - 라운드: `rounded-chip` `rounded-tag` `rounded-inset` `rounded-cta` `rounded-tile` `rounded-card` `rounded-sheet`
  - 간격: Tailwind 기본 단위 그대로 (`p-4` = 16px, `inlineRem: 16`)
- 라이트·다크는 `ThemeProvider`가 색 CSS 변수(`--color-*`)를 앱 루트에 `vars()`로 넣어 바꾼다. `dark:` 변형은 쓰지 않는다.
- 글자는 `<Text variant weight tone>`. 크기·굵기·글자색 클래스(`text-lg`, `font-bold`, `text-text-2`)는 `Text`에 주지 않는다. 글자 크기 설정과 폰트 대체를 `Text`가 처리하고, 색은 `tone`이 항상 이긴다. 여백·정렬만 `className`으로 준다.
- 아이콘 색은 글자색 클래스로 준다: `<Icon name="bellFill" className="text-text-off" />`
- JS에서 색 값이 필요할 때(내비게이션 옵션, 일러스트)는 `useThemeColors()`.
- 조건부 클래스는 `cn()`(`@/shared/lib/cn`).

## 파일 위치

| 무엇                                       | 어디                                                                   |
| ------------------------------------------ | ---------------------------------------------------------------------- |
| 토큰 (색 / 타이포·폰트 / 라운드·간격·크기) | `src/shared/config/` → `colors.ts`, `typography.ts`, `metrics.ts`      |
| Tailwind 설정                              | `tailwind.config.ts` (토큰을 읽어 클래스를 만든다), `global.css`       |
| 브랜드 이미지                              | `src/shared/config/brand.ts` → `assets/images/brand/`                  |
| 폰트 (SUIT, OFL)                           | `assets/fonts/`                                                        |
| 테마 (라이트/다크, 글자 크기)              | `src/shared/lib/theme` → `ThemeProvider`, `useTheme`, `useThemeColors` |
| 아이콘 (Wanted DS)                         | `src/shared/ui/icon` → `<Icon name="bellFill" />`                      |
| 일러스트                                   | `src/shared/ui/illust` → `<Illust name="umbrella" glow />`             |
| 공용 컴포넌트                              | `src/shared/ui`                                                        |
| 규칙 검사                                  | `scripts/ds-check.mjs` → `npm run check:ds`                            |

## 1. 면 위계: 테두리·그림자 없이 톤 단계로만 층을 나눈다

| 층             | 토큰                | 라이트             |
| -------------- | ------------------- | ------------------ |
| 0 페이지       | `page`              | grey-100           |
| 1 카드         | `card`              | white              |
| 2 카드 안의 면 | `inset` / `fill`    | grey-50 / grey-100 |
| 하단 탭        | `card` + `hairline` |                    |

- 카드 외곽선 0, 카드 그림자 0. 그림자는 일러스트에만 있다.
- 다크 모드는 시맨틱 면·글자만 바뀐다. 화면 코드는 시맨틱 토큰 클래스(`bg-card`)나 `useThemeColors()`만 쓰고 `palette`는 직접 쓰지 않는다.

## 2. 색: 무채색 + 강조색 하나

- 강조색(`accent`)은 브랜드 마크, 주 CTA, 배너 부제, 일러스트에만 쓴다.
- 나머지 글자·아이콘·탭·칩은 무채색 단계(`text1` → `text2` → `text3` → `textOff`)로 위계를 만든다.
- 상태 구분(기록/추정, 공통/가족)은 색 대신 채움 vs 외곽선으로 한다 → `<Tag tone="fill" | "line">`.
- 빨강(`danger`)은 글자에만 쓴다. 위험한 버튼은 `<Cta tone="danger">`.
- 예외: 소셜 로그인 버튼은 공급자 가이드가 정한 브랜드 색(`kakao`, `apple`, `google` …)과 로고(`BrandMark`)를 쓴다. 이 색과 로고는 `<SocialButton provider>` 안에서만 쓰고, 화면에서 직접 쓰지 않는다. 로그인 버튼은 `Cta`가 아니라 `SocialButton`으로 만든다.

## 3. 타이포: SUIT

- `<Text variant weight tone>`만 쓴다. RN `Text`를 직접 쓰지 않는다.
- 단계: `display` 26 (첫 온보딩에만) · `title` 20 · `head` 17 · `body` 15 · `sub` 13 · `meta` 12 · `tiny` 11
- 굵기: 제목 `bold`, 버튼 `semibold`, 본문 강조 `medium`, 기본 `normal`. `extrabold`는 첫 온보딩·워드마크에만 쓴다.
- SUIT는 같은 숫자에서 가늘어 보여서 굵기를 한 단계씩 올려 쓴다: normal → Medium, medium → SemiBold, semibold → Bold, bold → ExtraBold, extrabold → Heavy.
- 굵기는 `<Text weight>`나 `useTheme().font(weight)`로 고른다. `fontWeight`는 쓰지 않는다 (Android에서 무시되거나 가짜 볼드가 된다). SUIT를 못 불러오면 `font()`가 시스템 폰트 굵기로 바꿔 준다.
- 글자 크기 설정: `ThemeProvider fontScale="md" | "lg" | "xl"`. 레이아웃은 그대로 두고 텍스트 토큰만 키운다. OS 글자 크기 설정은 이와 별개로 곱해지고, `Text`가 배율을 1.5배까지로 막는다.

## 4. 화면 골격

| 필요한 것                           | 쓸 것                                                                                          |
| ----------------------------------- | ---------------------------------------------------------------------------------------------- |
| 화면 바탕                           | `Screen` (page 면, 안전 영역, `header`/`footer` 고정)                                          |
| 메인 탭 골격                        | `BrandHeader` → `TopTabs` → `Chips` → `Banner` → `Hero` → `TileGrid` + `Tile`                  |
| 상세 화면 골격                      | `AppBar` → `StepCard` 또는 `Hero` → `SectionTitle` + `ListCard`/`Row` → `BottomCTA`            |
| 단계형 흐름 (가입·인터뷰·촬영·완료) | `StepCard` (일러스트 96 → Title → 설명 → 카드 안 조작)                                         |
| 입력                                | `Field`, `TextArea` (inset 면, 포커스 외곽선 없음, 오류일 때만 빨간 외곽선)                    |
| 선택 칩                             | `Pill`, `Chips` (선택 = 진한 채움, 나머지 = 1px 외곽선)                                        |
| 주 행동 / 보조 버튼                 | `Cta` (전체 폭) · `Cta tone="fill"` · `MiniBtn` (카드 안)                                      |
| 달력                                | `MonthGrid` (선택한 날 = 진한 원, 오늘 = 강조색 글자, 일정 있는 날 = 아래 점)                  |
| 체크·스위치·진행률                  | `Check`, `Toggle`, `Progress`                                                                  |
| 리스트 아이콘 / 사람                | `IconDot` (무채색 원), `Avatar` (AI만 캐릭터, 아빠는 `dad`)                                    |
| 안내 상자 / 태그                    | `Note`, `Tag`                                                                                  |
| 바텀시트 / 토스트                   | `Sheet`, `Toast`                                                                               |
| 누를 수 있는 면 (직접 만들 때)      | `PressableScale` (눌리면 살짝 작아지고 튕기며 돌아온다)                                        |
| 단계 바꾸기 / 단계 진행 막대        | `StepSwap`, `StepBar`                                                                          |
| 키보드 피하기 (Screen 밖에서)       | `KeyboardFooter` + `useBottomGap`, 대화 목록은 `KeyboardChatScrollView` (Screen은 이미 피한다) |
| 빈·오류·로딩                        | `EmptyState`, `ErrorState`, `Skeleton`                                                         |

- 넓은 화면(iPad): 본문 폭은 `contentMax`(640)까지만 늘어나고 가운데에 온다. `Screen`·`Sheet`·`Toast`는 이미 그렇게 한다. `Screen`을 쓰지 않는 화면은 `Column`으로 감싸고, 스크롤 목록은 `contentContainerClassName`에 `w-full max-w-content self-center`를 준다.
- 헤더: 왼쪽 워드마크(`Logo`), 오른쪽 알림 벨. 메인 탭에는 페이지 제목이 없다.
- `BrandHeader`·`TopTabs`·`Chips`는 좌우 여백이 화면 폭 기준(20)이라 `Screen`의 `header`에 둔다. 본문(여백 16) 안에 넣으면 줄이 어긋난다.
- `Cta`·`MiniBtn` 라벨은 문자열만 받는다. 아이콘은 `icon` prop으로 넘긴다. `Hero` 제목도 문자열이다(줄바꿈은 `
`).
- 매일 보는 목록이 있는 화면(생활 > 오늘)은 `Hero` 대신 한 줄 카드(일러스트 56 + 제목 + 설명)를 써서 목록이 첫 화면에 보이게 한다.
- 서버에서 취소할 수 없는 완료·빼기·삭제는 `@/features/undo`의 `holdWithUndo`로 보낸다. 토스트에 "되돌리기"가 나오고, 시간이 지나거나 앱을 벗어나면 저장한다.
- 카드 안의 `Chips`에는 `wrap`을 준다. 넘치면 잘리지 않고 다음 줄로 내려간다. 헤더와 필터 줄은 옆으로 넘기는 기본값을 쓴다.
- `Tile`은 `TileGrid` 안에 둔다. 칸 폭은 `TileGrid`가 정한다.
- 하단 탭: 선택은 채움 아이콘(`homeFill`), 나머지는 외곽선 아이콘 + 흐린 글자. 강조색은 쓰지 않는다.
- 히어로: 작은 흐린 날짜 → 2~3줄 제목 → 가운데 큰 일러스트 + 은은한 원형 빛 → 카드 안 전체 폭 CTA.
- 타일(2열): 위쪽에 일러스트, 아래에 `From.` 라벨 → 1~2줄 이름 → 흐린 날짜(`2024.08.02` 형식). 주인공은 일러스트다.

## 4-1. 움직임·키보드

- 스프링 값은 `spring`(`src/shared/config/metrics.ts`)만 쓴다: `press`·`release`(누름), `sheet`(시트 등장), `snap`(드래그를 놓았을 때·토글). 화면마다 새 숫자를 만들지 않는다.
- 누를 수 있는 면은 투명도(`active:opacity`) 대신 크기로 반응한다. `Cta`·`MiniBtn`·`Pill`·`Check`·`Banner`·`Tile`은 이미 `PressableScale`이다. 넓은 면일수록 `scaleTo`를 1에 가깝게 (버튼 0.97, 카드 0.98, 칩 0.93).
- 리스트 행(`Row`)은 크기 대신 배경(`active:bg-inset`)으로 반응한다.
- 키보드: `react-native-keyboard-controller`로 키보드와 같은 애니메이션에 맞춰 움직인다. `Screen`의 `footer`와 `BottomCTA`는 여백이 아니라 위치 이동(`translateY`)으로 키보드와 함께 출발하고 함께 멈춘다. 키보드에 맞춰 `padding`·`height`를 바꾸지 않는다 (iOS에서 어긋난다). 화면에서 `KeyboardAvoidingView`로 다시 감싸지 않는다 (두 번 올라간다). 하단 탭은 키보드 뒤에 그대로 두고 숨기지 않는다.
- 바텀시트: 스프링으로 올라오고, 아래로 끌면 따라오다 놓으면 닫히거나 제자리로 튕긴다. 위로 끌면 고무줄처럼 조금만 늘어난다. 시트 안에 세로 스크롤이 있으면 `dragArea="handle"`.
- 작은 아이콘 버튼(44 미만)은 `hitSlop`으로 터치 영역을 44 이상으로 맞춘다.
- OS의 '동작 줄이기'가 켜져 있으면 누름·시트 스프링을 건너뛴다.

## 5. 아이콘: Wanted Design System

- 출처: Wanted Design System (Community) Figma `JU8SEkha6W0LvQDowKqaqp`, 24 그리드, 채움 기반
- 외곽선/채움은 `name` / `nameFill` 짝으로 쓴다. 선택 상태(하단 탭, 저장한 북마크)는 Fill, 나머지는 외곽선이다.
- 새 아이콘: Figma 노드를 SVG로 export해 `Name=` 그룹 안 path만 `src/shared/ui/icon/icons.ts`의 `ICONS`에 추가한다. evenodd path는 `evenOdd: true`로 표시한다.
- `@expo/vector-icons`, `expo-symbols` 같은 다른 세트는 섞지 않는다.

## 6. 일러스트

- 3D 느낌의 둥근 오브젝트. 강조색 계열 그라데이션 몸체 + 흰 종이 + 바닥 그림자로 그린다.
- 브랜드 톤은 UI가 아니라 일러스트가 낸다. UI는 조용하게 둔다.
- 화면 전용 디자인(어두운 통화 화면, 가짜 사진 등)은 만들지 않는다. 그런 화면도 카드, 일러스트, 강조색 하나로 표현한다.
- 예외: AI 통화 화면 배경은 위가 브랜드 색(`accent`), 아래가 테마 배경(`page`)인 그라데이션이다. 위쪽 글자는 `onAccent`, 아래쪽 글자와 버튼은 테마 토큰을 쓴다.

## 금지 (`npm run check:ds`로 검사)

- 색 값 직접 쓰기(`#hex`, `rgba()`), 그라데이션, 그림자(`shadow*`, `elevation`, `boxShadow`)
- 화면 코드의 외곽선(`borderWidth`)으로 층 나누기
- `fontWeight`, RN `Text` 직접 import
- `display` 크기·`extrabold`를 첫 온보딩 밖에서 쓰기
- 다른 아이콘 세트, 화면 안에서 직접 그린 `react-native-svg`

꼭 필요한 예외는 줄 끝에 `// ds-ok: 이유`를 단다.
