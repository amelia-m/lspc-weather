# 🪂 LSPC Weather

A skydiving weather dashboard for the **Lincoln Sport Parachute Club** (Brown's
Airport, **NE69**) in Weeping Water, NE — tuned to the conditions that matter
for jumpers and the club's Cessna 182 jump plane.

It consolidates the manual three-site routine (NOAA hourly forecast + usairnet
cloud forecast + KPMV METAR) into one page, and adds **winds aloft** for
freefall drift and **density altitude** for jump-plane climb performance.

> **In development: not endorsed or approved by USPA, LSPC, or any instructor
> or S&TA.**
>
> **Advisory only.** This dashboard *flags conditions and cites guidance* — it
> does **not** decide whether it's safe to jump. Every USPA, CFR, and FAA
> citation here began as an AI recollection. Each has since been read at its
> source — the **USPA SIM** at uspa.org on 2026-09-22 and every cited part
> again on 2026-10-08, the **CFR sections, AIM 7-1-7, and FAA-P-8740-2** on
> 2026-09-23 — and the claims corrected against them. When each cited
> section was last read, and how, is `src/config/readingLog.ts`, shown at
> the end of `#citations`. The club's wind-limit tiers are different in kind: a transcription of an
> undated photo of the posted sign, not a document anyone opened. Neither is an
> instructor's or S&TA's sign-off: verify against the primary source before
> relying on it. Always confirm conditions with current official sources, the
> S&TA, and the pilot in command.

## 🤖 Built with AI

Nearly all of this repository was written by AI coding agents at the maintainer's direction: the application code, the tests, the workflows, the relay, the comparison scripts, and the documents under `docs/`, this README included. The agent is Anthropic's Claude Code. Of the 700 commits on `main` to 2026-11-23 (counted from the GitHub API that day), 580 have the agent as author, each with a `Co-Authored-By:` trailer naming the model that wrote it (Claude Opus 4.8, Opus 5, Opus 5.5, Fable 5.1 and Haiku 4.5 so far); 103 are scheduled workflows committing data; 15 are under the maintainer's name, seven of them carrying an agent's trailer; and two, one pull request of 2026-10-01 that fixed a TAF comparison, were written by OpenAI's Codex agent.

The maintainer sets what the dashboard should do, decides what ships, and supplies the facts about the drop zone, which the cards date and attribute to her. The cited rules were read at their sources by the agents (Citations, below); no instructor or S&TA has reviewed them, as the notice above says. How the work was done is the subject of the maintainer's talk, **How this was built**, linked from the site's footer.

## 🌤️ What it shows

The dashboard has three tabs. **Jumpers** (the plain address) has the wind limits, drift, and the day's planning. **Pilots** (`#pilots`) has the nearby airports' METARs, the sectional, the TAF, density altitude, winds aloft, and briefing links. **Canopy** (`#canopy`) has the exit weight and wing loading card and a pointer to USPA's Canopy Risk Quotient, and no weather. Conditions now, the sky, daylight, radar, and the advisories show on Jumpers and Pilots. Which cards each tab
shows is `src/config/views.ts`. The jumper wind-limit profile (Student,
Licensed and its license, the waiver tiers) and "Set your own thresholds" are on Jumpers only:
the Pilots advisory list leaves out the jumper wind flags (surface wind
against the jumper's limit and the waiver gust ceiling, on the report and on
the forecast), says so, and fires on
the published figures rather than anything set there.

"Set your own thresholds", at the foot of the Jumpers tab, is open on
Licensed only: a student's limits are the BSR's or the club waiver's posted
tier, which the profile selector picks. On Licensed, where nobody publishes a
ground-wind limit, a jumper can set their own wind limit and gust ceiling,
and edit the visibility caution. What they set appears on the Wind
card, the charts' limit lines, and the flags, each marked as theirs.

