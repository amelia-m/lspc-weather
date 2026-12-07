/**
 * "How different from other sources": the summary behind the #parity page.
 *
 * The live comparison scripts (scripts/schulzeCompare.live.ts and
 * scripts/usairnetCompare.live.ts) print one `@@parity {json}` line per run
 * beside their human-readable tables. The parity-summary workflow gathers
 * those lines from every recent run and feeds them here; this file turns them
 * into the figures the page shows. Pure: records in, summary out, `now`
 * passed in.
 *
 * What it must not do: grade. A row that says the two winds tables are 12°
 * apart at 9,000 ft one run in ten is a fact about the sources; whether that
 * matters is the reader's call, so nothing here labels a figure good or bad.
 * Medians and 90th percentiles are used rather than means because a single
 * stale-forecast run (docs/open-questions.md, "Which forecast run…") is
 * exactly the kind of outlier a mean would smear across every row.
 */
import { extent } from './extent';
import { SITE } from '../config/site';
import type { RunsSeen } from './runAge';

/** The same hour's table built from Open-Meteo's RRFS model, minus the app's
 *  default table (scripts/schulzeCompare.live.ts, from 2026-11-24). `error`
 *  set means no rows: the request failed, or the model answered for another
 *  hour or with nothing usable. Summarised by `rrfsSummary`. */
export interface RrfsLog {
  /** Open-Meteo's name for the model asked (`OPEN_METEO_RRFS_MODEL`). */
  model: string;
  /** The model's run metadata while the request was made, as `omRuns`. */
  run: RunsSeen | null;
  error?: string;
  /** Raw samples that came back with a wind, and the table rows they reach. */
  samples?: number;
  levels?: number;
  /** RRFS minus default, at the altitudes both tables have. */
  rows?: { ft: number; dDir: number; dSpd: number; dT: number | null }[];
  /** Cloud cover for the same hour as each answer served it, percent of
   *  the sky: the RRFS's, and the default's, which is the second cloud
   *  figure on the Ceiling & sky card. As served, not differenced: the card
   *  prints the figure, so the log keeps both. Absent when either answer
   *  had no cloud cover for the hour. */
  cloud?: { rrfs: CloudPct; default: CloudPct };
}

/** One hour of Open-Meteo cloud cover: total, and the low, mid, and high
 *  bands; null where not served. */
export interface CloudPct {
  total: number | null;
  low: number | null;
  mid: number | null;
  high: number | null;
}

/** One run of the Schulze comparison. `aligned` is null when no Schulze table
 *  matched the app's hour; `error` set means nothing was compared. */
export interface SchulzeRecord {
  kind: 'schulze';
  /** ISO time the run started. */
  at: string;
  error?: string;
  /** The hour the app showed, "02Z"; the hour Schulze's page showed at that
   *  minute (his offset 0), "01Z". */
  appHour?: string;
  pageHour?: string;
  /** The app's valid time minus the hour in progress, in hours: 0 before
   *  half past, 1 after. Absent on runs logged before 2026-09-26. */
  gapHours?: number;
  /** Minute past the hour the run sampled at, UTC. */
  minute?: number;
  aligned?: { rows: { ft: number; dDir: number; dSpd: number; dT: number | null }[] } | null;
  /** The same hour's table built as Schulze's tool builds his (his levels,
   *  his ground, his Surface rule; interpolateAsSchulze), against his. Logged
   *  from 2026-10-08, when the card's default table (`aligned`) began taking
   *  seven pressure levels his does not; this is what shows the app can
   *  still reproduce his. Absent on runs before. */
  asSchulze?: { rows: { ft: number; dDir: number; dSpd: number; dT: number | null }[] } | null;
  /** What a jumper comparing both pages at that minute would see. `rows`
   *  (every height, when the hours differed) was added on 2026-09-26; older
   *  runs carry only the worst row's direction. */
  unaligned?: {
    hoursDiffer: boolean;
    maxDir: number | null;
    rows?: { ft: number; dDir: number; dSpd: number }[];
  };
  /** Whether the two raw profiles disagree at a shared level — the stale-run
   *  signal. null when it could not be judged. */
  rawMismatch?: boolean | null;
  /** Open-Meteo's metadata for the models the request can be served from
   *  (`RUN_DOMAINS`, scripts/schulzeCompare.live.ts), read several times
   *  while the request was made: the newest run seen, when it became
   *  available, and whether the servers disagreed (`RunsSeen`). From
   *  2026-10-21, to test whether `rawMismatch` follows a new run's arrival
   *  (src/domain/runAge.ts). null for a domain no read could get. */
  omRuns?: Record<string, RunsSeen | null>;
  /** The RRFS's table against the default, from 2026-11-24; absent before
   *  and on a record whose default request failed. */
  rrfs?: RrfsLog;
  /** The point both sides were read at, "lat,lon", from 2026-10-08; absent
   *  on records taken at the earlier point (40.8675,-96.11). */
  dz?: string;
  /** The two ground rows: ours as Open-Meteo's 10 m wind to a tenth of a
   *  knot (`ourKt`) and, from 2026-10-08, as the card's Surface row shows it,
   *  whole knots (`ourShownKt`); his `groundSpd`, whole knots. The summary
   *  compares whole knots (`groundKt`). */
  ground?: { ourKt: number | null; ourShownKt?: number | null; theirKt: number | null };
}

