# Decisions that keep coming back

What was considered properly and answered, so that nobody spends a day on it again. The reasons
behind a guard or a constant are in the comment beside it, and what Homey does is in
[`homey-platform.md`](homey-platform.md); this file holds what neither of those has a place for.

## Do not lift the runtime managers into a shared base class

Declined in the September 2026 structural review. The four tick alike and differ everywhere that
matters: what a pass plans, what counts as an override, what health means. A common parent would buy
shared plumbing and pay for it with four subclasses that each override most of it. What they did
share is composed, not inherited: `lib/runtime/runtime-registry.ts`, and its header says the same. If
the ticking duplication ever justifies the work, the endorsed shape is a ticking registry, again by
composition.

## Do not build a migration-step factory

The migration chains look like one pattern and are not. Each step is a one-off transformation of a
stored shape, written once and then frozen, and a factory would make the frozen thing harder to read
for no second caller. `runMigrationChain()` in `lib/support/migrations.ts` is the only shared part.

## Do not optimise memory from an absolute number

An app that does nothing measures 30.6 MB of PSS on a Homey, above the 30 MB guideline, and
Lightkeeper's own code is under 1 MB more than a control app that makes the same API calls. The
floor moves with the house: two builds four days apart, one of which had recorded 36.6 MB, both read
about 75 MB on the same day.

- Report this app's footprint as its margin over a control app. Compare a reading only with one from
  the same house on the same day, take three, and reinstall before believing a high one.
- "V8 never gives the pages back" is true on a laptop and not on a Homey. **Do not derive a decision
  from a ratchet**: there is none.
- **Do not reach for incremental parsing of the card catalogue.** A streaming reader was built,
  verified byte-exact and measured on hardware, where it changed nothing. It was reverted.

[Platform §15](homey-platform.md#15-homey-api-caches-every-getall-result-forever) has the whole
measurement. Read it before optimising anything for memory.

## Do not widen the override tolerance, or lengthen the settle windows

Every false override measured so far had a narrower answer than forgiving more: telling a lamp that
ignored a write by where it ended up, extending the window only while our own burst is still going
out, and allowing a lamp one report after it comes on. A wider tolerance forgives a real nudge on
every well-behaved lamp in the house, and a longer window overrules somebody who switches a light on
and then dims it. **So a new report of this kind is a new case to recognise, not a bigger number:** start
from a diagnostics export that shows what was sent and what came back. The constants and their measurements are in `lib/outputs/target-state-cache.ts`.

## A sensor is one sensor

A Room-sensing Light used to take up to eight sensors and use their mean. A sensor in a cupboard and
one on a windowsill average to a number neither of them ever reported, and the pairing screen could
not say which one the lux range belonged to.

## A brightness that follows the room is a Room-sensing Light's job only

Until 0.6.0 a schedule window, a circadian end and a curve point could each say `fromDaylight`. That
put the same sensor picker and lux range on four pairing screens and gave two device types two
different daylight behaviours to explain. A brightness is a number everywhere else.

## A brightness is Homey's own number

The app-wide "Brightness scale" offered a perceptual meaning (`dim = p^2.2`) and was the default. It
was retired in 1.0.0 as a scale of our own invention: 50% here is 50% on Homey's slider. Each store's
migration converts a plan saved on it once, so lamps kept the level they had.

## The screens are light only

Every view once carried a `prefers-color-scheme: dark` block. Homey paints the pairing sheet and the
settings frame light whatever the phone says, so a phone in dark mode drew our dark cards in Homey's
white panel. No query reports the container's own colour.
