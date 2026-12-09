/**
 * The METAR text's wind and visibility, as the NWS path now reads them
 * (`windFromRaw`, `visibilityFromRaw`, src/domain/normalize.ts), set beside
 * IEM's own decode of the same reports. The acceptance check for reading the
 * text first (the maintainer's "y", 2026-12-09; docs/metar-text-wind.md).
 *
 *   npx tsx scripts/metarTextVsDecode.ts data/parity/iem-asos-kpmv-*.csv.gz ...
 *
 * Each file is IEM's ASOS download (asos.py, `data=drct,sknt,gust,vsby,metar`,
 * `missing=M`, `format=onlycomma`). Prints, per file, the reports read, how
 * many agree on each figure, how many only one side has, and every
 * disagreement. Exits non-zero on a disagreement, or when a file holds no
 * report.
 */
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { visibilityFromRaw, windFromRaw } from '../src/domain/normalize';

const num = (v: string): number | null => (v === 'M' || v === '' ? null : Number(v));

let failed = false;
for (const file of process.argv.slice(2)) {
  const buf = readFileSync(file);
  const text = (file.endsWith('.gz') ? gunzipSync(buf) : buf).toString('utf8');
  const lines = text.split('\n').filter((l) => l.trim() !== '');
  const header = lines.shift()?.split(',') ?? [];
  if (header.join(',') !== 'station,valid,drct,sknt,gust,vsby,metar') throw new Error(`${file}: unexpected header ${header.join(',')}`);
  const tally = {
    reports: 0,
    windAgree: 0,
    windTextOnly: 0,
    windDecodeOnly: 0,
    windNeither: 0,
    visAgree: 0,
    visTextOnly: 0,
    visDecodeOnly: 0,
    visNeither: 0,
  };
  const disagree: string[] = [];
  for (const line of lines) {
    const cells = line.split(',');
    const [, valid, drct, sknt, gust, vsby] = cells;
    const metar = cells.slice(6).join(',');
    tally.reports++;
    const w = windFromRaw(metar);
    const dSpeed = num(sknt);
    const dGust = num(gust);
    const dDir = num(drct);
    if (w && dSpeed != null) {
      // IEM's decode gives a calm 0° and a variable wind no direction; the
      // text reading gives both none.
      const dirOk = w.directionDeg == null ? dDir == null || dDir === 0 : dDir === w.directionDeg;
      if (w.speedKt === dSpeed && w.gustKt === dGust && dirOk) tally.windAgree++;
      else disagree.push(`${valid} wind: text ${JSON.stringify(w)} decode ${drct}/${sknt}G${gust} | ${metar}`);
    } else if (w) tally.windTextOnly++;
    else if (dSpeed != null) tally.windDecodeOnly++;
    else tally.windNeither++;
    const v = visibilityFromRaw(metar);
    const dv = num(vsby);
    if (v != null && dv != null) {
      if (Math.abs(v - dv) < 0.01) tally.visAgree++;
      else disagree.push(`${valid} visibility: text ${v} decode ${vsby} | ${metar}`);
    } else if (v != null) tally.visTextOnly++;
    else if (dv != null) tally.visDecodeOnly++;
    else tally.visNeither++;
  }
  console.log(file, JSON.stringify(tally));
  for (const d of disagree) console.log('  ' + d);
  if (tally.reports === 0 || disagree.length > 0) failed = true;
}
process.exit(failed ? 1 : 0);