/** One run of the usairnet comparison. */
export interface UsairnetRecord {
  kind: 'usairnet';
  at: string;
  error?: string;
  /** Whether both sides showed the same observation time. */
  sameReport?: boolean;
  /** Both observation times (ISO), the dashboard's minus usairnet's in
   *  minutes (positive: the dashboard had the newer report), and the newest
   *  report in NWS's own list at that moment. Logged from 2026-09-27. */
  ourObsAt?: string;
  theirObsAt?: string | null;
  obsGapMin?: number | null;
  nwsNewestAt?: string | null;
  /** Which feed the dashboard's report came from, and when each feed's
   *  report was taken. Logged from 2026-09-29, when the dashboard began
   *  reading IEM first; absent before, when NWS was the only feed. */
  ourSource?: 'iem' | 'nws';
  iemObsAt?: string | null;
  nwsObsAt?: string | null;
  /** The comparison's version: 2 from 2026-09-30, 3 from 2026-10-03, 4
   *  from 2026-10-26 (usairnet's redesigned page); absent before. See
   *  FIELD_SINCE_VERSION. */
  v?: number;
  /** The METAR as usairnet's redesigned page prints it (from v 4), and
   *  the qualifier it adds to the flight rule ("(at least)") when one. */
  theirRaw?: string | null;
  theirRuleNote?: string | null;
  /** usairnet's page text near the station, kept when the page did not
   *  parse (from 2026-10-03). */
  pageText?: string;
  /** When NOAA's raw METAR file had its latest report taken, a reference
   *  clock (from 2026-09-30). */
  rawFileObsAt?: string | null;
  /** usairnet's wind line as printed, for reading a row that did not parse. */
  theirWind?: string | null;
  /** `delta` is dashboard minus usairnet where both sides were numbers
   *  (signed angular difference for wind direction); absent for text fields
   *  and for runs logged before it was recorded. */
  fields?: { name: string; same: boolean; delta?: number | null }[];
}

export type ParityRecord = SchulzeRecord | UsairnetRecord;

/** How far apart a set of paired values were: absolute gaps summarised
 *  every way a reader might ask for them, plus the signed mean, which says
 *  which side ran higher. */
export interface Spread {
  n: number;
  meanAbs: number;
  medianAbs: number;
  p90Abs: number;
  minAbs: number;
  maxAbs: number;
  /** Signed mean (dashboard minus the other source); the sign is the point. */
  mean: number;
}

export interface AltitudeSpread {
  ft: number;
  n: number;
  dir: Spread;
  spd: Spread;
}

/** Least, middle, and most of a set of hours, to the tenth. */
export interface HoursRange {
  n: number;
  min: number;
  median: number;
  max: number;
}

/** The RRFS tables the comparison logged (`SchulzeRecord.rrfs`), added up:
 *  how far the table on screen would move if it were built from that model,
 *  altitude by altitude, RRFS minus default, so a Spread's signed `mean`
 *  says which model ran higher or further clockwise. Counts and spreads,
 *  as the page shows the Schulze rows: nothing here says which is right. */
export interface RrfsSummary {
  /** Runs that logged an RRFS answer, and those of them with rows. */
  runs: number;
  compared: number;
  /** First and last compared run, ISO. */
  from: string | null;
  to: string | null;
  byAltitude: AltitudeSpread[];
  runsAllWithin1: number;
  runsWithRowOver10Deg: number;
  runsWithRowOver3Kt: number;
  /** Raw samples the RRFS answered with a wind, least and most over the
   *  compared runs: it had no 180 m wind on 2026-11-24, the sample between
   *  the 500 ft row's neighbours. Null when no run logged the count. */
  samples: { min: number; max: number } | null;
  /** Hours from the model run's start to the comparison (how old the
   *  forecast behind the table was), for the RRFS and for the HRRR domain
   *  the default was served from, over the same runs; and from the RRFS
   *  run's start to when Open-Meteo had it. Null where no run had the times. */
  runAgeH: HoursRange | null;
  defaultRunAgeH: HoursRange | null;
  availAfterH: HoursRange | null;
  /** Total and low cloud cover for the hour, RRFS minus default, percent of
   *  the sky, over the runs that logged both. */
  cloud: { n: number; total: Spread | null; low: Spread | null };
}

/** One way the two winds tables can differ in the time they represent. */
export type TimeGapKey = 'same-hour-same-run' | 'same-hour-different-run' | 'one-hour-apart';

/**
 * The winds-aloft differences grouped by how far apart in time the two
 * tables were, pooled over every height from 1,000 ft up. The surface row is
 * left out: it differs for a reason of its own (the ground-row line on the
 * page, and docs/markschulze-altitude-reference.md), which would blur the
 * time effect this is meant to show.
 */
export interface TimeGapGroup {
  key: TimeGapKey;
  /** Runs that contributed rows. */
  runs: number;
  dir: Spread | null;
  spd: Spread | null;
}

/** `spread` is null for text fields and when no run recorded a gap. */
export interface UsairnetField {
  name: string;
  n: number;
  agree: number;
  spread: Spread | null;
}

/** When the two sides showed different observations, which was behind. */
export interface UsairnetTiming {
  /** Runs with different observation times. */
  mismatched: number;
  /** Of those, runs that logged both times (from 2026-09-27). */
  timed: number;
  dashboardNewer: number;
  usairnetNewer: number;
  /** Dashboard minus usairnet, minutes, over the timed mismatches. */
  gapMin: Spread | null;
  /** Timed runs where the dashboard was behind, split by whether NWS's own
   *  observation list already held the newer report (so its `latest`
   *  endpoint had not caught up) or did not (so NWS had not received it). */
  dashboardBehindNwsListHadIt: number;
  dashboardBehindNwsListLacked: number;
}

/** Minutes from a report's own time to the first sample that found it at
 *  one source, over every report timed there. */
export interface ArrivalLag {
  source: ArrivalSource;
  /** Reports timed: the sample before the first to find it had not, and was
   *  at most MAX_ARRIVAL_BRACKET_MIN earlier. Every report a source gained
   *  between those two samples counts, not only the newest (since
   *  2026-11-07). */
  reports: number;
  lagMin: Spread | null;
}

export type ArrivalSource = 'rawFile' | 'iem' | 'usairnet' | 'nwsList' | 'nwsLatest';

/** The two ground rows over the runs whose forecast hour fell in one
 *  three-hour block of the drop zone's local day. */
export interface GroundBand {
  /** First local hour of the block: 0, 3, … 21. */
  fromHour: number;
  runs: number;
  medianOurKt: number | null;
  medianTheirKt: number | null;
  /** Median of Schulze's minus this dashboard's, per run. */
  medianGapKt: number | null;
}

