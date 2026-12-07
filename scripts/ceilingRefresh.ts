/**
 * The steps of .github/workflows/ceiling-data-refresh.yml that need more
 * than a shell line: the archive files to build from, the days to fetch,
 * whether a fetch brought anything new, and whether the regenerated data
 * file holds at least what the published one does. The rules are
 * src/domain/ceilingRefresh.ts (pure, tested); this file reads the disk.
 * docs/ceiling-heights.md, "The chart", says why each is as it is.
 *
 *   npx tsx scripts/ceilingRefresh.ts inputs ceiling|cover [--dir data/parity]
 *     The files for ceilingChartData.ts's --ceiling or --cover, one a line,
 *     with their folder.
 *   npx tsx scripts/ceilingRefresh.ts window [--dir data/parity] [--now <ISO>]
 *     key=value lines for $GITHUB_OUTPUT: each part's start and end, the
 *     newest record already kept, skip=true when none needs a fetch, and
 *     om_wind_missing=true or ndfd_wind_missing=true when that wind
 *     archive holds nothing.
 *   npx tsx scripts/ceilingRefresh.ts fetched ceiling|metar|omwind|ndfdwind <file> --since <ISO> --start <day> --end <day>
 *     Exits 1 unless the file holds a record newer than --since. For
 *     ndfdwind each of speed, gust, and direction must, against its own
 *     newest issuance kept under --dir (--since is that of the one that
 *     lags): a direction file stamped a minute before its speed file would
 *     otherwise let a fetch that brought nothing new pass, and an element
 *     that came back empty pass on the other two.
 *   npx tsx scripts/ceilingRefresh.ts check <published.json> <new.json>
 *     Exits 1 if the new file holds less than the published one.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { parseCeilingLines } from '../src/domain/ceilingHeights';
import {
  chartInputs,
  type ChartData,
  fetchCoverage,
  newest,
  earliestNewest,
  omWindNewest,
  refreshWindow,
  shrinkage,
} from '../src/domain/ceilingRefresh';
import { parseCloudCoverLines } from '../src/domain/cloudCoverSources';
import { OPEN_METEO_RRFS_MODEL } from '../src/domain/normalize';
import { OM_ARCHIVE_ROWS, parseOmWindLines } from '../src/domain/windErrors';
import { parseNdfdWindLines } from '../src/domain/ndfdGust';

const [cmd, ...rest] = process.argv.slice(2);
const opts: Record<string, string> = {};
const pos: string[] = [];
for (let i = 0; i < rest.length; i++) {
  if (rest[i].startsWith('--')) opts[rest[i].slice(2)] = rest[++i];
  else pos.push(rest[i]);
}
const dir = opts.dir ?? 'data/parity';

const fail = (msg: string): never => {
  console.error(msg);
  process.exit(1);
};

const read = (f: string): string => {
  const buf = readFileSync(f);
  return (f.endsWith('.gz') ? gunzipSync(buf) : buf).toString('utf8');
};

/** When each NDFD ceiling issuance in the files was made. */
const issuedTimes = (files: string[]): string[] => files.flatMap((f) => parseCeilingLines(read(f)).map((r) => r.issued));

/** KPMV's reports in the files: the drop zone's, with no `site`, as the
 *  chart reads them. */
const reportTimes = (files: string[]): string[] =>
  files.flatMap((f) =>
    parseCloudCoverLines(read(f)).flatMap((r) => (r.src === 'metar' && r.site == null ? [r.obsAt] : [])),
  );

/** Open-Meteo's archived wind (data/parity/om-wind-*), the #wind-errors
 *  page's, not the chart's. */
const omWindFiles = (): string[] =>
  readdirSync(dir)
    .filter((n) => /^om-wind-.*\.jsonl\.gz$/.test(n))
    .sort()
    .map((n) => join(dir, n));
const omWindRecords = (files: string[], model?: string) => files.flatMap((f) => parseOmWindLines(read(f), model));
const OM_RUNS = OM_ARCHIVE_ROWS.map((r) => r.run);