- ⚠️ **Flags**: the flagged conditions, each with the source it
  relates to: surface wind, the LSPC waiver gust ceiling, visibility, FAA flight
  category, overcast sky, a thunderstorm reported in the METAR, and parachute
  ops after sunset. Every one fires either on a **published limit** (USPA / the
  CFRs / the FAA AIM / the club's posted waiver) or on a plain observed fact —
  overcast reported, `TS` in the METAR, the sun is down. Where nothing published
  sets a trigger, **no flag fires at all**; there is no "app heuristic" label to
  fall back on. No go/no-go verdict. The wind and gust limits are also read
  against the NWS hourly forecast for the next 12 hours: a **Forecast** flag
  names the hours the forecast reaches the same limit, and ranks below every
  flag on a report.
- 💨 **Wind**: the first card on the Jumpers tab, in two halves. On top, in a band of its own and marked "observed", the surface wind: the observation, not a forecast. The reading comes first, as a large figure with its direction and gust, under a chip that says "observed nearby"; then KPMV's distance and the report's time and age; then that it is not the wind now and not the wind at the DZ, and, when KPMV's reports are overdue by its own usual 20 minutes, that too. Where the profile has a limit: one bar with every mark labelled by its figure, and a line per limit saying which reading it is held to (the caution takes the higher of wind and gust, the gust ceiling the gust) and how far over or under the limit that is. The limits follow the profile in the header: Student or Licensed, then for a student USPA BSR or the LSPC waiver, then the waiver's jump-count tier. A band is drawn only where a published source sets it (the USPA ground-wind figure for a student on the USPA BSR limits, the posted club policy for a student on an LSPC waiver tier) and is labelled with that source. The Licensed profile draws no band and says so: nobody publishes a surface-wind limit for licensed jumpers. A licensed jumper who sets their own limit gets a band labelled as theirs. Under it, marked "forecast", the winds aloft table (next entry). Behind the card's one fold, a note gives how the NWS forecast gust, which the Forecast flag reads, compared with KPMV's reports over six months, side and typical size ([docs/nws-gust-archive.md](docs/nws-gust-archive.md)); counts, not a correction.
- 🌬️ **Winds aloft**, the Wind card's lower half and a card of its own on the Pilots tab: speed/direction/temperature at the surface, 500 ft (pattern
  altitude), then 1,000-ft steps to 13,000 ft AGL, interpolated from
  Open-Meteo's 10 m, 80, 120, and 180 m winds and its pressure levels, with
  an "As Schulze" view that rebuilds the hour from his pressure levels
  only, and with the
  spot/exit-separation note standing under the table at any wind speed. It
  follows the forecast hour nearest the clock; −1 h / +1 h buttons step up to
  two hours back and four ahead, and a bar and a line of text always say how
  far the hour shown is from now. KPMV's latest report is a row under the
  table, labelled as the observation it is, next to the forecast's Surface
  row; on the Jumpers tab it is the card's top half as well.
- ⚖️ **Exit weight & wing loading**: body weight plus gear (32 lb, one student rig weighed) over a Navigator 200/220/260/280, against Performance Designs' maximum exit weight for a Student on that size. The chart is the maintainer's transcription, not yet checked against PD's own copy here, and the canopy model and sizes are theirs to confirm (`#citations`, A12). On the Canopy tab, beside a card that links USPA's own self-assessment for canopy choice, the Canopy Risk Quotient, and works none of it.
- 🎯 **Freefall drift / spot**: Schulze-style drift estimate with editable exit, deploy, and fall-rate inputs, worked from whichever hour the winds card shows, with the same hour readout and −1 h / +1 h buttons: stepping either card moves both. Deploy opens on the BSR minimum opening altitude for the profile: 3,000 ft for a student, and under Licensed for the license chosen in the header (3,000 ft for A, 2,500 ft for B, C, and D). Under the spot, **exit separation on jump run**: the seconds between exits for the two ground distances SIM 4-7 C gives (at least 1,000 ft between solo jumpers, 1,500 ft between small groups), worked from a jump-run bearing and an indicated airspeed the reader can change (it opens on 75 kt, the low end of what the club's Cessna 182s fly, on the maintainer's word) and the forecast wind at exit altitude, with the bearing drawn through the drop zone's GPS point over USGS's aerial image of the field, the landing area marked beside it; the line can be offset from the GPS point in tenths of a nautical mile, and is ticked every 0.1 nm. The bearing can also be set on a compass dial or turned with two fingers on the image, and the offset's mark dragged.
- 🌡️ **Current conditions** — decoded KPMV METAR (raw text included).
- 📈 **Hourly wind** — wind/gust chart with precip-probability bars and the
  hours from sunset to sunrise shaded, over a selectable 18 h, 36 h, 72 h, 5 d,
  or 7 d horizon (18 h by default; each longer one appears once the NWS
  forecast runs past the one before it, and past 72 h the axis names days).
- 📅 **10-day outlook** — daily sky, high/low, max wind/gust, dominant wind direction, precip chance; tap a
  day for its hourly detail.