/** The two ground rows over the runs whose forecast hour fell on one local
 *  day at the drop zone. */
export interface GroundDay {
  /** The drop zone's local date, "2026-10-02". */
  date: string;
  runs: number;
  medianOurKt: number | null;
  medianTheirKt: number | null;
  medianGapKt: number | null;
}

/** Runs where one side could not be read, and the longest unbroken run of
 *  usairnet failures. */
export interface UsairnetOutages {
  /** usairnet's page could not be fetched or did not parse. */
  theirs: number;
  /** Neither of the dashboard's feeds could be read. */
  ours: number;
  /** Unbroken stretches of usairnet failures: consecutive samples, each
   *  within MAX_ARRIVAL_BRACKET_MIN of the last. */
  stretches: number;
  longest: { from: string; to: string; samples: number } | null;
}

export interface ParitySummary {
  generatedAt: string;
  /** Earliest and latest run times summarised, ISO; null with no records. */
  from: string | null;
  to: string | null;
  schulze: {
    runs: number;
    unreadable: number;
    /** Runs where a same-hour Schulze table existed. */
    aligned: number;
    byAltitude: AltitudeSpread[];
    /** The "as Schulze" table against his (SchulzeRecord.asSchulze), from the
     *  runs that logged it. Absent in summaries written before 2026-10-08. */
    asSchulze?: {
      runs: number;
      /** Runs that logged the his-way table with no rows to compare (it
       *  could not be built, or no altitude matched his): left out of
       *  `runs` and of every spread, and counted here so the gap shows. */
      notBuilt: number;
      byAltitude: AltitudeSpread[];
      /** Runs where every row was within 1° and 1 kt of his: rounding. */
      runsAllWithin1: number;
      runsWithRowOver10Deg: number;
      runsWithRowOver3Kt: number;
    };
    /** Runs whose worst row was 10° or 3 kt off — the size of difference a
     *  reader would notice on the card. Counts, not verdicts. */
    runsWithRowOver10Deg: number;
    runsWithRowOver3Kt: number;
    /** Why those runs were over: `overCauses`. Absent in summaries written
     *  before 2026-10-08. */
    overCauses?: { dir: OverCauses; spd: OverCauses };
    unaligned: {
      runs: number;
      hoursDiffered: number;
      medianMaxDirWhenDiffer: number | null;
      p90MaxDirWhenDiffer: number | null;
    };
    rawMismatch: { judged: number; mismatched: number };
    ground: { n: number; medianOurKt: number | null; medianTheirKt: number | null; medianRatio: number | null };
    /** The ground rows by local time of the forecast hour. Absent before
     *  2026-10-03. */
    groundByLocalHour?: GroundBand[];
    /** The ground rows by local day of the forecast hour, oldest first.
     *  Absent before 2026-10-03. */
    groundByLocalDay?: GroundDay[];
    /** Absent in summaries written before 2026-09-26. */
    byTimeGap?: TimeGapGroup[];
    /** The RRFS model beside the default (`rrfsSummary`). Absent before
     *  2026-11-25 and while no run has logged one. */
    rrfs?: RrfsSummary;
  };
  usairnet: {
    runs: number;
    unreadable: number;
    sameReport: number;
    /** Every run pooled. Only in summaries written before 2026-09-27; it
     *  mixed runs comparing one report with runs comparing two. */
    fields?: UsairnetField[];
    /** Runs where both sides showed the same observation: a decode
     *  comparison. */
    fieldsSameReport?: UsairnetField[];
    /** Runs where they showed different observations: mostly the weather
     *  changing between two reports, kept apart so it cannot blur the first. */
    fieldsDifferentReport?: UsairnetField[];
    /** Which side had the newer report when the two differed, over the
     *  runs from before the dashboard read IEM (NWS its only feed). */
    timing?: UsairnetTiming;
    /** The same over the runs since, kept apart because the change was
     *  made to move exactly these numbers. Absent before 2026-09-29. */
    timingSinceIem?: UsairnetTiming;
    /** Of the readable runs since then, which feed served the dashboard. */
    feeds?: { iem: number; nws: number };
    /** How long after each report each source first had it (see
     *  arrivalLags). Absent before 2026-09-30. */
    arrival?: ArrivalLag[];
    /** Absent before 2026-10-03. */
    outages?: UsairnetOutages;
  };
}

export function median(xs: readonly number[]): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 1 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

/** Nearest-rank percentile: the value at or above which `p` of the sample
 *  sits. With few runs this is a real observed value, never an interpolation
 *  between two. */
export function percentile(xs: readonly number[], p: number): number | null {
  if (xs.length === 0) return null;
  const s = [...xs].sort((a, b) => a - b);
  const rank = Math.min(s.length, Math.max(1, Math.ceil(p * s.length)));
  return s[rank - 1];
}

const round1 = (n: number | null): number | null => (n == null ? null : Math.round(n * 10) / 10);
const round2 = (n: number): number => Math.round(n * 100) / 100;

/** The spread of a set of signed gaps; null with none. Rounded to two
 *  places so the JSON does not carry floating-point noise. */
export function spreadOf(deltas: readonly number[]): Spread | null {
  if (deltas.length === 0) return null;
  const abs = deltas.map((d) => Math.abs(d));
  const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0);
  return {
    n: deltas.length,
    meanAbs: round2(sum(abs) / abs.length),
    medianAbs: round2(median(abs) as number),
    p90Abs: round2(percentile(abs, 0.9) as number),
    minAbs: round2(extent(abs)!.min),
    maxAbs: round2(extent(abs)!.max),
    mean: round2(sum(deltas) / deltas.length),
  };
}

