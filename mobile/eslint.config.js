// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    // Pure-logic tests run under the repository root's Vitest, not Jest, so
    // 'vitest' is installed at the root rather than in mobile/node_modules.
    // CI lints mobile/ without a root install, so don't ask this package to
    // resolve it.
    files: ['src/logic/**/*.test.js'],
    languageOptions: { globals: { describe: 'readonly', it: 'readonly', expect: 'readonly' } },
    rules: { 'import/no-unresolved': ['error', { ignore: ['^vitest$'] }] },
  },
]);
