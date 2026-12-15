# Vulpi Desktop Extension

Add a native [Vulpi](https://github.com/vulpi-apps/vulpi) desktop shell to your React (`react-vite-boilerplate`) or Astro (`astro-starter`) project — system webview rendering (WebKitGTK, WKWebView, WebView2), typed IPC via `@vulpi-apps/api`, deny-by-default capability manifest (`vulpi.config.json`), and the canonical native `@vulpi-apps/cli`.

## Features

- **Zero Electron / Zero Chromium Bloat**: Uses the OS webview directly (`WebKitGTK`, `WKWebView`, `WebView2`).
- **Static `dist/` Wiring**: Works seamlessly with both React + Vite (`dist/`) and Astro static output (`dist/`) via `vulpi.config.json`.
- **Deny-by-Default Capabilities**: Explicit command and origin grants in `vulpi.config.json` and `main.v`.
- **Headless V Test Seam**: `main_test.v` exercises `build_app` against `runtime.MockBackend` and asserts capability denials without requiring a display server.

## Scripts Added

- `npm run vulpi:dev` — Build and launch the native Vulpi desktop window
- `npm run vulpi:build` — Build web assets (`dist/`) and compile the native binary
- `npm run vulpi:check` — Verify V formatting (`v fmt -verify`) and run `v test`
- `npm run vulpi:bundle` — Bundle the native desktop app into `target/bundle`

## Compatibility

- Compatible with `react` (`react-vite-starter`) and `astro` (`astro-starter`).
- Incompatible with `react-electron-vite` (both target the native desktop shell slot).

## Documentation

See [docs/VULPI_DESKTOP_GUIDE.md](./docs/VULPI_DESKTOP_GUIDE.md) after scaffolding.
