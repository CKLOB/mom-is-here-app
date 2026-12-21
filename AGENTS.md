This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npm run check:ds            # design system rules (scripts/ds-check.mjs)
npx expo install --fix      # fix incompatible package versions
```

Run lint, typecheck, and `check:ds` before declaring any task done.

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `app/` — every file there is a screen, `_layout.tsx` files define navigators. Route files stay thin: they only re-export a page from `@/pages/<slice>`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Architecture (Feature-Sliced Design, lite)

Non-route code lives in `src/`, split into layers. Path alias `@/` → `src/`.

- `src/pages/` — screen composition, one slice per screen
- `src/features/` — user actions (invite family, like, login …)
- `src/entities/` — domain models (user, family, parent, post …)
- `src/shared/` — `ui/`, `lib/`, `config/`, `api/`; no business logic

Rules:

- Imports go downward only: `app → pages → features → entities → shared` (enforced by `import/no-restricted-paths` in `eslint.config.js`).
- Slices in the same layer must not import each other.
- Each slice exposes a public API via `index.ts`; import `@/entities/user`, never `@/entities/user/model/...`.
- Add a `widgets/` layer only when a block combining several features is reused across pages.

## Design System

Styling uses NativeWind v4 (`className`, Tailwind v3) with classes generated from the tokens in `src/shared/config` (`tailwind.config.ts`). UI is built from `@/shared/ui` components and token classes (`bg-card`, `text-text-2`, `rounded-card`). Read `docs/design/design-system.md` before building or styling a screen. Never hardcode colors, use `dark:` variants, `StyleSheet.create` in screens, RN `Text` directly, font size/weight classes, shadows/gradients, or another icon set. Preview everything at the `/design-system` route.

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md

## Commits

Conventional Commits with a required FSD scope, enforced by commitlint (`commitlint.config.js`) via a husky `commit-msg` hook.

- Format: `<type>(<scope>): <Korean description>`
- Scope: `<layer>` or `<layer>/<slice>` (`pages/life`, `shared/ui`), or one of `app`, `config`, `deps`, `ci`, `repo`
- Split commits by unit of work.
- Branches: `develop` is the default/integration branch; branch off it as `<type>/<description>` and open PRs into `develop`. `main` only receives PRs from `develop`.

## Docs

- `docs/plan/` — 제품 기획서. 기능·범위를 판단하기 전에 `docs/plan/README.md` 목차를 보고 필요한 파일만 읽는다 (기능 목록·V1 범위는 `03`, 화면 구성은 `08`). 기준 문서는 docx이고 md는 변환본이다. 에이전트는 기획서를 수정하지 않는다.
- `docs/design/` — 디자인 시스템 규칙(토큰·컴포넌트·아이콘·금지 사항). 화면을 만들거나 스타일을 바꾸기 전에 읽는다.
- `docs/adr/` — Architecture Decision Record. 되돌리기 어려운 기술 결정(스택, 아키텍처, 외부 서비스, 데이터 모델, 레포 간 API 계약)을 내릴 때 `0000-template.md`를 복사해 다음 번호로 `NNNN-kebab-title.md`를 만든다. 승인된 ADR은 고치지 않는다. 결정이 바뀌면 새 ADR을 만들고 이전 ADR 상태를 `Superseded by`로 바꾼다.
- `docs/store/` — 앱스토어·플레이스토어 제출 체크리스트, 등록 정보 초안, 개인정보 라벨 답변. 스토어에 영향이 있는 설정(권한, 수집 항목, 로그인 방식)을 바꾸면 함께 고친다.
- `docs/qa/` — 실기기 QA 가이드(설치, 계정, 체크리스트, 제보 형식). 기능을 바꾸면 해당 체크리스트 항목도 고친다.
- 다른 종류의 문서가 필요하면 `docs/<kind>/`를 만들고 이 목록에 한 줄 추가한다.
