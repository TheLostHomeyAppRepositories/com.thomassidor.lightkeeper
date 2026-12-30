# CLAUDE.md

Guidance for Claude Code (and any other agent) in this repository. **Every line here is loaded in
every session, so it holds only what goes wrong without it.** Details of one area are in
`.claude/rules/`, reasons and reference in `docs/`.

Lightkeeper is a Homey Pro app for lights that are already paired. **It controls real lights in
people's homes**, and it is in use: a mistake is a dark room, or somebody else's Flow deleted.

| Device type | Driver | What it does | Generates Flows, needs the API key |
|---|---|---|---|
| Light Remote | `controller` | a paired remote, switch or dial controls the lights | yes |
| Light schedule | `schedule` | puts them on a schedule | yes |
| Circadian light | `circadian` | morning, midday, evening, anchored to the sun | no |
| Colour Curve Light | `curve` | the same engine, with every point and a colour per point | no |
| Room-sensing Light | `daylight` | brightness from ONE lux sensor, or the sun's elevation | no |

- **Each job belongs to exactly one device type.** A brightness is a number everywhere; one that
  follows the room is what a Room-sensing Light is for.
- The last three ("the engines") write to the lamps themselves and publish what they want as read-only
  capabilities, which Homey makes into Flow tags (platform §12, §18).
- The app also OFFERS two Flow cards, `set_lights` and `daylight_is_dark` (`lib/flow/`).
- `app.ts` and `api.ts` are the entry points, `lib/` holds every rule, `drivers/*/` are thin shells.

## Read this before …

Code cites the platform reference as `platform §n`. Keep writing it that way.

| Before you … | Read |
|---|---|
| change anything that talks to Homey | [`docs/homey-platform.md`](docs/homey-platform.md): find the section in its headings. Eighteen sections on how Homey really behaves, measured on hardware, documented nowhere else |
| look for where something lives | [`docs/layout.md`](docs/layout.md) |
| run a script, above all against a real Homey | [`docs/commands.md`](docs/commands.md) |
| bump, release, or write a changelog entry | [`docs/releasing.md`](docs/releasing.md) |
| touch a dependency, `ci.yml`, a dependabot PR or an audit | [`docs/dependencies.md`](docs/dependencies.md) |
| write or change a text a user sees | [`docs/localisation.md`](docs/localisation.md): the glossary |
| change how a screen looks | [`docs/design/README.md`](docs/design/README.md) |
| change an icon or an image | [`artwork/asset-spec.md`](artwork/asset-spec.md): shipped images are generated |
| propose a restructuring or a memory optimisation | [`docs/decisions.md`](docs/decisions.md): some were declined, with reasons |

**The files in `.claude/rules/` load by themselves when you read or edit a file they cover.** They do
not when you only search or use `sed -i`, so read the one you need when you plan or review work:

| Rules | For |
|---|---|
| [`writing-to-lights.md`](.claude/rules/writing-to-lights.md) | anything that writes to a lamp, overrides, the `set_lights` card |
| [`engines.md`](.claude/rules/engines.md) | circadian, curve and Room-sensing lights, pre-staging, sensors |
| [`flows-and-key.md`](.claude/rules/flows-and-key.md) | generated Flows, the API key, remotes, schedules, card catalogues |
| [`device-layer.md`](.claude/rules/device-layer.md) | `app.ts`, `api.ts`, drivers, devices, the manifest |
| [`pairing-screens.md`](.claude/rules/pairing-screens.md) | every pairing view and the settings page |
| [`texts.md`](.claude/rules/texts.md) | locales, manifests, store texts |
| [`tests-and-scripts.md`](.claude/rules/tests-and-scripts.md) | tests, coverage, scripts, the build |

## Commands

