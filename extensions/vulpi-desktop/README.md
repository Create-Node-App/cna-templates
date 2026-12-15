# Vulpi Desktop Extension

Add a native [Vulpi](https://github.com/vulpi-apps/vulpi) desktop shell to your React (`react-vite-boilerplate`) or Astro (`astro-starter`) project — system webview rendering (WebKitGTK, WKWebView, WebView2), typed IPC via `@vulpi-apps/api`, deny-by-default capability manifest (`vulpi.config.json`), and the canonical native `@vulpi-apps/cli`.

## Features

- **Zero Electron / Zero Chromium Bloat**: Uses the OS webview directly (`WebKitGTK`, `WKWebView`, `WebView2`).
- **Static `dist/` Wiring**: Works seamlessly with both React + Vite (`dist/`) and Astro static output (`dist/`) via `vulpi.config.json`.
- **Deny-by-Default Capabilities**: Explicit command and origin grants in `vulpi.config.json` and `main.v`.
- **Headless V Test Seam**: `main_test.v` exercises `build_app` against `runtime.MockBackend` and asserts capability denials without requiring a display server.

## Quickstart

`@vulpi-apps/cli` is added to `devDependencies`, so no global `vulpi` binary is required:

```bash
npm install
npx vulpi doctor
npm run dev
npx vulpi build --profile release
```

`npx vulpi doctor` and `npx vulpi check` run out of the box without V installed; `doctor` verifies whether **V `0.5.3+`** and OS WebView headers are ready for native builds.

## Scripts Added

- `npm run vulpi:doctor` — Check Vulpi CLI, V `0.5.3+`, and OS WebView prerequisites
- `npm run vulpi:dev` — Build and launch the native Vulpi desktop window
- `npm run dev:android` — Build Android debug APK, push via `adb` if attached, and serve LAN QR install URL (`npx vulpi dev --target android`)
- `npm run dev:ios` — Build iOS Simulator `.app`, launch Simulator, and serve LAN QR install URL (`npx vulpi dev --target ios-sim`)
- `npm run vulpi:build` — Build web assets (`dist/`) and compile the native release binary
- `npm run build:android` — Build web assets and package release Android APK (`target/mobile/android/`)
- `npm run build:ios` — Build web assets and package iOS `.ipa` (`target/mobile/ios/`)
- `npm run build:ios-sim` — Build web assets and package iOS Simulator `.app` (`target/mobile/ios-sim/`)
- `npm run vulpi:check` — Verify manifest, V formatting (`v fmt -verify`), and headless `v test`
- `npm run vulpi:bundle` — Bundle the native desktop app into `target/bundle`

> Mobile targets require **Vulpi `0.17.0+`** and the corresponding Android SDK/NDK or Xcode on macOS. You can also run `npx vulpi dev --target ios` for physical iOS LAN QR sideloading.

## Compatibility

- Compatible with `react` (`react-vite-starter`) and `astro` (`astro-starter`).
- Incompatible with `react-electron-vite` (both target the native desktop shell slot).

## Documentation

See [docs/VULPI_DESKTOP_GUIDE.md](./docs/VULPI_DESKTOP_GUIDE.md) after scaffolding.
