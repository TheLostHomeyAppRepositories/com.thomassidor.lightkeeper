---
paths:
  - "app.ts"
  - "api.ts"
  - "lib/bridge/**"
  - "lib/schedules/**"
  - "lib/profiles/**"
  - "lib/inputs/**"
  - "lib/mapping/**"
  - "lib/pairing/mapping-screen.ts"
  - "lib/validation/**"
  - "lib/credential-service.ts"
  - "lib/homey-api-service.ts"
  - "lib/flow-card-catalogue.ts"
  - "lib/source-discovery-service.ts"
  - "lib/device-catalog.ts"
  - "lib/support/homey-errors.ts"
  - "lib/runtime/controller-*.ts"
  - "lib/runtime/health-monitor.ts"
  - "drivers/controller/*.ts"
  - "drivers/schedule/*.ts"
  - ".homeycompose/flow/**"
---

# Generated Flows, and the API key that writes them

Only a Light Remote and a light schedule generate Flows. Read platform §1-§5, §9 and §11 before
changing how a Flow, a card or the key is handled. Reads, subscriptions and `setCapabilityValue` use
the app's own token; Flow WRITES use the user's Personal API Key. Never route one through the other.

## The key

- **The API key is never logged, never returned over the app API, and never included in
  diagnostics.** An error object can echo the token, so errors are classified before logging.
  `withWriteClient` rethrows `sanitizedWriteError()`, never the original; `redactKeyMaterial()` scrubs
  every message on its way to a log line or unavailable text. An unclassifiable platform error keeps
  its own wording, redacted: that message is the one that saves hours.
- **One live handshake per API key.** `getWriteClient()` memoises the in-flight attempt. A key holds
  one session (platform §2), so two concurrent `createLocalAPI` calls make a good key "randomly" stop
  working minutes later.
- **A credential is validated by a real Flow WRITE, never by a read.** A read succeeds on a key that
  cannot write Flows. The token-changed guard in `getWriteClient` stays with it.
- **A recovered key returns controllers to ready without a restart**
  (`recoverFromCredentialFailure`). `needs_credential` is the one state a health re-check may
  leave downward, because it says that the runtime was sound and only the key was not.
- **Folder work never blocks a Flow write, and never decides whether the key works.** Every
  `FlowFolderManager` method degrades to "no folder", and every folder write goes through
  `folderWrite()` (`verdict: false`). A folder is presentation, never evidence of ownership.

## Whose Flow it is

- **Flows that look user-edited are never overwritten.** The device is marked for repair instead.
  `hasBeenUserEdited()` compares trigger arguments too, and only the keys we generated: Homey may echo
  back more, and a superset is not an edit.
- **Deleting a controller deletes only the Flows demonstrably created by it — and a stored reference
  is not the demonstration.** The proof is the controller id in the LIVE Flow's bridge action. Every
  delete that starts from a stored id goes through `deleteOwnedFlow()`. Another owner, or no
  Lightkeeper card: refused and dropped. 404 means gone, a failed lookup means "could not tell" and
  the reference is kept. An unreadable Flow list deletes nothing. Only `compensate()` skips this,
  because its ids came from `createFlow` in the same pass.
- **The orphan sweep refuses to run when no Flow-owning Lightkeeper device is live.** The engine
  device types are deliberately not counted.
- **The orphan sweep's "live" set is the UNION of both registries** plus every installed device of
  those two drivers (`liveDeviceIds()` in `api.ts`). One registry alone deletes the other's Flows.
- **A Flow with a condition is never swept.** `looksGenerated()` requires `conditions` to be empty; the
  sweep reports it as `unmanaged`.
- **Managed Flow references are only carried forward while the source device is unchanged.**
  `carryForwardFlows()`. After a re-attach the old ones are deleted explicitly, because the sweep
  cannot see them: their controller id is still live.

## What a generated Flow may ask of the app

- **Bridge arguments are untrusted**, because users can edit them. Every event is checked against a
  live controller and an expected binding key; on anything malformed or stale, log and ignore.
  `testFunction` is held to the same for both callers: an own-property `func` (so `"toString"` is not
  a job), this controller's own lights only, at most 256.
- **One rule per gesture.** The buttons screen makes it structural, and `setRules` and
  `dedupeByInputKey()` stay, because pair sessions are a scriptable API (platform §14).
  `MappingEngine.resolve()` takes the first match, so a duplicate looks configured and does nothing.
- **The Test control works before save, and without Flows** (`startWithoutFlows`, ephemeral runtimes).
  Do not assume a registered runtime, or that Flows exist.
- **Range expansion is capped at 12 flow variants**, and a schedule at 12 windows (two Flows each).
  Beyond it the control is declined.
- **The app's own list caps are re-applied at load by truncating, never by throwing.** 12 windows and
  256 pre-stage lamps truncate; the corruption caps in `plans.ts` (32 windows, 256 lights)
  quarantine. The incoming sanitisers read 4× their cap and report the rest as one dropped row.

## One Flow lifecycle for two device types

`FlowBridgeManager` takes `BindableInput` (`{ key, label, binding, variantKey? }`), so remotes and
schedules share idempotency, attribution, edit detection, sweeping and deletion.

**Anything that can change inside a trigger's ARGUMENTS while the binding key stays the same must be
in the variant key.** A reused Flow's trigger is never rewritten: without `variantKey: 'at:HH:MM'` a
schedule moved from 22:00 to 23:00 went on firing at 22:00 while every screen said otherwise.

## Schedules

- **A schedule is never switched off retroactively.** Catch-up on start applies a window that CONTAINS
  now, and never acts on one that has ended.
- **Pausing a schedule keeps its Flows and does not mark the device unavailable**: an unavailable tile
  cannot be switched back on. `'disabled'` lives in the capability value.
- **A schedule runtime's health verdict never overrides reconciliation's.** `assessHealth()` returns
  early while `flowsHealthy` is false.

## Reading Homey's catalogues

- **A flow card catalogue is read, projected and dropped — never retained.** `homey-api` caches every
  `getAll` for the life of the client (platform §15). Pass `NO_CACHE` from `lib/flow-card-catalogue.ts`
  at every `getAll`, and project the cards before the raw array leaves scope. Keep its single-flight
  promise and 60 s TTL: `findReattachCandidate()` calls `discover()` in a loop. `bridgeCards()` asks
  for its three cards by name and echoes back what Homey returns. Never construct a card URI
  (platform §3).
- Before optimising memory, read platform §15 and `docs/decisions.md`.