```bash
npm test                    # the unit tests. No hardware needed
npm run test:coverage       # the same with coverage floors: what CI runs
npm run typecheck           # the app;  npm run typecheck:test  the suite and scripts/
npm run lint
npm run validate            # publish-level validation. REGENERATES app.json: commit it
npm run sync:views          # after editing any pair view or views/shared/: nothing runs it for you
npm run render:views        # draws every pairing screen to .views/. Needs Chrome
node --import tsx --test test/unit/ramp-engine.test.ts    # one file
```

## Running it on a real Homey

- **Use `npx homey app install`, not `homey app run`.** `run` uninstalls the app when the CLI exits and
  takes its settings with it, the stored API key included. If you do use it, `--remote` is not
  optional: without it the app runs in a local container.
- **`× Missing File` on install is a transient refusal by the Homey. Retry the same command**, and do
  not reach for `--clean`, which can take the stored API key with it.
- **The seven-day evidence recorder is built out of every build** unless a gitignored `.dev-build` file
  exists. Never ship with it. Do not remove `package.json`'s `build` script: the Homey CLI calls it.

## Releasing a version

- **Never bump the version unless you were explicitly asked to.** "Add a changelog entry" is not "bump
  the version": the entry goes under the version that is already there.
- **The 1.0 promise: a minor or patch update keeps every device somebody already added working as they
  set it up.** A stored shape may change only with a migration that is silent and complete. Anything
  that needs Repair, re-adding a device or loses a setting is a MAJOR.
- Every user-visible change has an entry in **three** changelogs: `.homeychangelog.json` (thirteen
  languages, plain user language), `CHANGELOG.md` (in full), `README.md` → `## Changelog` (condensed).
- `app.json` is generated from `.homeycompose/`: never hand-edit it.
- The version is in four files, a release needs a pass on hardware, and hardware test numbers (`T1`, …)
  are never reused. The checklist is [`docs/releasing.md`](docs/releasing.md).

## Pinned versions

- **`homey-api` is pinned exactly, and only a hardware pass decides a bump**, never green CI.
- **Never `npm audit fix --force`**, and leave the two `overrides`: one is a downgrade on purpose.
- Tests run on Node 22, which is what a Homey has; the Homey CLI needs 24.

## Conventions

- **Comments explain why**: the reason for a module in its header, and which bug a guard prevents
  beside it. Match that density, and update such a comment rather than stripping it.
- **`any` at Homey API boundaries is deliberate**; everything of ours is strict.
- **Every Homey entry point uses `module.exports`**: `app.ts`, `api.ts`, each `driver.ts` and
  `device.ts`. With `export default` the app does not start.
- **Translation belongs to the device layer.** `lib/` returns a locale key and tokens, never a sentence.
- **Every user-facing text ships in all thirteen languages in the same change.** Translate it yourself;
  nothing stays English "for now".
- **Pair views are copies.** Edit `pair/`, never `repair/`; for the intro, lights, review and credential
  screens the controller's; for shared blocks `views/shared/`. Then `npm run sync:views`.
- **Every screen is light** (no `prefers-color-scheme`), and no view assigns `innerHTML`.
- **Every source file is loaded by a test**, and a coverage floor is never lowered to land a change.
- **Never commit captures from a real Homey**, or real rooms, devices, people, ids or addresses in
  fixtures, comments, notes or run records. Use stand-ins. This repository is public.
- **Do not lift the four runtime managers into a shared base class, and do not build a migration-step
  factory.** Both were considered and declined (`docs/decisions.md`).

## Safety properties worth preserving

Product guarantees, not implementation details. Tests and comments cite them by these names. **Before
you change code one of them protects, read its rule in full** in the file named above each group; if a
change needs one to bend, ask Thomas first.

**Writing to lights** (`writing-to-lights.md`)

- **Ramps hard-stop after 10 seconds**, whatever the settings say.
- **Nothing survives teardown**: no timer, subscription, ramp or queued write. Disarm before the first
  `await`.
- **Every brightness is Homey's own `dim`, and a positive one is never written as darkness.**
- **A lamp is never sent a value the mode it is in makes it ignore**: `light_mode` first. Filter planned
  writes per DEVICE, never per write.

