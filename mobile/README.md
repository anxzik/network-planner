# Subnet Calculator (Android & iOS)

The Network Planner subnet calculator as a phone app. It does the same maths
as the desktop app because it uses the same code, `packages/subnet-core`
(see [ADR 0014](../docs/adr/0014-shared-calculator-core-and-mobile-app.md)).

| Tab | What it does |
|---|---|
| **Subnet** | Takes an IP plus a prefix or mask and shows network, broadcast, usable range, wildcard, class, and private or public |
| **Split** | Divides a network into equal smaller subnets (lists the first 256) |
| **Supernet** | Summarises several subnets into one summary route |
| **VLSM** | Allocates variable-size subnets by host count, largest first |
| **Convert** | Binary ⇄ hex ⇄ decimal for IPv4 addresses (dotted, per octet) or 8/16/32-bit numbers. Choose which base you type in and the other two follow. Tap bits in the grid to flip them. Shows whether an address is a valid subnet mask (and its /prefix), its class, and private or public |
| **Saved** | Calculations you saved, kept on the device (newest 100) |

Tap any result to copy it. Light and dark mode follow the phone setting.

## Run it on your phone

```bash
cd mobile
npm install
npx expo start
```

Scan the QR code with **Expo Go** (App Store / Play Store). Every library used
here is included in Expo Go, so no custom build is needed.

## Build installable apps

Builds run in Expo's cloud, so no Mac is needed for iOS:

```bash
npx eas-cli@latest login
npx eas-cli@latest build --profile preview --platform android   # APK you can sideload
npx eas-cli@latest build --profile production --platform all    # store builds
```

Or run **Actions → Mobile build (EAS)** on GitHub after adding an `EXPO_TOKEN`
repository secret. iOS builds need an Apple Developer account.

## Checks

```bash
npx eslint . --max-warnings 0
npm run export:check        # bundles Android + iOS, proves every import resolves
cd .. && npm test           # includes mobile/src/logic tests
```
