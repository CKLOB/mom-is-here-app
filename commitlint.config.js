// 커밋 메시지 규칙: Conventional Commits + FSD 스코프
// 형식: <type>(<scope>): <설명>
//   예) feat(pages/family): 가족 탭 화면 구성
//       fix(shared/ui): 버튼 비활성 색상 수정
//       chore(deps): expo SDK 업데이트

const LAYERS = ['pages', 'widgets', 'features', 'entities', 'shared'];
// FSD 레이어 밖의 스코프
const EXTRA_SCOPES = ['app', 'config', 'deps', 'ci', 'repo'];

// 레이어 단독(shared) 또는 레이어/슬라이스(shared/ui, pages/life)
const LAYER_SCOPE = new RegExp(`^(${LAYERS.join('|')})(/[a-z0-9-]+)?$`);

module.exports = {
  extends: ['@commitlint/config-conventional'],
  plugins: [
    {
      rules: {
        'fsd-scope': ({ scope }) => {
          if (!scope) return [true];
          const ok = EXTRA_SCOPES.includes(scope) || LAYER_SCOPE.test(scope);
          return [
            ok,
            `scope는 ${EXTRA_SCOPES.join(', ')} 또는 <layer>[/<slice>] 형식이어야 합니다 (layer: ${LAYERS.join(', ')})`,
          ];
        },
      },
    },
  ],
  rules: {
    'scope-empty': [2, 'never'],
    'scope-case': [0],
    'fsd-scope': [2, 'always'],
    // 한국어 설명을 허용하기 위해 대소문자 규칙 해제
    'subject-case': [0],
    'header-max-length': [2, 'always', 100],
  },
};
