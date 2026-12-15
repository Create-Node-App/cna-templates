# Vulpi Desktop Guide

This project includes a native [Vulpi](https://github.com/vulpi-apps/vulpi) desktop shell alongside its web frontend.

## Files Added

- `v.mod` — V module manifest pinning `vulpi`
- `vulpi.config.json` — Window config, static `dist/` directory, CSP, and deny-by-default capability grants
- `main.v` — Native `runtime.WebviewBackend` host with `build_app` test seam
- `main_test.v` — Headless tests using `runtime.MockBackend`

## Commands

```sh
v install
npm run build
npm run vulpi:check
npm run vulpi:build
```

## Mobile (Android & iOS)

With **Vulpi `0.17.0+`** and Android SDK/NDK (or Xcode on macOS), you can develop and build for mobile targets using the `mobile` block in `vulpi.config.json`:

```sh
npm run dev:android    # or: npx vulpi dev --target android (LAN QR install + adb)
npm run dev:ios        # or: npx vulpi dev --target ios-sim (Simulator + LAN QR)
npm run build:android
npm run build:ios-sim
npm run build:ios
```

In your frontend code, use `@vulpi-apps/api`:

```ts
import { invoke, isBridgeAvailable } from '@vulpi-apps/api';

if (isBridgeAvailable()) {
  const greeting = await invoke<string>('app.greet', 'World');
}
```
