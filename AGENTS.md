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
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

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