/** NDFD's wind, gust, and direction (data/parity/ndfd-wgust-*, ndfd-wind-*),
 *  the #wind-errors page's NWS archive section; each element's issue times
 *  apart, since the window starts at the one that lags. */
const ndfdWindFiles = (): string[] =>
  readdirSync(dir)
    .filter((n) => /^ndfd-(wgust|wind)-.*\.jsonl\.gz$/.test(n))
    .sort()
    .map((n) => join(dir, n));
const NDFD_ELEMENTS = ['spd', 'gust', 'dir'] as const;
const ndfdWindIssued = (files: string[]): string[][] => {
  const all = files.map((f) => parseNdfdWindLines(read(f)));
  return NDFD_ELEMENTS.map((k) => all.flatMap((w) => w[k].map((r) => r.issued)));
};

const inputs = () => {
  const found = chartInputs(readdirSync(dir));
  return { ceiling: found.ceiling.map((f) => join(dir, f)), cover: found.cover.map((f) => join(dir, f)) };
};

if (cmd === 'inputs') {
  const kind = pos[0];
  if (kind !== 'ceiling' && kind !== 'cover') fail('usage: ceilingRefresh.ts inputs ceiling|cover');
  const files = inputs()[kind as 'ceiling' | 'cover'];
  if (!files.length) fail(`no ${kind} archives under ${dir}`);
  console.log(files.join('\n'));
} else if (cmd === 'window') {
  const now = opts.now ? new Date(opts.now) : new Date();
  if (Number.isNaN(now.getTime())) fail(`not a time: ${opts.now}`);
  const files = inputs();
  const lastIssued = newest(issuedTimes(files.ceiling));
  const lastReport = newest(reportTimes(files.cover));
  const lastOmWind = omWindNewest(omWindRecords(omWindFiles()), OM_RUNS);
  const lastNdfdWind = earliestNewest(ndfdWindIssued(ndfdWindFiles()));
  const w = refreshWindow({ lastIssued, lastReport, lastOmWind, lastNdfdWind, now });
  const lines = [
    `end=${w.end}`,
    `ceiling_newest=${lastIssued}`,
    `ceiling_start=${w.ceiling?.start ?? ''}`,
    `fetch_ceiling=${w.ceiling != null}`,
    `metar_newest=${lastReport}`,
    `metar_start=${w.metar?.start ?? ''}`,
    `fetch_metar=${w.metar != null}`,
    `om_wind_newest=${lastOmWind}`,
    `om_wind_start=${w.omWind?.start ?? ''}`,
    `fetch_om_wind=${w.omWind != null}`,
    `om_wind_missing=${w.omWindMissing}`,
    `ndfd_wind_newest=${lastNdfdWind}`,
    `ndfd_wind_start=${w.ndfdWind?.start ?? ''}`,
    `fetch_ndfd_wind=${w.ndfdWind != null}`,
    `ndfd_wind_missing=${w.ndfdWindMissing}`,
    `skip=${w.ceiling == null && w.metar == null && w.omWind == null && w.ndfdWind == null}`,
  ];
  console.log(lines.join('\n'));
  console.error(
    `newest NDFD issuance kept ${lastIssued}, newest KPMV report ${lastReport}, newest Open-Meteo wind hour ${lastOmWind}, ` +
      `newest NDFD wind issuance ${lastNdfdWind}; ` +
      `ceilings ${w.ceiling ? `${w.ceiling.start} to ${w.ceiling.end}` : 'current'}, ` +
      `reports ${w.metar ? `${w.metar.start} to ${w.metar.end}` : 'current'}, ` +
      `Open-Meteo wind ${w.omWind ? `${w.omWind.start} to ${w.omWind.end}` : 'current'}, ` +
      `NDFD wind ${w.ndfdWind ? `${w.ndfdWind.start} to ${w.ndfdWind.end}` : 'current'}`,
  );
} else if (cmd === 'fetched') {
  const [part, file] = pos;
  const { since, start, end } = opts;
  if ((part !== 'ceiling' && part !== 'metar' && part !== 'omwind' && part !== 'ndfdwind') || !file || !since || !start || !end) {
    fail('usage: ceilingRefresh.ts fetched ceiling|metar|omwind|ndfdwind <file> --since <ISO> --start <day> --end <day>');
  }
  // One gate for every part: each group of the fetch (an NDFD element, an
  // Open-Meteo run, or the one group a ceiling or METAR fetch has) must
  // bring something newer than its own newest kept record (or `--since`
  // where nothing is kept), else the run fails and commits nothing. Per
  // group, because the groups are fetched together and a fetch that
  // brought one's days and none of another's would pass a pooled gate
  // and publish a stale row for the other.
  const gate = (groups: { label: string; what: string; times: string[]; keptNewest: string | null; distinct: boolean }[]): never => {
    let failed = false;
    for (const g of groups) {
      const groupSince = g.keptNewest ?? since;
      const { newer, emptyDays } = fetchCoverage(g.times, groupSince, { start, end });
      const count = g.distinct ? new Set(g.times).size : g.times.length;
      console.error(`${file}: ${g.label} ${count} ${g.what} (${g.times.length} records), ${newer} newer than ${groupSince}`);
      // GitHub shows a ::warning:: line on the run's page.
      for (const d of emptyDays) console.log(`::warning::no ${g.label} ${g.what} for ${d} in ${file}`);
      if (newer === 0) {
        console.log(`::error::the ${g.label} fetch for ${start} to ${end} returned nothing newer than ${groupSince}`);
        failed = true;
      }
    }
    process.exit(failed ? 1 : 0);
  };
  if (part === 'ndfdwind') {
    const fetched = ndfdWindIssued([file]);
    const kept = ndfdWindIssued(ndfdWindFiles());
    gate(NDFD_ELEMENTS.map((el, i) => ({ label: `NDFD ${el}`, what: 'issuances', times: fetched[i], keptNewest: newest(kept[i]), distinct: true })));
  }
  if (part === 'omwind') {
    // The default model's hours, then the RRFS's by name (the fetch asks for
    // both since 2026-11-25): gated apart, so a week whose RRFS half came
    // back empty fails here and is fetched again, not kept with a hole.
    gate(
      [
        { name: 'Open-Meteo', model: undefined },
        { name: 'Open-Meteo RRFS', model: OPEN_METEO_RRFS_MODEL },
      ].flatMap(({ name, model }) => {
        const fetched = omWindRecords([file], model);
        const kept = omWindRecords(omWindFiles(), model);
        return OM_RUNS.map((run) => ({
          label: `${name} ${run}`,
          what: 'wind hours',
          times: fetched.filter((r) => r.run === run).map((r) => r.valid),
          keptNewest: newest(kept.filter((r) => r.run === run).map((r) => r.valid)),
          distinct: true,
        }));
      }),
    );
  }
  gate(
    part === 'ceiling'
      ? [{ label: 'ceiling', what: 'NDFD issuances', times: issuedTimes([file]), keptNewest: null, distinct: true }]
      : [{ label: 'metar', what: 'KPMV reports', times: reportTimes([file]), keptNewest: null, distinct: false }],
  );
} else if (cmd === 'check') {
  const [publishedFile, nextFile] = pos;
  if (!publishedFile || !nextFile) fail('usage: ceilingRefresh.ts check <published.json> <new.json>');
  const published = JSON.parse(read(publishedFile)) as ChartData;
  const next = JSON.parse(read(nextFile)) as ChartData;
  const problems = shrinkage(published, next);
  for (const p of problems) console.log(`::error::${p}`);
  if (problems.length) fail(`${nextFile} holds less than ${publishedFile}; not replacing it`);
  console.error(
    `${nextFile}: ${next.reports.count} reports to ${next.reports.span?.to} (published ${published.reports.count} to ${published.reports.span?.to}); ` +
      next.points.map((p) => `${p.site} ${p.rows.map((r) => r.hours).join('/')} h`).join(', '),
  );
} else {
  fail('usage: ceilingRefresh.ts inputs|window|fetched|check …');
}
