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

Two things a fixed 60 shows: Tucson's TAF is 0.7 mi past it, and the stations run from 968 to 3,278 ft against the point's 1,500 or so. The TAF column counts NWS-issued TAFs only; a military field's (Davis-Monthan and Luke are in the 100) is issued by the USAF and is not in that list, as Offutt's is not for LSPC. Put to her in chat, not chosen: separate distances for reports and for TAFs, each with a floor ("the nearest three even if farther"), every station listed with its distance, bearing and elevation, and the DZ choosing which to show. Her reply the same day: "a combo of minimum of 3 (or more) closest". My answer: yes, and let the count do the work so no edge drops a near miss: the nearest five of each kind, plus anything else inside the distance (30 mi for reports, 75 mi for TAFs), nothing past 150 mi. At this point that gives the reports KP08, KCGZ, KA39, KMZJ and KCHD (12.9 to 34.5 mi) and the TAFs KIWA, KPHX, KSDL, KTUS and KDVT (34.8 to 67.3 mi), Tucson included. Settled 2026-11-30 ("y start with 5 for now"); the rule is in docs/dz-template-plan.md, after the setup command's steps.

## The list the setup should offer (the maintainer, 2026-11-30)

Her words: the template's setup "should offer user a list of the closest with info about things like differing altitudes, availability of different kinds of data (taf, metar, etc), altitude (including diff from DZ)". What that list would hold for this point, from the files saved above (the difference from the DZ needs the DZ's own elevation, which is hers to give and is never looked up):

| Station | Distance | Elevation | Reports (METAR): which feed | TAF (NWS-issued) | Last report read | IEM's archive from |
|---|---|---|---|---|---|---|
| KP08 Coolidge | 12.9 mi NE | 1,553 ft | IEM only | no | 00:20Z | 1944 |
| KCGZ Casa Grande | 14.6 mi NW | 1,463 ft | IEM and NWS | no | 23:56Z | 1992 |
| KA39 Ak-Chin | 23.1 mi WNW | 1,283 ft | IEM and NWS | no | 23:55Z | 2016 |
| KMZJ Pinal Airpark | 25.4 mi SE | 1,873 ft | IEM only | no | 00:10Z | 1942 |
| KCHD Chandler | 34.5 mi NNW | 1,243 ft | IEM and NWS | no | 23:47Z | 1999 |
| KAVQ Marana | 34.8 mi SE | 2,020 ft | IEM only | no | 00:15Z | 2014 |
| KIWA Phoenix-Mesa Gateway | 34.8 mi N | 1,385 ft | IEM and NWS | yes | 23:48Z | 1942 |

"IEM only" means not in the NWS gridpoint's list, which is not the same as not served: asked by name at 00:30Z on 2026-12-01, the NWS API's `stations/{id}/observations/latest` answered for KP08 and KAVQ with the report's text (its decoded wind speed null on both) and 404 for KMZJ. So the list has to ask each station's feed, not infer it. Columns a fuller list would add, none read here: how often the station reports and whether round the clock, ASOS or AWOS, whether its reports carry gusts and sky, and whether the NBM bulletins cover it.

## The DZ's own facts, as given so far

- Aircraft (the maintainer, 2026-11-30): at the Christmas boogie, at the least, Otters, Skyvans, a DC-3 and a Huey. Her word, not read from the DZ's pages. What it means for the config: a DZ's aircraft is a list, and the Drift card's jump-run speed would open on the plane the reader picks, where LSPC's opens on one figure for its 182s.

- The DZ's Google Maps listing, as she gave it (2026-11-30): <https://maps.app.goo.gl/vEVVs8T9e8ZVJwPw9>. Not opened: the sandbox's proxy answered 403 for the host and the fetch tool could not resolve it, so no point or address has been read from it. The point above is still the one typed from memory.

