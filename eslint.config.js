// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const eslintPluginPrettierRecommended = require('eslint-plugin-prettier/recommended');

// FSD 레이어 의존 방향: app → pages → features → entities → shared
// 하위 레이어는 상위 레이어를 import할 수 없다.
const fsdLayerZones = [
  { target: './src/shared', from: ['./src/entities', './src/features', './src/pages', './app'] },
  { target: './src/entities', from: ['./src/features', './src/pages', './app'] },
  { target: './src/features', from: ['./src/pages', './app'] },
  { target: './src/pages', from: ['./app'] },
];

module.exports = defineConfig([
  expoConfig,
  eslintPluginPrettierRecommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'import/no-restricted-paths': ['error', { zones: fsdLayerZones }],
    },
  },
  {
    ignores: ['dist/*', '.expo/*', 'node_modules/*'],
  },
]);
