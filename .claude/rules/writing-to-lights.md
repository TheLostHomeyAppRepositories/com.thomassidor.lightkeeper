---
paths:
  - "lib/outputs/**"
  - "lib/circadian/**"
  - "lib/daylight/**"
  - "lib/flow/**"
  - "lib/mapping/**"
  - "lib/runtime/**"
  - "lib/schedules/**"
  - "app.ts"
  - ".homeycompose/flow/actions/set_lights.json"
---

# Writing to lights, and telling a person from a lamp

These are real lights in people's homes. Each rule is a bug that happened; the measurement behind it
is in the docblock of the constant or function it names. Read that before changing one.

## What is written

- **Every brightness is Homey's own `dim`, and a positive one is never written as darkness.** Curve
  points, schedule blocks, response ends, presets and the published *Brightness now* are the number
  Homey's slider shows. **γ = 2.2 is for movement only** (a remote's step, a hold ramp, a
  Room-sensing Light's fade); none of those shows a number. `MINIMUM_BRIGHTNESS` (0.01) is the floor
  the sanitisers lift a stored brightness to, `litDim()` writes one representable step where rounding
  would eat a positive request, `advanceDim()` does the same for relative steps. Zero still means
  zero.
- **A lamp is never sent a value the mode it is in makes it ignore.** Some lamps in colour mode
  silently drop a colour temperature, and the reverse, while acking the write (platform §6).
  `planColor()` and `planTemperature()` both emit `light_mode` first, always, and `WRITE_ORDER` keeps
  that order. A lamp cannot be asked whether it gates. **So filter planned writes per DEVICE, never
  per write:** `light_mode` is a string, a numeric deadband on it compares `NaN` and drops the mode
  write while letting the value through.
- **`Capability` in the intent planner is the set of things this app WRITES.** Never add a sensor to it
  (`engines.md`).
- **Ramps hard-stop after 10 seconds.** Not configurable, never read from settings: release events
  are routinely lost, so a stuck ramp is a certainty.
- **Nothing survives teardown.** No timer, subscription, ramp or queued write outlives its runtime.
  **Disarm before the first `await`**: an `await` inside `onUninit` is not seen through to its end
  (platform §17). `stop()` cancels everything on a timer synchronously (write queue, implied-on
  checks, ramps, supersede gate, pre-stage probes, sensor retries nobody else wants); only
  unsubscribing and releasing claims are asynchronous. `onUninit` STARTS every teardown before it
  awaits any: the recorder first, then every registry, the `set_lights` writer and the sensor
  service, and the read client last (behind the runtimes, not behind the recorder).

## Overrides: when a light was changed by hand

The judging is in `lib/outputs/target-state-cache.ts`, used by the circadian and daylight runtimes and
by `FlowLightWriter`. `lamp_off` and `dim_zero` are decided in BOTH runtimes, and `expireOverrides()`
is in `lib/runtime/control-diagnostics.ts` with a wrapper in each: change them together. Do not answer a false override by widening `OVERRIDE_TOLERANCE` or lengthening
`OVERRIDE_SETTLE_MS`: that overrules real people (`docs/decisions.md`).

- **An override always ends**: at either edge of `onoff`, or after `OVERRIDE_EXPIRY_MS` (4 h).
  **The deadline runs from the FIRST report, never the latest**, or a stuck lamp renews it for ever.
  `expireOverrides()` must also drop `committed`/`lastWritten` for that lamp, or the no-op filter
  drops the write that should follow. Both halves ship together or neither does anything.
- **A lamp that ignored our write is not a person, and is told apart by where it ENDED UP.**
  `ineffectiveWrite()`: a person moves the lamp somewhere new, a lamp that ignored us is still where
  `preWrite` saw it. An unchanged value is forgiven at any distance and nothing else is. A write that
  landed clears the snapshot. `ignoredCount` keeps that visible in diagnostics.
- **The power-settle window follows the WRITES, not the transition.** `finishWrite` extends it while
  it is open, and only then, so the answer to a burst still lands inside it.
- **A report on a lamp that is OFF is never an override, on any axis** (`lamp_off`). It would protect
  nothing and cost that lamp its pre-staging.
- **A reported `dim` of 0 is never an override.** We never write a 0, and some integrations report it
  half a minute before their own `onoff: false`. A lamp that fades out through a NONZERO level is
  still raised as an override, and only the RECORD is corrected (`power_fade_out`).
  `FADE_OUT_MIN_MS`..`FADE_OUT_GRACE_MS` is a BAND (20-60 s): without the floor it swallows a person
  who dims and then switches off.
- **The first thing a lamp says after coming on is the lamp, not a person.** `POWER_RESTORE_MS`
  (15 s): one report per capability per power-on, spent whether or not it was needed, so it can never
  be saved up for a person arriving later.
- **A tolerance is compared with an epsilon, never with a bare `<=`.** `withinOverrideTolerance()`;
  `Math.abs(0.83 - 0.86)` is `0.030000000000000027`.
- **The control-event log must not fill with the app's own voice.** Its 120 slots are the only place
  an exception surfaces. Identical `report_ignored` entries fold into one row with `count` and
  `lastAt` (`addRepeat()`, over a window of recent rows, because repeats interleave); a restated
  override bumps `repeats`; identical action passes that wrote nothing fold against the newest row
  only, and a pass that wrote is never folded. Anything counting rows must sum `count`.

## The `set_lights` Flow card (`lib/flow/`)

- **The `set_lights` card writes to a lamp that is off only when "switch them on" was chosen.**
  Enforced on the TARGETS (`eligibleTargets`), never on the writes: a `dim` carries no `onoff` and
  turns the lamp on anyway (platform §12). Unknown state counts as off, and live values are refreshed
  first. There is no third "leave the switch alone" option, on purpose: it could not do that.
- **The `set_lights` card never undoes a change made by hand, unless the card says so.**
  `manual: 'overrule'` is the way past; **an absent argument means `respect`** (`manualChoiceOf`),
  because cards built before 1.1.1 have none. The record is in memory and only covers lamps the card
  has set; both limits fail towards the card doing what it was asked. Three rules hold it up, and
  without any one of them the card overwrites people again: a Homey group is expanded into its
  members; a lamp already showing everything the card would send is not rewritten; and
  `noticeMissedChanges` compares the live read with what the lamp was SEEN holding before that read
  becomes the baseline.
- **A Flow card whose source device is gone writes nothing at all.** `planSetLights` refuses the whole
  pass and names the id. Never half a set of settings.