- Landing areas (the maintainer, 2026-11-30, from the DZ's own page, <https://www.skydiveaz.com/facilities/>): three, grass. Her reading; the page was not opened from here (the proxy answered 403 for `www.skydiveaz.com`, and the fetch tool could not resolve it), so their names, sizes and who each is for are unread. For the config: three named pins, one of them the reference point.

- Which they are (the maintainer, 2026-11-30, on a Google Maps aerial she sent: "likely the three green rectangles", then "for now, assume those are correct"). Read off USGS's aerial image (zoom 16, the deepest it serves here; 17 and 18 answered 404; the service's own credit says "refreshed June, 2024") with `scripts/dzImageryTiles.mjs` and `scripts/dzImageryCrop.mjs`, the centres measured on an enlarged crop, good to about 13 ft (2 pixels):

  | Area (named by where it lies, at her word of 2026-11-30: "for now name them based on location"; not the DZ's names) | Centre | Size, E-W by N-S |
  |---|---|---|
  | Northwest, beside the buildings | 32.80612, -111.58155 | about 420 by 290 ft |
  | South | 32.80328, -111.58002 | about 280 by 500 ft |
  | East, south of the wind tunnel | 32.80505, -111.57661 | about 220 by 360 ft |

  ![The three rectangles marked on USGS's aerial image](img/sdaz-landing-areas-2026-11-30.jpg)

  Each is named from the middle of the three: the first lies about 800 ft to the northwest of it, the second 600 ft south, the third 850 ft east.

  The reference point, settled 2026-11-30 (the maintainer: "use the middle point as the reference"): the middle of the three, 32.80482, -111.57939, 1,508 ft by USGS's lookup (below). How it came up: I first said the Northwest area, for no better reason than its being beside the buildings; she asked "why not a middle one?" (2026-11-30), and the middle of the three, 32.80482, -111.57939, is the better answer. No area is favoured, each is within about 850 ft of it, the forecast cell and station distances are the same, and it is a point for reading data, not a mark drawn as a landing area.

  What AXIS's page uses (she asked, 2026-11-30; read from <https://axis.tools/tool_Cond.php> as served at about 00:55Z on 2026-12-01): a point it calls "SDAZ Main Landing Area", "Latitude 32.806", "Longitude -111.58", "Elevation 1510 ft ( 460 m) MSL"; visibility and clouds "for KCGZ"; and by its Data Sources note, rucsoundings.noaa.gov for winds aloft "for the area around Eloy Municipal airport", aviationweather.gov for conditions on the ground, and its own weather station through Weather Underground as an experiment. Its point is given to three and two decimals, so it cannot say which rectangle it means: it lies about 480 ft from the Northwest area's centre and about 470 ft from the middle of the three, 990 ft from the South and 1,090 ft from the East. Two things it gives this work: a name, "Main Landing Area", for her to match to one of the three; and a field elevation, 1,510 ft, from a school on the field, to set beside whatever a lookup returns.

  Image: USDA, USGS The National Map: Orthoimagery. She confirmed the three points and sizes on 2026-11-30 ("y"), so they are the pins for a first config; the DZ's own names for the areas and who each is for are still unread, and the point the earlier lookups used (32.8070, -111.5866, from memory) is about 0.3 mi west of the Northwest area, in the same NWS grid cell (not re-run; the station distances move by a few tenths of a mile).
- The Bent Prop Saloon's winter hours, pasted by her from <https://www.skydiveaz.com/bent-prop-saloon/> (2026-11-30): restaurant every day 7am to 9pm; bar Sunday to Thursday 11am to midnight, Friday and Saturday 11am to 2am, each of which "may close a little earlier if not busy". Her word on what it is for, the same day: "we either want a tab with this info or a link to it", with the saloon page's "Order Online" QR code and the menu, <https://www.skydiveaz.com/BentProp%20Main%20Menu%20PROOF.pdf>. The code is SDAZ's own, from that page (her word: "comes straight from the sdaz page"); the copy of it she sent decodes to `https://bit.ly/4fR5YOA?r=qr` (read with jsQR; not opened, so where it leads is unread, and neither the menu nor the saloon page was opened from here). My answer, which she took the same day ("y"): links, not a copy. A list of the DZ's own pages in the config (label, address, a line on what it is), drawn as a short "At the DZ" list on the trial layout's More page and `#about`; no hours, menu or QR artwork copied, since "winter hours" go stale, the menu's file name says PROOF, the artwork is theirs, an on-screen QR cannot be scanned by the phone showing it, and an unofficial page carrying a business's menu reads as official. For the template: every DZ has such links (manifest, facilities, events), so the list is generic.

- The "At the DZ" links so far, each given by her on 2026-11-30 and none opened from here: facilities, <https://www.skydiveaz.com/facilities/>; the Bent Prop Saloon (hours, online ordering), <https://www.skydiveaz.com/bent-prop-saloon/>; its menu, <https://www.skydiveaz.com/BentProp%20Main%20Menu%20PROOF.pdf>; the gear store, <https://www.skydiveaz.com/gear-store/> ("add a link"); the live manifest's load calls, <https://arizona.reservations.dizio.app/loadcall> ("live manifest link"; its host is not on the sandbox's list either); AXIS's tools, <https://axis.tools/>, one link for its conditions page, manifest calls and exit-separation calculator (she first gave its calls page, <https://axis.tools/tool_Calls.php>, then: "just one link to the axis tools should be sufficient I think"); the online waiver, <https://app.cleverwaiver.com/render/templateByRefId/609001cb6af1a8f33f130036> ("online waiver"; unopened, so whether it is the DZ's or the gear store's is not read); upcoming events, <https://www.skydiveaz.com/events/> ("upcoming events"); AXIS Flight School, <https://www.axisflightschool.com/> ("link axis flight school"); and its Pathfinder badge criteria, <https://www.axisflightschool.com/documents/AXIS%20Pathfinder%20Badge%20Earning%20Criteria.pdf>, from <https://www.axisflightschool.com/pathfinder> ("link this pdf"). Its cover, as she sent it the same day: "© 2026 AXIS Flight School. All rights reserved. No part of this publication may be reproduced, distributed, or transmitted in any form or by any means" without the owner's written permission. So it is a link to the file where AXIS keeps it, and nothing from it is quoted, summarised at length or hosted on any page here. She also sent AXIS's tools page, axis.tools, "the home page of the sdaz weather page just for reference": the page jumpers there use now (docs/axis-conditions-tool.md has this project's reading of it).

- Gear rental at Square 2, the DZ's gear store, as a dated note (the maintainer, 2026-11-30: "add the rental info as a dated note"). As Square 2 told her by email on 2026-11-29 and in the sheet attached to it, "Square 2 Demo Gear Rental Information", read from her mail at her word. The sheet ends "All prices subject to change without notice", so the note says its date and to ask the shop:
  - A full gear rental is the container, main canopy, reserve canopy and Cypres: $125 for a full day; $90 for a half day, which "begins after 1pm, no exceptions"; $70 for one jump; $70 for a canopy only. With a rental, an altimeter, helmet, goggles, jumpsuit or gloves is $5 each, if available. Without one, the sheet lists "Helmet, Jumpsuit, Gloves, Goggles" at $15 and an altimeter at $15. Prices "do not include pack jobs or jump tickets".
  - Requirements: first come, first served; the gear may not be kept overnight or leave the drop zone, and comes back before the shop closes; not for a balloon jump, wingsuit jumps or BASE canopies; a maximum weight of 220 lb (100 kg); a log book, a USPA card or valid international license, and photo ID; an A license at the least; a major credit card; and, from the email, a waiver to fill out.
  - From the email: 190 to 210 sq ft "is a popular size and we carry several rentals in that range".

  The Word file itself is not in the repository or on any page: it is the shop's and has no address of its own to link, and hosting it waits for the shop's yes. Nothing of hers from the thread is recorded.

Hosts the sandbox could not reach in this work, each hers to add in the environment's settings if she wants them read: `www.skydiveaz.com`, `maps.app.goo.gl` (and whatever Google Maps address it leads to), `epqs.nationalmap.gov`. Six proposals to add hosts from the session, the later ones at her word ("ask and ye shall receive", "add the host to allowed"), two of them for a single host (`skydivelspc.com`, then `burblesoft.com` at her "add it"), were each rejected by the environments service before any card reached her, so adding them is hers in the environment's settings (Network access, Allowed domains). For LSPC's own links the same holds: `skydivelspc.com` and `store.burblesoft.com` (Facebook and Instagram answer a script with a sign-in wall, so allowing them would not make them readable).

## Elevation, read (2026-12-01Z)

She allowed `epqs.nationalmap.gov` that day. USGS's Elevation Point Query Service (`/v1/json`, feet, 1 m data acquired 2021-11-06 by its own answer) gave, for the three pins and the middle of them:

| Point | Elevation |
|---|---|
| Northwest | 1,506 ft |
| South | 1,509 ft |
| East | 1,510 ft |
| Middle of the three | 1,508 ft |

AXIS's page gives 1,510 ft for its "Main Landing Area", so the two sources agree within 4 ft and the field is flat to within 4 ft across the three areas. The service needed no key. Its terms of use were not read.

`www.skydiveaz.com` is allowed too but did not answer from the sandbox: curl got "Empty reply from server" and a browser `ERR_HTTP2_PROTOCOL_ERROR`, on the home page and the facilities page alike, which reads as the site refusing this network's addresses. Its pages are still unread from here.

## Not checked

Whether the field has a weather station of its own on no public network; the NBM text bulletins for KCGZ or KP08; Open-Meteo for this point (its quota is not the sandbox's to spend); aviationweather.gov; and sources this app does not use that a survey could name, each from memory and unread: the University of Arizona's AZMET farm-weather network, Synoptic's mesonet API (a free tier that needs a token), CWOP citizen stations, FAA weather cameras. KP08's report cadence and how long it has reported were not read.
