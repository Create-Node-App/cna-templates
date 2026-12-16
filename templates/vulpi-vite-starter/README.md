# Vulpi Vite Starter

> Cross-platform native desktop starter built with [Vulpi](https://github.com/vulpi-apps/vulpi), React 19, Vite, and TypeScript — system webview rendering (WebKitGTK, WKWebView, WebView2), typed IPC, and deny-by-default capabilities with zero Electron overhead.

## Tech stack

| Layer | Tool |
|-------|------|
| Native Shell & Runtime | Vulpi (`vulpi.runtime.WebviewBackend` + `vulpi.webview`) |
| Frontend | React 19 + TypeScript + Vite |
| Desktop Bridge | `@vulpi-apps/api`, `@vulpi-apps/vite-plugin`, `@vulpi-apps/cli`, `@vulpi-apps/test` |
| Lint / Format | ESLint + Prettier + markdownlint |
| Tests | Vitest + React Testing Library (`App.test.tsx`) + V `MockBackend` (`main_test.v`) |

## Scaffold & Quickstart

```bash
npx create-awesome-node-app my-desktop-app --template vulpi-starter
# directory is templates/vulpi-vite-starter — public slug is vulpi-starter
cd my-desktop-app
npm install
npx vulpi doctor
npm run dev
```

`@vulpi-apps/cli` is included in `devDependencies`, so no global `vulpi` install is required. `npx vulpi doctor` and `npx vulpi check` run out of the box without V installed; `doctor` checks whether **V `0.5.3+`** and OS WebView headers are ready for `npx vulpi dev` and `npx vulpi build --profile release`.

## Key features

- Native system-webview desktop host (`main.v`) with `build_app` test seam (`main_test.v` on `runtime.MockBackend`)
- Mobile packaging & QR dev support (`vulpi.config.json` `mobile` block with `status_bar` & `url_schemes` + `dev:android`, `dev:ios`, `build:android`, `build:ios`, `build:ios-sim` scripts for Vulpi `0.18.0+`)
- Declarative deny-by-default capability manifest (`vulpi.config.json`)
- `@vulpi-apps/vite-plugin` integration with `vite.extensions.ts` hook for composable styling & UI addons
- Composable with Tailwind CSS, shadcn/ui, Zustand, Jotai, Vitest, GitHub Setup, Husky, and DevContainer

## Docs

[`template/docs/`](./template/docs) — `PROJECT_STRUCTURE.md`, `PROJECT_CONFIGURATION.md`, `IPC_AND_CAPABILITIES.md`.
