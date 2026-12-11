# Working notes for this repo

A skydiving weather dashboard for the Lincoln Sport Parachute Club (Brown's
Airport, NE69). Read `README.md` for what it shows. This file is the standing
context for working on it.

`.agents/project-profile.md` (drafted 2026-11-23, finalised 2026-12-06 at the maintainer's word) holds what the maintainer's global rules ask a project to settle: attribution, who may push and merge, which review runs.

## The rule that governs everything here

**The dashboard never gives a go/no-go verdict.** It flags a condition and
hands the reader the rule behind it so a human (the jumper, the S&TA, the
pilot in command) can check it and decide. That only works if every flag is
checkable:

> A flag fires on a limit some published source sets, or on a plain observed
> fact, or it does not fire at all.

A threshold nobody published cannot be checked, so it may not raise a flag,
paint a figure in a warning colour, or attach a worded judgement. There is
deliberately **no "house heuristic" citation** to fall back on (rule 3 in the
`CITATIONS` doc block in `src/config/thresholds.ts`, enforced by a test that
no citation may link inside the app).

Removed under this rule, so nobody reintroduces them as an oversight: ceiling
bands, dew-point spread, precipitation chance, forecast storm chance, gust
spread, winds-aloft speeds, density-altitude bands, the last-load countdown,
every "watch" band, two colour highlights in the 10-day outlook, a 30% storm
colour on the storms card, a "fog/low-cloud favorable" verdict on the
humidity line, and a derived sky verdict on the gridpoint fallback path.
Where a removed flag's *guidance* was sourced, it moved onto the card as a
standing note (`WindsAloftPanel`, `DensityAltitudePanel`). Follow that
pattern.

**A sourced figure the app cannot act on has to say so.** BSR 2-1 H states two
student ground-wind maxima, 14 mph on ram-air canopies and 10 mph on round
reserves; this app models no canopy type, so it acts on the first only.
Naming the second without saying that advertised a limit nothing checks, the
all-clear failure. Keep the sourced figure, say which one the band and flag
use. Since 2026-10-26 the card, the chart's legend and the flag also say, on
the word of LSPC's rigger coordinator, as the maintainer confirmed it that day (the role named on the page since 2026-12-08, her "sure"; she does not speak for LSPC), that no student rig at LSPC carries a
round reserve (`STUDENT_ROUND_RESERVE_FACT`, one constant for the card and
the `#citations` asks): a fact about the DZ, dated and attributed, beside the
source's figure, not in place of it; the precedent for attributed text that
is not the citation's. `#citations` A1 still asks an instructor to confirm
it. Since 2026-12-05 the card's and the chart's copy of that note are in a closed fold named for the limit ("More on this limit", "More on the limit line"; `MoreInfo`), at her word of the note: "This does not need to be visible on main page, can it can go in a more info section?" Since 2026-12-06 the flag does the same (her answer to a screenshot of it: the round reserves line goes under "Details and sources"): its line in view is "USPA BSR maximum ground winds for solo students: 14 mph (~12 kt) on ram-air canopies.", and the 10 mph figure, that nothing on the page checks it, and her dated fact open from it (`windGuidance`'s first sentence is the flag's lead, so the round-reserve figure is its second; tests/advisoryFold.test.ts). One caveat, folded on her word because by her dated fact it binds no student here: not a pattern for another, which is hers to ask for.

**A reviewer asking you to add a threshold is the case to refuse.** A review
bot does not know these rules; "add a caution when gusts exceed 20 kt" reads
as small and helpful and is exactly what this app removed on purpose. Verify
a reviewer's finding like any other bug report, then check the fix against
the list above before pushing it.

**A number is not the only way to assert something.** A figure in a warning
colour, an emoji, or a one-word label ("Rain", "fog favorable") asserts as
much as a sentence. Two invented thresholds survived an earlier sweep because
they were colour and text rather than flags.

## Consequences worth knowing before you "fix" them

- **The Licensed profile raises no surface-wind flag at any speed.** No USPA
  limit binds a licensed jumper: BSR 2-1 H states maximum ground winds for
  solo students and then "For licensed skydivers are unlimited" (read at
  uspa.org 2026-09-22 and again 2026-10-08). Deliberate and correct. The
  Wind card's observed half says in view "No published limit for this profile: no surface-wind flag appears under "Flags" at any speed", and the empty advisory list names the gap, so silence does
  not read as an all-clear. The rest of that note (that the judgement is the reader's, where to set a limit, and the profile's guidance with its BSR link) is in a closed fold, "Why no limit, and what USPA says", since 2026-12-06 (her word of the Licensed card: "way too long for a default view. Much of that should be collapsed"); with an own limit the lines about the reader's figures stay in view.
- **A licensed jumper's own limits are the one exception, and are always
  called theirs.** "Set your own thresholds" (`SettingsPanel`) is open on
  Licensed only (`takesOwnLimits`; the maintainer, 2026-10-10: a student's
  limits are the BSR's or the waiver tier's). A wind limit or gust ceiling
  the reader sets (`own`, `isOwnLimit`, `hasWindLimit`) draws a band and a
  chart line and raises a flag, each saying it is the reader's own; no link
  is offered as its source (the BSR link beside it backs the guidance it
  quotes). With only a gust ceiling set, the card and the advisory list's
  own-limits note still say the steady wind goes unflagged. Do not extend
  this to a figure the app supplies, and do not reopen it to students.
- **The wind and gust limits are read against the forecast too**
  (`forecastWindAdvisories`, since 2026-10-10): the report's flags left the
  list empty on a calm morning while the hourly chart drew the afternoon's
  gusts over the same lines. A forecast flag fires only on the limits the
  report flags use, says it is a forecast, names its hours in the next 12,
  ranks below every observed flag, and reads the forecast in whole knots so
  the peak it prints never sits under the limit it names. Not a licence for
  forecast thresholds of the app's own: a forecast storm or rain chance
  still flags nothing. Since 2026-10-28 the Wind card (the Surface wind card until 2026-12-04) carries a
  note on the forecast gust (behind "Stats for nerds" since 2026-11-25) (`FORECAST_GUST_NOTE`, the maintainer's
  call): six months against KPMV's reports, the side and typical size of the
  difference, dated to docs/nws-gust-archive.md and held to it by a test.
  Figures beside the flag, not a correction to it.
- **Every report says how old it is, and the page says when reports are overdue** (the maintainer, 2026-11-24, after AXIS's page said "No live data" in red; `src/domain/reportAge.ts`). The age prints beside the time on the Wind card's observed half, the report under the Pilots tab's Winds aloft table and the Current conditions card, each flag read from the report names it ("From the Tue 1:15 PM report, 12 min ago"; `Advisory.basis`, required, so a new flag has to say what it reads), and Data health's METAR row prints the report's age beside the fetch's. No flag stops firing at an age: that figure would be the app's. "Overdue" rests on the station's own cadence, an observed fact (`reportIntervalMin`, 20 minutes at KPMV in 3,110 of 3,134 archived gaps, `scripts/reportCadence.ts`): past two intervals the cards and the list state the cadence and the age in the card's own type, no colour, and Data health's row turns stale. The observed half's second line says what a report cannot show, and the station's distance is in the disclaimer's first paragraphs, not its fold. Do not shrink these back into small grey notes.
- **The Wind card is first on the Jumpers tab: the observed surface wind in a band, then the forecast winds aloft** (the maintainer, 2026-12-04, reversing her 2026-10-10 card of its own and her 2026-10-30 "not beside the observation"; her condition: "just make the observed visually distinct from the forcast"). `SurfaceWindObserved` (src/components/SurfaceWindPanel.tsx) is the top half; `WindsAloftPanel` places it (`surface`), names the card "Wind", and carries the unit switches, both halves' sources, and the one fold (the forecast gust's note). tests/windCard.test.ts holds this card and the Pilots one.
  - **What sets the halves apart:** the observed half stands in a pale slate band with an edge bar (no flag's colour: a colour on a measured wind reads as a judgement), and each heading carries a chip, "observed nearby" filled and "forecast" a dashed outline (`WindHalfTitle`; at 320 px the chip drops under the heading).
  - **The observed half, in order:** the reading as a large figure (`.wind-figure`: "S 190° **12** kt gusting 22 kt", the text's colour, one spoken phrase; 2026-12-06); "Observed at KPMV (11 mi ENE of the DZ), <time>, <age>. The latest report, not a forecast." (`.wind-observed`); what a report cannot show, one line: "KPMV's wind when the report was taken: not the wind now, and not the wind at the DZ."; then, only where the profile has a limit, the bar. Each mark on the bar carries its figure (limits above, wind and gust below, `spreadLabels`), and each limit's line names it, what it is held to (the caution the higher of wind and gust, the gust ceiling the gust), and how far over or under the reading is, worked from the figures as printed. On a waiver tier the caution is held to the steady wind alone and the gust only to the gust ceiling, the sign's two columns (`windCautionSteadyOnly`, `windCautionReadingKt`; the maintainer, 2026-12-09, "y"; until then a 17 kt gust on 21+ raised a caution at the 18 mph sustained figure under the 20 mph ceiling); the report flag, the forecast flag, the bar, and the table's ticks all read it. One fill colour: a green end read as "fine". Do not bring back a legend in place of the labels, or a bar per limit.
  - **Kept in view on her standing rules:** what a report cannot show, and one line of Licensed's note (below). The round-reserve note is in a fold under the limit's source (above). Not cut further without her word.
  - **The report is also a row under the forecast table** (2026-12-06: "Observed row at bottom for easy comparison"), under the forecast's Surface row, with the limits ticked on its bars; the note under the table says the observed wind is that row and the card's top.
  - **The Pilots tab's card is unchanged:** "Winds aloft", the table, and the report under it as a body of its own (`observed`, `.aloft-observed`, tests/windsObserved.test.ts) headed "Observed at KPMV" in capitals, a gust on a row of its own with both figures set to the longer one's width (`.aloft-figure`), and "no gust reported" where a wind has none (never "no gusts": a report gives a gust only past a 10 kt swing). The heading's cell asks the table for no width (`.aloft-observed-span`), or the forecast rows' directions wrap on a phone.
- **The Winds aloft temperatures are coloured by one fixed scale, the only colour-by-value on the page** (`src/domain/tempScale.ts`; the maintainer, 2026-12-03). Violet through blue, teal, green, and yellow to orange: the same colour for the same temperature every day, no step (a test holds that, and 4.5 to 1 contrast on the card and on the observed row's band). The key under the table says the colour is temperature only and marks no limit. The green is her call, made knowing the Surface wind bar's green end came off for reading as "fine"; so is the orange end (2026-12-09: "it's temperature so orange is fine. it's pretty standard coloring"), made knowing the flags' Watch is an orange, and it stops short of red, the Caution colour. The scale runs -30 to 38 °C (-22 to 100 °F) since that day (her "I don't think we need to go to -40"); colder or hotter keeps the end's colour, its figure printed. Do not colour the wind speeds and do not add a second colour scale.
  - **The key's emoji and the cold note** (the maintainer, 2026-12-09): a face at each end of the key and an ice cube at freezing, on a row of their own above the bar (on the labels' row the hot end's ran into "68°F" at 320 px), never in the table: an emoji on a reading would be a judgement at a figure nobody published. Under the key, in view on every day, a note citing USPA's two Parachutist articles on jumping in the cold (`CITATIONS.uspaWinterWarm`, `uspaWinterSafetyCheck`, read 2026-12-09): gloves that work the handles, emergency procedures practised fully geared, a visor that ices. Neither sets a temperature, so the note prints none and shows whatever the weather; the daily link check holds each article to its own words (`scripts/pilotLinks.live.ts`).
  - **Speed bars** (2026-12-04): each speed, the gust's too, has a slate bar in a column of its own on one fixed scale, a full bar 50 kt (`src/domain/aloftTable.ts`, `SPEED_BAR_FULL_KT`; her figure, on docs/winds-aloft-speeds.md), with a key in view saying the length marks no limit. A wind past the end has ">" on its full bar in the text's colour (`speedBarOver`): a "!" or a change of colour at a figure the drawing chose would be a warning at a threshold nobody published. Do not make it one.
  - **Limit ticks:** on a profile with a wind limit, the limits are ticked on the forecast's Surface row and the report's row, from the one list the observed half reads (`windLimitMarks`), above the bar since a knot is under a pixel; the key names them and points to the limit lines at the top of the card. No tick on "As Schulze"'s Surface row, which is not a ground wind.
  - **Columns:** altitudes in thousands ("10k", spoken in full; `shortAltitude`, never rounded) under a two-line heading ("Alt" over "ft AGL"), "Sfc" for the surface rows (spoken "Surface"), 4px side padding. The drift arrow is in the Wind column before the compass point, larger and brighter with its row's speed in its one blue, evenly, no step (`arrowSize`, `arrowOpacity`); the degrees are a cell of their own, right aligned, no brackets (`.aloft-deg`). Every row is one line at every width; what a narrow card gives up is the bar, drawn from 285 px of table (a container query on `.aloft-wrap`: 40 px at a 360 px phone, 70 at 390, none at 320). Measure a change at 390, 360, and 320 px and in mph.
- **The hourly card is "Hourly wind and sky": the wind plot, then a sky panel at the same hours** (`HourlySkyChart`, `src/domain/hourlySky.ts`; the maintainer, 2026-12-11, option A of two). The panel draws NWS's own weather words (the gridpoint's `weather`, kept as its words, `weatherLabel`; numbered marks, listed with their hours under the key, since a phone has no room for them on the marks), the ceiling forecast as steps in ft AGL (a pale strip on the top edge for "no ceiling", a line on it for a ceiling at or above the top), and the precip chance as a strip of bars, which left the wind plot here (the outlook's day detail keeps them; `HourlyChart`'s `precip`). One dotted line, on the Jumpers tab only: the reader's exit altitude plus 105.17's distance below cloud, 500 ft under 10,000 ft MSL and 1,000 ft at or above (`exitCloudLineFtAgl`; 11,000 ft AGL at the Drift card's 10,000 ft). The exit is one figure for the Drift card and the chart, held by App. Her "y" to that line and to dropping the opening-altitude line; her "yes" to a key, in view, that says the line does not settle 105.17 (above and beside cloud, flight visibility, a broken layer's gaps). Neutral colours, no flag, no word on whether an hour is fit. `weather` joined `GRIDPOINT_FIELDS`, so the forecast keeper stores it from that day.
- **The Ceiling & sky card is one table per local day** (since 2026-11-18,
  the maintainer's word after three readings: docs/ceiling-sky-layout-review.md,
  docs/data-viz-notes.md, docs/cloud-forecast-layouts-elsewhere.md): eight
  three-hour columns, the same hour in the same column of every day,
  usairnet's form, which fits a phone where one wide table does not.
  `src/domain/skyDays.ts` builds the blocks (pure; a slot's time is the
  three-hourly bulletin's column or the earliest hour a forecast has in it;
  figures read at that time exactly), `CeilingSkyDays.tsx` draws them.
  Rules that should stay: every figure printed; a blank cell where a
  forecast does not reach, never a dash (it read as missing data); the
  heights band the right way up (the base a bar at its height, cloud above
  a ceiling; the first version filled from the ground to the base and read
  backwards); one colour per source, none per value; night shaded by the
  slot's greater part (`spanIsNight`); no chip, icon or sky word for a
  slot. From the same day's second reading (docs/ceiling-sky-rebuild-review.md):
  a band column and its base cell are one bulletin's (`slotBase`: the
  three-hourly's where the slot has its column, else the hourly's, dotted);
  a height at or above 12,000 ft is a strip on the top edge, not a height-0
  fill; a row is drawn only on a day with a figure in it; where the NWS
  ceiling forecast ends is one line under the tables, read over the whole
  list (`nwsCeilingForecastEnd`, since a per-day search missed an end at
  local midnight); today is its hourly rows alone from 6 PM (`slotsLeft`,
  by the clock, not the forecast's reach, or a short fixture trips it). The
  strip, its 12/24/36 toggle and the four trial layouts are gone; do not
  bring a scrolling strip back.
- **The visibility flag holds the surface reading to both 105.17 rows**
  (`VISIBILITY_ROW = 'both'`, the maintainer's answer of 2026-10-31 to A8:
  the rows are MSL, so a 10,000 ft AGL exit is in the 5 SM row and a
  hop-and-pop in the 3 SM row). It fires below 5 SM and its value says which
  rows the reading is under (`visibilityRowsUnder`); the guidance carries
  the DZ fact the 3 SM row rests on, dated and attributed
  (`HOP_AND_POP_FACT`), and A8 asks an instructor to confirm both. The two
  single-row settings stay in `VISIBILITY_ROWS`; every test passes with any
  of the three. Neither figure is the app's.
- **The flight-category flag prints a comparison under IFR and LIFR** (the
  maintainer, 2026-11-03): the reported visibility against 3 SM, the lowest
  row of 105.17's table, and the reported ceiling against 2,000 ft AGL, the
  lowest opening altitude in BSR 2-1 I, with 105.17's cloud rules and a
  broken layer's gaps as the caveat (`flightCategoryComparisonParts`; an
  advisory's `citations` is one ordered list, the trigger's source first).
  Since 2026-12-04 (her "y", "but student opening minimum is higher") the
  two comparisons are the flag's lead with its label, in view, as bare
  figures, the ceiling's with the students' and A-license holders' 3,000 ft
  beside the lowest; whose figures they are, the pointer to 91.155, the
  cloud rules and the gaps open from the flag.
  The 2,000 ft derives from one table of 2-1 I's altitudes
  (`OPENING_ALTITUDES_FT_AGL`), which the drift card and A2 read too. MVFR
  gets none, since the figures do not settle it (docs/open-questions.md,
  "Settled: the flight categories against 105.17 and BSR 2-1 I"). The
  flag's level and the overcast flag's Watch are still the app's, put to the
  S&TA as B2 on `#citations` since 2026-11-05 (`JUDGEMENTS`, a `judgement`
  entry: questions only, no claim verdict). Change neither before that
  answer.
- **The Drift card works exit separation into seconds, from SIM 4-7 C's two distances and nothing else** (the maintainer, 2026-11-24; `src/domain/exitSeparation.ts`, `ExitSeparation.tsx`, `EXIT_SEPARATION_FT`). At least 1,000 ft between solo jumpers and 1,500 ft between small groups, over the plane's ground speed, rounded up; the SIM gives no figure for larger groups, so there is no third row. The card also cites USPA's own table of those distances as seconds (its Category F page, `CITATIONS.uspaCategoryF`, copied in `USPA_SEPARATION_SECONDS`; her word, 2026-12-01): the note says the card can read a second longer, a test holds that against the copy, and the card prints nothing from the table. It is the one USPA citation outside the `/sim` link shape; the page has no part anchors, so the daily SIM check compares its rows with the copy (`separationTableRows`). The reader enters the jump run's bearing (labelled degrees true on the list, the dial, and the image's spoken label, as the forecast wind it is worked against is; no magnetic conversion) and the indicated airspeed, which opens on 75 kt, the low end of her figure for the club's Cessna 182s, dated and attributed (`JUMP_RUN_AIRSPEED_FACT`; not held to a published figure, #citations A7 asks). Ground speed is true airspeed (from standard pressure and the forecast temperature at exit altitude) less the headwind, with the crab angle's share for a crosswind. Arithmetic on a published figure: no flag, no colour, no word on whether the seconds are enough; it says what it leaves out (drift after exit).
  - **The image** (`JumpRunMap.tsx`, `src/domain/jumpRunMap.ts`, `DZ_IMAGERY_TILES`; USGS's aerial tiles, static, with a one-pixel SVG that overflows, since a zero-size SVG paints nothing): the bearing as a line with an arrow through the DZ's GPS point (`SITE.gpsPin`, a blue cross: Mark Schulze's point, which she and an instructor believe is the GPS pin, unconfirmed against a pilot's GPS; the key says so since 2026-12-09, dated 2026-11-27, a first pass for her to confirm), an orange ring on the landing area (`SITE.dz`, 1,100 ft NNE), a 1,000 ft bar. Neither colour is a flag's. It shows the bearing and says it is not where the run lies, which is the spotter's and the pilot's. The line can be offset from the GPS point in tenths of a nautical mile toward a compass point (a diamond marks it; `zoomToFit` steps the image out), with ticks every 0.1 nm; the offset moves the picture and no figure. The image is drawn 1.15 times its tiles in a 320 px frame (`IMAGE_SCALE`), so her usual range (0.5 nm north, 0.4 south) stays at zoom 14. The caption is a key and the note three sentences (she called the card "super wordy"): add a mark's meaning to the key, not a paragraph.
  - **By hand** (her word, 2026-12-02): a dial beside the bearing's list (`BearingDial`, a slider to a keyboard, ten-degree steps), two fingers on the image turn the bearing (touch events added by hand, since React's are passive and the page would zoom), and a ringed handle drags the offset (`offsetFromPixels`, whole tenths, sixteen points). Only the handle takes a one-finger drag: a thumb scrolling past the image must still scroll the page. The offset's boxes are under the image, because a box that came and went above it moved the image under a dragging finger. The geometry is tested (`bearingOfPoint`, `turnedBearing`); the gestures were run in a browser by hand and no standing check holds them.
  - Do not bring back a box for the pilot's GPS ground speed (built and dropped at her word), and do not add AXIS's 2 s for large groups or its 6 s floor: they are AXIS's.
- **Wind limits render with a decimal in knots** (`fmtLimitSpeed`): the
  waiver's top gust ceilings are 19 and 20 mph, and rounded to whole knots
  both printed "17 kt", so the tier a jumper earned changed nothing on
  screen. Readings stay whole, as a METAR reports.
- **`compass()` is 16-point.** An 8-point label put 060° in "NE", a 15° error
  that matters over a 10,000 ft freefall.
- **The sky is read from the METAR text, not from the API's `cloudLayers`.**
  On 2026-09-23 api.weather.gov served seven consecutive KPMV observations
  with `cloudLayers: []` and an empty `textDescription` while `rawMessage`
  read `OVC027` to `OVC035`, still empty twenty minutes later (a gap, not a
  lag); the dashboard showed "Clear", "No ceiling" and VFR under a 2,700 ft
  overcast, found from a screenshot of the deployed site.
  `normalizeNwsObservation` parses the sky groups from the text and uses
  the decoded layers only when the text has none; do not "simplify" it
  back. An empty `skyLayers` means *not reported*, the cards say so, and
  `observedFlightCategory` never shows VFR from a report with no ceiling in
  it (visibility alone can establish MVFR/IFR/LIFR, not VFR). The API also
  serves records with no `rawMessage` but a full decode (37 of the last 40
  at KLNK and KAUS, 4 of 40 at KPMV), its decode gives `CLR` a base of
  3,810 m where the text has none, and aviationweather.gov represents a
  clear sky as no `clouds` entries; every comparison allows for those three
  shapes, so do not tighten them without re-sampling. Two watches: the
  METAR row on Data health grades the two decodes against each other
  (`skyDecode`, amber when missing or disagreeing), and
  `.github/workflows/sky-parity.yml` compares the parse against
  aviationweather.gov's decoder daily. `normalizeIemCurrent` reads IEM's
  record in the same order. Since 2026-12-08 the ceiling is the first
  broken, overcast, or VV layer in the text (`ceilingFromLayers`, one rule for
  the three feeds and the TAF), and when that layer's height is not reported
  (`BKN///`) there is no ceiling figure and no flight category: the card says
  "Height not reported" and lists the layers, and the overcast flag names the
  broken layer below it. A lower layer with a height still sets the ceiling
  (`OVC005 BKN///` is 500 ft). From a decode alone, whose order is not known,
  any heightless ceiling layer withholds it. None of 4,166 archived KPMV
  reports to 2026-11-29 had one; `VITE_FIXTURE_SCENARIO=heightless` shows it
  (docs/plans/2026-12-08-heightless-ceiling.md). Since 2026-12-09 a report
  with a sky and no visibility gets no VFR either (`flightCategory`: the
  ceiling alone can give MVFR, IFR, or LIFR; the maintainer's "y"); 10 of
  17,553 KPMV reports from 2026-04-01 to 12-06 had no visibility group, none
  with a ceiling, one a `CLR`. An automated sky says "None at or below 12,000 ft"
  on the Ceiling line and "No cloud detected at or below 12,000 ft" for a `CLR`
  (FMH-1 12.6.9 c and FAA-H-8083-28B p. 24-16, `CITATIONS.fmh1Obs` and
  `faaMetarObs`, read 2026-12-09; the gust note and `VCTS` rest on the same
  two, which replaced the 1998 ASOS User's Guide after a day); an
  observer's `SKC` is still "Clear". A `VCTS` is worded as in the vicinity,
  5 to 10 statute miles off (FMH-1 p. 8-4), not "at the station".
  Since 2026-12-09 the NWS fallback reads the wind and the visibility from
  the text first too (`windFromRaw`, `visibilityFromRaw`; the decode only
  where the text has none in knots or statute miles, or an `M` figure),
  held to IEM's decode of 34,305 KPMV and KP08 reports with no
  disagreement (docs/metar-text-wind.md).
- **The observation is read from IEM first, NWS second, and the newer report
  wins** (`src/domain/iem.ts`, `src/api/iem.ts`), polled every 2 minutes.
  Timed 2026-09-27: IEM had each KPMV report 4 to 6 minutes after it was
  taken, api.weather.gov 24 to 33. aviationweather.gov and NOAA's raw files
  are as quick but send no CORS header. NWS is kept because IEM is a
  university service with no uptime promise; a tie goes to IEM.
  Temperatures come from the METAR text on both feeds (`tempsFromRaw`: the
  T group, else the body group), the decode only when the text has none:
  IEM's `dwpf` is whole °F and converts back a tenth off, and NWS's decode
  can be null while the text has the figure (read 2026-10-09).
- **The NWS gridpoint is fetched with `cache: 'no-cache'`, and the newer copy
  is kept** (`fetchFreshGrid`, `newerGridpoint`, since 2026-10-23). NWS sends
  a `max-age` up to an hour and Chromium answered the ten-minute refresh
  from disk, pinned to one edge copy while other edges served a newer
  forecast: behind the newest known forecast at 10.9% of refreshes (mean
  7.2 min) over 13 days of samples, 6.0% (3.9 min) with the guard. A
  cache-busting query parameter gets a 400. See docs/nws-gridpoint-age.md.
- **A page that shows no weather does not fetch it** (the maintainer, 2026-12-06: "yes"; `routeShowsWeather`, src/config/views.ts; `useWeatherData`'s and `usePolling`'s `enabled`). Canopy and the pages behind the dashboard ask no weather host anything on a cold load (0 requests each, counted in a browser; Jumpers 2 to Open-Meteo); until then every page asked for all of it. What was fetched before a reader left the dashboard is kept, and a poll switched back on first runs when it would have anyway (`pollDelayMs`, src/domain/polling.ts): back within the interval asks nothing new, back after it asks at once. The trial layout's pages all show the flags, so all fetch. Do not start the fetch on those pages "to have it ready": that is the cost this removed. The live-site check holds it since 2026-12-09: it counts each page's requests to the weather hosts over the whole load, Canopy's reload included (`WEATHER_HOSTS`: the build's connect-src list and the radar image's host), and a page of the app that shows no weather fails on one, the hosts named (`weatherRequestFault`, src/domain/liveSite.ts; tests/liveSiteOpenMeteo.test.ts). The two static pages are not asked.
- **A third tab, Canopy (`#canopy`), holds what is about the wing and not the weather** (the maintainer, 2026-11-25: "move the wing loading and canopy risk to a new tab?", named "canopy for now"): the Wing loading card, off the foot of the Jumpers tab, and a card pointing to USPA's Canopy Risk Quotient (`CanopyRiskPanel`; no score worked, none of USPA's bands repeated). The tab shows no advisory list, Data health or unit switch (`VIEW_SHOWS_WEATHER`): wind flags beside a wing-loading sum would read as bearing on it. The live-site check loads it and fails if a card is missing or a weather list appears. Since 2026-12-09, a first pass for her to confirm, one muted line after the Jumpers tab's cards points to it (`CanopyPointer`, outside the grid; no figure, not on Pilots or the trial layout; tests/canopyPointer.test.ts). Open with her: the landing-page idea (docs/open-questions.md).
- **"Stats for nerds" is the one fold on a card, and warnings never go in it** (`NerdStats`; the maintainer, 2026-11-25: "important warnings stay out. details on data-source comparisons get hidden"). Behind it: how one source compared with another and how a figure is worked out (the forecast-gust figures, the Schulze differences, the NBM bulletins' detail, the cloud-cover comparison, the radar marker's method, Density altitude's method). In view, always: a warning or caveat that changes how a figure is read, the limit a card's band or flag is held to with its source, what a report cannot show, a standing note that replaced a flag, a dated DZ fact, a Data line. Her words were the one sentence; the list is this file's reading of it. Most readers never open a fold, so folding a caveat is the all-clear failure; tests read both sides (`tests/support/fold.ts`). docs/card-fold-triage-2026-11-25.md is the card-by-card reading.
  - **A key to a table is not stats** and folds on its own, under "How to read this" (`ReadingKey`: Ceiling & sky's key, a list of seven labelled items since 2026-12-06, `.csd-key`; the TAF's word meanings). The TAF's "not a jump rule" and "Not decoded" stay in view.
  - **`MoreInfo`** holds two things, each at her word: the round-reserve note (2026-12-05) and most of the Licensed note on the Wind card (2026-12-06).
  - **A regulation's table of figures is detail** (her "go", 2026-12-06): the Ceiling & sky note below VFR is one line in view ("14 CFR 105.17 bars parachute ops into or through cloud and sets flight visibility and distance from cloud.") with the rest under "The figures and their sources" (`.ceil-rules`: 105.17's two rows and source, how the visibility flag reads them, the pilot's 91.155 with its rows nested). A visibility figure the reader edited in Settings stays in view on that line; a test holds it.
- **A flag in the list keeps one rule sentence in view and opens the rest, and its source links, from "Details and sources"** (`guidanceParts`, `Advisory.lead`, `AdvisoryPanel`; the maintainer, 2026-12-04, three times in a day: "super wordy, let's keep the top line info with expandable sections or links for details"; of the first cut, "too big/wordy ... a warning that gets ignored because it's a wall of text is nearly pointless"; and "consider moving source links into the hidden sections?"). In view on every flag, always: its level, name and figure, the report it was read from, and the guidance's lead. Every flag has the one fold, closed, named for what it holds. The lead is the guidance's first sentence, so write a flag's rule first and short; the visibility flag has none (`lead: ''`) where its value says the comparison ("2 1/2 SM, under the 3 SM minimum for any exit altitude"; "under the 5 SM minimum for exits at or above 8,818 ft AGL"; her word the same day, of "under both rows": "improve the ... language to be clearer. also can probably fold the details"); a flag keeps more only for a figure the reader would not otherwise see (`lead`): the flight-category flag's two comparisons under IFR and LIFR, as bare figures with the students' 3,000 ft beside the lowest opening altitude, and the overcast flag's layer under the overcast. The wind flag on an edited or own limit puts the sentence naming that figure first. Folded since that day, where they were in view: that the visibility reading is the surface's and the rule is flight visibility, whose figures the comparisons are, 105.17's clearances. No lead runs past 40 words (tests/advisoryFold.test.ts holds each of these). Do not grow the leads back, and do not fold a flag's figure or its report line.
- **The wind flag's figure is the reading, then what reached the band and the band's figure, in one unit** (the maintainer, 2026-12-06, of a screenshot that read "13 mph (11 kt), gusting 20 mph (gusts at or above the caution)"): "13 mph, gusting 20 mph: gust at or above the 14 mph caution"; "wind" where the steady wind reached it; "the edited 10 kt caution" and "your 15 kt limit" for a figure from Settings. "At or above" and "caution", never "over the limit": the Student band is 14 mph rounded down to whole knots. The other unit is in the line under it, not in the figure.
- **A wind flag names one unit, the reader's** (the maintainer, 2026-12-06: "This and similar flags should only show either miles per hour or knots based on what is selected via the app-wide toggle"). The profiles' guidance is written in its sources' unit, miles per hour, and a flag prints it through `speedsInUnit` (src/domain/units.ts): "14 mph on ram-air canopies" or "12.2 kt on ram-air canopies", the tiers as "max wind 15.6 kt, gusts under 17.4 kt", no bracket with the other unit. The band's own description is per unit too (`windBandCaveat.bandIs`: the rounding to whole knots is said in knots only). A test reads every wind flag on six profiles in both units and fails on the other unit's name (tests/forecastAdvisories.test.ts). `#citations` prints the guidance as written, in the source's unit. A new flag's guidance with a speed in it goes through the same function.
- **The visibility flag's figure says "at the surface"** (the maintainer, 2026-12-06): "2 1/2 SM at the surface, under the 3 SM minimum for any exit altitude". The reading is the station's surface visibility and 105.17's is flight visibility at altitude, which was said only under Details. Where the 5 SM row starts above a field is `fiveSmRowFromFtAgl` (the greater of 10,000 ft MSL less the field and 1,201 ft AGL, the rule's "more than 1,200 feet above the surface"; read at the eCFR 2026-12-06; 8,818 ft here either way; tests/exitRows.test.ts).
- **The flag list is called "Flags"** ("Conditions to note" until 2026-12-04; the maintainer's decisions of 2026-12-04 on a copy of this dashboard, relayed by another session, and her "go" here the same evening). Its subtitle is "Not a go/no-go call. You decide.", the trial bar reads "2 flags" or "No flags from the available data", and open it hides the list's own heading, which said the name twice. The list and the bar have the plain border every card has: the blue stripe read as a level for the whole list, and each flag keeps its own level's. After "This is not clearance to jump" the empty list and the closed bar say who decides (`whoDecides`, src/components/flagWords.ts): a student profile is sent to their instructor, Licensed to their own judgment, both to the drop zone's guidance and USPA's Basic Safety Requirements; the Pilots list keeps its own sentence. Her words, no figure and no verdict. From 900 px the section rail is the raised card colour with its words in the text colour and a bar beside the current section (it was easy to miss).
- **The Jumpers and Pilots tabs carry a section bar** (`SectionBar`; option B of docs/mockups/layout-options-2026-11-25.html, tried at `beta/` from 2026-11-25 and the layout since 2026-11-27, the maintainer: "Move beta to the main page. I and an instructor looked at it"). Five labelled icons per tab (`VIEW_SECTIONS`; on Jumpers Wind, Hourly, Sky, Outlook, Radar since 2026-12-04, when the Wind card took the winds aloft in and "Aloft" became the hourly chart) that scroll to a section's first card (`data-card`, set through `CardAnchor`, since the grid's children must stay the cards) and mark the one in view (`activeSection`); bottom of a phone, a left rail from 900 px; none on Canopy or the pages behind the dashboard. The flags stay first: the bar only shortens the trip. The live-site check holds the bar on both tabs and off every other page.
- **A trial layout lives at `beta/`: five short pages on a bottom bar, with the flags as one bar that opens** (option C of docs/mockups/layout-options-2026-11-25.html; the maintainer, 2026-11-30; on trial still, her word of 2026-12-06). The build copies the built page to `dist/beta/index.html` (`betaPagePlugin`, vite.config.ts) and the app renders `TrialLayout` when its address is that folder (`isBetaPath`, src/domain/trialNav.ts). Now, Hourly, Sky, Outlook, and More (`PLACES`, src/config/places.ts: together the Jumpers tab's cards, each once, a test holds it; the hourly page keeps the address `#aloft`; `#pilots` and `#canopy` open from More). App builds the header, the cards, the flag list's props, Settings, and Data health once and both layouts arrange them, so a card cannot differ between the two. **The flag bar (`FlagBar`) closed is never a count**: it names each firing flag with its level and figure, and keeps in view, a clause each, what a short or empty list cannot say (reports overdue, figures edited in Settings, the surface wind unflagged on a profile with no limit, jumper limits left off the Pilots list, and that an empty list is not clearance). It is open on Now. Every page keeps the disclaimer and the footer's credit. The standard pages link the trial from `#about` only; a test holds it. Sibling elements keyed by the page need different keys. The live-site check loads two of its pages and holds the standard pages free of its pieces. If it becomes the layout, drop the copy and the path test; if it is dropped, `TrialLayout`, `FlagBar`, `PlaceBar`, `MoreMenu`, `places.ts`, and `trialNav.ts` go together.
- **Below 900 px the dashboard's header is a grid, not the wrapped column it was** (`.app-head-dash`, `.profile-toggles`; the maintainer, 2026-12-02, of a phone screenshot: 199 px of a 390 px screen became 129): the unit switch on the title's line, the profile's groups side by side under the subtitle, the waiver's tiers on their own line. The two wrappers are `display: contents` there, so a new control in the header needs a place in the grid, and the pages behind the dashboard, which share `.app-head`, are not touched. Under 390 px the subtitle's and the buttons' type and the buttons' side padding follow the screen's width (her word, 2026-12-06: "The 320px is still wrapping more than I'd like. Can we have display-dependent sizing?"; `clamp()` on `vw`, each upper end the size the 899 px rule gives, so nothing steps at 390; down to 11 px of type on the tiers and 11.5 px elsewhere at 320 px; the buttons' heights held by `min-height`): at 320 px a waiver tier's header went from 202 px to 125, Student on BSR and Licensed from 148 to 97; at 360 px from 186 to 127 and 132 to 99 (the sandbox's font; in DejaVu Sans, wider than a phone's, a waiver tier is 182 px at 320). Measure a change at 390, 360 and 320 px in each profile state (Student on BSR, on a waiver tier, Licensed) and on Pilots: the rows wrap differently in each.
- **The disclaimer is a pop-up over the page until the reader taps its button, then one line where the banner sat** (`DashboardDisclaimer`, both layouts; the maintainer, 2026-12-06, over her 2026-11-30 banner: "Tapped through is fine but it needs to be noticed as a separate piece from the rest of the page"). `.disclaimer-modal` is a dialog fixed over the page: only its button closes it (not Escape, not a tap on the dimmed page), the button takes focus, Tab stays inside (`keepTabInside`), and the page behind does not scroll. The button reads "Got it, hide notice for 90 days" (`DISCLAIMER_ACK_LABEL`, her words). The note: "Not endorsed by USPA, LSPC, or by any instructor or S&TA, and no instructor has signed off its cited rules (the citations page lists them). It flags conditions; it does not decide whether it is safe to jump. Confirm with the drop zone's staff, the S&TA, and the pilot in command.", then "Observations are from KPMV, about 11 mi ENE, not at the drop zone" (that phrase in bold, her word of 2026-12-04; an underline would read as a link), then the sources in a closed fold. The line keeps who has not endorsed the site, that it does not decide, and the station's distance; "Read in full" opens the pop-up again. The tap lives in the browser and stops holding when the in-view words change or after 90 days (her figure; `src/domain/disclaimerSeen.ts`; after a rewording move `DISCLAIMER_WORDING`, at 2026-12-06 now, and the fingerprint in tests/disclaimer.test.ts; markup and the button are outside the fingerprint). Storage that cannot be read shows the pop-up: the failure to guard is a reader who never saw it. The live-site check fails on a first visit that gets the line, and since 2026-12-07 works the pop-up on the Canopy page at every width (`walkDisclaimer`, `disclaimerWalkFaults`: focus, the scroll lock, Escape, Tab, the button, a reload on the live leg only, "Read in full"). Do not give it a second way to close, and do not drop the station's distance from the line. A browser script that reads the page behind has to tap the button first.
- **The Share page (`#share`) draws a QR code made beforehand, and the code's address carries the one tag that counts a scan** (the maintainer, 2026-11-30). `scripts/shareQr.ts` writes the code for `SHARE_QR_URL` (`SITE_URL` plus `?ref=qr`, `src/config/share.ts`) into `src/config/shareQrRows.ts` with qrcode-generator, a dev dependency imported only by `scripts/qrRows.ts`; the page draws the rows (`src/domain/qrPath.ts`), black on white inside a four-module quiet zone whatever the theme. After changing the address or the level, run the script and commit the rows: a test makes the code again and fails otherwise. GoatCounter reads `ref` as where a visit came from, so no code counts scans, and the address printed under the code has no tag (docs/page-counts.md). Do not make the code in the browser, ask a service for it, or take its colours from the theme. `SITE_URL` is the deployed address, written once: the count host and the live-site check's default derive from it. A page that renders in place of the dashboard ends in `PageFoot` (the way back and the Share link).
- **"At the DZ" is the drop zone's own pages, as links and nothing else** (`DZ_LINKS`, `DzLinks`; the maintainer, 2026-11-30): on `#about` and the trial's More page, not the footer. Hours, prices and menus on those pages are the DZ's and change without notice, so none is copied; a link she gives and the sandbox cannot open says so in the config's comment. No card when the list is empty.
- **The footer is a credit line, the pages' names and a sign-off** (the maintainer, 2026-11-25: "this block is getting huge"). A page's line of description, the full statement of what the dashboard changes in Open-Meteo's data, and who makes the site are on `#about` (`AboutPage`; `SITE_PAGES` feeds both). That card says since 2026-12-06 that the maintainer is a newly licensed skydiver, with her USPA licence number, and not an instructor, S&TA or coach (her word, and of the number: "It's not a secret"); on About only, not the banner (tests/aboutPage.test.ts). The footer keeps Open-Meteo's link, the licence's and the words "reworked by this dashboard": the fact of the change in view on every tab. Do not grow the footer back; a new page goes in `SITE_PAGES`.
- **Offutt's TAF comes through a relay of the maintainer's** (`relay/`, a
  Cloudflare Worker at `lspc-taf-relay.amelia-m.workers.dev`, deployed
  2026-10-27; `TAF_RELAY_URL` in `src/config/tafRelay.ts`; docs/taf-relay.md).
  Workers Builds deploys `relay/` from `main` on merge, so a relay change
  needs no deploy step (seen 2026-11-03). The USAF issues the TAF,
  api.weather.gov does not carry it, aviationweather.gov sends no CORS
  header, and a workflow copying it was ruled out on GitHub's Actions terms
  ("part of a serverless application", read 2026-10-20). The Worker fetches
  fixed things only (the TAF; since 2026-10-27 KPMV's block of the NBM's
  hourly bulletin, `/nbm/KPMV`; since 2026-11-12 its three-hourly bulletin,
  `/nbm/KPMV/nbs`, 6 to 72 hours, the one usairnet's three-day table reads;
  docs/nbm-lowest-cloud-base.md) and answers only the site's origins. Its
  entry module exports only the handler: Cloudflare's runtime refuses any
  other named export.
- **Sunrise and sunset are NOAA's method, held to NOAA's own script.**
  `src/domain/sun.ts` ports NOAA's Solar Calculator
  (gml.noaa.gov/grad/solcalc/main.js); its tests match that script to 5 ms,
  and rounded to the minute it matched the US Naval Observatory's API in 56
  of 56 events across 2026 (read 2026-10-03). It replaced a simplified
  formula that put sunset 2 to 3 minutes late, so the 14 CFR 105.19 night
  flag fired late. Do not swap in a shorter formula without re-running that
  comparison.
- **The winds aloft have one source, Open-Meteo, and no fallback** (since 2026-11-23, the maintainer's word). The fallback read NOAA's FD winds-aloft bulletin from api.weather.gov; NCEP discontinued the bulletin with the NAM model at 12Z on 2026-11-03 (NWS Service Change Notice 26-47, read 2026-11-23; the last CONUS issue in IEM's archive is 08:01Z that day, and aviationweather.gov's winds table answers that it is discontinued), so it could only fail. When the request fails the last answer is kept and marked stale, and the cards say when there is none. Do not bring a fallback back without a bulletin that is being issued (docs/open-questions.md, "Dropped: the FD winds fallback").
- **Schulze's "Surface" row is not a surface wind.** It is a straight line
  through his raw pressure levels read at 0 ft (here between his 1000 hPa
  level, underground at this DZ, and 975 hPa), matched in 72 of 72 hours at
  four sites on 2026-10-03; it reads like the wind a couple of hundred feet
  up and runs above the 10 m wind this app shows, most at night
  (`docs/markschulze-altitude-reference.md`, "How the surface row was worked
out"). Against KPMV's measured wind the 10 m row was nearer in 104
  of 156 hours to 2026-10-08 (his 23, tied 29; same doc, "Which Surface row
is nearer the measured wind"), 51/11/17 over 79 hours at the landing area
to 10-17 (`scripts/surfaceRows.ts`), and 249/47/73 over 369 hours to 11-04
(same doc, "Again, to 2026-11-04"). A point about heights, not a fault in his
  tool.
- **The winds-aloft table can differ from Mark Schulze's, and each cause is
  known.** Both read Open-Meteo; from 2026-09-23 the app sampled the same
  pressure levels below 18,000 ft (`OPEN_METEO_PRESSURE_LEVELS`, thirteen
  of his twenty) and the same hour agreed within 4° and 1 kt everywhere.
  Since 2026-10-08 the app also samples the 80, 120 and 180 m winds
  (`OPEN_METEO_HEIGHT_LEVELS_M`, the canopy layer), which decide the 500 ft
  row his table lacks and can move the compared 1,000 ft row on
  high-pressure hours, and the default table takes seven pressure levels
  his does not (`OPEN_METEO_EXTRA_PRESSURE_LEVELS`). The card's "As
  Schulze" view rebuilds the hour his way (`interpolateAsSchulze`), and the
  comparison logs both tables against his (`asSchulze` beside `aligned`),
  so `#parity` shows the app reproduces his table and how far the default
  moves from it. Keep "As Schulze" his method exactly; improvements go in
  the default. The two can be on different forecast runs for the same hour
  (114 of 1,611 comparisons to 2026-10-05, mostly between half past and ten
  to the hour): settled 2026-10-27 by the run-split sampler
  (docs/run-split.md), it is the minute a new HRRR run reaches Open-Meteo's
  servers, not his next-hour request. Run `scripts/schulzeCompare.live.ts`
  before touching the interpolation.

## Citations

Every USPA, CFR and FAA reference began as an AI recollection (the club's
posted tiers are a transcription of an undated photo of the sign, and say
so). The **USPA SIM** sections were read at uspa.org on 2026-09-22 (every
cited part again 2026-10-08), the **CFR sections, AIM 7-1-7 and
FAA-P-8740-2** on 2026-09-23 (105.17, 105.19 and 91.155 again 2026-11-03),
and the claims corrected against them. A reading is not an instructor's
sign-off, and the difference is not a detail to smooth over. The page at
`#citations` (`src/components/CitationsPage.tsx`, data in
`src/config/citationsChecklist.ts`) records per claim what the section says,
when and where it was read, and what a reading could not settle, and takes
the reviewer's answers (a verdict per claim, an answer and note per
question, kept in the browser by `src/api/citationAnswers.ts`, sent as a
prefilled GitHub issue or copied text by `src/domain/citationAnswers.ts`).
It says nothing about what the app used to claim; a test rejects that
wording. History lives in the commit log.

When each cited or quoted section was last read, in which edition and how,
is `src/config/readingLog.ts`, listed at the end of `#citations`; every
citation has exactly one entry there and its note's date must be the entry's
(a test holds both). uspa.org names its online SIM only as the "2026 SIM" and
revises it within an edition (its change-document list, seen 2026-10-10,
held only 2021-2022 and 2023-2024 revisions), so each cited or quoted SIM
part is also pinned by a SHA-256 of its text (`simPartText`,
`src/domain/simText.ts`, from the part's anchor to the next part's).
`scripts/simText.live.ts` takes it again daily and fails when a part's words
change or its anchors are gone, when a quote in a SIM-reading entry's
"source says" lines is in none of the parts tied to that entry (CFR and club
quotes and the questions are skipped), when uspa.org cannot be fetched, or
when the SIM page names an edition other than `SIM_EDITION_YEAR`
(`simEditionYear`): a new edition means reading every part again. After reading a part again, take its
fingerprint with `PRINT_SIM_FINGERPRINTS=1`, and move `SIM_LAST_READ` only if
every part was read that day.

Words the SIM glossary defines link to it from the cards' prose (`SimTerm`,
`src/config/simGlossary.ts`, read 2026-10-09): each term at most once per
card, never in a label, caption, input prompt, readout, the unit of a sourced
figure, or an existing link. The glossary has anchors per letter heading
only (`…/sim/glossary#S`; K, Q, V, X and Y have none), so do not invent a
per-term fragment. They are links to a definition, not citations: in neither
`CITATIONS` nor the reading log, styled apart, and a term stays plain in a
flag or note that already cites the document it names (`linkableTerms`).
Linking a word asserts its definition applies: "waiver" stays unlinked (A5
still asks whether the club's tiers were filed as a SIM 2-2 waiver), "night
jump" (the glossary's one-hour figure is not the night flag's trigger),
"density altitude" (the card quotes the FAA's definition and adds a "With
humidity" row the glossary's method leaves out). `scripts/simText.live.ts`
checks daily that each linked term is still a heading under its letter
(`glossaryHeadings`).

When touching a citation:

- `source` and `url` must name the same section, or neither may. A test
  enforces this.
- Where the governing section is unknown, the citation stays on the document
  index **and says so in its note**: a confidently wrong section number sends
  a jumper to the wrong rule while looking authoritative.
- Never write that a citation has been checked unless you opened the
  document. Say what you read and when ("read in the online SIM at uspa.org
  on <date>"), not "verified": the website's SIM on one day is not a printed
  edition.
- SIM links carry the page's own part anchor (`…/sim/2-1#1H` for 2-1 H; the
  served HTML marks each part with `<a class="anchoroffset" name="1H">`,
  readable with curl, read 2026-09-23). The scheme is the section's digit
  within its chapter plus the part letter, and a test checks the anchor
  names the part. Add an anchor only after reading it on the page.
- `www.ecfr.gov` answers a script with a 302 to a bot-check host. The eCFR
  API serves the same text with `--compressed`:
  `https://www.ecfr.gov/api/versioner/v1/full/<date>/title-14.xml?part=105&section=105.17`.
  Leave citation URLs on the human-facing pages; say in the note that the
  API was read and which "current as of" date it served.

## What can and cannot be verified from a sandbox

Outbound network access goes through a policy-enforcing egress proxy; a
change to the environment's allowlist applies to a running session as soon
as it is saved. Allowlisted, with subdomains: `*.weather.gov`,
`aviationweather.gov`, `gml.noaa.gov`, `tgftp.nws.noaa.gov` (NOAA's raw METAR
and TAF files), Open-Meteo, USPA, eCFR, FAA, FAASafety, usairnet,
markschulze.net, `amelia-m.github.io`, `mesonet.agron.iastate.edu` (IEM,
since 2026-09-29); since 2026-10-03 `aa.usno.navy.mil` (the US Naval
Observatory's sun and moon API), `skyvector.com`, `tiles.arcgis.com` (FAA's
VFR sectional tiles) and `*.blob.core.windows.net` (GitHub's artifact
downloads redirect there); since 2026-10-08 `github.com`, the ADS-B networks
(`adsb.lol`, `adsb.fi` with `globe.` and `opendata.`, `airplanes.live`,
`opensky-network.org`, `api.adsb.one`), map tiles (`tile.openstreetmap.org`,
`*.tile.openstreetmap.de`, `server.arcgisonline.com`,
`services.arcgisonline.com`), `earthdata.nasa.gov` and `heywhatsthat.com`
(docs/adsb-receiver.md); since 2026-10-20 `docs.github.com` and
`developers.cloudflare.com`; since 2026-10-26 `vlab.noaa.gov` and
`blend.mdl.nws.noaa.gov` (MDL's NBM text card and bulletin viewer),
`nomads.ncep.noaa.gov` (NOAA's copy of the NBM bulletins; the S3 bucket
`noaa-nbm-grib2-pds` answered before) and `www.flyaerodyne.com` (`creativecommons.org` is not: the proxy answered 403 on 2026-11-25); since 2026-10-27
`lspc-taf-relay.amelia-m.workers.dev`; since 2026-10-28
`basemapstyles-api.arcgis.com`, `opengeo.ncep.noaa.gov` and
`geocode.arcgis.com` (radar.weather.gov's viewer, docs/radar-interactive-link.md;
its basemap art at
`cdn.arcgis.com` is not, and the map draws without it); since 2026-11-24 `basemap.nationalmap.gov` (USGS's aerial imagery for the jump-run image), `axis.tools` and `archive.org` (`web.archive.org` is allowed too but resets every connection from here). Reachable is not
readable: `globe.adsb.fi`, `api.adsb.one` and `airplanes.live` answer a
script with Cloudflare's 403. The list is the project's; the environment's own can differ: on 2026-11-23 the session's ("sandbox", read with `get_environment`) lacked `aviationweather.gov`, `tgftp.nws.noaa.gov`, `gml.noaa.gov`, the `*.weather.gov` wildcard (only `api.` and `radar.`), USPA, eCFR, FAA, FAASafety, usairnet, markschulze.net, the Naval Observatory and the NOAA S3 buckets, and the proxy answered each with a CONNECT 403; the maintainer restored them that day and the next, with `*.noaa.gov` added (docs/open-questions.md). Comparison artifacts can be read with
`curl -sL https://api.github.com/repos/amelia-m/lspc-weather/actions/artifacts/<id>/zip`
(the session's GitHub proxy supplies the credential); `gh api` refuses to
follow that redirect.

Checkable from here, and checked: the live NWS and Open-Meteo paths and the
TAF chain, by running the app's own fetch and
domain code under Node; component output on live data via
`renderToStaticMarkup` (how the old FD fallback's fake Surface row was found);
the radar GIF and its georeferencing; the SIM, CFR, AIM and FAA sections
behind the citations; the usairnet KPMV page as a second decode of the same
METAR (plain HTML, with a browser User-Agent).

Not covered by `npm test`, so do not imply a green suite covers them:

- **The deployed site in a browser, against live data: checkable since
  2026-10-17.** Playwright's Chromium does not trust the proxy's
  TLS-intercepting CA on its own (`~/.pki/nssdb` is empty and `certutil` is
  not installed), but `--ignore-certificate-errors-spki-list` takes the
  hashes of the proxy's own CA certificates from `/root/.ccr/ca-bundle.crt`
  (subjects with `O = Anthropic`); with them and the session proxy it loads
  <https://amelia-m.github.io/lspc-weather/> and the live APIs and still
  rejects any other certificate (without the flag the same load fails with
`ERR_CERT_AUTHORITY_INVALID`):

  ```
  d=$(mktemp -d)   # fresh, so no certificate from an earlier split is trusted
  spki=$(csplit -s -z -f $d/ca- /root/.ccr/ca-bundle.crt '/-----BEGIN CERTIFICATE-----/' '{*}';
    for f in $d/ca-*; do openssl x509 -in $f -noout -subject | grep -q Anthropic &&
      openssl x509 -in $f -pubkey -noout | openssl pkey -pubin -outform der |
      openssl dgst -sha256 -binary | base64; done | sort -u | paste -sd,)
  # in the script:
  # chromium.launch({ executablePath, proxy: { server: process.env.HTTPS_PROXY },
  #   args: [`--ignore-certificate-errors-spki-list=${spki}`] })
  ```

  Through the proxy, Open-Meteo's requests can fail on the first try as
  "blocked by CORS policy" and succeed on the app's retry: the proxy's own
  answer on a slow request, which a reader's browser and a GitHub runner
  never meet. Both pages name `public/favicon.svg` since 2026-10-17 (the app as
  `/favicon.svg`, which Vite rewrites under the base; the ceiling-error
  page as `../favicon.svg`; before that the browser asked for
  `/favicon.ico` and got a 404; `tests/favicon.test.ts` pins the links and
  the file).
  docs/open-questions.md, "Viewing the deployed site from the sandbox", has
  the rest.

  For a change not yet deployed, serve the production build over local http
  and let Playwright fulfil cross-origin images itself (how the radar marker
  was verified):

  ```
  BASE_PATH=/ VITE_USE_FIXTURES=true npm run build
  (cd dist && npx http-server -p 8788 -s &)
  # in the script: page.route('https://radar.weather.gov/**', r => r.fulfill({ body: localGif }))
  ```

  That exercises the real bundle under the real CSP at 1280/390/320 px. To
  have live data too with a local server (the relay under `wrangler dev`,
  say), give Chromium the proxy and the SPKI list as above **and**
  `bypass: '<-loopback>,localhost'`, or the localhost page goes through the
  proxy, which answers plain HTTP with 405 (2026-10-27). A Node render is
  not a substitute for either: `renderToStaticMarkup` runs no effects,
  loads no images, applies no CSS.
- CI runs the same fixture-backed suite. Nothing in `npm test` touches the
  network.

**The sandbox cannot delete a remote branch**, and the failure looks like
success: `git push origin --delete <branch>` prints "Everything up-to-date"
and exits 0 while the ref stays, and `gh api -X DELETE
/repos/.../git/refs/heads/<branch>` answers 403 (a policy denial, checked
2026-10-17 and 10-18); the GitHub MCP server has no delete. A merged branch
is the maintainer's to tidy; put the list in `docs/open-questions.md`.

**And a merged-looking branch is not an unused one.** These `claude/*`
branches are not one per PR: a session keeps one and reuses it, so between
merges a live branch has no commits outside `main`. On 2026-10-17 that
reading put `claude/fervent-feynman-zm42xw` on a deletable list hours after
it had merged eight PRs (#167-#174). Only the branch's PR list (`gh api
"/repos/<owner>/<repo>/pulls?state=all&head=<owner>:<branch>"`) and its last
push date say whether anyone is using it.

Two habits: `NODE_USE_ENV_PROXY=1` plus
`NODE_EXTRA_CA_CERTS=/root/.ccr/ca-bundle.crt` makes Node's fetch go through
the proxy; and `markschulze.net` 403s without a `Referer`.

NOAA's NDFD archive (`noaa-ndfd-pds.s3.amazonaws.com/wmo/<element>/`) is the
NWS gridpoint's past, large but quick from here. A header's third letter is
the region: `U` is CONUS (`YWUZ98`, gust, 3-day), `A` Puerto Rico (`YWAZ88`),
so list by the full header. The CONUS 3-day files come every half hour at
30 to 57 MB; the comparisons take the last in each of 00, 06, 12 and 18Z,
120 files a month, and `scripts/cloudCoverFetch.py` with `WORKERS=6` fetched
a month of gust (about 6 GB) in about a minute and a half (2026-10-23).
Which NDFD elements match the API value for value is in
docs/open-questions.md, "Forecasts kept for later": search the docs before
calling anything there unchecked.

**Open-Meteo from the sandbox: none by default** (the maintainer, 2026-12-06: "let's be more intentional about rate of requests"). A browser look at the site from here, deployed or local, answers the page's Open-Meteo requests from the test data (`scripts/openMeteoStub.ts`, `stubOpenMeteo(page)`; `scripts/liveSite.ts` does it whenever `LIVE_USE_PROXY` is set, unless `LIVE_OPEN_METEO=live`), and the report of such a look says Open-Meteo's own answer was not checked. A live call from here is for a question about Open-Meteo's answer and nothing else: say first how many requests it is and what they weigh (one dashboard load 10.6 calls, the winds request 9.6 of them; a full live-site run about 130: 24 requests, the four pages that show weather at three widths), read `X-RateLimit-Remaining` on the first answer, and stop at a daily or hourly 429 without retrying. Anything over about 100 calls runs as a workflow on a runner, whose address is GitHub's (shared too: seven live-site runs were refused to 2026-12-07, the first on 11-20, the seventh by the daily limit; docs/live-checks-tally.md). Every merge to `main` costs a deploy and a live-site run, about 130 calls from a runner, so changes are landed together where they can be. A 429 from Open-Meteo is a note of the live-site check and the run passes (her word, 2026-12-06; `isOpenMeteoRefusal`, src/domain/liveSite.ts); and since 2026-12-09 so is its request timing out from the check's address (`isOpenMeteoTimeout`; 8 of a month's 15 failed runs, docs/live-checks-tally.md; decided for her to confirm). The timeout is a note only on evidence it was Open-Meteo's: the row's text names the timeout and the host, or the row reads "Failed to fetch" and every failed Open-Meteo request of the load was `net::ERR_TIMED_OUT`; "Failed to fetch" alone names no host and stays a fault. Any other error on the row is still a fault, and the script prints Open-Meteo's own answer to a refusal. One slow load is a note, but the run fails when every load that shows weather passed only by the timeout note (`openMeteoNeverAnswered`; her "go with your recommendation", 2026-12-09): that is Open-Meteo down for everyone, or a request of ours too slow to answer. So a passing run says Open-Meteo answered at least one page, not all: on a refused or timed-out load the winds table was not looked at. The app asks Open-Meteo once more after a network failure or a 5xx and not at all after its own 20 s timeout (`OPEN_METEO_OPTS`, `retryTimeouts`; her "y", 2026-12-09; three attempts until then): its server charges a request it took in when it finishes and serves an address one request at a time (docs/open-meteo-terms.md, "An attempt nobody waited for"). The 20 s was given for phones on a weak signal; after a timeout the page asks every source once more 45 s later (`QUICK_RETRY_MS`, src/hooks/useWeatherData.ts: one quick refresh per run of failures), and then waits for the ten-minute refresh.

Open-Meteo's daily request limit is per address, and the sandbox leaves by a
pool of shared addresses (eight seen in 160.79.106.0/24 on 2026-11-19 via
Cloudflare's `/cdn-cgi/trace` on an allowlisted host it fronts), so it
can be refused for a day by other tenants: "Daily API request limit
exceeded." Eight times so far (2026-09-23, 10-10, 11-12, 11-13, 11-19, 11-25, 12-04, 12-06; and on 2026-12-05 at 00:38Z the hourly limit instead, "Hourly API request limit exceeded", `X-RateLimit-Limit: 5000` in a 3,600 s window with none remaining, reset 01:00:15Z), the first six
with `X-RateLimit-Remaining: 0.0` of 10,000 and a reset moments after
midnight UTC, when nothing of this repo was running
(docs/open-questions.md, "How the sandbox hits the limit"). A key on
Open-Meteo's paid tier would give the sandbox a quota of its own, the
maintainer's call. GitHub runners have their own addresses and met it first on 2026-11-20 (no 429 in about 2,000 archived requests read 2026-10-10; six live-site runs refused to 2026-12-06, above), so a heavy
Open-Meteo fetch runs as a workflow (`.github/workflows/cloud-cover-fetch.yml`,
by hand, added 2026-10-11); a script that fetches from here gives up on the daily-limit 429
rather than retry it (`scripts/cloudCoverFetch.py` does) and fetches in
parts. Readers' browsers call from their own addresses. The free API charges
a request its weight, variables over ten (times days over fourteen above
fourteen), read in its server source 2026-10-31 (docs/open-meteo-terms.md):
the app's winds request is 9.6 calls, so 10,000 a day is about a thousand of
them, not a thing to spend on a test of the limit. Each browser counts its
own requests the same way (`src/domain/openMeteoUsage.ts`, every attempt
through `fetchJson`'s `onAttempt`, since 2026-10-31) and Data health shows the count by UTC day for a fortnight; since
2026-11-04 the API exposes its own count in `X-RateLimit-*` headers (windows
roll per client from its first request), which Data health prints for the
address from the newest answer (`parseRateLimitHeaders`, `ServerQuota`) and
keeps per request so the By-day table shows the day's tightest
(`tightestOf`).

## Conventions

- **Every finding goes in the repo in the same piece of work.** A fetch, a
  test result, a comparison, a dead end worth not repeating: write it in the
  relevant `docs/*.md`, `docs/open-questions.md` (anything waiting on the
  maintainer) or here, with any data under `data/parity/` beside the script
  that made it. A reply in the chat is not a record (on 2026-10-13 two
  investigations were reported only there until the maintainer asked). A
  project hook (`.claude/settings.json`, UserPromptSubmit) repeats this on
  every prompt.
- **Record it briefly.** A record is the outcome and what it rests on: the
  date, the figure, the file, the run or issue number, who decided. Not the
  process: no narrative of the attempts, no restating a question once it is
  settled (replace the history with the result and a pointer), no repeating
  in open-questions what a doc already says (one line and the doc's section
  name), no "what follows is the question as it stood" tail. A sentence over
  a paragraph, a figure over an adjective. Every session reads these files,
  so their length is a cost: on 2026-11-20, at the maintainer's word,
  docs/open-questions.md was cut from 25,000 words to 15,000 and this file
  from 9,800 to about 6,000 with nothing lost. An entry that outgrows a
  screen is the sign to condense it.
- **Lists of three or more take the Oxford comma** (the maintainer, 2026-12-06: "Use Oxford commas anywhere applicable"): "winds, clouds, and the spot", in the site's text, the README, and anything written from now on (notes, comments, commit messages). A source's own words are quoted as the source wrote them, and so are hers. The site's text and the README were swept that day, and code comments and the docs on 2026-12-07 (kept at her word, 2026-12-08); not swept: this file's and the open list's older entries, the talk, and a list with a comma or full stop inside an item, which the finder cannot see.
- **No em dash in prose; one may stand for a missing figure** (the maintainer, 2026-12-07: "em dashes are okay for a missing figure (eg in a table) but I generally do not want them in prose"). Prose is the site's text, comments, docs, tests' titles, and commit messages; a quotation keeps its source's. Swept that day (docs/open-questions.md).
- **Comments explain WHY, with domain context.** Calibrate on
  `src/domain/densityAltitude.ts`. Never write a comment describing behaviour
  the code does not have; several did, and each misled a later reader.
- `src/domain/` is **pure**: no I/O, no `Date.now()`, no mutable module
  state. Time is passed in. Side-effecting helpers live in `src/api/`.
- New domain module ⇒ new tests under `tests/`. Vitest runs in a `node`
  environment over `tests/**/*.test.ts`; no jsdom. Component behaviour is
  tested with `react-dom/server`'s `renderToStaticMarkup`.
- A removed flag is tested by asserting it is absent **in conditions that
  would previously have tripped it**.
- **Prove a new test by breaking the thing it names.** Revert the behaviour,
  watch the test fail, restore (with sed or a scripted edit, never `git
  checkout` on an uncommitted file: a fix was lost that way twice). Two
  tests here passed identically with the code they claimed to pin deleted:
  one put its fixture on the wrong side of a boundary, one asserted that a
  set built from `CITATIONS` contained a `CITATIONS` url.
- **Changing a function's contract stales comments that describe it
  elsewhere.** `interpolateWindsAloft` stopped extrapolating and silently
  falsified a comment in `spot.ts` justifying its own extrapolation
"matching `sampleAt`", a rationale in `useWeatherData.ts` and the card
text in `WindsAloftPanel`. After changing what a function
  guarantees, grep for its name and read every hit.
- **Before writing that something was not checked, search the docs for
  it.** On 2026-10-23 an open question said the NDFD gust's match to the API
  was "not yet checked"; it had been, 42 of 42 hours, three hundred lines
  further down the same file.
- **Open-Meteo's data carry its credit wherever they are shown**, the
  repository included: a doc quoting its figures gets the credit under its
  title, a figure drawn from it a credit line (`histogramGridSvg`'s
  `credit`), an archive of it a line in `data/parity/README.md`
  (docs/open-meteo-terms.md).
- Derive values rather than writing them down twice: a hand-written
  `distanceMi: 12` had drifted from the real 11.54 (`src/domain/geo.ts`).

## Verifying UI work

Playwright is available. It reaches https:// sites only with the proxy's CA
keys passed to `--ignore-certificate-errors-spki-list` (above, "The deployed
site in a browser"); local `npm run dev` over http works either way. Do not
report a live-site UI check as done on the strength of a Node render.

The browser binary is under `/opt/pw-browsers/` and its path moves with the
container image: `chromium-1194/chrome-linux/chrome` to 2026-11-21,
`chromium-1243/real/chrome-linux64/chrome` on 2026-11-22; find it with
`find /opt/pw-browsers/chromium-* -maxdepth 3 -type f -name chrome` (the
`chromium` symlink beside it is not the executable), pass it as
`executablePath` and do **not** run `playwright install`. Playwright is
installed globally: import `/opt/node22/lib/node_modules/playwright/index.mjs`.
`npm run dev` serves the app with fixtures. Run throwaway scripts from the
repo root, then delete them.

Check 390 px and 320 px, not just desktop: a page-wide horizontal scroll,
overflowing headers and a control over the Refresh button were all
phone-only. A sideways scroller does not hold an absolutely positioned
`.sr-only` label unless it is itself positioned (the Ceiling & sky strip
widened to 847 px at 390 until `.sky-scroll` got `position: relative`,
2026-10-24). Text that depends on the clock needs the clock set: the
forecast hour stepper's readout prints a weekday only when the valid hour is
on another local day, and that word pushed its `+1 h` button off a 320 px
page every night after about 11:30 PM Central until 2026-10-31 (issue
#249); Playwright's `clock.install` with `timezoneId: 'America/Chicago'` puts
a fixture build at any hour. The sandbox's font is not the runner's: here
`system-ui` is Inter, on a GitHub runner DejaVu Sans, which is wider (the
#249 row ran to 298 px here and 339 there); DejaVu Sans is installed here,
so force it with `page.addStyleTag({ content: "* { font-family: 'DejaVu
Sans' !important }" })` to measure what the runner will. A fixture build made with `VITE_FIXTURE_SCENARIO=ifr` shows a low report in place of the fair one (mist at 2 1/2 SM under an overcast at 400 ft; `IEM_CURRENT_IFR_FIXTURE`, since 2026-12-04, her "or expand the test data"), for the visibility, flight-category and sky-cover flags, which the fair fixture never draws. A late report on a fixture build, for the "reports overdue" lines: `page.clock.install({ time })` before the load, then `page.clock.setSystemTime(time + 45 * 60_000)` and `page.clock.runFor(61_000)`, which moves the clock on without running the two-minute refetch and ticks the page's own once (2026-12-02). Vitest hands a stylesheet imported with `?raw` back empty, so a test of the stylesheet reads it from disk (`tests/styleVariables.test.ts`, which also fails on a custom property used and never defined: three rules asked for `--fg` until that day).

## Gates

`npm test`, `npm run lint`, `npm run typecheck`, `npm run build`, on their
real exit codes. CI runs on pull requests and on dispatch, never on a push
(`.github/workflows/ci.yml`), so commits on a branch with no open PR are
unchecked. `main` deploys to GitHub Pages on push.

Local review first; a hosted review bot (Copilot, Codex) only when the maintainer asks for one by name (her global rule, confirmed for this repository 2026-11-23). Before a pull request: the four gates, then a local review chosen from the global rules' table, with its findings and what was done about each in the PR body. Copilot's review draws on a monthly quota that ran out mid-PR on 2026-09-23.

`.github/workflows/live-site.yml` is not a gate: daily, after every deploy
(started by `check-live` in `deploy.yml`, since a `workflow_run` trigger
missed deploys dispatched with a workflow token) and on dispatch, it loads
the deployed site in a browser on a runner pinned to `ubuntu-24.04` (since
2026-10-30; `ubuntu-latest` became 26.04 and Playwright 1.56.1 would not
install Chromium, issue #237), every page at 1280, 390 and 320 px on live
data (`scripts/liveSite.ts`), and fails when a reader would meet a fault as
`src/domain/liveSite.ts` counts one: a script error, the crash screen, a
page wider than the viewport, a site
file not served, a Data health source in error or still loading, the TAF or
NBM relay fetch failing (NOAA's bucket failing behind the relay is a note),
the radar image not drawn, the parity summary or ceiling page's data not
loaded, and since 2026-11-05 the hour stepper's content past its row
(`hourNavs`, `measureHourNavs`), and since 2026-11-30 the Share page's code not drawn whole, under 240 px a side or past the viewport, or the address under it not the deployed site's; the width rule names the elements past the
edge since #208's 3 px could not be traced from a width alone. A second leg (`late-evening`) builds the fixture site and
checks every page with the browser's clock at 2026-10-31T04:45Z, 11:45 PM
Central (`LIVE_CLOCK`, `LIVE_SITE_URL`), the half hour in which #249 showed;
the live leg never pins a clock, since live data would not hold the hour.
Another host's failed request and console errors are notes, since the app
retries them; a page failing its first load is loaded once more; a failure
on `main` opens one issue labelled `live-site`. It runs from the sandbox too
(the script's header has the environment), against the live site or a local
build. Its loads are not counted as page views (docs/page-counts.md). How
often each network-facing check has failed, and why, is tallied in
docs/live-checks-tally.md (taken 2026-11-07; take it again after a month of
the retry rules).

`.github/workflows/sky-parity.yml` is not a gate: daily and on dispatch,
under `scripts/*.live.ts` with its own `vitest.live.config.ts` so `npm test`
stays hermetic. It fails when the app's METAR sky parse, its derived flight
category or its TAF group decode (`src/domain/taf.ts`, against
aviationweather.gov's `fcsts` decode, QNH within 1 hPa since 2026-11-03)
disagrees with aviationweather.gov's decoder on today's reports; when a
Pilots tab deep link, or since 2026-11-24 the link to USPA's Canopy Risk Quotient page (on the Canopy tab's card since 2026-11-25) (`USPA_CANOPY_RISK_QUOTIENT`: a pointer to USPA's own self-assessment, no score worked here; its earlier PDF address went dead unannounced), stops opening what it should (`scripts/pilotLinks.live.ts`;
the Chart Supplement edition scheme is inferred, `src/domain/chartSupplement.ts`,
and held on the first edition that could have shown it wrong, 2026-10-29);
and on the SIM checks under "Citations" (`scripts/simText.live.ts`). On
`main` it opens one issue per failed check, labelled `sky-parity`,
`pilot-links` or `sim-text` (`live-checks` for a run that failed before
they started), titled by the failed test with the failure's own message
(`src/domain/liveIssue.ts`, since 2026-10-31); a run dispatched on a branch
opens none. Fetches are tried twice on a timeout, a connection reset or a
502, 503 or 504 (`scripts/liveFetch.ts`: #147 and #238 were one timeout
each, #256 one 502, 2026-11-18's SIM failure one reset); any other status is
the finding. The same job prints two reports that never fail the run:
`scripts/schulzeCompare.live.ts` (this app's winds-aloft profile beside Mark
Schulze's; needs a Referer and a browser-like User-Agent) and
`scripts/usairnetCompare.live.ts` (the dashboard's decode of the latest KPMV
observation beside usairnet's). Since 2026-11-24 the first also logs the same hour's table from Open-Meteo's RRFS model against the default (`rrfs` on the record, with both models' cloud cover; `rrfsLogOf`, src/domain/modelCompare.ts): Open-Meteo says the HRRR, which the unnamed request is served from here, goes with RRFSv2, and the log measures the change before it comes (docs/open-questions.md); `#parity` shows it since 2026-11-25 as a panel of its own (`rrfsSummary`, `RrfsPanel`: RRFS minus default by altitude, each run's age, the count of runs first). `.github/workflows/comparisons.yml` runs
both eight more times a day at different minutes; each run uploads one
`@@parity {json}` line as a `parity-<run id>` artifact (kept 14 days), and
the summary takes only runs on `main`.

`.github/workflows/parity-summary.yml` combines those artifacts daily with
`scripts/paritySummary.ts` into `public/parity/summary.json`
(`src/domain/paritySummary.ts`, pure), also reading the temporary sampler's
`data/parity/logs-to-2026-10-05.jsonl.gz` (usairnet every two minutes, Schulze
every four, 2026-09-30 to 10-05; before that throttled cron lines from
09-24; the sampler, `scripts/sampleLoop.sh` in the history, was a looping job
because GitHub ran an every-fifteen-minutes schedule under ten percent of
the time), commits it to
`main` (rebased first, up to three tries, since a PR merged under it on
2026-11-19) and dispatches the deploy. Since 2026-10-19 it also archives
every record not yet archived as `data/parity/parity-logs-<day>.jsonl.gz`
(`scripts/parityArchive.ts`, dropping records seen twice), so nothing drops
off after fourteen days; the archive keeps the arrival timings
(`arrivalLags`), which only two-minute samples give (docs/source-parity.md,
"What the sampler found"). The page at `#parity` renders counts and
spreads, never a grade, with each table's figures drawn above it since
2026-11-11 (`paritySvg.ts`).

`.github/workflows/forecast-keep.yml` commits what the dashboard's forecasts
said (the gridpoint fields the card reads, `GRIDPOINT_FIELDS`, and
Open-Meteo's 10-day outlook, `openMeteoDailyUrl`) to the `forecast-archive`
branch, one gzipped
file an hour (`scripts/forecastKeep.ts`; never touches `main`). Since
2026-10-16 it is a looping job (`scripts/forecastKeepLoop.sh`, a snapshot at
minute 23 of each hour, five or six a run) that queues its own successor
before it starts; a three-hourly schedule restarts it if a dispatch fails.
To stop it, disable the workflow in the Actions tab. The ceiling-error page
scores the kept rain and thunder chances against KPMV
(`src/domain/chances.ts`, docs/forecast-chances.md);
`scripts/keptForecastsVsKpmv.ts` sets the kept wind, gust, direction,
temperature, visibility and rainfall against them by hand
(`src/domain/keptForecasts.ts`, docs/kept-forecasts-vs-kpmv.md); `scripts/nwsGustArchive.ts` sets six
months of NDFD gust against KPMV (`src/domain/ndfdGust.ts`,
docs/nws-gust-archive.md).

The page at `#wind-errors` draws forecast minus reported surface wind as
histograms: the kept NWS forecasts by lead, the NDFD archive by lead
(`data/parity/ndfd-wgust-*`, `ndfd-wind-*`, from 2026-04-01), Open-Meteo's
archived 10 m wind by run (`data/parity/om-wind-*`), since 2026-11-25 its RRFS by name beside the default model over the same hours (`omRrfsArchiveSection`; records tagged `model` in the same files, from 2026-09-26; docs/rrfs-comparison-plan.md), and the surface-wind
sample by source (`src/domain/windErrors.ts`,
`src/components/WindErrorsPage.tsx`). Its
data file, `public/wind-errors/summary.json`, is rebuilt weekly by the
ceiling data refresh (`scripts/windErrorsData.ts`, held to the published
file by `windErrorsShrinkage`); the docs' figures are dated readings
(`docs/img/*-wind-errors-<day>.svg`, drawn with `--figures`, never
overwritten).

`.github/workflows/surface-wind-sample.yml` is standing: every seventeen
minutes (shares no factor with sixty, so the samples walk through every
minute of the hour; five from 2026-10-09 to 10-30) it runs
`scripts/surfaceWindCompare.live.ts` through `scripts/surfaceWindLoop.sh`
and uploads `surfacewind-*` artifacts, one per sample in eighteen slices
since 2026-11-10, each run queueing its successor; `parity-summary.yml`
archives them as `data/parity/surfacewind-<YYYY-MM>.jsonl.gz`
(`scripts/surfaceWindArchive.ts`) and the weekly refresh rebuilds the
`#wind-errors` sample section from them. Since 2026-11-24 each sample also asks Open-Meteo's RRFS by name (record version 3: `rrfs`, a forecast source against the report, and `om.sameAsRrfs`), and `parity-summary.yml` runs `scripts/defaultModelCheck.ts` daily, which opens one `model-switch` issue once most of a day's runs say the default is no longer the HRRR (`defaultModelSwitched`, tried for the change's first week; docs/rrfs-comparison-plan.md). It changes nothing the dashboard
shows; the first three weeks are in docs/surface-wind-sources.md. The
maintainer, 2026-10-30: one season is a brief window, so do not time-box or
delete it again without asking. The run-split sampler (`.github/workflows/run-split-sample.yml`,
`scripts/runSplitLoop.sh`, both deleted 2026-10-27;
`data/parity/runsplit-2026-10-23-to-2026-10-27.jsonl.gz`,
`scripts/runSplitSummary.ts`, docs/run-split.md) was the same pattern; its
"different runs" rule is shared with the comparison (`rawGap`,
`src/domain/runSplit.ts`), as are the fetches (`scripts/schulzeFetch.ts`).

`.github/workflows/ceiling-data-refresh.yml` (Mondays 07:41Z, often started
hours late, and on dispatch) fetches the NDFD ceilings, KPMV's reports,
Open-Meteo's archived wind and NDFD's wind, gust and direction from the
newest kept record's day to the last whole UTC day, commits them under
`data/parity/` with both rebuilt page files to `main`, and dispatches the
deploy. It fails, committing nothing, when a fetch brings nothing newer or a
rebuilt file holds less than the published one (`src/domain/ceilingRefresh.ts`,
`windErrorsShrinkage`); a run on another branch commits nothing; the wind
side is independent, so its failure leaves the wind file as published,
still commits the ceiling data, and fails the run last
(docs/ceiling-heights.md, "The chart").

usairnet's page is read by `src/domain/usairnet.ts`, tested against station
blocks saved from the live pages (`tests/fixtures/usairnet/`). Formats its
first parser misread, each shown on `#parity` as the parser's disagreement:
a gust between the speed and the direction, present weather in the heading,
"Solid Overcast" (the FAA's word for OVC is plain "Overcast", AC 00-45H
Table 3-3), fractional visibility ("1 1/4 Miles") and a north wind's 360°
against the page's "0° North". Records carry a version (`v`), and the
summary counts each corrected row only from the version that fixed it
(`FIELD_SINCE_VERSION`); a calm wind is compared as no direction on both
sides; an unparsed page keeps its text near the station (`pageText`).
usairnet redesigned the page about 2026-10-09 and nothing parsed it for 17
days, because the usairnet line never fails a run and nothing watched the
`#parity` rows stop growing (docs/source-parity.md, "usairnet's redesign");
the parser reads both layouts (the old is `view=legacy`), records carry
`v: 4` and the raw METAR. When a comparison that "never fails" goes quiet,
the summary's `unreadable` count is where it shows.

Open items live in `docs/open-questions.md`.
