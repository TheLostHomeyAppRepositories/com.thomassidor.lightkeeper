---
paths:
  - "app.ts"
  - "api.ts"
  - "drivers/*/driver.ts"
  - "drivers/*/device.ts"
  - "drivers/*/driver.compose.json"
  - "drivers/*/driver.flow.compose.json"
  - "lib/devices/**"
  - "lib/app-contract.ts"
  - "lib/pairing/*.ts"
  - ".homeycompose/**"
---

# Entry points, devices, drivers and the manifest

- **Every Homey entry point uses `module.exports`**: `app.ts`, `api.ts`, every `driver.ts` and
  `device.ts`. Homey `require()`s them and does not unwrap a default export, so `export default` means
  an app that does not start. `lib/` is ordinary ESM-syntax TypeScript.
- `lib/support/evidence-feature.ts` is the only recorder module `app.ts` and `api.ts` may name: launch
  builds swap it for a twin without the recorder.
- There is no class type to import from `app.ts`. `lib/app-contract.ts` writes its public surface down
  by hand and `app.ts` assigns its class to it, so removing a promised member fails at compile time.
- **`require('homey')` only resolves on a Homey** (platform §13). Rules live in `lib/`, in plain
  classes that take their host as an argument (`lib/devices/device-lifecycle.ts`); the `Homey.Device`
  and `Homey.Driver` shells only forward. A test loads a shell with `require()` AFTER importing
  `test/support/fake-homey.ts`.
- Every pairing DECISION is in `lib/pairing/`, not in a `driver.ts`, so that it can be tested. A
  driver answers the shared intro and review screens with a payload built by `flow-screens.ts`:
  `{ title, blurb, hero, decisions[], nextView }` and
  `{ stepIndex, stepCount, rows[], hero?, control? }`. `control` is for the three engine types only.
- **A device id is claimed once, and a device that loses the claim is inert.**
  `DeviceLifecycle.claimId()` runs synchronously at init and refuses a non-string, an `lk-` id of
  another device type, and an id already held: pair sessions can create a device with any `data`
  (platform §14). A refused device touches no runtime, Flow or journal. **Do not tighten the shape
  check beyond the prefix**: every id a shipped version made (`ll-<n>-<n>`, `lk-<kind>-<n>-<n>`,
  `lk-<kind>-<uuid>`) must still start.
- **A capability that cannot be added never stops a device running.** A driver's capability list only
  reaches devices paired after the change (platform §18), so `reconcileCapabilities()` adds missing
  ones at every init, each in its own try/catch.
- The four published capabilities are custom because every `dim` and `light_*` in homey-lib is
  setable, which would draw a slider nothing honours (platform §18).
- The two choices of the engine types (who writes, and the Transition) are device SETTINGS, not picker
  capabilities: with a picker, Homey opened the device on it.
- **`app.json` is generated from `.homeycompose/` and the drivers' compose files.** Edit those, then
  run `npm run validate` and commit the result.
- A stored shape that changes needs a migration that keeps every existing device working
  (`docs/releasing.md`, the 1.0 promise).