/**
 * Group the runs by the time the two tables represented:
 *
 *   same hour, same forecast run      the aligned rows of a run whose raw
 *                                     profiles agreed; what is left is the
 *                                     two tools' own arithmetic
 *   same hour, different forecast run the aligned rows of a run whose raw
 *                                     profiles disagreed; one side had been
 *                                     served a newer model run
 *   one hour apart                    the rows as the two pages showed them
 *                                     at that minute, when the card had
 *                                     snapped to the next hour and his page
 *                                     still showed the hour in progress
 *
 * A same-hour run whose raw profiles could not be judged is in neither of
 * the first two. The third fills only from runs logged since the rows were
 * recorded (2026-09-26); older runs kept only the worst row, which the
 * `unaligned` counts still report.
 */
export function timeGapGroups(records: readonly SchulzeRecord[]): TimeGapGroup[] {
  const aloft = (rows: readonly { ft: number; dDir: number; dSpd: number }[]) => rows.filter((r) => r.ft > 0);
  const group = (key: TimeGapKey, rowSets: { ft: number; dDir: number; dSpd: number }[][]): TimeGapGroup => {
    const rows = rowSets.flatMap(aloft);
    return {
      key,
      runs: rowSets.filter((set) => aloft(set).length > 0).length,
      dir: spreadOf(rows.map((r) => r.dDir)),
      spd: spreadOf(rows.map((r) => r.dSpd)),
    };
  };
  const aligned = records.filter((r) => !r.error && r.aligned != null);
  return [
    group(
      'same-hour-same-run',
      aligned.filter((r) => r.rawMismatch === false).map((r) => r.aligned!.rows),
    ),
    group(
      'same-hour-different-run',
      aligned.filter((r) => r.rawMismatch === true).map((r) => r.aligned!.rows),
    ),
    group(
      'one-hour-apart',
      records
        .filter((r) => !r.error && r.unaligned?.hoursDiffer && r.unaligned.rows != null)
        .map((r) => r.unaligned!.rows!),
    ),
  ];
}

/** Per-altitude spreads of a set of runs' rows against Schulze's, and how
 *  many runs had a row past 10° or 3 kt, or every row within 1° and 1 kt. */
function spreads(runs: readonly { ft: number; dDir: number; dSpd: number }[][]): {
  byAltitude: AltitudeSpread[];
  over10: number;
  over3: number;
  within1: number;
} {
  const byFt = new Map<number, { dir: number[]; spd: number[] }>();
  let over10 = 0;
  let over3 = 0;
  let within1 = 0;
  for (const rows of runs) {
    let worstDir = 0;
    let worstSpd = 0;
    for (const row of rows) {
      const cell = byFt.get(row.ft) ?? { dir: [], spd: [] };
      cell.dir.push(row.dDir);
      cell.spd.push(row.dSpd);
      byFt.set(row.ft, cell);
      worstDir = Math.max(worstDir, Math.abs(row.dDir));
      worstSpd = Math.max(worstSpd, Math.abs(row.dSpd));
    }
    if (worstDir > 10) over10 += 1;
    if (worstSpd > 3) over3 += 1;
    if (rows.length > 0 && worstDir <= 1 && worstSpd <= 1) within1 += 1;
  }
  const byAltitude: AltitudeSpread[] = [...byFt.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([ft, c]) => ({ ft, n: c.dir.length, dir: spreadOf(c.dir) as Spread, spd: spreadOf(c.spd) as Spread }));
  return { byAltitude, over10, over3, within1 };
}

/** The runs with a row past a threshold, split by what put them there. The
 *  four add up to the runs over. */
export interface OverCauses {
  /** Only the Surface row was over: the two Surface rows are different
   *  heights (this dashboard's the 10 m wind, Schulze's a line through the
   *  pressure levels read at the ground), so this is expected, not a
   *  disagreement about the same wind. */
  surfaceOnly: number;
  /** A row from 1,000 ft up was over, and the raw profiles showed one side
   *  on a newer forecast run (`rawMismatch`). */
  newerRun: number;
  /** A row from 1,000 ft up was over with both sides on the same run: the
   *  case with no known cause. */
  sameRunAloft: number;
  /** A row from 1,000 ft up was over, and the run could not be judged. */
  unjudgedAloft: number;
}

/** Split the same-hour runs with any row past `limit` (absolute, in the
 *  row's unit) by cause. Pure. */
export function overCauses(
  runs: readonly SchulzeRecord[],
  key: 'dDir' | 'dSpd',
  limit: number,
): OverCauses {
  const out: OverCauses = { surfaceOnly: 0, newerRun: 0, sameRunAloft: 0, unjudgedAloft: 0 };
  for (const r of runs) {
    const rows = r.aligned?.rows ?? [];
    const over = rows.filter((row) => Math.abs(row[key]) > limit);
    if (over.length === 0) continue;
    if (over.every((row) => row.ft === 0)) out.surfaceOnly += 1;
    else if (r.rawMismatch === true) out.newerRun += 1;
    else if (r.rawMismatch === false) out.sameRunAloft += 1;
    else out.unjudgedAloft += 1;
  }
  return out;
}