- ☁️ **Ceiling & sky** — the latest report's flight category and ceiling,
  then one table per local day of the forecasts (since 2026-11-18; until
  then an hourly sky-cover/ceiling strip): eight three-hour columns, in
  usairnet's day-table form, which jumpers know, with the NWS forecast's
  sky cover and ceiling, Open-Meteo's cloud cover beside it, and the NWS
  National Blend of Models' two bulletins for KPMV, read through the relay
  ([docs/nbm-lowest-cloud-base.md](docs/nbm-lowest-cloud-base.md)): the
  hourly NBH's lowest cloud base (on the card since 2026-10-27) and the
  three-hourly NBS's sky cover, ceiling, and base (6 to 72 hours ahead,
  the bulletin usairnet's three-day table reads, through the relay's third
  path since 2026-11-12). The cloud heights are drawn as a band the right
  way up, the day's NWS hours open under each table, a blank cell is a
  slot a forecast does not reach, and one line under the tables names
  where the NWS ceiling forecast ends
  (docs/ceiling-sky-layout-review.md, docs/ceiling-sky-rebuild-review.md,
  docs/data-viz-notes.md). Night at the drop zone is shaded. The NBM's
  base is not a ceiling; it and the NBS are a second forecast beside the
  NWS one, never blended with it, and neither flags anything.
- ⛈️ **Precipitation & storms** — max precip and thunderstorm chance over the next
  6 h, forecast rain amount, and an hourly precip-probability timeline (narrow
  bars, a time under every third hour).
- 📡 **Radar** — KOAX (Omaha) loop with a link to the interactive viewer.
- 🛬 **Nearby METARs** (Pilots tab) — the latest report at KPMV, Offutt,
  Eppley, Millard, Lincoln, and Nebraska City, nearest first: distance and
  bearing from the DZ, wind, visibility, sky, FAA flight category, and the
  report's age, with the raw METARs a tap away. One request to IEM's
  Nebraska network, every five minutes while the card is on screen.
- 🧭 **Pilot briefing links** (Pilots tab) — FAA NOTAM Search, TFRs, nearby
  METARs, PIREPs, the GFA, SIGMETs, and the Chart Supplement. Links only: this
  site cannot read NOTAMs or TFRs, and a briefing is the pilot in command's.
- 🗺️ **Sectional chart** — FAA's VFR sectional around the drop zone, from FAA's own tile service, with a ring on the DZ and a zoom step; tap it for SkyVector's sectional on the same spot, or follow its links to live air traffic over the same chart on adsb.lol or adsb.fi.
- 📝 **TAF**: nearest available TAF, raw text plus a decoded table: one row per period (prevailing, FM, TEMPO, BECMG, PROB) with wind, visibility, sky, weather in words, and the FAA flight category (see cross-references below).
- 🏔️ **Density altitude** — DA, pressure altitude, ISA deviation (C-182 note).
  The headline is the dry figure, FAA-P-8740-2's "pressure altitude corrected
  for nonstandard temperature variations"; a row under it gives the figure
  with the dew point folded in. Both by the NWS calculators' formulas, and
  the card prints the station pressure, temperature, and dew point they were
  worked from, so a reader can put them into the NWS calculator.
- 🌅 **Daylight** — sunrise, sunset, and time remaining until sunset. Sunset is
  where the 14 CFR 105.19 night-ops flag fires; there is no earlier "last load"
  countdown, because no published source sets a minutes-before-sunset figure.
