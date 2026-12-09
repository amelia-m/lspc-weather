# The wind and visibility from the METAR text

Since 2026-12-09 the NWS fallback reads a report's wind and prevailing visibility from its METAR text first (`windFromRaw`, `visibilityFromRaw`, src/domain/normalize.ts), and from api.weather.gov's decode only where the text has no wind group in knots or no visibility in statute miles, or the visibility is an `M` (less than) figure.
The sky, the temperatures, and the altimeter were already read this way.
The maintainer's "y", 2026-12-09, to the whole-project review of 2026-12-08, item 2: api.weather.gov's decode had no wind for a KP08 report on 2026-12-01 while the text read one, and a report read that way shows no wind and raises no wind flag.
The IEM path, which serves first, reads IEM's own decode of the same text and is unchanged.

## The check against IEM's decode

`scripts/metarTextVsDecode.ts` reads IEM's ASOS archive (`asos.py`, fetched 2026-12-09, reports from 2026-04-01 to 2026-12-08) and sets the text reading beside IEM's decode of each report:

| Station | Reports | Wind agrees | No wind group, no decode | Visibility agrees | `M1/4SM`, decode only | No visibility either side |
|---|---|---|---|---|---|---|
| KPMV | 17,624 | 17,619 | 5 | 17,612 | 2 | 10 |
| KP08 | 16,681 | 16,655 | 26 | 16,650 | 2 | 29 |

No report disagreed on speed, gust, direction, or visibility, and in none did the text give a figure IEM's decode lacked.
The reports with no wind group are a station reporting itself inoperative (`RMK TEMPORAIRILY INOPERATIVE`, `PWINO`); the decode has none for them either.
The four `M1/4SM` reports fall back to the decode, 0.25 SM, as before.
Data: `data/parity/iem-asos-kpmv-2026-04-01-to-2026-12-08.csv.gz` and `iem-asos-kp08-…`.