**Changes made by hand** (`writing-to-lights.md`)

- **An override always ends**: at an `onoff` edge, or 4 hours after the FIRST report.
- **A lamp that ignored our write is not a person**, and is told apart by where it ended up.
- **The power-settle window follows the WRITES, not the transition.**
- **A report on a lamp that is OFF is never an override, on any axis.**
- **A reported `dim` of 0 is never an override.**
- **The first thing a lamp says after coming on is the lamp, not a person.**
- **The control-event log must not fill with the app's own voice.**
- **A tolerance is compared with an epsilon, never with a bare `<=`.**

**The `set_lights` card** (`writing-to-lights.md`)

- **The `set_lights` card writes to a lamp that is off only when "switch them on" was chosen.**
- **The `set_lights` card never undoes a change made by hand, unless the card says so.** An absent
  argument means respect.
- **A Flow card whose source device is gone writes nothing at all.**

**The engines** (`engines.md`)

- **A device paired before `writesLights` keeps writing: the gate is `!== false`.**
- **Pre-staging is chosen on the review screen and then proven PER LAMP**; choosing it is not enough.
- **A lamp that refuses a colour while it is off is not a lamp in ill health.**
- **A curve-driven device is well when any lamp takes ANY axis its plan writes, brightness included.**
- **A published value is gated at the capability's own resolution.**
- **A Room-sensing Light never switches a lamp on or off, and has no pre-stage option at all.**
- **A Room-sensing Light that cannot tell how light it is falls back to a number, never to darkness.**
- **"It is dark enough" is false when the device cannot tell how light it is.**
- **A Room-sensing Light reads exactly ONE sensor.**
- **A lux sensor never reaches the light seams.**
- **`Number(null)` is 0, and 0 lux is pitch dark**: guard, never coerce.
- **A sensor reading is never treated as stale.**
- **The daylight loop terminates, and two constants are what make it**: the step stays larger than the
  deadband.
- **The slew is measured from the AIM, never from the lamp's reported level.**
- **A loop that has been WATCHED running away is said out loud.**

**Flows** (`flows-and-key.md`)

- **Flows that look user-edited are never overwritten.**
- **Deleting a controller deletes only the Flows demonstrably created by it**, proven by the LIVE Flow
  and not by a stored reference.
- **The orphan sweep refuses to run when no Flow-owning Lightkeeper device is live.**
- **The orphan sweep's "live" set is the UNION of both registries.**
- **A Flow with a condition is never swept.**
- **Managed Flow references are only carried forward while the source device is unchanged.**
- **Folder work never blocks a Flow write, and never decides whether the key works.**
- **Bridge arguments are untrusted**: validate, and on anything malformed log and ignore.
- **Range expansion is capped at 12 flow variants**, and a schedule at 12 windows.
- **The app's own list caps are re-applied at load by truncating, never by throwing.**
- **A flow card catalogue is read, projected and dropped — never retained.**
- **What can change in a trigger's arguments is in its variant key**, or an old time goes on firing.

**The API key** (`flows-and-key.md`)

- **The API key is never logged, never returned over the app API, and never included in diagnostics.**
- **One live handshake per API key.**
- **A credential is validated by a real Flow WRITE, never by a read.**
- **A recovered key returns controllers to ready without a restart.**

**Remotes, schedules and devices** (`flows-and-key.md`, `device-layer.md`)

- **One rule per gesture.**
- **The Test control works before save, and without Flows.**
- **A schedule is never switched off retroactively.**
- **Pausing a schedule keeps its Flows and does not mark the device unavailable.**
- **A schedule runtime's health verdict never overrides reconciliation's.**
- **A device id is claimed once, and a device that loses the claim is inert.** Never tighten its shape
  check: every id a shipped version made must still start.
- **A capability that cannot be added never stops a device running.**

## Keeping this file short

A new rule for one area goes in its `.claude/rules/` file, a reason beside the code or in `docs/`. Here
only what every session needs, in a line or two. A new safety property gets its one line here and its
rule there.
