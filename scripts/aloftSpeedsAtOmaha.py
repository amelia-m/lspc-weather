#!/usr/bin/env python3
"""How fast the wind is between the ground and jump altitude on afternoons
fit to jump, from measurements: Omaha's balloon soundings (KOAX, Valley NE,
about 30 mi north of the drop zone) set against KPMV's reports of the three
hours before each.

The question it answers (the maintainer, 2026-12-04, of the Winds aloft
card's speed bars, full at 80 kt): "what is the highest we typically see
when other conditions are good for jumping?" The repository's own winds
logs keep differences between two tables, not speeds, so this reads IEM's
archives of both stations.

Input, fetched by hand from IEM (the commands are in
docs/winds-aloft-speeds.md) into one folder:
  raob-<start>.csv  cgi-bin/request/raob.py, station KOAX
  pmv-<start>.csv   cgi-bin/request/asos.py, station PMV

Output: a table on stdout, and with --out a row per sounding as CSV.

"Fit to jump" is not a rule of this app's: it is a filter for this count,
in KPMV's reports from three hours before the balloon to its hour. Every
report with a wind; no report under 5 SM (14 CFR 105.17's higher row); no
broken or overcast layer or vertical visibility in any report; no
precipitation or thunderstorm code. The wind is counted two ways: with no
limit (a licensed jumper's case) and with wind and gust under 12 kt in
every report (BSR 2-1 H's 14 mph for solo students).
"""
import csv
import glob
import gzip
import math
import sys
from collections import defaultdict
from datetime import datetime, timedelta

FT_PER_M = 3.28084
DZ_ELEVATION_FT = 1182  # SITE.dz.elevationFt
TOPS_FT_AGL = (10_000, 13_000)  # LSPC's usual exit, and the table's top
STUDENT_LIMIT_KT = 12
LOW_VIS_SM = 5
WET = ('RA', 'DZ', 'SN', 'TS', 'GR', 'GS', 'PL', 'SG', 'IC', 'UP', 'FZ', 'SH')


def read_soundings(folder):
    """{valid time: [(height ft MSL, speed kt)]} for every sounding."""
    out = defaultdict(list)
    for path in sorted(glob.glob(f'{folder}/raob-*.csv')):
        with open(path, newline='') as f:
            for row in csv.DictReader(f):
                if row['height_m'] in ('M', '') or row['speed_kts'] in ('M', ''):
                    continue
                t = datetime.strptime(row['validUTC'], '%Y-%m-%d %H:%M:%S')
                out[t].append((float(row['height_m']) * FT_PER_M, float(row['speed_kts'])))
    return out


def read_reports(folder):
    """KPMV's reports, time ordered: (time, wind, gust, vis, covers, wx)."""
    out = []
    for path in sorted(glob.glob(f'{folder}/pmv-*.csv')):
        with open(path, newline='') as f:
            for row in csv.DictReader(f):
                num = lambda k: None if row[k] in ('null', '') else float(row[k])
                covers = [row[k] for k in ('skyc1', 'skyc2', 'skyc3', 'skyc4') if row[k] not in ('null', '')]
                wx = '' if row['wxcodes'] in ('null', '') else row['wxcodes']
                out.append((datetime.strptime(row['valid'], '%Y-%m-%d %H:%M'), num('sknt'), num('gust'), num('vsby'), covers, wx))
    out.sort(key=lambda r: r[0])
    return out


def layer_max(levels, top_ft_msl):
    """The fastest wind from the lowest level to `top`, the speed at `top`
    worked from the levels either side of it. None when the sounding stops
    short of the top."""
    levels = sorted(levels)
    if not levels or levels[-1][0] < top_ft_msl:
        return None
    best = 0.0
    for (h0, s0), (h1, s1) in zip(levels, levels[1:]):
        if h0 > top_ft_msl:
            break
        best = max(best, s0)
        if h1 >= top_ft_msl:
            best = max(best, s0 + (s1 - s0) * (top_ft_msl - h0) / (h1 - h0) if h1 > h0 else s0)
            break
    return best


def afternoon(reports, start, end):
    return [r for r in reports if start <= r[0] <= end]


