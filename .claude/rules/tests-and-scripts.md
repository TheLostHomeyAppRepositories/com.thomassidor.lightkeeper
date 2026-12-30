---
paths:
  - "test/**"
  - "scripts/**"
  - "lib/support/evidence-*.ts"
  - "eslint.config.mjs"
  - "tsconfig*.json"
  - ".homeyignore"
---

# Tests, scripts, and the build

## Tests

`node --test` with `tsx`, no framework. One file:
`node --import tsx --test test/unit/ramp-engine.test.ts`

- **Every source file is loaded by a test.** `npm run test:coverage` fails on a source file no test
  loads, on a file under the per-file floor, and on the totals. Raise the floors as coverage rises,
  **never lower one to land a change**. A type-only file goes on its `TYPE_ONLY` list with the reason.
- Expected results are written by hand beside the fixtures, so that a test proves the normaliser and
  not the fixture. `test/fixtures/cards/*.json` comes from `scripts/dump-card-fixtures.mjs`, run by
  hand.
- To load `app.ts`, a driver or a device, import `test/support/fake-homey.ts` first and then
  `require()` the file; never `import` it (platform §13).
- Adding or removing a test changes the count in `README.md`, `FAQ.md` and
  `docs/hardware-test-plan.md`; `release-metadata.test.ts` says what to write.
- **Never commit captures from a real Homey**, nor real rooms, devices, people, ids or addresses in
  hand-written fixtures, comments or notes. Use stand-ins (`test/fixtures/README.md`).

## Scripts that reach a real Homey

`docs/commands.md` has every flag and trap. Not harmless: `verify-hardware.mjs full --yes` creates and
deletes its own `[verify] …` devices and does switch the lamps they point at, then restores them.
`probe-lights.mjs full --yes` writes to the household's own lamps. `diagnostics.mjs`,
`verify-hardware.mjs memory` and `probe-lights.mjs plan` / `inventory` only read. Use two API keys, one
session each (platform §2). A script never creates, renames or deletes a Lightkeeper device it did not
build, but two commands reach the household's own: `credential` takes the app's key away and puts it
back, so every Flow-owning device is in `needs_credential` meanwhile, and `restart` makes every
Lightkeeper device briefly unavailable.

## The build, and the evidence recorder

- **`package.json`'s `build` script is not ours to remove.** The Homey CLI calls it for `validate`,
  `install`, `run` and `publish`; without it all of them fail with `× Typescript compilation failed`,
  naming neither the script nor npm.
- **The seven-day evidence recorder is a development tool, built OUT of the launch app.** The CLI calls
  `build` identically for every command, so stripped is the default and a gitignored `.dev-build` file
  opts back in. `scripts/build.mjs` strips it and then proves it. `lib/support/evidence-feature.ts` is
  the only recorder module that `app.ts` or `api.ts` may name; `evidence-feature-disabled.ts` is its
  twin, with the same exports.
- Anything in the working tree the CLI does not know goes into the app archive. A new top-level file or
  folder that is not part of the app needs a line in `.homeyignore`.