- 🩺 **Data health** — per-source freshness, staleness, and error state, plus which
  provider each source is served from, and under the rows this browser's
  requests to Open-Meteo today and this hour, counted as Open-Meteo counts
  them (a request of many variables is several calls; the winds request
  is 9.6) beside its free limits, with a by-day table for the last
  fortnight; the limits are per address, which other browsers on the same
  network share unseen. The METAR row names the feed that
  served the report (IEM, or NWS when its report was the newer one), how old
  the other feed's report was, and whether the feed's decode of the report
  agreed with the METAR text the app parses, amber when it did not. The
  TAF row says which station is shown and, when it is Offutt's, that it
  came from aviationweather.gov via the relay; two NBM rows ("NBM cloud
  base" since 2026-10-27, "NBM three-day" since 2026-11-12) each name
  their bulletin's cycle and say NOAA's bucket answered through the
  relay.

## 🔗 Data sources (all free, no API key)

**What the dashboard reads live**, from the reader's browser:

| Source | Used for |
|---|---|
| [Iowa Environmental Mesonet](https://mesonet.agron.iastate.edu/) (IEM) | the current KPMV observation (raw METAR + decoded), read first; the Nearby METARs card's six stations, from its Nebraska ASOS network |
| [NWS api.weather.gov](https://www.weather.gov/documentation/services-web-api) | gridded hourly ceiling/sky/visibility/wind/precip for the DZ (its view of the NDFD, below), the current KPMV observation as the backup to IEM's, and the Omaha and Lincoln TAFs. Until 2026-11-23 it also served NOAA's FD winds-aloft bulletin as the winds card's fallback; NCEP discontinued that bulletin with the NAM model on 2026-11-03 (NWS Service Change Notice 26-47), so the fallback was dropped and the winds card has one source |
| [Open-Meteo](https://open-meteo.com/) | winds aloft (pressure levels), the 10-day daily outlook, and the second cloud-cover figure on Ceiling & sky; on `#parity` and `#wind-errors`, its winds set against other sources. Weather data by Open-Meteo.com under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The dashboard reworks it: winds and temperatures interpolated from pressure levels to heights above the drop zone, a drift estimate worked from those winds, the outlook's weather codes grouped into its own labels, and on the two pages differences from other sources. The outlook's hourly detail is the NWS gridpoint's. The repository's comparison docs and the archives under [`data/parity/`](data/parity/README.md) hold Open-Meteo data too, under the same licence; what this app does to meet Open-Meteo's terms is in [docs/open-meteo-terms.md](docs/open-meteo-terms.md) |
| The TAF relay ([`relay/`](relay/), a Cloudflare Worker of the maintainer's, deployed 2026-10-27; [docs/taf-relay.md](docs/taf-relay.md)) | three fixed things a browser cannot fetch itself: Offutt's USAF-issued TAF from aviationweather.gov, KPMV's block of the NWS National Blend of Models' hourly bulletin from NOAA's open-data bucket, for the Ceiling & sky card's "base" row ([docs/nbm-lowest-cloud-base.md](docs/nbm-lowest-cloud-base.md)), and since 2026-11-12 its block of the three-hourly bulletin (NBS) from the same bucket, for the card's day tables |
| [NWS radar](https://radar.weather.gov/) | KOAX radar loop (image embed, no API) |
| [FAA VFR sectional](https://faa.maps.arcgis.com/home/item.html?id=6ab79dc5de5743adb3e3b6e3c803aa59) | Sectional chart tiles (image embed, no API) |
| [GoatCounter](https://www.goatcounter.com/) | page counts, on the deployed site only: one image request per page shown, carrying the page's path and title, the referrer, the screen width, and the query string; no cookies, and nothing from browsers opted out or under automation ([docs/page-counts.md](docs/page-counts.md)) |
| Computed locally | sunrise and sunset by NOAA's Solar Calculator method ([`src/domain/sun.ts`](src/domain/sun.ts)), density altitude by the NWS calculators' formulas |

**What only the comparisons read**: the workflows, the scripts under
`scripts/`, and the pages `#parity`, `#wind-errors`, and
[`ceiling-errors/`](public/ceiling-errors/) set the dashboard against other
sources and its own past. Nothing on the cards comes from these.

| Source | Used for |
|---|---|
| NOAA's [NDFD archive](https://noaa-ndfd-pds.s3.amazonaws.com/) | the NWS gridpoint's past: every issued grid of ceiling, sky cover, wind, gust, and direction back to April, set against KPMV's reports ([docs/ceiling-heights.md](docs/ceiling-heights.md), [docs/nws-gust-archive.md](docs/nws-gust-archive.md)) |
| Open-Meteo's Historical Forecast and Previous Runs APIs | its past cloud cover and 10 m wind, the same way ([docs/cloud-cover-sources.md](docs/cloud-cover-sources.md), [docs/surface-wind-sources.md](docs/surface-wind-sources.md)) |
| [usairnet's KPMV page](https://www.usairnet.com/cgi-bin/launch/code.cgi?state=NE&sta=KPMV) | a second decode of the same METAR, every field the page shows ([docs/usairnet-parity.md](docs/usairnet-parity.md)) |
| [Mark Schulze's Winds Aloft](https://www.markschulze.net/winds/?lat=40.8703&lon=-96.1085) | the winds-aloft table beside his for the same hour ([docs/markschulze-altitude-reference.md](docs/markschulze-altitude-reference.md), [docs/run-split.md](docs/run-split.md)) |
| [aviationweather.gov](https://aviationweather.gov/) | its METAR and TAF decoders, against the app's parse of today's reports (`.github/workflows/sky-parity.yml`) |
| IEM's archives | KPMV's past reports, and once Omaha's local storm reports ([docs/nws-gust-archive.md](docs/nws-gust-archive.md)) |
| The [US Naval Observatory](https://aa.usno.navy.mil/) | sunrise and sunset, to check the local calculation (56 of 56 events in 2026 matched to the minute) |
| [uspa.org](https://www.uspa.org/) | the SIM's text, fingerprinted daily so a change to a cited part is noticed (`scripts/simText.live.ts`) |

KPMV (~12 mi from the DZ) is the nearest reporting station and issues METARs;
it does not issue a TAF. TAFs are fetched through a fallback chain —
**KOFF → KOMA → KLNK**. Offutt's TAF is USAF-issued; api.weather.gov does
not carry it and aviationweather.gov sends no CORS header, so since
2026-10-27 the card reads it through the relay (`relay/`,
[docs/taf-relay.md](docs/taf-relay.md)) and normally shows Offutt's. When
the relay or aviationweather.gov fails it shows Omaha's or Lincoln's, says
why, and links Offutt's on aviationweather.gov.

Current conditions come from the Iowa Environmental Mesonet first and
api.weather.gov second, both fetched every 2 minutes, and the newer report of
the two is shown. Timed on 2026-09-27, IEM had each KPMV report 4 to 6 minutes
after it was taken and api.weather.gov 24 to 33, so reading NWS alone left the
dashboard one report (20 minutes) behind for most of every cycle. Both send
CORS headers; `aviationweather.gov`, as quick as IEM, does not, so a browser
cannot read it.

## 🔁 Cross-references

This dashboard gathers a lot of sources in one place — it is **not a
replacement** for the tools jumpers already check. Several cards link out to
well-known external pages that show the *same underlying data*, so you can
sanity-check the dashboard against sources you already trust:

- **Ceiling & sky ↔ [usairnet KPMV aviation
  forecast](https://www.usairnet.com/cgi-bin/launch/code.cgi?state=NE&sta=KPMV)**
  — a page many jumpers use. usairnet has no public API; its three-day
  table is the NWS National Blend of Models' bulletins for KPMV
  ([docs/usairnet-parity.md](docs/usairnet-parity.md), "Where usairnet's
  rows come from"). The card reads the NWS gridpoint API for the drop
  zone's own grid cell and, through the relay, the same two NBM bulletins
  for KPMV, kept apart as two forecasts. One difference to keep in mind:
  usairnet's page is for the KPMV station, while the dashboard's NWS
  forecast grid is centered on the DZ itself (the METAR observation and
  the NBM rows are KPMV's).
- **Winds aloft ↔ [Mark Schulze's Winds
  Aloft](https://www.markschulze.net/winds/?lat=40.8703&lon=-96.1085)** — the popular
  skydiving winds tool; same Open-Meteo model source. After half past the two
  show different hours until one is stepped.
- **TAF ↔ [AWC TAF
  viewer](https://aviationweather.gov/data/taf/?ids=KOFF%2CKOMA%2CKLNK)** —
  shows all three chain stations, including KOFF's USAF-issued TAF, which
  the card reads from the same site through the relay.

If a dashboard number and its cross-reference disagree meaningfully, trust
neither — check the primary source and ask the S&TA.

## 🔤 Abbreviations

The cards and the docs use the aviation and weather shorthand jumpers and
pilots meet elsewhere. In the order they tend to come up:

| | |
|---|---|
| **METAR**, **SPECI** | an airport's routine hourly weather report, and an unscheduled one when conditions change; KPMV's is what "Current conditions" decodes |
| **TAF** | Terminal Aerodrome Forecast: an airport's forecast in periods (FM, TEMPO, BECMG, PROB), issued by the NWS, or by the USAF at Offutt |
| **AWOS**, **ASOS** | Automated Weather (or Surface) Observing System: the station hardware that writes a METAR. KPMV's is an AWOS |
| **KPMV**, **KOFF**, **KOMA**, **KLNK**, **KOAX**, **NE69** | ICAO-style identifiers: Plattsmouth (the nearest reporting station, 11.5 mi from the DZ), Offutt AFB, Omaha Eppley, Lincoln, the Omaha NWS radar, and Brown's Airport, the drop zone |
| **DZ** | drop zone |
| **AGL**, **MSL** | heights above ground level and above mean sea level; the cards use AGL for everything but the sectional |
| **VFR**, **MVFR**, **IFR**, **LIFR** | the FAA's flight categories from ceiling and visibility, best to worst |
| **NWS**, **NOAA**, **WFO** | the National Weather Service, its parent agency, and a Weather Forecast Office (Omaha's is OAX) |
| **NDFD** | National Digital Forecast Database: the NWS's gridded forecast of every element by the hour. api.weather.gov's gridpoint, which the hourly chart and the forecast wind flags read, is its view at the DZ; NOAA's archive of its grids is the forecast's past |
| **NBM**, **NBH**, **NBS** | the National Blend of Models, the NWS's blended guidance, and its hourly (NBH) and three-hourly (NBS) text bulletins per station; the "NBM base" row of Ceiling & sky's day tables is the NBH's lowest cloud base for KPMV, and the "NBM %" and "NBM ceil" rows (since 2026-11-12) the NBS's sky cover and ceiling |
| **HRRR**, **GFS** | NOAA's High-Resolution Rapid Refresh and Global Forecast System, the two models behind the Open-Meteo request the winds-aloft table reads ([docs/run-split.md](docs/run-split.md)) |
| **FD** | NOAA's winds-and-temperatures-aloft forecast (the "FD" or "FB" bulletin), the winds card's fallback until 2026-11-23; no longer issued for the contiguous US since 2026-11-03 |
| **IEM** | the Iowa Environmental Mesonet, Iowa State University's archive and live feed of observations |
| **AWC** | the Aviation Weather Center, aviationweather.gov |
| **GFA**, **PIREP**, **SIGMET**, **NOTAM**, **TFR** | the briefing links on the Pilots tab: the Graphical Forecasts for Aviation, pilot reports, significant-weather advisories, notices to air missions, and temporary flight restrictions |
| **DA**, **ISA**, **QNH** | density altitude, the International Standard Atmosphere it is measured against, and the altimeter setting |
| **UTC**, **Z** | Coordinated Universal Time, which every aviation product is stamped in ("Z"); the cards show the drop zone's local time |
| **TS** | thunderstorm, as coded in a METAR or TAF |
| **USPA**, **SIM**, **BSR**, **S&TA** | the United States Parachute Association, its Skydiver's Information Manual, the Basic Safety Requirements in it, and the Safety & Training Advisor |
| **CFR**, **FAR**, **AIM** | the Code of Federal Regulations (Title 14, Part 105 is parachute operations; "FAR" is the older name), and the FAA's Aeronautical Information Manual |
| **PD** | Performance Designs, whose Navigator canopy the wing-loading card is sized on |
| **CORS**, **CSP** | why some sources need a relay: a browser reads a site only when it sends the Cross-Origin Resource Sharing header, and the build's Content-Security-Policy names every host the page may fetch |

## 🛠️ Develop

```bash
npm install
npm run dev          # dev mode uses bundled sample data (sandbox-friendly)
npm test             # unit tests for the pure domain logic
npm run lint         # eslint
npm run typecheck    # tsc, no emit
npm run build        # production build (uses live APIs)
```

`VITE_USE_FIXTURES=true|false` overrides the data source. Dev defaults to
**sample data**; production builds default to **live APIs**. Live `.gov` calls
work from a normal browser; some sandboxed/CI networks block them.

## 📚 Citations

Advisory thresholds and their sources live in
[`src/config/thresholds.ts`](src/config/thresholds.ts).

**Every number that fires a flag comes from a published document** — the
student ground-wind limit and the opening altitudes from the USPA SIM/BSR, the
visibility floor (both its rows since 2026-10-31, `VISIBILITY_ROW`: the flag
fires below the 5 SM row a full-altitude exit from this DZ is in and says
when the reading is also under the 3 SM row a hop-and-pop is in) and cloud
clearance from 14 CFR 105.17, the flight categories from FAA AIM 7-1-7, the sunset
trigger from 14 CFR 105.19, and the
waivered wind and gust ceilings from the club's posted policy
([`docs/lspc-waivered-wind-limits.md`](docs/lspc-waivered-wind-limits.md)).
Density altitude cites FAA-P-8740-2 for the claim on its card and the
definition its headline follows, and the NWS calculator for the arithmetic;
neither sets a threshold.

**There is no "app heuristic" label.** There used to be: a citation reading
"LSPC Weather — app heuristic" that let a threshold this dashboard invented
still show a "Source:" line. It is gone, and so are the flags that needed it —
the ceiling bands, the fog dew-point spread, the precipitation and
forecast-thunderstorm chances, the licensed wind bands, the winds-aloft trigger
speed, the density-altitude bands, the last-load countdown, and every "watch"
band that sat a few knots under a real limit. They were removed rather than
relabelled, because a threshold nobody published is not something a reader can
check. Rule 3 in [`src/config/thresholds.ts`](src/config/thresholds.ts) now
forbids a citation pointing back into the app, and `tests/thresholds.test.ts`
enforces it.

(The **Watch** badge itself still appears, on the two flags that fire on a
reported condition rather than on a chosen number: MVFR flight category and an
overcast layer. What went was the watch *threshold*.)

Where a removed flag's **guidance** was itself sourced, the guidance stayed and
only the invented trigger went. "Strong upper winds lengthen the spot — plan
jump run and exit separation" now stands under the winds-aloft table at any wind
speed, and the climb-performance note stands on the density-altitude card, each
still carrying its citation. Neither waits on a speed or an altitude the app
picked.

One invented number is still on screen and it triggers nothing: 25 kt, which
sets where the Licensed surface-wind bar tops out.

The dashboard's own **Citations** page — the `#citations` route in the running
app — lists each claim, what the cited section says, and the questions an
instructor or S&TA is asked to settle, plus that one remaining number. Rulings
are entered on the page itself: a verdict per claim, an answer and a note per
question, kept in the browser until sent. The site has no backend, so "Send as
a GitHub issue" opens a prefilled issue in this repository, and "Copy answers"
gives the same text for anyone without a GitHub account.

**Glossary links.** Where a card's prose uses a term the USPA SIM glossary
defines (S&TA, BSR, solo student, AGL, jump run, exit point, exit weight), its
first use on that card links to the glossary, so a jumper can read USPA's own
definition. The glossary has no anchor per term, so a link lands on the letter
heading the entry is filed under. These are links to a definition, not
citations: they back no flag and no figure, they are styled apart from the
citation links (the text's own colour, a thin muted dotted underline), and a
term is left plain in a flag or note that already cites the document it names,
so "BSR" beside a SIM 2-1 link is not a link. The entries, the day the glossary
was read (2026-10-09), and why "waiver", "night jump", and "density altitude"
are left unlinked are in [`src/config/simGlossary.ts`](src/config/simGlossary.ts).

A page, **How far the wind forecasts were from KPMV** (`#wind-errors`), draws
forecast minus reported surface wind as histograms: speed, gust, and
direction, for the NWS forecasts kept hourly (by how far ahead they were
made), for the same NWS forecast since April from NOAA's archive of it,
for Open-Meteo's own archive of its 10 m wind since April (the start of
each run and a day earlier), and, from the surface-wind sample,
Open-Meteo's three 10 m forms and the NWS hour against the same reports.
Its data file is rebuilt by the weekly ceiling data refresh. Counts only,
like the page below.

The Jumpers and Pilots tabs carry a bar of five labelled icons that jumps between sections of the page (at the bottom of a phone, down the left side of a wide screen). A trial layout is at `beta/` beside the site: the same cards on five short pages (Now, Aloft, Sky, Outlook, More), with the flags as one bar that opens at the top of each.

A page, **About this site** (`#about`), holds what the footer used to: the full data credit with what the dashboard changes in Open-Meteo's data, a line on each page behind the dashboard, and who makes the site and how. The footer lists the pages by name.

A page, **Share this site** (`#share`, since 2026-11-30), shows the site's address as a QR code with the address printed under it, for showing to someone at the drop zone. The code is made beforehand by `scripts/shareQr.ts` and committed (`src/config/shareQrRows.ts`), so the site ships no QR library; it carries a tag, `?ref=qr`, that lets the page counts tell a visit that began with a scan (docs/page-counts.md). Every page of the app links it from its footer; the two static pages (the ceiling-error charts and the talk) do not.

A page, **How the winds aloft table is built** (`#winds-method`), explains the Winds aloft card's levels, its Surface row, and how the table compares with Mark Schulze's tool; the card links it in place of a folded note (since 2026-11-22).

A second page, **How different from other sources** (`#parity`), shows what
the scheduled comparison logs add up to: the winds-aloft table against Mark
Schulze's Winds Aloft at the same valid hour, row by row, and the dashboard's
decode of the latest KPMV observation against usairnet's, field by field. It
reports counts and spreads across runs — average, median, 90th percentile,
smallest, and largest gap; how often any row was more than 10° apart; how often
the two pages showed different hours; the two ground rows by time of day and by
day; the observation fields grouped, with the known reasons a field differs;
how long usairnet's page has gone unreadable; and, dated, the checks made by
hand that the figures were read beside — and never a grade. Since 2026-11-11
each table's figures are also drawn above it (`src/domain/paritySvg.ts`),
pictures of the printed figures and nothing more. A daily workflow
writes its data from the logs. The pipeline and how to read the page are in
[`docs/source-parity.md`](docs/source-parity.md).

A third, **[Ceiling forecast errors](https://amelia-m.github.io/lspc-weather/ceiling-errors/)**,
linked from the footer, charts how far the NWS forecast ceiling sat from the
one KPMV reported, hour by hour from April 2026: by size of the miss, as a
raincloud of every hour per band, and band against band, for each grid point
and lead, with the forecasts the dashboard itself read added since October.
Below them, the hourly rain and thunder chances the dashboard read, against
whether KPMV measured rain or reported thunder in that hour
([`docs/forecast-chances.md`](docs/forecast-chances.md)). It
is a static page beside the app (`public/ceiling-errors/`); how it is made and
updated is in [`docs/ceiling-heights.md`](docs/ceiling-heights.md), "The chart".

The footer also links, since 2026-11-11, **How this was built**: the
maintainer's Lincoln AI meetup deck on how this dashboard was developed with
AI agents, a page of the site (`public/talk/index.html`, rendered by
`scripts/renderTalk.sh` from
[`docs/talks/lincoln-ai-meetup/talk.qmd`](docs/talks/lincoln-ai-meetup/)),
which the live-site check loads like any other page.

Every USPA, CFR, and FAA citation here began as an AI recollection; the club's
posted wind-limit tiers did not — they are a transcription of an undated photo
of the sign, and stay that. On 2026-09-22 the USPA SIM sections were fetched
from uspa.org and read: two claims were wrong and were
fixed (the C/D minimum opening altitude, and a USPA licence claim cited to a CFR
that does not mention licences), and two citations that pointed at the SIM
contents page now name sections (4-5 Weather, 4-7 Spotting). On 2026-09-23 the
rest followed: 14 CFR 105.17 and 105.19 through the eCFR, AIM 7-1-7 on faa.gov
and FAA-P-8740-2 from the linked PDF. All four say what the app claimed. Two
sentences said more than their section does and were tightened — the sky card
no longer says jumps "require VFR flight conditions", which 105.17 never
mentions, and the night flag now says whose light it is — and the 105.17 row
for exits at or above 10,000 ft MSL (5 SM, 1 mile from cloud) is printed where
only the lower row was, and since 2026-10-31 the flag holds the surface
reading to it as well as to the 3 SM row (the maintainer's call). What was read is each source as served on one day, not
a printed edition, so **re-verify against the linked primary source** before
relying on any of it operationally.

## 🚀 Deploy

Pushing to `main` runs
[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml): lint, tests,
build, the GitHub Pages publish, then a dispatch of
[`.github/workflows/live-site.yml`](.github/workflows/live-site.yml), which
loads every page of the deployed site at 1280, 390, and 320 px on live data
and opens a `live-site` issue on a fault. Pull requests run lint, typecheck,
tests, and build via [`.github/workflows/ci.yml`](.github/workflows/ci.yml)
without deploying. The deploy workflow enables Pages itself
(`configure-pages` with `enablement: true`); no repo-settings step is
needed. The other workflows are measurement, not gates: `comparisons.yml`
(eight runs a day against usairnet and Mark Schulze's tool, feeding
`#parity`), `parity-summary.yml` (daily; combines them, archives every
record under `data/parity/`), `sky-parity.yml` (daily; the METAR and TAF
decoders, the pilot links, and the SIM text, an issue per failed check), `forecast-keep.yml` (hourly
snapshots of the forecasts to the `forecast-archive` branch),
`ceiling-data-refresh.yml` (Mondays; the ceiling page's and `#wind-errors`'
data), `cloud-cover-fetch.yml` (by hand) and `surface-wind-sample.yml`
(every seventeen minutes, KPMV's wind beside four forecasts of it, feeding
`#wind-errors`). The Vite `base` is
`/lspc-weather/`; override with `BASE_PATH` if hosting elsewhere. The
production build also injects a Content-Security-Policy meta tag scoped to the
data sources above.
