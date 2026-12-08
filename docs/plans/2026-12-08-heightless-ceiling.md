# Plan: a heightless ceiling layer no longer hides under a higher one

Amelia, 2026-12-08: "I think yes but make into a plan and dispatch a review agent then implement feedback", of a five-point proposal from that day's whole-project review (item 1).
First drafted in dirt-dive's template (`dbe1376` there); revised here after a plan review the same day, whose ten points are taken in below and marked (R1) to (R10).

## The fault

A ceiling layer whose height the sensor did not measure (`BKN///`, `OVC///`, `VV///`) is dropped before the lowest ceiling is taken. For `BKN/// OVC040` the observation's `ceilingFtAgl` is 4000 and the Ceiling & sky card prints "4,000 ft AGL" (`CeilingSkyPanel.tsx`: it prints `ceilingFtAgl` before it asks `ceilingState`), though `types.ts` says this case leaves the ceiling null.

The same filter is written four times: `src/domain/iem.ts` (IEM), `src/domain/normalize.ts` twice (aviationweather.gov's shape; api.weather.gov), and `src/domain/taf.ts` (`ceilingOf`). A fifth copy, `ceilingFromTheirClouds` in `src/domain/usairnet.ts`, reads usairnet's own words for the comparison page only; it is left as it is, and says so in a comment (R9).

How often: none of 4,166 archived KPMV reports to 2026-11-29 carries a heightless sky group (the plan review's search of `data/parity/*.gz`). Rare at KPMV, but a page that turns one into a too-high ceiling claims more than the report says, the rule this app is held to.

## The rule

**From a METAR's text:** the ceiling is the first BKN, OVC, or VV layer in report order (a METAR lists layers from the lowest up). If that layer has no height, the ceiling is unknown. A heightless layer above a measured ceiling leaves it known. This is `reportedCeiling`'s rule (`src/domain/ceilingHeights.ts`), which the archive chart already uses and tests, so the card and the chart cannot disagree.

- `BKN/// OVC040`: unknown. `FEW008 BKN/// OVC030`: unknown. `OVC005 BKN///`: 500 ft. `BKN010 OVC///`: 1,000 ft.

**From a feed's decode** (used only when the text has no sky group): the order of decoded layers is not established. No saved fixture and no archived report holds a heightless layer on any feed (R2). So the decode paths take the strict rule: any heightless ceiling layer makes the ceiling unknown. Whether the decodes keep the text's order goes on the open list, to be read from a live heightless report when one appears.

`ceilingState` agrees with whichever rule applied: "height-unknown" exactly when the ceiling is unknown because of a heightless layer, "unreported" with no layers, "known" otherwise. One helper decides both the figure and the state, so they cannot part (R5).

## What changes on the page

1. **The Ceiling & sky card.** It asks the state before printing a figure (R5): "Height not reported" when unknown. Under it, where the report has any layer with a height, one line lists the reported layers as the report gives them, in its order and codes, every layer including FEW and SCT: "Reported layers: FEW008, BKN height not reported, OVC040" (R6). It is labelled as the report's layers, not as a ceiling, and is not drawn for a lone heightless layer (which the first line already says).
2. **Flight category.** Unchanged for a heightless first ceiling layer (none, as now). It does change for `OVC005 BKN///`: withheld today, IFR after, and the flight-category flag starts to fire on it. That is the rule applied (the ceiling is known), and it is tested (R3).
3. **The TAF.** A period whose first ceiling layer has no height gets no ceiling and is treated as `withoutCeiling` in `periodFlightCategory` (`taf.ts`), so it can show MVFR, IFR, or LIFR from visibility but never VFR. Today `P6SM BKN/// OVC040` reads VFR, which the plan review confirmed (R1).
4. **The overcast flag.** Where a heightless ceiling layer sits below the overcast in report order, the flag's value says so: "Overcast at 4,000 ft AGL, broken layer below it of unknown height". The closed flag bar shows the value only, not the lead, so the lead alone would hide it (R4). The lead's "lowest cloud" sentence names it too. The trigger is unchanged. A heightless FEW or SCT below is named the same way in the lead (R10), not in the value.

## Steps

1. `ceilingFromLayers(layers, { ordered }): { ftAgl: number | null; state: CeilingState }` in `src/domain/normalize.ts`: `ordered` true for layers parsed from text (the first-layer rule), false for decoded layers (strict). Returns the raw height; the 12,000 ft top stays in `reportedCeiling` (R5).
2. `iem.ts`, both paths in `normalize.ts`, and `taf.ts`'s `ceilingOf` call it; `reportedCeiling` calls it for the figure; `ceilingState` becomes its state for an observation (the observation keeps which path its layers came from, or the state is stored beside `ceilingFtAgl`; whichever leaves `ceilingState` a pure function of the stored observation).
3. `periodFlightCategory` treats a period with an unknown ceiling as `withoutCeiling`.
4. The card's two lines (a pure `reportedLayersLine` in `src/domain/` and its use in `CeilingSkyPanel.tsx`); the overcast flag's value and lead in `advisories.ts`.
5. Comments that describe the old filter, updated after a grep for each name (the review's list: `types.ts`, `ceilingHeights.ts`, `normalize.ts`, `flightCategory.ts`).
6. A fixture scenario `VITE_FIXTURE_SCENARIO=heightless` carrying `BKN/// OVC040` beside `ifr`, for the browser check (R8).

## Tests (behaviour; each proven by restoring the old filter and watching it fail)

- The helper: the four text cases, `VV///`, no layers, FEW/SCT only, several heightless layers; and the strict rule on unordered layers.
- Each feed twice: once through the text (`BKN/// OVC040` gives null and "height-unknown"; `OVC005 BKN///` gives 500 and "known"), once decode-only with no sky group in the text, for IEM (`skyc`/`skyl`), aviationweather.gov (`clouds`), and api.weather.gov (`cloudLayers`) (R2).
- One test that `ceilingFtAgl`, `ceilingState`, `reportedCeiling`, and the TAF's ceiling agree on the same layers (R5).
- The card: `BKN/// OVC040` renders "Height not reported" and the reported-layers line, and no "4,000 ft AGL" as the ceiling.
- The flag: the overcast flag's value names the broken layer of unknown height; the flight-category flag fires IFR on `OVC005 BKN///` (R3; the review said LIFR, but 500 ft is IFR).
- The TAF: a period `P6SM BKN/// OVC040` has no ceiling and no VFR (R1).
- Extend the tests that already cover the case (`advisories.test.ts` "Height not reported", `flightCategory.test.ts` BKN///, `ceilingHeights.test.ts` reportedCeiling) rather than writing parallel ones.

## Gates and checks

`npm test`, `npm run lint`, `npm run typecheck`, `npm run build` on real exit codes; the `heightless` fixture build in Chromium at 1280, 390, and 320 px (with DejaVu Sans forced, as the runner draws); a local review from the global table before the push.

## Where it lands (R7)

1. lspc-weather first, on its own branch, through a pull request: its profile delegates push and merge after the gates, a clean local review, and green CI.
2. dirt-dive's template takes it from lspc-weather (that direction is allowed; the other is not until a licence is chosen).
3. Eloy the same, pushed only at Amelia's yes (public, and outside this session's access).

## Not in this plan

- VFR with no visibility reported, and the wind read only from the NWS decode: separate changes.
- Open, to the open list: whether each feed's decode keeps the text's order for heightless layers; whether api.weather.gov serves vertical visibility as `VV` (if not, `toSkyCover` reads it as no cloud on the decode path, a fault already there); the observed card printing a staffed station's ceiling above 12,000 ft that the archive chart calls "none".