def fit(window, wind_limit):
    if len(window) < 3:  # under an hour of reports: cannot say
        return None
    for _, wind, gust, vis, covers, wx in window:
        if wind is None or vis is None:
            return None
        if vis < LOW_VIS_SM or any(c in ('BKN', 'OVC', 'VV') for c in covers):
            return False
        if any(code in wx for code in WET):
            return False
        if wind_limit is not None and max(wind, gust or 0) >= wind_limit:
            return False
    return True


def quantile(values, q):
    v = sorted(values)
    if not v:
        return None
    i = (len(v) - 1) * q
    lo, hi = math.floor(i), math.ceil(i)
    return v[lo] + (v[hi] - v[lo]) * (i - lo)


def main():
    folder = sys.argv[1]
    out_path = sys.argv[sys.argv.index('--out') + 1] if '--out' in sys.argv else None
    soundings = read_soundings(folder)
    reports = read_reports(folder)
    rows = []
    for t in sorted(soundings):
        if t.hour != 0:  # the evening balloon, 6 PM CST / 7 PM CDT: the one nearest jump hours
            continue
        window = afternoon(reports, t - timedelta(hours=3), t)
        maxes = [layer_max(soundings[t], top + DZ_ELEVATION_FT) for top in TOPS_FT_AGL]
        if any(m is None for m in maxes):
            continue
        rows.append((t, maxes, fit(window, None), fit(window, STUDENT_LIMIT_KT)))
    print(f'{len(rows)} evening (00Z) soundings reaching {TOPS_FT_AGL[-1]:,} ft AGL, {rows[0][0]:%Y-%m-%d} to {rows[-1][0]:%Y-%m-%d}')
    groups = [
        ('every evening', lambda r: True),
        ('fit to jump, no wind limit', lambda r: r[2] is True),
        ('fit to jump, wind and gust under 12 kt', lambda r: r[3] is True),
    ]
    for i, top in enumerate(TOPS_FT_AGL):
        print(f'\nFastest wind from the ground to {top:,} ft AGL, kt')
        print(f'{"":42} {"n":>5} {"median":>7} {"75%":>5} {"90%":>5} {"95%":>5} {"99%":>5} {"max":>5} {">=60":>6} {">=80":>6}')
        for name, keep in groups:
            v = [r[1][i] for r in rows if keep(r)]
            if not v:
                continue
            qs = [quantile(v, q) for q in (0.5, 0.75, 0.9, 0.95, 0.99, 1.0)]
            over = lambda k: f'{sum(1 for x in v if x >= k)}'
            print(f'{name:42} {len(v):>5} ' + ' '.join(f'{q:>5.0f}' if j else f'{q:>7.0f}' for j, q in enumerate(qs)) + f' {over(60):>6} {over(80):>6}')
    warm = [r for r in rows if 4 <= (r[0] - timedelta(hours=6)).month <= 10]
    print(f'\nApril to October only, to {TOPS_FT_AGL[-1]:,} ft AGL')
    for name, keep in groups:
        v = [r[1][-1] for r in warm if keep(r)]
        if v:
            print(f'{name:42} {len(v):>5} median {quantile(v, 0.5):.0f}, 90% {quantile(v, 0.9):.0f}, 95% {quantile(v, 0.95):.0f}, 99% {quantile(v, 0.99):.0f}, max {max(v):.0f}')
    unknown = sum(1 for r in rows if r[2] is None)
    print(f'\n{unknown} evenings with too few KPMV reports to say, left out of both "fit" rows.')
    if out_path:
        with gzip.open(out_path, 'wt', newline='') as f:
            w = csv.writer(f)
            w.writerow(['sounding_utc'] + [f'max_kt_to_{top}_ft_agl' for top in TOPS_FT_AGL] + ['fit_no_wind_limit', 'fit_under_12_kt'])
            for t, maxes, a, b in rows:
                w.writerow([t.strftime('%Y-%m-%dT%H:%MZ')] + [f'{m:.0f}' for m in maxes] + ['' if a is None else int(a), '' if b is None else int(b)])
        print(f'wrote {len(rows)} rows to {out_path}')


if __name__ == '__main__':
    main()
