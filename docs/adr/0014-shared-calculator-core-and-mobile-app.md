# 0014. Share the calculator logic with an Expo mobile app

**Status:** Proposed
**Date:** 2026-11-29

## Context

The subnet calculator should also exist as an Android and iOS app with the
same behaviour as the desktop one. Its logic was already pure JavaScript with no
React or Electron imports (`subnetCalculator.js`, `ipValidation.js`, per
[0001](0001-domain-logic-in-utils.md)), but form validation, the "check the
IP, then the mask or prefix, then calculate" sequence, lived inside
`SubnetCalculator.jsx`, so a second app would have had to copy it.

Copying the logic into a mobile app was rejected: two copies of subnet maths
drift, and the drift shows up as two tools giving different answers for the
same network. A Dart or Swift/Kotlin rewrite has the same problem, twice.

## Decision

We will keep the calculator logic in one package, `packages/subnet-core`, and
use it from both apps:

- The desktop app keeps importing `src/utils/subnetCalculator.js` and
  `src/utils/ipValidation.js`, which now re-export the package, so nothing
  else in `src/` changed.
- Form-level logic moved out of the component into
  `packages/subnet-core/src/calculatorForm.js` and is tested.
- `mobile/` is an Expo (React Native) app. It depends on the package through
  `file:../packages/subnet-core`, and `mobile/metro.config.js` adds the
  package to Metro's watch folders.
- The root has no npm workspaces. `mobile/` has its own `package.json` and
  lockfile, so desktop installs and Electron packaging are unaffected.
- Pure logic in the mobile app (`mobile/src/logic/`) follows 0001: it is tested
  by the root Vitest run, and components there stay thin.

## Consequences

One change to the subnet maths reaches both apps, and one test run covers it.

There are now three `package.json` files. "Not a monorepo" no longer holds, so
the constitution is amended. Mobile dependencies have their own install, and the
root `npm test` covers the mobile app's logic but not its components.

The package must stay free of platform APIs, including Node, DOM and React
Native. The root ESLint config gives `packages/` no globals, so that is
checked rather than assumed.

The mobile app is built in Expo's cloud (EAS), which needs an Expo account. The
bundle identifier `com.anxzik.networkplanner.subnet` in `mobile/app.json` is
permanent once an app is published to a store.
