# Releasing a version

**Never bump the version unless you were explicitly asked to**, not as the tidy end of a change and
not because a fix "feels like a patch". Land the work, write the changelog entry under the version
that is already there, and say that a bump is available if wanted. 0.6.1, 0.7.0 and 0.7.1 were each
created unasked, documented in three changelogs, and folded back into 0.6.0 by hand. **"Add a
changelog entry" is not "bump the version".**

When a bump is asked for, everything below applies.

## The version lives in four places

`test/unit/release-metadata.test.ts` fails if any disagrees.

| File | Role |
|---|---|
| `.homeycompose/app.json` | the source of truth |
| `package.json` | must match it |
| `package-lock.json` | must match it in BOTH the top-level `version` and the `""` package entry. `npm install` updates it; a hand-edited `package.json` leaves it behind |
| `app.json` | **generated**: never hand-edit it. The CLI rewrites it from `.homeycompose/` on every `validate`, `build` and `install` |

## The 1.0 promise

The app follows semantic versioning, and `FAQ.md` ("Is this finished?"), `CHANGELOG.md`,
`CONTRIBUTING.md`, `docs/README.md` and the 1.0.0 store entry all say what that means: **a minor or
patch update keeps every device somebody already added working as they set it up.**

- A change that reshapes a stored shape is allowed in a minor only if a migration carries it forward
  silently and completely.
- Anything that needs Repair, re-adding a device or losing a setting the user chose is a MAJOR. It
  still ships with a migration wherever one is possible, and is named in plain user language in all
  three changelogs.

## Three changelogs, three audiences

Every user-visible change has an entry in all three. They are read by different people looking for
different depths.

| File | Audience | Depth |
|---|---|---|
| `.homeychangelog.json` | what Homey shows in the app store, keyed by the exact version, `{ "en": … }` with all thirteen languages | plain user language: what changed for them, never file names or internals |
| `CHANGELOG.md` | anyone reading the repo | the full entry. May say *why*, and may name the mechanism |
| `README.md` → `## Changelog` | the front page | the CURRENT release in about four bullets, and one line for the release it replaced. Nothing more |

**`README.txt` is the App Store long description**, which `homey app publish` uploads as the listing
(`README.<lang>.txt` per language). It is not `README.md`, and no test checks what it says, so
re-read it on every release that changes how the app is positioned.

## The checklist, in one commit

1. Bump `.homeycompose/app.json` and `package.json` to the same version, **only when the bump was
   asked for**. Patch for fixes, minor for new capability, major as the promise above says.
2. Add the `.homeychangelog.json` entry under that exact version, **in all thirteen languages**
   (`manifest-locales.test.ts` fails otherwise).
3. Add the full entry to `CHANGELOG.md` as `## <version>`, newest first.
4. Condense it into `README.md`'s `## Changelog`, and demote the previous release to one line in the
   table below it.
5. Update **This release** in [`hardware-test-plan.md`](hardware-test-plan.md) with what is new or
   risky, as things to do, and run that pass on hardware. `node scripts/verify-hardware.mjs full
   --yes` answers most of it; [`hardware-test-coverage.md`](hardware-test-coverage.md) says what
   covers what.
   - Test lines are numbered `T1`, `T2`, … and **a number is never reused**: new lines carry on from
     the highest one ever used, and last release's are deleted, not renumbered.
     `hardware-test-coverage.md` maps the old `section.line` scheme.
   - **An open dependabot bump of `homey-api` is decided here**: take it with this pass and move the
     pin ([`dependencies.md`](dependencies.md)), or say on the PR why not.
   - Look in `dependencies.md` for a pass that is still owed.
6. `npm run validate`. This regenerates `app.json`, so it is a required step and not just a check.
   Commit the regenerated file with the rest.
7. If what the app *is* changed, re-read `README.txt` and then all twelve `README.<lang>.txt`.
8. `npm test`. `release-metadata.test.ts` fails if the versions disagree, if a changelog misses the
   current version, or if `README.md`, `FAQ.md` or `docs/hardware-test-plan.md` states a test count
   that no longer matches the suite. `compose-manifest.test.ts` fails if `app.json` has drifted from
   `.homeycompose/`, which `validate` would otherwise repair silently in step 6.
