import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import {defineConfig, globalIgnores} from 'eslint/config'

// The .ts entrypoints are type-checked by tsc (npm run typecheck) rather than
// linted here: typescript-eslint does not support TypeScript 7, whose package
// no longer exposes the JS compiler API it parses with.
export default defineConfig([
  // mobile/ is an Expo app with its own lint setup (npx expo lint).
  globalIgnores(['dist', '.vite', 'out', 'networkplanner', 'dev-stuff', 'mobile']),

  // React renderer sources
  {
    files: ['src/**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: {jsx: true},
        sourceType: 'module',
      },
    },
    rules: {
      'no-unused-vars': ['error', {varsIgnorePattern: '^[A-Z_]'}],
    },
  },

  // Shared calculation package: plain ES modules, no React, no platform APIs,
  // so it runs unchanged in Electron's renderer and React Native.
  {
    files: ['packages/**/*.js'],
    extends: [js.configs.recommended],
    languageOptions: {globals: {}, parserOptions: {ecmaVersion: 'latest', sourceType: 'module'}},
    rules: {'no-unused-vars': 'error'},
  },
  {
    files: ['packages/**/*.test.js'],
    languageOptions: {globals: globals.vitest},
  },

  // Build and tooling config files run in Node
  {
    files: ['*.config.js', 'vitest.config.js'],
    extends: [js.configs.recommended],
    languageOptions: {globals: globals.node, parserOptions: {sourceType: 'module'}},
  },
])