export function summarizeParity(records: readonly ParityRecord[], now: number): ParitySummary {
  const times = records.map((r) => Date.parse(r.at)).filter((t) => Number.isFinite(t));
  const timeSpan = extent(times);
  const from = timeSpan ? new Date(timeSpan.min).toISOString() : null;
  const to = timeSpan ? new Date(timeSpan.max).toISOString() : null;

  const schulze = records.filter((r): r is SchulzeRecord => r.kind === 'schulze');
  const readable = schulze.filter((r) => !r.error);
  const aligned = readable.filter((r) => r.aligned != null);

  const sameHour = spreads(aligned.map((r) => r.aligned!.rows));
  const byAltitude = sameHour.byAltitude;
  // The totals are the sums of their causes, so the split under each count
  // on #parity always adds up to it.
  const dirCauses = overCauses(aligned, 'dDir', 10);
  const spdCauses = overCauses(aligned, 'dSpd', 3);
  const sum = (c: OverCauses): number => c.surfaceOnly + c.newerRun + c.sameRunAloft + c.unjudgedAloft;
  const over10 = sum(dirCauses);
  const over3 = sum(spdCauses);
  // Runs that compared something: a run that logged the his-way table with no
  // rows (it could not be built, or none of its altitudes matched his) would
  // count as a run that could never agree. Those are counted apart
  // (notBuilt), not dropped silently.
  const hisWayLogged = readable.filter((r) => r.asSchulze != null);
  const hisWayRuns = hisWayLogged.filter((r) => r.asSchulze!.rows.length > 0);
  const hisWay = spreads(hisWayRuns.map((r) => r.asSchulze!.rows));

  const unalignedRuns = readable.filter((r) => r.unaligned != null);
  const differed = unalignedRuns.filter((r) => r.unaligned!.hoursDiffer);
  const differMax = differed.map((r) => r.unaligned!.maxDir).filter((x): x is number => x != null);

  const judged = readable.filter((r) => r.rawMismatch != null);
  const groundRuns = readable.filter((r) => groundKt(r) != null);
  const ground = groundRuns.map((r) => groundKt(r)!);
  const ratios = ground.filter((g) => g.ours > 0).map((g) => g.theirs / g.ours);

  const rrfs = rrfsSummary(readable);

  const usair = records.filter((r): r is UsairnetRecord => r.kind === 'usairnet');
  const usairReadable = usair.filter((r) => !r.error && r.fields != null);
  const sameRuns = usairReadable.filter((r) => r.sameReport === true);
  const diffRuns = usairReadable.filter((r) => r.sameReport === false);

  return {
    generatedAt: new Date(now).toISOString(),
    from,
    to,
    schulze: {
      runs: schulze.length,
      unreadable: schulze.length - readable.length,
      aligned: aligned.length,
      byAltitude,
      ...(hisWayLogged.length > 0
        ? {
            asSchulze: {
              runs: hisWayRuns.length,
              notBuilt: hisWayLogged.length - hisWayRuns.length,
              byAltitude: hisWay.byAltitude,
              runsAllWithin1: hisWay.within1,
              runsWithRowOver10Deg: hisWay.over10,
              runsWithRowOver3Kt: hisWay.over3,
            },
          }
        : {}),
      runsWithRowOver10Deg: over10,
      runsWithRowOver3Kt: over3,
      overCauses: { dir: dirCauses, spd: spdCauses },
      unaligned: {
        runs: unalignedRuns.length,
        hoursDiffered: differed.length,
        medianMaxDirWhenDiffer: median(differMax),
        p90MaxDirWhenDiffer: percentile(differMax, 0.9),
      },
      rawMismatch: { judged: judged.length, mismatched: judged.filter((r) => r.rawMismatch).length },
      ground: {
        n: ground.length,
        medianOurKt: round1(median(ground.map((g) => g.ours))),
        medianTheirKt: round1(median(ground.map((g) => g.theirs))),
        medianRatio: ratios.length ? Math.round((median(ratios) as number) * 100) / 100 : null,
      },
      groundByLocalHour: groundByLocalHour(groundRuns),
      groundByLocalDay: groundByLocalDay(groundRuns),
      byTimeGap: timeGapGroups(schulze),
      ...(rrfs ? { rrfs } : {}),
    },
    usairnet: {
      runs: usair.length,
      unreadable: usair.length - usairReadable.length,
      sameReport: sameRuns.length,
      fieldsSameReport: fieldTable(sameRuns),
      fieldsDifferentReport: fieldTable(diffRuns),
      timing: timingOf(diffRuns.filter((r) => r.ourSource == null)),
      timingSinceIem: timingOf(diffRuns.filter((r) => r.ourSource != null)),
      feeds: {
        iem: usairReadable.filter((r) => r.ourSource === 'iem').length,
        nws: usairReadable.filter((r) => r.ourSource === 'nws').length,
      },
      arrival: arrivalLags(usair),
      outages: outagesOf(usair),
    },
  };
}

/** The domain the app's unnamed request is served from at this point, as
 *  the comparison names it in `omRuns` (RUN_DOMAINS, scripts/schulzeFetch.ts). */
export const DEFAULT_RUN_DOMAIN = 'ncep_hrrr_conus';

function hoursRange(hours: readonly number[]): HoursRange | null {
  const span = extent(hours);
  if (!span) return null;
  return { n: hours.length, min: round1(span.min)!, median: round1(median(hours))!, max: round1(span.max)! };
}

const hoursBetween = (from: string | null | undefined, to: string | null | undefined): number | null => {
  const a = from ? Date.parse(from) : NaN;
  const b = to ? Date.parse(to) : NaN;
  return Number.isFinite(a) && Number.isFinite(b) ? (b - a) / 3_600_000 : null;
};

/** The RRFS logs of the readable runs, added up; null when none logged
 *  one. A run whose RRFS answer failed, was for another hour or reached no
 *  altitude the default has is counted in `runs` and compared in nothing. */
export function rrfsSummary(readable: readonly SchulzeRecord[]): RrfsSummary | null {
  const logged = readable.filter((r) => r.rrfs != null);
  if (logged.length === 0) return null;
  const compared = logged.filter((r) => (r.rrfs!.rows?.length ?? 0) > 0);
  const sp = spreads(compared.map((r) => r.rrfs!.rows!));
  const times = extent(compared.map((r) => Date.parse(r.at)).filter(Number.isFinite));
  const sampleCounts = compared.map((r) => r.rrfs!.samples).filter((n): n is number => n != null);
  const sampleSpan = extent(sampleCounts);
  const ages = (start: (r: SchulzeRecord) => string | null | undefined, end: (r: SchulzeRecord) => string | null | undefined): HoursRange | null =>
    hoursRange(compared.map((r) => hoursBetween(start(r), end(r))).filter((h): h is number => h != null));
  const clouds = compared.map((r) => r.rrfs!.cloud).filter((c): c is NonNullable<RrfsLog['cloud']> => c != null);
  const cloudDiff = (band: 'total' | 'low'): Spread | null =>
    spreadOf(clouds.map((c) => (c.rrfs[band] != null && c.default[band] != null ? c.rrfs[band]! - c.default[band]! : null)).filter((d): d is number => d != null));
  return {
    runs: logged.length,
    compared: compared.length,
    from: times ? new Date(times.min).toISOString() : null,
    to: times ? new Date(times.max).toISOString() : null,
    byAltitude: sp.byAltitude,
    runsAllWithin1: sp.within1,
    runsWithRowOver10Deg: sp.over10,
    runsWithRowOver3Kt: sp.over3,
    samples: sampleSpan ? { min: sampleSpan.min, max: sampleSpan.max } : null,
    runAgeH: ages((r) => r.rrfs!.run?.init, (r) => r.at),
    defaultRunAgeH: ages((r) => r.omRuns?.[DEFAULT_RUN_DOMAIN]?.init, (r) => r.at),
    availAfterH: ages((r) => r.rrfs!.run?.init, (r) => r.rrfs!.run?.avail),
    cloud: { n: clouds.length, total: cloudDiff('total'), low: cloudDiff('low') },
  };
}

