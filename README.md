# 엄마왔다 (ummawatda)

Expo + TypeScript + expo-router 앱. 구조는 FSD(Feature-Sliced Design) 절충안.

```bash
git clone https://github.com/CKLOB/mom-is-here-crossplatform.git
cd mom-is-here-crossplatform
npm install
npx expo start
```

## 구조

```
app/              # Expo Router 라우트 (pages를 re-export만)
src/
  pages/          # 화면 조립 (탭별 슬라이스)
  features/       # 사용자 행동 단위
  entities/       # 도메인 모델
  shared/         # ui, lib, config, api
```

- 경로 별칭: `@/` → `src/`
- 의존 방향: `app → pages → features → entities → shared` (ESLint로 강제)
- 같은 레이어의 슬라이스끼리 import 금지, 슬라이스는 `index.ts`로만 노출
- `widgets/`는 필요해질 때 추가

## 스크립트

`npm run lint` / `npm run format` / `npm run typecheck`

## 브랜치 전략

- `main` — 배포 브랜치. `develop`에서만 PR로 머지
- `develop` — 기본 브랜치. 모든 작업 PR의 대상
- 작업 브랜치 — `develop`에서 분기, 이름은 `<type>/<설명>` (예: `feat/family-invite`, `fix/tab-label`)

## 커밋 컨벤션

[Conventional Commits](https://www.conventionalcommits.org/ko/) + FSD 스코프. `commit-msg` 훅(husky + commitlint)이 검사합니다.

```
<type>(<scope>): <설명>
```

- **type**: `feat` `fix` `refactor` `style` `docs` `test` `chore` `perf` `build` `ci` `revert`
- **scope** (필수):
  - FSD 레이어 또는 레이어/슬라이스 — `pages/life`, `features/invite-family`, `entities/user`, `shared/ui`
  - 그 외 — `app`(라우트), `config`, `deps`, `ci`, `repo`
- **설명**: 한국어, 마침표 없이

```
feat(pages/family): 가족 탭 화면 구성
fix(shared/ui): 버튼 비활성 색상 수정
chore(deps): expo SDK 업데이트
```

## CI

GitHub Actions(`.github/workflows/ci.yml`)가 push·PR마다 Prettier, ESLint, TypeScript, expo-doctor를 검사하고, PR에서는 커밋 메시지도 commitlint로 검사합니다.

로컬에서는 husky 훅이 커밋 전에 lint-staged(`pre-commit`)와 commitlint(`commit-msg`)를 실행합니다.

Node 버전: `.nvmrc` (24 LTS)
