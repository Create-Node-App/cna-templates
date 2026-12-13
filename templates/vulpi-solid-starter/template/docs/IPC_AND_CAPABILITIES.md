# IPC & Capabilities

## Deny-by-Default Model

All native commands are denied unless explicitly granted in `vulpi.config.json` (`allow[]`) and checked in `main.v` via `require_capability`.

Default starter grants:

- `app.greet` — Returns a greeting string from the native V runtime
- `os.info` — Returns JSON host metadata from `vulpi.plugins.osinfo`

## Testing Both Sides Without a Display

1. **Frontend (`npm test`)**: Uses `createMockBridge()` and `assertCapabilityDenied()` from `@vulpi-apps/test` to verify UI IPC calls and capability failures in Node/jsdom.
2. **Native V (`npm run vulpi:check`)**: Runs `v fmt -verify .` and `v test .` using `runtime.MockBackend` in `main_test.v`.
