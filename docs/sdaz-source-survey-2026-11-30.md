# A first look at free data for a point at Eloy, Arizona (2026-12-01Z)

Made at the maintainer's word of 2026-11-30 that she would like to start a version for SDAZ, and that the template "should help users identify as many available sources of free data as possible". A by-hand run of the template plan's setup lookups (docs/dz-template-plan.md, "The setup command") with `scripts/dzSourceSurvey.py`, read-only, for 32.8070, -111.5866: a point typed from memory for Eloy's airport, not the DZ's own landing-area point, which is hers to give. Read about 00:20Z on 2026-12-01.

## What answered

| What | Found | From |
|---|---|---|
| NWS forecast grid | PSR 173,27; forecast zone AZZ553; time zone America/Phoenix | `api.weather.gov/points` |
| Radar | KIWA (Phoenix), 34 mi N | the point, and `radar/stations/KIWA` |
| Nearest reporting station, NWS's list | KCGZ, Casa Grande, 14.4 mi NW, 1,463 ft; then KA39 23.0 mi, KCHD 34.5, KIWA 35.4 | the gridpoint's 28 stations |
| Nearest reporting station, IEM's list | KP08, Coolidge, 12.9 mi, reporting wind (a METAR at 00:20Z); KCGZ 14.6 mi | IEM `AZ_ASOS`, 50 stations, and its currents |
| TAFs | KIWA 35.4 mi N, KPHX 49.2, KSDL 58.9, KDVT 67.0 | `products/types/TAF/locations`, 705 codes |
| Other IEM networks within 20 mi | `AZ_DCP` (river and rain gauges: Eloy 2.8 mi), `AZ_COOP` and `AZCLIMATE` (daily climate: Robson Ranch 2.6 mi), `AZ_COCORAHS` (rain: 2.4 mi); none in `AZ_RWIS` | IEM's networks list, 600 networks |

No station at the field itself is in either list.

## What it says for the template

1. **The plan's station rule would miss the nearest station here.** It starts from the NWS gridpoint's list and keeps the stations IEM also has; KP08 is in IEM's network and not in NWS's 28, so the rule lands on KCGZ, 1.5 mi farther. A lookup that helps a DZ find sources should take the union of the two lists and print both, with which feed serves each.
2. **A survey, not only a choice.** The setup command as planned prints the sources it chose. Her ask is wider: print every free source found for the point, used or not, with its distance, what it measures, how often, and its terms of use.
3. **Not wind, so not a substitute:** the gauge, climate and rain networks near the field measure no wind (assumed from the networks' names; their variables were not read).

## How many a search radius finds here

The maintainer, 2026-11-30: search for every TAF and METAR within a preset distance, 60 mi say. From IEM's `AZ_ASOS` list and the NWS TAF list as saved above, for this point:

| Within | Reporting stations | Of them, with an NWS TAF |
|---|---|---|
| 20 mi | 2 (KP08, KCGZ) | 0 |
| 30 mi | 4 | 0 |
| 60 mi | 12 | 3 (KIWA 34.8, KPHX 49.8, KSDL 59.4) |
| 100 mi | 21 | 5 (adds KTUS 60.7, KDVT 67.3) |

Two things a fixed 60 shows: Tucson's TAF is 0.7 mi past it, and the stations run from 968 to 3,278 ft against the point's 1,500 or so. The TAF column counts NWS-issued TAFs only; a military field's (Davis-Monthan and Luke are in the 100) is issued by the USAF and is not in that list, as Offutt's is not for LSPC. Put to her in chat, not chosen: separate distances for reports and for TAFs, each with a floor ("the nearest three even if farther"), every station listed with its distance, bearing and elevation, and the DZ choosing which to show. Her reply the same day: "a combo of minimum of 3 (or more) closest". My answer: yes, and let the count do the work so no edge drops a near miss: the nearest five of each kind, plus anything else inside the distance (30 mi for reports, 75 mi for TAFs), nothing past 150 mi. At this point that gives the reports KP08, KCGZ, KA39, KMZJ and KCHD (12.9 to 34.5 mi) and the TAFs KIWA, KPHX, KSDL, KTUS and KDVT (34.8 to 67.3 mi), Tucson included. Not yet chosen.

## The DZ's own facts, as given so far

- Aircraft (the maintainer, 2026-11-30): at the Christmas boogie, at the least, Otters, Skyvans, a DC-3 and a Huey. Her word, not read from the DZ's pages. What it means for the config: a DZ's aircraft is a list, and the Drift card's jump-run speed would open on the plane the reader picks, where LSPC's opens on one figure for its 182s.

## Not checked

Whether the field has a weather station of its own on no public network; the NBM text bulletins for KCGZ or KP08; Open-Meteo for this point (its quota is not the sandbox's to spend); aviationweather.gov; and sources this app does not use that a survey could name, each from memory and unread: the University of Arizona's AZMET farm-weather network, Synoptic's mesonet API (a free tier that needs a token), CWOP citizen stations, FAA weather cameras. KP08's report cadence and how long it has reported were not read.
