# Pinned versions, and why each one is pinned

**Read this before you change `package.json`, `package-lock.json` or `ci.yml`, answer a dependabot
pull request, or act on an `npm audit`.** Everything here is pinned to what was verified on
hardware. Changing the runtime dependency means re-running the hardware pass, not just CI.

The firmware is the one thing nobody pins, and it moves on its own: re-derive a platform fact when
it surprises you rather than trusting the note.

## `homey-api`: exactly `3.21.3`, no caret

The one runtime dependency. **A bump is decided by the hardware pass, never by green CI.** Taking
one also means moving the pin's mentions: here, the header of
[`homey-platform.md`](homey-platform.md) and `ci.yml`'s comment.

**3.21.3 has not had its hardware pass, and the next release owes it the full one.** Dependabot's
bump was merged on 14 December 2026 on green CI alone, and Thomas chose to keep it. 1.1.3 (25
December) and 1.2.0 (29 December) were uploaded with it, again by his choice, with only T218-T219
and T220 run.

- 3.21.0 had the full pass on 25 October 2026, firmware 13.5.3: 122 OK, 0 failed, the same as 3.19.2
  that morning, including the credential lines T35-T41. 3.19.2 was verified on 13.4.0 before it.
- What changed from 3.19.2 for this app: a body that is not JSON lands in `message` rather than
  `error` (nothing here reads `err.error`), and reconnect handlers are guarded against throwing. Its
  `jsonwebtoken` dependency is only required by `AthomCloudAPI`, which the deep
  `HomeyAPI/HomeyAPI` path in `homey-api-service.ts` never loads.
- **Do not downgrade it on the strength of its `engines.node` field.** A review once recommended
  3.17.3 because the field said `>=24`, which npm only warned about. That swaps a version proven on
  hardware for one that never was. (3.21.3 says `>=22`.)
- **It is not MIT.** Its licence allows free use with Homey products, source proprietary to Athom
  B.V., no warranty. Bundling it in a Homey app is that use, but it does not inherit this repo's
  licence and has its own line in the rights register
  ([`../artwork/provenance.md`](../artwork/provenance.md)).

## Node: 22 for the tests, 24 for the CLI

Homey runs apps on Node 22 on every platform since firmware 12.9.0, so install, checks and tests
stay on 22. The Homey CLI needs Node 24 since `homey` 4.4.1, so CI switches just before `validate`;
the CLI never runs on a Homey. `package.json`'s `engines.node: >=20.11` describes the app on a
Homey, not the linter or the CLI.

## The Homey CLI: an exact devDependency, run from the lockfile

`npm run validate` uses the locked `homey`. An unpinned `npx homey` changes what "publish-level
valid" means between two runs of one commit, and even a pinned `npx homey@<version>` leaves the
CLI's own tree free to move.

The CLI depends on `homey-api` too. Today it is the same version, deduped. When the two part, the
CLI's copy hoists to the top of `node_modules` and pushes ours into a nested folder, so `npm ls
homey-api` shows two and a lockfile diff reads like a runtime change. It is not one: the CLI packs
from `npm ls --omit=dev`.

## `eslint` and `typescript`

- **`eslint` ^10** has a stricter Node floor than the app: `^20.19.0 || ^22.13.0 || >=24`. An older
  local 22 gets an `EBADENGINE` warning from npm, and it ran clean on 22.12 anyway.
- **A `typescript` major is gated by `typescript-eslint`, not by us.** Its peer range is `>=4.8.4
  <6.1.0`, so `npm ci` fails with TypeScript 7 before a file is compiled, which took a grouped
  dependabot PR red. `.github/dependabot.yml` ignores typescript majors for that reason. Lift it
  when typescript-eslint's own next major supports one.

## The manifest's own floors

- **`compatibility: >=12.9.0`** is the firmware floor we can stand behind; the older `>=12.3.0` was
  never tested. The hardware floor is Homey Pro 2023 and newer, because earlier models cannot make
  an API Key at all (platform §1).
- **`category: ["tools", "lights"]`.** Apps holding `homey:manager:api` are reviewed as Tools-style
  cross-app functionality, and `homey app validate` says so itself. `lights` is second, so that
  people find it.

## `npm audit`: only the shipped tree counts

```bash
npm audit --omit=dev
```

devDependencies are not bundled, and the CLI brings a large tool tree with findings of its own (some
high, through `sharp`) that never reaches a Homey. CI fails on a HIGH in the shipped tree.

**Four moderates, accepted.** They are one chain, `parseuri` → `engine.io-client` →
`socket.io-client`, reached only through `homey-api`. There is no upstream fix, the endpoint parsed
is the fixed `http://127.0.0.1:80` from `getLocalUrl()`, and npm's remedy is a downgrade of
`homey-api`. Leave them, and look again at each bump.

**A HIGH in that tree is usually a lockfile refresh.** In December 2026 `ws` 7.5.13
(GHSA-37g9-w4hg-h9qr), under homey-api's `engine.io-client`, failed CI on main. `engine.io-client`
asks for `ws ~7.5.10`, so the lock moved to a fixed 7.5.x inside that range: no override, no
`package.json` change, no new `homey-api`.

**Never run `npm audit fix --force`.** It offers `homey-api@3.14.16`, a downgrade from the pin that
fixes none of the moderates.

## The two scoped `overrides`, inside the CLI's tree

- **`external-editor`'s `tmp` 0.0.33 → `^0.2.7`.** Two advisories, fixed in 0.2.6. It only calls
  `tmpNameSync`, which is unchanged.
- **`homey-lib`'s `image-size` 0.6.3 → 0.6.2, a downgrade on purpose.** The ICNS infinite loop is in
  a parser that 0.6.3 added. **Do not take the forward fix (2.0.3+):** 2.x exports an object rather
  than a function, and `homey-lib/helpers/index.js` requires it inside a `try/catch` that swallows
  every error, so `validate` would quietly lose its image-dimension checks and still pass. `npm audit
  fix` is not the tool either: it reaches the same 0.6.2, but also downgrades `dockerode` and pulls
  in a `tar-fs` with advisories of its own.
- **`sharp` is left alone.** The CLI only calls it for widget previews, this app has no widgets, and
  npm 11 does not run its install script.
