---
paths:
  - "lib/circadian/**"
  - "lib/daylight/**"
  - "lib/flow/darkness-condition.ts"
  - "lib/runtime/writes-lights.ts"
  - "lib/runtime/published-values.ts"
  - "lib/runtime/target-health.ts"
  - "lib/pairing/control-choice.ts"
  - "lib/pairing/sensor-picker.ts"
  - "lib/validation/plans.ts"
  - "drivers/circadian/*.ts"
  - "drivers/curve/*.ts"
  - "drivers/daylight/*.ts"
---

# The three engine device types

Circadian light, Colour Curve Light (one engine, two device types) and Room-sensing Light (daylight).
They generate no Flows, need no key, and write to lamps themselves (platform §12). Overrides,
brightness and teardown are in `writing-to-lights.md`.

A circadian light is evaluated by `zoneValueAt()`, zone to zone, each boundary the halfway point of
its blend; `valueAt()` over points is the curve light's. `day.html` has its own copy of
`zoneValueAt()`, and `views/shared/transition-shape.js` one of `shape()`: change both sides.

## Choosing who writes, and pre-staging

- **A device paired before `writesLights` keeps writing: the gate is `!== false`.** Opt-OUT, stored
  only when false: the reverse of `preStage`. Copying `=== true` would silently stop every existing
  device in every house. The one rule is in `lib/runtime/writes-lights.ts`. The gate sits in
  `applyNow` AFTER `publishValues()`, and on a Room-sensing Light before the aim bookkeeping. A
  publish-only device subscribes to no lamp. `preview` is the only way past the gate.
- **Pre-staging is chosen on the review screen and then proven PER LAMP — and choosing it is not
  enough.** Both `preStage: true` and the lamp in `preStageLights`: `preStagesLamp()` is the one rule.
  Chosen and not tested pre-stages nothing.
  - Three gates, not to be mixed up: the default for a NEW device is `false`
    (`DEFAULT_SIMPLE_PLAN.preStage`, and the curve driver's session seed); the store's gate in
    `plans.ts` is `preStage === true`, so an absent key means no; `preStageLights` is sanitised
    forgivingly.
  - `verifyStayedOff()` strikes off only the lamp seen coming on, persists that, and does not switch
    it back off (platform §12).
  - The test (`probePreStageAll()`) switches lamps that are ON off, tests them and puts each back:
    onoff first, then brightness and the one colour axis it wrote. It runs the lamps in PARALLEL,
    because a view's `emit()` gives up at 20 s. `probePreStage()` stays for the `testPreStage` route.
- **A lamp that refuses a colour while it is off is not a lamp in ill health, and is never counted as
  one.** `PlannedWrite.preStage` keeps that FAILURE out of `unwritableTargets()` (a success still
  counts), and after three refusals running the lamp is not offered a colour until it is next switched
  on; after three off-periods declined in full it is left alone for a day
  (`PRE_STAGE_RETEST_MS`). Both halves ship together.
- **A Room-sensing Light never switches a lamp on or off, and has no pre-stage option at all.** A
  `dim` write turns an off lamp on. Its review screen offers two of the three choices, and
  `setControl` refuses the third rather than trusting the screen.
- **A curve-driven device is well when any lamp takes ANY axis its plan writes, brightness included.**
  When `planWrites()` learns an axis, `assessHealth()` learns it in the same change. A device whose
  lamps take no colour is not offered "even while off" (`reviewControl()`), and only when every one of
  them is in the catalogue to be asked.
- **A published value is gated at the capability's own resolution.** `ValueBoard` rounds to
  `PUBLISHED_DECIMALS` before deciding that anything moved, or Insights gets sixty identical points
  an hour.

## Daylight

- **The daylight loop terminates, and two constants are what make it.** A sensor in the room reads the
  lamps it drives. `DAYLIGHT_DEADBAND` (0.02, perceptual axis) makes it settle, `MAX_STEP_PER_TICK`
  (0.05) makes what is left a fade. **The step must stay strictly larger than the band**, or the lamp
  creeps and stalls.
- **The slew is measured from the AIM, never from the lamp's reported level.** A lamp declaring
  `decimals: 1` moves in tenths, so slewing from its report never leaves 0.1. `aim` advances every
  pass, `committed` only on success: two maps, for that reason.
- **A loop that has been WATCHED running away is said out loud.** `feedbackRisk` is about the
  configuration and belongs on the pairing screen. After five observations of "we raised the aim, the
  reading rose" the runtime reports `partial` with `state.daylightFeedback`. Not "pinned at the bright
  end": a sunny afternoon does that legitimately.
- **A Room-sensing Light that cannot tell how light it is falls back to a number, never to darkness.**
  With `source: 'none'` it writes nothing, publishes the response's own dark end, and "It is dark
  enough" reads false.
- **"It is dark enough" is false when the device cannot tell how light it is**, never true: it almost
  always guards switching lights on.
- **A Room-sensing Light reads exactly ONE sensor.** Never a mean of several (`docs/decisions.md`).
- **A lux sensor never reaches the light seams.** `Capability` in the intent planner is what this app
  WRITES; do not widen it. `luminance-source.ts` subscribes directly, ref-counted, with the
  `makeCapabilityInstance` + `api.track()` teardown. Only `sensor-history.ts` reads Insights, and it
  is on the eslint seam allowlist.
- **`Number(null)` is 0, and 0 lux is pitch dark.** Every lux and every latitude goes through an
  explicit guard, never a bare coercion. `0, 0` is refused as a location.
- **A sensor reading is never treated as stale.** Many sensors report only on change. Unusable means
  gone, unavailable, or never having reported a finite number. A frozen one is made visible by the
  reading's age on the settings page and in diagnostics.
