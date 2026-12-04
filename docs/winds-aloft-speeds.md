# How fast the wind is below jump altitude on afternoons fit to jump

Asked by the maintainer on 2026-12-04, of the Winds aloft card's speed bars (a full bar was then 80 kt, `SPEED_BAR_FULL_KT`): "what is the highest we typically see when other conditions are good for jumping?" On the figures below she had the bar's end lowered the same day ("so we can better differentiate more realistic winds"), to 60 kt and then to 50 ("have it max out at 50 but with a visual indicator if winds go over"): the fastest wind below 13,000 ft was over 50 kt on 63 of 576 fit afternoons and below 10,000 ft on 27, and such a wind draws a full bar with ">" on its end.

The repository's own winds logs keep differences between two tables, not speeds, so this is from measurements: the evening balloon at Omaha (KOAX, Valley NE, about 30 mi north of the drop zone; 00Z, 6 PM CST or 7 PM CDT) set against KPMV's reports of the three hours before it. Three years, 2023-12-01 to 2026-11-30: 1,052 evening soundings that reach 13,000 ft AGL.

## The figures

Fastest wind in the sounding from the ground to the height named, in knots.

To 13,000 ft AGL, the table's top:

| Afternoons | n | Median | 75% | 90% | 95% | 99% | Highest | 60 kt or more | 80 kt or more |
|---|---|---|---|---|---|---|---|---|---|
| Every evening | 1,052 | 33 | 42 | 53 | 59 | 72 | 91 | 51 | 4 |
| Fit to jump, no wind limit | 576 | 33 | 41 | 52 | 57 | 70 | 79 | 21 | 0 |
| Fit to jump, wind and gust under 12 kt | 264 | 28 | 36 | 44 | 52 | 65 | 75 | 5 | 0 |

To 10,000 ft AGL, LSPC's usual exit:

| Afternoons | n | Median | 75% | 90% | 95% | 99% | Highest | 60 kt or more | 80 kt or more |
|---|---|---|---|---|---|---|---|---|---|
| Every evening | 1,052 | 29 | 37 | 46 | 52 | 64 | 82 | 24 | 1 |
| Fit to jump, no wind limit | 576 | 29 | 37 | 46 | 50 | 60 | 70 | 8 | 0 |
| Fit to jump, wind and gust under 12 kt | 264 | 24 | 32 | 37 | 42 | 53 | 64 | 1 | 0 |

April to October only, to 13,000 ft AGL: fit with no wind limit (341 afternoons) median 27, 95% 50, highest 71; fit and under 12 kt (161) median 25, 95% 42, highest 58.

So on an afternoon fit to jump the fastest row of the table is typically about 30 kt, under 57 kt on 19 afternoons in 20, and was never 80 kt in three years. On an 80 kt bar a typical fastest row filled about two fifths; on the 50 kt bar it fills two thirds.

## What "fit to jump" means here

A filter for this count, not a rule of the app's, read in KPMV's reports from three hours before the balloon to its hour: every report has a wind; none is under 5 SM (14 CFR 105.17's higher row); none has a broken or overcast layer or a vertical visibility; none has a precipitation or thunderstorm code. The wind is counted two ways: with no limit (BSR 2-1 H sets none for licensed jumpers) and with wind and gust under 12 kt in every report (its 14 mph for solo students). 15 evenings with under an hour of reports are in neither.

## What this is not

- Not the drop zone: Omaha's balloon is 30 mi north, and rises through the layer in a few minutes at one time of day.
- Not the forecast the card shows: these are measured winds. The card's are Open-Meteo's forecast, which nothing here compares them with.
- Not the hours most jumps are made: the evening balloon is at the end of the jump day. Omaha has also flown one at 18Z (noon CST, 1 PM CDT) since 2025, 548 of them in the files fetched; not counted here.
- One level's speed: the fastest wind anywhere in the layer, which is usually at its top.

## How it was made

Fetched from IEM's archives on 2026-12-04, three requests each, a year apiece from 2023-12-01:

```
https://mesonet.agron.iastate.edu/cgi-bin/request/raob.py?station=KOAX&sts=<start>T00:00Z&ets=<end>T00:00Z&dl=1
https://mesonet.agron.iastate.edu/cgi-bin/request/asos.py?station=PMV&data=sknt&data=gust&data=vsby&data=skyc1&data=skyc2&data=skyc3&data=skyc4&data=wxcodes&sts=<start>T00:00Z&ets=<end>T00:00Z&tz=UTC&format=onlycomma&missing=null&trace=null&report_type=3&report_type=4
```

saved as `raob-<start>.csv` and `pmv-<start>.csv` in one folder (35 MB, not kept in the repository), then:

```
python3 scripts/aloftSpeedsAtOmaha.py <folder> --out data/parity/aloft-speeds-koax-kpmv-2023-12-01-to-2026-11-30.csv.gz
```

The kept file has a row per sounding: its time, the fastest wind to 10,000 and to 13,000 ft AGL, and the two "fit" answers. The heights are above the drop zone's 1,182 ft, not Omaha's field; the speed at the top is worked from the levels either side of it.
