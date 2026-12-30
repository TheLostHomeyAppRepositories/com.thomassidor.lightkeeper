# Layout

Where everything is, file by file. The rules for working in each part are in
[`../CLAUDE.md`](../CLAUDE.md) and [`../.claude/rules/`](../.claude/rules); the header of each file
has its own reasoning in full. `platform §n` is a section of [`homey-platform.md`](homey-platform.md).

**Add a line here when you add a file or a folder that does a job of its own.**

```
app.ts                          app entry, bridge action listeners, validation on receipt
api.ts                          app Web API: what settings/index.html renders, plus seven
                                "try it now" routes over the runtimes
lib/
  homey-api-service.ts          both API clients, subscription tracking and teardown. The read
                                client connects `devices` and `zones` only
  credential-service.ts         the API key: storage, write-validation, failure classification
  device-catalog.ts             devices, zones, owning apps, capability metadata
  flow-card-catalogue.ts        the ONE reader of the flow card catalogues, and the ONE place
                                that knows homey-api retains every getAll result (platform §15)
  source-discovery-service.ts   trigger card discovery, event-surface fingerprints
  inputs/                       input contract, normalizer, magnitude collapse, and input-label.ts
                                — the stored English gesture label ("Dial — Turn right") read
                                back into the user's language, from the normalizer's own words
  mapping/                      mapping engine, supersede gate, behaviour types
  outputs/                      intents, the step axis (γ 2.2, movement only), planner, scheduler,
                                ramp engine,
                                target resolver, target-state cache, and
                                lightkeeper-settings.ts — what two OTHER Lightkeeper devices want
                                the lights to be, shared by the `set_lights` Flow card and by a
                                remote's `lightkeeper_on` button
  bridge/                       binding compiler, flow bridge manager, flow folders, and
                                bridge-event-intake.ts — what happens to an event between a
                                generated Flow firing and a light moving
  flow/                         the two Flow cards this app OFFERS, as opposed to the three it
                                generates: what `set_lights` decides (set-lights.ts), what its
                                three pickers offer (flow-arguments.ts), how it reaches the
                                lamps (light-writer.ts, its own resolver, cache and queue
                                because the card may name lights no device owns), and the
                                Room-sensing Light's condition (darkness-condition.ts).
                                app.ts holds the shells only, as it does for the bridge cards
  runtime/                      controller runtime, manager, health monitor, shared target
                                health, and the visible-state holder all four runtimes compose.
                                verdict.ts is the RANKING that composes what reconciliation
                                learned with what the lights say — worst wins, ties to the one
                                that names an action; control-diagnostics.ts is the bounded
                                per-runtime history of control passes and power events.
                                published-values.ts is visible-state.ts's sibling for NUMBERS:
                                what each engine wants the lights to be, gated at the
                                capability's own resolution, on its way to the capability rows
                                and the Flow tags Homey makes of them (platform §18).
                                writes-lights.ts is "Don't change lights automatically": whether
                                an engine device drives its lamps or only publishes. Read it first
  profiles/                     profile schema, migrations
  schedules/                    types, window maths, local clock, bindings, runtime, manager,
                                time-card discovery, migrations. A block carries a palette `color`
                                as of 0.6.5, and its `temperature` is DERIVED from that colour by the
                                sanitiser — the fallback for a lamp that cannot take one, exactly as
                                `warmth` is on a CircadianPoint
  circadian/                    the curve ENGINE, shared by two device types: curve types and
                                cyclic interpolation, the 24-colour palette, the three-zone
                                simple plan and its sun-anchored boundaries, runtime, manager,
                                and one migration chain per store. A circadian light is
                                evaluated by zoneValueAt(): zone to zone, each boundary the
                                halfway point of its blend — not by valueAt() over points
  daylight/                     the brightness-from-the-room engine: NOAA solar elevation AND
                                sunrise/sunset times (pure, no Homey imports), the response and
                                its two ramps, the app-level ref-counted sensor subscription, the
                                evaluator, runtime, manager, migration chain. sensor-history.ts
                                buckets a sensor's Insights week into the 7 x 12 grid the pairing
                                screens draw — pure apart from the one reader that fetches it
  devices/                      the device layer: DeviceLifecycle (plain, testable),
                                LightkeeperDevice (the Homey.Device shell) and LightkeeperDriver,
                                the Homey.Driver shell all five drivers extend — see platform §13.
                                lights-list.ts keeps the read-only "Lights" row in Settings true
                                when a lamp is renamed or moves room
  time/                         wall-clock minutes and the Homey's local clock
  validation/                   guards, the four plan validators, pairing DTO checks
  pairing/                      the light picker, the SENSOR picker, the remote picker, the
                                buttons screen's rows and the default device names — every
                                pairing DECISION, lifted out of driver.ts so it can be tested
                                (platform §13). flow-screens.ts answers the two views every
                                driver shares — the intro and the review — from a payload the
                                driver supplies, so the step count and the review rows are the
                                only thing a driver writes. mapping-screen.ts also holds
                                storedRuleFrom(), the ONE conversion from a validated row to the
                                rule a profile stores — it was two, and only one of them carried
                                the preset.
                                control-choice.ts is "How Lightkeeper controls your lights", the
                                review screen's radio group on the three engine device types:
                                three modes over the two flags the plans already had, the
                                per-lamp pre-stage test, and what repair reads back from it.
                                source-picker.ts is what the two "take it from" screens offer:
                                which devices answer which question, and the live swatch or level
                                on each row.
                                pair-session.ts is the same lift for the MECHANICS: the handler
                                wrapper, the sensor retain/release ref-count, the light picker's
                                two handlers, save-and-name, the credential pair and the curve
                                preview — each of which was the same block in four or five
                                drivers
  support/                      the primitives every layer uses: the per-KEY mutex and the
                                single-flight coalescer, the bounded ring log, the migration-chain
                                runner, the injectable Timers seam, error-shape classification,
                                field-wise equality, fire-and-forget, i18n.ts — `homey.__` made
                                plural-aware, which every driver's `tr()` is — and interpolate.ts — the
                                Transition shapes (Gradual, Balanced, Quick) every engine
                                interpolates with. NOT the queue that gates
                                lamp writes: that is DeviceQueue, inside command-scheduler.ts.
                                KeyedMutex serialises subscribe/unsubscribe, device-lifecycle
                                operations and flow folders instead
    heap-report.ts              what the app can see of its OWN memory from inside the sandbox —
                                v8 heap stats, the per-space split, and three boot marks, every
                                reading behind its own guard. On /diagnostics. The signal PSS
                                cannot give (platform §15, §17)
    evidence-sink.ts            the ONE seam between anything producing evidence and whatever
                                consumes it. A file of its own so a runtime depends on a
                                signature, never on the recorder that implements it today
    evidence-feature.ts         THE WHOLE RECORDER, as one module — the only one app.ts or
                                api.ts may name, routes included. Read its header first
    evidence-feature-disabled.ts  its twin, and what a LAUNCH build actually ships: same
                                exports, no recorder. scripts/build.mjs substitutes it
    evidence-recorder.ts        opt-in seven-day recording: gzip + AES-256-GCM batches appended
                                to /userdata, the key in homey.settings, every record stripped
                                and redacted on the way in. OFF costs one object literal per
                                event. docs/commands.md has how to run one
    evidence-sampler.ts         what a periodic health sample is made of
  app-contract.ts               what api.ts and the device layer may use of the app
  homey-api-types.ts            the DEVICE and ZONE shapes homey-api returns, at the one
                                seam that normalises them. The flow and card seams read `any`
drivers/controller/             virtual device, driver, and the LONGEST flow: intro, credential,
                                1 remote, 2 lights, 3 buttons, 4 review, plus TWO pushed screens
                                (job, and source pushed from job). It owns the authored copy of
                                all four SHARED views
  pair/                         eight views. intro/lights/review/credential are the shared four,
                                edited HERE and copied into the other drivers by sync:views.
                                source.html is the SECOND pushed screen — one file, two questions,
                                behind the `lightkeeper_on` job's two rows
  repair/                       exact copies of pair/, generated — see platform §8
drivers/circadian/              three zones of the day, anchored to the sun. NO credential screen
  pair/                         intro, 1 lights, 2 day, 3 review, plus the pushed tryit. day.html
                                and tryit.html are its own; the rest are the controller's
  repair/                       exact copies of pair/, generated — see platform §8
drivers/curve/                  the FULL one: every point, and a colour per point. NO credential
                                screen
  pair/                         intro, 1 lights, 2 curve, 3 review. curve.html is its own
  repair/                       exact copies of pair/, generated — see platform §8
drivers/daylight/               brightness from the room, and the ONLY device type that reads a
                                sensor. NO credential screen. driver.flow.compose.json is the
                                one per-driver Flow card in the app: "it is dark enough" 
  pair/                         intro, 1 lights, 2 sensor, 3 response, 4 review. Two of its own;
                                the rest are the controller's. A tapped sensor goes straight to
                                response, whose week card says what is wrong with a flat or a
                                quiet one — the detail screen that used to sit between is gone
  repair/                       exact copies of pair/, generated — see platform §8
drivers/schedule/               virtual device, driver. Needs the key, so it has the credential
                                screen
  pair/                         intro, credential, 1 lights, 2 blocks, 3 review. Only blocks.html
                                is its own — see platform §8
  repair/                       exact copies of pair/, generated — see platform §8
scripts/build.mjs               `npm run build`, which the Homey CLI calls for install, run,
                                validate AND publish alike. Runs tsc, then — unless `.dev-build`
                                exists — strips the evidence recorder out of .homeybuild and
                                verifies none of it is left. The switch, and the only hook there is
scripts/sync-views.mjs          makes every copy named above; nothing runs it for you
scripts/coverage.mjs            `npm run test:coverage`: the suite under coverage, with per-file and
                                total floors, and a failure for any source file no test loads
scripts/verify/                 the hardware script's importable parts — argument parsing, the
                                interrupt undo stack, the T-line table (lines.mjs, which the docs'
                                table and hardware-test-numbers.test.ts are checked against), and
                                the --json / --strict outcome
scripts/verify-hardware.mjs     most of the hardware pass. Talks to a REAL Homey over its OWN
                                Personal API Key — needs HOMEY_ADDRESS + HOMEY_API_KEY, and
                                HOMEY_APP_KEY for `credential`. TWO keys: one session per key
                                (platform §2). Names everything it builds `[verify] …` and
                                never creates, renames or deletes a Lightkeeper device it did
                                not build. It DOES switch the lamps its own devices point at —
                                fourteen setCapabilityValue calls, all behind `--yes`, all
                                restored — so read that as a promise about DEVICES, not lamps
scripts/probe-lights.mjs        every light on a REAL Homey, pushed until it misbehaves. Reports
                                findings — each naming the assumption it breaks and its file:line —
                                so a per-vendor strategy table could be designed from evidence
                                rather than from one Homey. NOT a pass: nothing gates a release,
                                nothing runs in CI. Needs ONE key, and it writes to lamps you
                                paired: one at a time, snapshot first, restore verified. Default
                                scope is HOMEY_TEST_ROOM; --all is typed, never defaulted. Reports
                                to .probe/ (gitignored), raw plus a redacted sibling
scripts/render-views.mjs        every pairing screen to a PNG, plus a contact sheet. Headless
                                Chrome, the same rasteriser artwork/export-assets.py uses.
                                It draws HOMEY'S OWN SHEET around each screen — the header, and
                                the prev/next footer taken from that step's `navigation` — and
                                the three views that are one file and five screens are rendered
                                per DRIVER. Both were omissions that hid real defects: without
                                the chrome a render cannot show that a view draws a second Next,
                                and keyed by file name the sheet drew one driver's intro five
                                times
scripts/render-icons.mjs        every icon at the size the App Store draws it — 24px of ink in a
                                40px circle (platform §10). The contact sheet that catches an icon
                                too fine or too busy to read there
scripts/diagnostics.mjs         one GET of the app's own /diagnostics on a REAL Homey, digested to
                                a page a person can read: state, last pass and the handful of
                                fields a capture has ever turned on — ignored writes, slow writes,
                                overrides, pre-stage backoff, a quiet sensor. `--raw` and `--save`
                                give the unabridged document, which is ~1 MB and mostly identical
                                ticks. Same key and address as the two below. Writes NOTHING to the
                                Homey; `--save` writes to temp/ (gitignored, and a capture)
scripts/evidence.mjs            start | stop | status | export | note | clear | analyze against a
                                REAL Homey's recorder. Needs a Personal API Key; use the SECOND
                                one to export while a run continues (platform §2). Reports to
                                .evidence/ (gitignored)
scripts/pair-view-fixtures.mjs  the demo data those renders use, one entry per view — plus
                                DRIVER_REPLIES, one per driver for the three views that are one
                                FILE and five screens. Its text is resolved from locales/en.json
                                through the same keys the drivers pass, never transcribed
scripts/dump-card-fixtures.mjs  writes test/fixtures/cards/*.json from the hand-transcribed TS
                                fixtures. Run BY HAND, only when those change; the JSON is the
                                committed artefact and card-fixtures.test.ts fails on drift
scripts/hardware-env.json       GITIGNORED. A Homey address and two Personal API Keys, read by
                                verify-hardware.mjs when the env vars are not set
views/shared/                   NOT bundled. The one authored copy of each block that appears
                                in more than one pair view — the CSS base, emit(), i18n() and
                                stabiliseScrollbar() in all 54 (i18n() in the settings page too),
                                the week grid's CSS and weekGrid()
                                in the one daylight screen that draws it, and the Transition card
                                and transitionShape() on the three engine editing screens.
                                `npm run sync:views` splices them in
settings/index.html             app settings page
locales/                        all user-facing strings, one file per language — thirteen, Homey's
                                own list. en.json is the reference; meta.language and
                                meta.direction say which language a file is and which way it reads
.homeycompose/                  the manifest's SOURCE; app.json is generated from it
  capabilities/                 the four READ-ONLY capabilities the engines publish into. Custom
                                because every `dim` and `light_*` in homey-lib is setable, which
                                would draw a slider nothing honours (platform §18). Each names
                                its icon — Athom's own, shipped as files in assets/capabilities/
  drivers/settings/             the device SETTINGS the drivers `$extends`. lights: the read-only
                                list of lamps, on all five. On the three engine drivers, the
                                review screen's control choice and the Transition. Settings, not
                                a picker capability: Homey opened the device on the picker.
                                And confirmOn, a schedule's "Check that lights came on" — its
                                only choice, opt-in, stored on the plan only when true
  flow/actions/                 the three internal bridge cards, plus set_lights — the one card
                                this app offers rather than writes
assets/                         the app's own icon and store images, all generated — except
                                capabilities/, Athom's stock capability icons, copied unmodified
README.txt                      the App Store long description — not README.md. README.<lang>.txt
                                is the same listing in each of the other twelve languages
test/                           unit tests and hand-transcribed fixtures
  support/                      the shared fakes. fake-homey.ts is the SDK stand-in that lets a test
                                load app.ts, a driver or a device (platform §13); fake-homey-api.ts a
                                live homey-api client under the REAL DeviceCatalog; fake-lightkeeper-
                                app.ts the app a driver talks to; fake-timers.ts the one fake clock —
                                fire in due order, including timers armed while advancing;
                                pair-view-harness.ts the hand-rolled DOM the views run in
docs/                           NOT bundled. `docs/README.md` indexes it
  homey-platform.md             the platform reference, cited in code as `platform §n`
  privacy.md                    the privacy notice
  homey-review-notes.md         for Athom's reviewer
  localisation.md               the thirteen languages, how plurals / ordinals / RTL work, what
                                is deliberately English, and the glossary every language uses
  hardware-test-plan.md         the standing pass on a real Homey: what to DO, and how to report
  hardware-test-coverage.md     what covers what — the script, the suite, and the retired lines
  commands.md                   every command in one place, with the trap that goes with each
                                — including the seven-day recorder: how to start one, its limits,
                                and reading `malformed` before believing a timeline
  layout.md                     this file
  releasing.md                  the release checklist, and who each changelog is for
  dependencies.md               why each version is pinned, and what an audit may say
  decisions.md                  what was proposed and declined, and why
  community/                    the Homey Community thread's posts, and the images they link to
  design/                       TWO canvases and a decision record. The design SYSTEM —
                                five type sizes, four radii, three border roles, two button
                                shapes — and the flows file that applies it to all 34
                                screens. The README says what they are the authority on,
                                where the two disagree (the flows file wins), the nine
                                places the app departs on purpose, and that nothing is open.
                                `npm run render:views` draws the artefact to put beside it
artwork/                        NOT bundled. Every graphic's source, and its own two docs
  masters/                      every graphic's source
  export-assets.py              builds every shipped icon and image from those
  asset-spec.md                 the brief: what to draw, at what size, and why
  provenance.md                 where it came from, the rights register, the recorded gaps
website/                        NOT bundled. The one-page website: index.html, site.css and
                                web copies of the artwork, no script. `npm run deploy:website`
                                builds it and runs the command in its gitignored local.env.
                                website/README.md says how
README.md  FAQ.md  CHANGELOG.md  CONTRIBUTING.md
                                the four end-user / contributor documents, none bundled
CLAUDE.md                       the rules every agent session loads, and the list of what to read
                                before what. Not bundled
.claude/rules/                  the rules of one area each, loaded when a session touches the
                                files in their `paths:`. Not bundled
```