/** The forecast hour a Schulze run compared, as an instant: `appHour`
 *  ("02Z") on the UTC day that puts it nearest the run's own time, since the
 *  card shows the hour nearest the clock. The run's time when the hour was
 *  not logged. */
export function validHourOf(r: SchulzeRecord): number {
  const at = Date.parse(r.at);
  const hh = r.appHour ? Number.parseInt(r.appHour, 10) : Number.NaN;
  if (!Number.isFinite(hh)) return at;
  const day = Math.floor(at / DAY_MS) * DAY_MS;
  const candidates = [day - DAY_MS, day, day + DAY_MS].map((d) => d + hh * 3_600_000);
  return candidates.reduce((best, c) => (Math.abs(c - at) < Math.abs(best - at) ? c : best));
}

const DAY_MS = 86_400_000;

/** The hour of the day at the DZ, 0 to 23 (also read by surfaceRows.ts). */
export const localHour = (ms: number): number =>
  Number(
    new Intl.DateTimeFormat('en-US', { timeZone: SITE.timeZone, hour: 'numeric', hourCycle: 'h23' }).format(
      new Date(ms),
    ),
  );

/**
 * The two ground rows as each page shows them: whole knots. Schulze's API
 * serves its ground speed in whole knots, and this dashboard's card prints
 * its Surface row in whole knots too. Comparing anything finer set every run
 * up to half a knot apart before either forecast said anything.
 *
 * Since 2026-10-08 the log carries the card's own Surface row (`ourShownKt`),
 * which is used as it is. Records before that carry only the 10 m wind to a
 * tenth (`ourKt`), rounded here; that is a second rounding, and the card's
 * row is interpolated a few feet above the 10 m sample, so about one old run
 * in twenty is a knot off what the card showed. Null where either side is
 * missing.
 */
export function groundKt(r: SchulzeRecord): { ours: number; theirs: number } | null {
  const ours = r.ground?.ourShownKt ?? (r.ground?.ourKt != null ? Math.round(r.ground.ourKt) : null);
  const theirs = r.ground?.theirKt;
  return ours == null || theirs == null ? null : { ours, theirs };
}

/**
 * The two ground rows by the local time of the hour they forecast, in
 * three-hour blocks. The two rows are different heights (this dashboard's
 * the model's 10 m wind, Schulze's a line through the pressure levels read
 * at 0 ft, docs/markschulze-altitude-reference.md), and the gap between a
 * 10 m wind and the wind a couple of hundred feet up is a matter of the time
 * of day: it opens at night, when the air at the ground goes calm under a
 * moving layer above. The Winds aloft card says so; this is the count that
 * shows whether the logs bear it out.
 */
export function groundByLocalHour(records: readonly SchulzeRecord[]): GroundBand[] {
  const bands = Array.from({ length: 8 }, () => ({ ours: [] as number[], theirs: [] as number[], gaps: [] as number[] }));
  for (const r of records) {
    const g = groundKt(r);
    if (g == null) continue;
    const { ours, theirs } = g;
    const t = validHourOf(r);
    if (!Number.isFinite(t)) continue;
    const band = bands[Math.floor(localHour(t) / 3)];
    band.ours.push(ours);
    band.theirs.push(theirs);
    band.gaps.push(theirs - ours);
  }
  return bands.map((b, i) => ({
    fromHour: i * 3,
    runs: b.ours.length,
    medianOurKt: round1(median(b.ours)),
    medianTheirKt: round1(median(b.theirs)),
    medianGapKt: round1(median(b.gaps)),
  }));
}

const localDate = (ms: number): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: SITE.timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(
    new Date(ms),
  );

/**
 * The two ground rows by the local day of the hour they forecast. Over
 * every run summarised, the median of Schulze's ground row went from about
 * 6 kt in the summaries of late September to 8 kt by 2026-10-02 while this
 * dashboard's stayed near 6: the gap between a 10 m wind and the wind a
 * couple of hundred feet up moves with the weather, and one median over the
 * whole span cannot show which days it opened on. A day is placed by the
 * hour the run compared, like the time-of-day blocks.
 */
export function groundByLocalDay(records: readonly SchulzeRecord[]): GroundDay[] {
  const days = new Map<string, { ours: number[]; theirs: number[]; gaps: number[] }>();
  for (const r of records) {
    const g = groundKt(r);
    if (g == null) continue;
    const { ours, theirs } = g;
    const t = validHourOf(r);
    if (!Number.isFinite(t)) continue;
    const key = localDate(t);
    const day = days.get(key) ?? { ours: [], theirs: [], gaps: [] };
    day.ours.push(ours);
    day.theirs.push(theirs);
    day.gaps.push(theirs - ours);
    days.set(key, day);
  }
  return [...days.entries()]
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0))
    .map(([date, d]) => ({
      date,
      runs: d.ours.length,
      medianOurKt: round1(median(d.ours)),
      medianTheirKt: round1(median(d.theirs)),
      medianGapKt: round1(median(d.gaps)),
    }));
}

