---
paths:
  - "drivers/*/pair/**"
  - "drivers/*/repair/**"
  - "views/shared/**"
  - "settings/**"
  - "scripts/sync-views.mjs"
  - "scripts/render-views.mjs"
  - "scripts/pair-view-fixtures.mjs"
  - "test/unit/pair-view-*.test.ts"
  - "docs/design/**"
---

# Pairing screens and the settings page

## Which file to edit

Most view files are copies. **Edit the source, run `npm run sync:views`, commit both.** Nothing runs
it for you; `npm test` and CI fail on drift.

| To change | Edit |
|---|---|
| anything in a `repair/` folder | the same file in `pair/` |
| `intro`, `lights`, `review` or `credential` | the CONTROLLER's copy, `drivers/controller/pair/` |
| the CSS base, `emit()`, `i18n()`, `stabiliseScrollbar()`, the week grid, the Transition card or `transitionShape()` | `views/shared/` |
| any other view | that driver's `pair/` |

Homey needs a real file in each place and `validate` cannot tell you one is missing (platform §8).
`node()`, `clear()` and `pad()` are byte-identical wherever they appear, but not every view has them.

In `views/shared/`:
- a CSS source has no leading indentation; the splicer adds it. `#ROOT` stands for the view's root id;
- **a function source starts at `function`, with its docblock INSIDE.** One above it is prepended again
  on every sync, and the drift check cannot see that;
- the folder stays outside `drivers/`, where the CLI takes every folder for a driver.

`transitionShape()` is `shape()` from `lib/support/interpolate.ts` written again, and the day screen
has its own `zoneValueAt()`: change both sides together (`pair-view-zone-copy.test.ts`).

## How a view behaves

- **Pair views share ONE document**, not an iframe each. They do not load `homey.js`, every CSS rule is
  scoped to the view's root id, and the boot guard lives on the root element, not in a global.
- `stabiliseScrollbar()` is in every view, because the scroller outlives each screen.
- **No view assigns `innerHTML`**, and none defines `escapeHtml`. Build nodes.
- **Every screen is LIGHT and does not ask the OS.** No `prefers-color-scheme`: Homey paints the sheet
  light whatever the phone says. The colour tokens stay.
- Text comes from `lk.t()`, never `homey.__` or `Homey.__` directly. Numbers, percentages, lists and
  dates go through the `lk` helpers. Text flow uses logical CSS (`text-align: start`,
  `padding-inline-end`), and the root's `dir` comes from `meta.direction`.

## The design system

Ratified, and tested in `pair-view-styles.test.ts`. The canvases in `docs/design/` are the authority;
its README lists where the app departs on purpose.

- Five type sizes: 20 / 16 / 15 / 13 / 11, plus 32 for two display numerals.
- Four radii: 8 / 12 / 16 / pill, with 50% for round marks and 2px for chart bars.
- Three border roles that do not overlap: `--lk-edge` draws every card and control BOX, `--lk-line` is
  only a 1px divider inside one, `--lk-box` only the 22px checkbox and radio.
- Disabled is a colour change, never an opacity change. Success is a dot, never a green banner.

**Look at what you changed:** `npm run render:views` (needs Chrome) draws every screen inside Homey's
own sheet to `.views/`; `-- --lang de` or `-- --lang ar` for a long language or right-to-left.
