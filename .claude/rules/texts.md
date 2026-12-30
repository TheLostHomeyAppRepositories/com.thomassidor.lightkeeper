---
paths:
  - "locales/**"
  - "drivers/*/pair/**"
  - "drivers/*/driver.ts"
  - "drivers/*/device.ts"
  - "drivers/*/driver.compose.json"
  - "drivers/*/driver.flow.compose.json"
  - "settings/**"
  - ".homeycompose/**"
  - ".homeychangelog.json"
  - "README.txt"
  - "README.*.txt"
  - "lib/support/i18n.ts"
  - "lib/support/localised-error.ts"
  - "lib/inputs/input-label.ts"
  - "lib/pairing/**"
  - "views/shared/i18n.js"
---

# Texts, in thirteen languages

**When you add or change a user-facing string, translate it into all thirteen in the same change**: en,
nl, de, fr, it, sv, no, es, da, ru, pl, ko, ar. That is the key in every `locales/<lang>.json`, the
language in every `{ "en": … }` object of a manifest, and the current version's
`.homeychangelog.json` entry. Translate it yourself with the glossary in `docs/localisation.md`; read
that file first. Nothing stays English "for now", and the tests fail on a gap.

- **Translation belongs to the device layer.** `lib/` has no `homey.__`, so it returns a locale key and
  tokens (`StateDetail`, `labelKey`, `LocalisedError`). A driver resolves with `this.tr()`, the device
  layer with `DeviceOwner.translate()`, a view or the settings page with `lk.t()`. Never call
  `homey.__` / `Homey.__` directly: that skips the plural step.
- **Counted strings are plural groups**, `{ "one": "__count__ light", "other": "__count__ lights" }`,
  and the count is always the `count` token. Each language has exactly the categories
  `Intl.PluralRules` gives it. Never `(s)`, never `count === 1 ? …`.
- **Never build a sentence from translated fragments**, and never `.toLowerCase()` one. A phrase with a
  variable in it is one key with a token.
- **Numbers, percentages, lists and dates go through the helpers**: `lk.percent`, `lk.list`,
  `lk.ordinal`, `lk.dateTime` in a view, `tr('unit.percent', …)` in a driver.
- No defined key unused, no referenced key undefined (`locales.test.ts`).

**Deliberately English:** logs and diagnostics, generated Flow names (renaming a Flow reads as the
user's edit), a remote's STORED gesture label (`input-label.ts` translates it for a screen), and the
"could not reach Homey" banner, which fires when there is no translator.