/**
 * How often each side could not be read, and the longest stretch usairnet's
 * page stayed unreadable. On 2026-09-30 it failed for 2 h 18 min, which a
 * bare count of unreadable runs does not show: an afternoon of failures in a
 * row and the same number scattered over a week are different things to a
 * reader deciding how far to lean on the page.
 */
export function outagesOf(records: readonly UsairnetRecord[]): UsairnetOutages {
  const theirSide = (r: UsairnetRecord): boolean => r.error?.startsWith('usairnet:') ?? false;
  const samples = records
    .map((r) => ({ r, at: Date.parse(r.at) }))
    .filter((x) => Number.isFinite(x.at))
    .sort((a, b) => a.at - b.at);
  const stretches: { from: number; to: number; samples: number }[] = [];
  let open: { from: number; to: number; samples: number } | null = null;
  let lastAt = Number.NEGATIVE_INFINITY;
  for (const { r, at } of samples) {
    const joined = at - lastAt <= MAX_ARRIVAL_BRACKET_MIN * 60_000;
    lastAt = at;
    if (!theirSide(r)) {
      open = null;
      continue;
    }
    if (open && joined) {
      open.to = at;
      open.samples += 1;
    } else {
      open = { from: at, to: at, samples: 1 };
      stretches.push(open);
    }
  }
  const longest = stretches.reduce<(typeof stretches)[number] | null>(
    (best, x) => (best == null || x.to - x.from > best.to - best.from ? x : best),
    null,
  );
  return {
    theirs: records.filter(theirSide).length,
    ours: records.filter((r) => r.error != null && !theirSide(r)).length,
    stretches: stretches.length,
    longest: longest && {
      from: new Date(longest.from).toISOString(),
      to: new Date(longest.to).toISOString(),
      samples: longest.samples,
    },
  };
}

/** Which side was behind, over runs whose two observation times differed. */
function timingOf(diffRuns: readonly UsairnetRecord[]): UsairnetTiming {
  const timed = diffRuns.filter((r) => typeof r.obsGapMin === 'number');
  const behind = timed.filter((r) => (r.obsGapMin as number) < 0);
  const listHadIt = (r: UsairnetRecord): boolean =>
    r.nwsNewestAt != null && r.ourObsAt != null && Date.parse(r.nwsNewestAt) > Date.parse(r.ourObsAt);
  return {
    mismatched: diffRuns.length,
    timed: timed.length,
    dashboardNewer: timed.filter((r) => (r.obsGapMin as number) > 0).length,
    usairnetNewer: behind.length,
    gapMin: spreadOf(timed.map((r) => r.obsGapMin as number)),
    dashboardBehindNwsListHadIt: behind.filter(listHadIt).length,
    dashboardBehindNwsListLacked: behind.filter((r) => r.nwsNewestAt != null && !listHadIt(r)).length,
  };
}

/** Each source's report time in a record. NWS's `latest` is the dashboard's
 *  own report in records from before IEM (no `ourSource`), and `nwsObsAt`
 *  since. */
const ARRIVAL_TIME: Record<ArrivalSource, (r: UsairnetRecord) => string | null | undefined> = {
  rawFile: (r) => r.rawFileObsAt,
  iem: (r) => r.iemObsAt,
  usairnet: (r) => r.theirObsAt,
  nwsList: (r) => r.nwsNewestAt,
  nwsLatest: (r) => (r.ourSource != null ? r.nwsObsAt : r.ourObsAt),
};

/** A report is timed at a source only when the sample before the first one
 *  to find it is this close: the true arrival lies between the two, so the
 *  gap is the timing's uncertainty. The sampler ran every 2 minutes (to
 *  2026-10-05); the hour between its batches, and the hours between the
 *  scheduled comparison runs since, time nothing unless two runs happen to
 *  land within the bracket. */
export const MAX_ARRIVAL_BRACKET_MIN = 5;

/**
 * For each source, how many minutes after a report was taken the first
 * sample found that report (or a newer one) there. The minutes are to that
 * first sample, so each is at most one sampling interval late, never early.
 *
 * Why: the dashboard reads IEM first because IEM had KPMV's reports within
 * minutes (a 20-second trace of three cycles on 2026-09-27). This counts the
 * same thing across every sampled cycle, beside usairnet and both NWS
 * endpoints, with NOAA's raw file as the quickest reference.
 *
 * When a source gains two reports between two samples (a feed that was
 * behind catching up), both are timed, each to the sample that first
 * showed the source past it: the report times are every report any source
 * showed in the whole set. Timing only the newest, as this did until
 * 2026-11-07, left the older, slower one out, so a slow source read a
 * little quicker and its count a little lower. A report no source ever
 * showed cannot be timed at any.
 */
/** The index of the first value above `x` in a sorted list, or its length.
 *  The archive's brackets and report times both grow with every daily run,
 *  so each bracket searches rather than scans. */
function firstAfter(sorted: readonly number[], x: number): number {
  let lo = 0;
  let hi = sorted.length;
  while (lo < hi) {
    const mid = (lo + hi) >> 1;
    if (sorted[mid] <= x) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

export function arrivalLags(records: readonly UsairnetRecord[]): ArrivalLag[] {
  const samples = records
    .filter((r) => !r.error && typeof r.at === 'string')
    .map((r) => ({ r, at: Date.parse(r.at) }))
    .filter((x) => Number.isFinite(x.at))
    .sort((a, b) => a.at - b.at);
  const sources = Object.keys(ARRIVAL_TIME) as ArrivalSource[];
  const known = new Set<number>();
  for (const { r } of samples) {
    for (const source of sources) {
      const t = ARRIVAL_TIME[source](r);
      const ms = t ? Date.parse(t) : NaN;
      if (Number.isFinite(ms)) known.add(ms);
    }
  }
  const reportTimes = [...known].sort((a, b) => a - b);
  return sources.map((source) => {
    const seen = samples
      .map(({ r, at }) => {
        const t = ARRIVAL_TIME[source](r);
        return { at, obs: t ? Date.parse(t) : NaN };
      })
      .filter((x) => Number.isFinite(x.obs));
    const lags: number[] = [];
    for (let i = 1; i < seen.length; i++) {
      const prev = seen[i - 1];
      const cur = seen[i];
      // One or more new reports appeared between these two samples.
      if (cur.obs <= prev.obs) continue;
      if (cur.at - prev.at > MAX_ARRIVAL_BRACKET_MIN * 60_000) continue;
      for (let k = firstAfter(reportTimes, prev.obs); k < reportTimes.length && reportTimes[k] <= cur.obs; k++) {
        lags.push(Math.round((cur.at - reportTimes[k]) / 60_000));
      }
    }
    return { source, reports: lags.length, lagMin: spreadOf(lags) };
  });
}

/** Rows whose comparison was wrong in older records, and the record version
 *  from which each counts; older records are kept but skip these rows.
 *
 *  Version 2 (2026-09-30): usairnet's page was misread for a heading
 *  carrying present weather (no temperature) and every overcast layer
 *  ("Solid Overcast"), for gusting winds (no direction), and a calm wind
 *  read as 0° against usairnet's none.
 *
 *  Version 3 (2026-10-03): fractional visibility ("1 1/4 Miles") read as
 *  none (25 same-report runs), a north wind's 360° compared as text against
 *  the page's "0° North" (48), and the app's own sunrise and sunset, which
 *  ran up to 2 to 3 minutes late until it moved to NOAA's method. */
export const FIELD_SINCE_VERSION: Readonly<Record<string, number>> = {
  'temperature °F': 2,
  clouds: 2,
  'wind dir °': 3,
  'visibility mi': 3,
  'sunrise (min past midnight)': 3,
  'sunset (min past midnight)': 3,
};

/** Per field: runs, agreements, and the spread of the numeric gaps. */
function fieldTable(runs: readonly UsairnetRecord[]): UsairnetField[] {
  const fieldMap = new Map<string, { n: number; agree: number; deltas: number[] }>();
  for (const r of runs) {
    for (const f of r.fields ?? []) {
      if ((r.v ?? 1) < (FIELD_SINCE_VERSION[f.name] ?? 1)) continue;
      const c = fieldMap.get(f.name) ?? { n: 0, agree: 0, deltas: [] };
      c.n += 1;
      if (f.same) c.agree += 1;
      if (typeof f.delta === 'number' && Number.isFinite(f.delta)) c.deltas.push(f.delta);
      fieldMap.set(f.name, c);
    }
  }
  return [...fieldMap.entries()].map(([name, c]) => ({ name, n: c.n, agree: c.agree, spread: spreadOf(c.deltas) }));
}

/** Each `@@parity` line of a log with its record, the line from the marker
 *  on. A line that is not valid JSON, or not a comparison record, is
 *  skipped rather than failing the summary: one bad run must not blank the
 *  page. */
function parityLineRecords(text: string): { record: ParityRecord; line: string }[] {
  const out: { record: ParityRecord; line: string }[] = [];
  for (const raw of text.split('\n')) {
    const i = raw.indexOf('@@parity ');
    if (i < 0) continue;
    try {
      const obj = JSON.parse(raw.slice(i + '@@parity '.length)) as ParityRecord;
      if ((obj.kind === 'schulze' || obj.kind === 'usairnet') && typeof obj.at === 'string') {
        out.push({ record: obj, line: raw.slice(i).trimEnd() });
      }
    } catch {
      // not ours, or truncated: skip
    }
  }
  return out;
}

/** Parse the `@@parity` lines out of a log, ignoring everything else. */
export function parseParityLines(text: string): ParityRecord[] {
  return parityLineRecords(text).map((x) => x.record);
}

/** The key a record is counted once by: its kind and the time its run
 *  started. A re-run uploads the same lines again (scripts/paritySummary.ts
 *  drops the second), and the archive must hold one copy. */
export const parityRecordKey = (r: { kind: string; at: string }): string => `${r.kind}|${r.at}`;

/** The records in several files' text, one per `parityRecordKey`, the first
 *  seen kept, as the summary and the archive keep them. For the scripts that
 *  read the archive and artifacts together (surfaceRows, runAge). */
export function uniqueParityRecords(texts: readonly string[]): ParityRecord[] {
  const byKey = new Map<string, ParityRecord>();
  for (const text of texts) {
    for (const r of parseParityLines(text)) if (!byKey.has(parityRecordKey(r))) byKey.set(parityRecordKey(r), r);
  }
  return [...byKey.values()];
}

/**
 * The `@@parity` lines in `fresh` whose record no line in `archived` holds,
 * one per record, oldest first, each as `@@parity {json}`: what
 * parity-summary.yml adds to data/parity/ before the artifacts that carried
 * them expire (fourteen days). Lines the summary would skip (not JSON, not a
 * comparison record) are left out here too.
 */
export function unarchivedLines(fresh: string, archived: string): string[] {
  const kept = new Set(parseParityLines(archived).map(parityRecordKey));
  const out = new Map<string, { at: string; line: string }>();
  for (const { record, line } of parityLineRecords(fresh)) {
    const key = parityRecordKey(record);
    if (kept.has(key) || out.has(key)) continue;
    out.set(key, { at: record.at, line });
  }
  return byRunTime([...out.values()]);
}

/** An archive file's lines with new ones merged in, oldest first, so a
 *  second run on the same day keeps the file in order. */
export function mergeArchiveLines(existing: string, added: readonly string[]): string[] {
  const all = [...parityLineRecords(existing), ...parityLineRecords(added.join('\n'))];
  return byRunTime(all.map(({ record, line }) => ({ at: record.at, line })));
}

const byRunTime = (xs: { at: string; line: string }[]): string[] =>
  [...xs].sort((a, b) => a.at.localeCompare(b.at)).map((x) => x.line);
