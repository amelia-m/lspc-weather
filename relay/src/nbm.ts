/**
 * The relay's second and third paths: the NWS National Blend of Models'
 * station bulletins for KPMV, cut from NOAA's open data bucket: the hourly
 * NBH (25 hours ahead) on `/nbm/KPMV`, and since 2026-11-12 the
 * three-hourly NBS (6 to 72 hours ahead, the bulletin usairnet's three-day
 * table reads) on `/nbm/KPMV/nbs`. One handler, told the product: the two
 * files sit side by side on the bucket (`blend_nbhtx`, `blend_nbstx`), each
 * hour's cycle, with the same layout and a KPMV block each, 18,242,995
 * bytes in for the NBH and 18,714,526 for the NBS (the 01Z file of
 * 2026-11-12, data/parity/nbm-kpmv-nbs-2026-11-12-01z.txt).
 *
 * usairnet's "Lowest cloud base" row is the NBM's `LCB`, and the NWS
 * gridpoint the dashboard reads has no such element (docs/usairnet-parity.md,
 * "Where usairnet's rows come from"). The bucket sends a CORS header, so a
 * browser could read it, but each hourly file holds every station, 28 MB,
 * which no reader should fetch for one block of 2 KB. So the relay cuts the
 * block out: a Range request around where KPMV's block has sat in every file
 * read since 2026-10-24 (18,242,995 bytes in, the same across four days and
 * files of two sizes), and the whole file only when the block is not in that
 * window. Nothing promises the offset; the window and the fallback are what
 * make it safe to assume.
 *
 * Which file: each hour's bulletin lands 40 to 70 minutes after its hour
 * (read 2026-10-27: the 00Z file at 01:13Z, 01Z at 02:06Z, 02Z before
 * 02:47Z), and its hours begin the hour after its cycle, so the newest
 * file never covers the hour under way. The relay takes the newest cycle
 * whose hours do: the hour before the one under way, then older ones,
 * asked for with HEAD. The bucket answers a missing key 404.
 *
 * The answer is kept for `NBM_CACHE_SECONDS` in the Worker's memory, as the
 * TAF is: a bulletin an hour, so ten minutes loses little and spares the
 * bucket every reader's request. The app parses the block (src/domain/nbm.ts);
 * the relay sends it as text, with the file it came from, so what the app
 * read can be checked against the bucket.
 */
import { NBM_PATH, NBM_STATION, NBS_PATH } from './station';
import { json, preflightOrMethod } from './http';

export const NBM_BUCKET = 'https://noaa-nbm-grib2-pds.s3.amazonaws.com';
export const NBM_CACHE_SECONDS = 600;
/** Per request to the bucket: a HEAD, a window, or the whole file. */
export const NBM_TIMEOUT_MS = 8_000;
export const NBM_KNOWN_OFFSET = 18_242_995;
export const NBS_KNOWN_OFFSET = 18_714_526;

/** The two bulletins the relay cuts; the letter is the bucket's file
 *  name's and the header's. */
export type NbmProduct = 'NBH' | 'NBS';
/** Bytes read either side of the remembered offset: about 50 stations'
 *  blocks each way, more drift than any file read has shown. */
export const NBM_WINDOW = 1_500_000;
export const NBM_LOOKBACK_HOURS = 4;
const USER_AGENT = 'lspc-weather NBM relay (https://github.com/amelia-m/lspc-weather)';

export interface NbmMemo {
  body: string | null;
  at: number;
  /** Where the station's block was last found, so the next window is read
   *  around it. */
  offset: number;
}

export interface NbmDeps {
  fetch: (url: string, init: RequestInit) => Promise<Response>;
  memo: NbmMemo;
  now: () => number;
}

/** The bucket's key for a bulletin's text of a cycle:
 *  `blend.YYYYMMDD/HH/text/blend_nbhtx.tHHz` (NBH), `…blend_nbstx…` (NBS). */
export function nbmFileFor(cycleMs: number, product: NbmProduct = 'NBH'): string {
  const d = new Date(cycleMs);
  const day = `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, '0')}${String(d.getUTCDate()).padStart(2, '0')}`;
  const hh = String(d.getUTCHours()).padStart(2, '0');
  return `blend.${day}/${hh}/text/blend_nb${product === 'NBS' ? 's' : 'h'}tx.t${hh}z`;
}

/** A station's header line: " KPMV   NBM V5.0 NBH GUIDANCE    11/03/2026
 *  1100 UTC" through the 2026-11-03 11Z cycle, and " KPMV   NBM  NBH
 *  GUIDANCE    11/03/2026  1200 UTC" from the 12Z one on: the version token
 *  went, with no notice found, and a pattern that required it found no
 *  block in a file that had one (the relay answered 502 for twelve hours
 *  before it was read, docs/nbm-lowest-cloud-base.md, "The header lost its
 *  version"). So the version is optional here and in the app's parser. */
const HEADER = (station: string, product: NbmProduct): RegExp =>
  new RegExp(`(^|\\n) ${station}\\s+NBM(?: V\\S+)?\\s+${product} GUIDANCE[^\\n]*`);
/** Any station's header: ids are mostly four characters, but the NBM's
 *  station list has buoys and C-MAN stations with five, which a tighter
 *  pattern ran past (found in review, 2026-10-27). */
const ANY_HEADER = /\n \S+\s+NBM(?: V\S+)?\s+NB[A-Z] GUIDANCE/;
/** The line of spaces between one station's block and the next's. */
const BLANK_LINE = /\n[ \t]*\r?\n/;

/** The station's block out of bulletin text: from its header line to the
 *  blank line or the next station's header, whichever comes first. `at` is
 *  where the header begins in `text`. Null when the block is not there;
 *  `complete` false when the text ends before either marker, which a window
 *  can do and the whole file cannot. */
export function cutStationBlock(
  text: string,
  station: string,
  product: NbmProduct = 'NBH',
): { block: string; at: number; complete: boolean } | null {
  const m = HEADER(station, product).exec(text);
  if (!m) return null;
  const at = m.index + (m[1] === '\n' ? 1 : 0);
  const rest = text.slice(at);
  const next = ANY_HEADER.exec(rest.slice(1));
  const blank = BLANK_LINE.exec(rest);
  const ends = [next ? next.index + 1 : Infinity, blank ? blank.index : Infinity];
  const end = Math.min(...ends);
  if (!Number.isFinite(end)) return { block: rest.trimEnd(), at, complete: false };
  return { block: rest.slice(0, end).trimEnd(), at, complete: true };
}

const upstreamFailed = (why: string, origin: string | null): Response =>
  json(502, JSON.stringify({ error: `NOAA's NBM bucket ${why}` }), origin);
/** The file was there and read, and the station's block was not found in
 *  it: the bulletin's shape has changed, or the station has gone from it.
 *  Not the bucket's 502, which the app names as the bucket's and the
 *  live-site check only notes; a 500 is the relay's own and counts as a
 *  fault there, so a format change is seen the day it happens (the 12Z
 *  header change of 2026-11-03 was a note for twelve hours). */
const notFoundInFile = (file: string, origin: string | null): Response =>
  json(500, JSON.stringify({ error: `the relay found no ${NBM_STATION} block in ${file}` }), origin);

/** All the bucket requests of one answer share this much time, so the
 *  app's own wait (25 s, src/api/nbm.ts) outlasts the relay's worst case:
 *  five HEADs, a window, and a whole file could otherwise take
 *  5 + 1 + 1 timeouts. */
export const NBM_BUDGET_MS = 20_000;

/** The newest cycle whose file the bucket has, looking back a few hours
 *  from `now`; null when none of them is there. A HEAD that fails or is
 *  refused moves on to the older file: a late or ailing bucket still has
 *  the hour before. The NBS is looked for from the same hour: its hours
 *  begin five or six hours after its cycle, so no cycle covers the hour
 *  under way and the newest file is simply the newest. */
async function newestFile(deps: NbmDeps, left: () => number, product: NbmProduct): Promise<{ file: string; cycleMs: number } | null> {
  // From the hour before the one under way: a cycle's hours begin the hour
  // after it, so the newest file, once it lands, covers the next hour on
  // and never the one under way, and the card's first column (the hour
  // under way) would always be blank (seen 2026-10-27 at 02:47Z, the 02Z
  // file in place). The cycle before covers it, at the cost of an hour's
  // freshness on the later columns.
  const hour = Math.floor(deps.now() / 3_600_000) * 3_600_000 - 3_600_000;
  let answered = false;
  let lastThrown: unknown = null;
  for (let k = 0; k <= NBM_LOOKBACK_HOURS; k++) {
    const cycleMs = hour - k * 3_600_000;
    const file = nbmFileFor(cycleMs, product);
    try {
      const res = await deps.fetch(`${NBM_BUCKET}/${file}`, {
        method: 'HEAD',
        headers: { 'user-agent': USER_AGENT },
        signal: AbortSignal.timeout(Math.min(NBM_TIMEOUT_MS, left())),
      });
      answered = true;
      if (res.ok) return { file, cycleMs };
    } catch (err) {
      // A HEAD that throws (its timeout, a reset) is a failed HEAD, and
      // the older file is tried like after a refused one; until
      // 2026-11-03 it left the loop and the relay answered 502 while the
      // older file was in place.
      lastThrown = err;
    }
  }
  // Every HEAD thrown and none answered: the bucket is unreachable, which
  // is what the relay should say, not that no file is there.
  if (!answered && lastThrown != null) throw lastThrown;
  return null;
}

export async function nbmHandle(request: Request, origin: string | null, deps: NbmDeps, product: NbmProduct = 'NBH'): Promise<Response> {
  const early = preflightOrMethod(request, origin);
  if (early) return early;

  const now = deps.now();
  const memoAgeS = (now - deps.memo.at) / 1000;
  if (deps.memo.body != null && memoAgeS < NBM_CACHE_SECONDS) {
    return json(200, deps.memo.body, origin, Math.floor(NBM_CACHE_SECONDS - memoAgeS));
  }

  const left = (): number => Math.max(1_000, NBM_BUDGET_MS - (deps.now() - now));
  let found: { file: string; cycleMs: number } | null;
  try {
    found = await newestFile(deps, left, product);
  } catch (err) {
    return upstreamFailed(`unreachable: ${String(err)}`, origin);
  }
  if (!found) return upstreamFailed(`has no ${product} file for the last ${NBM_LOOKBACK_HOURS + 1} hours`, origin);
  const url = `${NBM_BUCKET}/${found.file}`;

  // The window first, the whole file only when the block is not whole in
  // it. A bucket that answers the range with the whole file (200) has
  // already sent it: read that rather than ask again.
  let cut: ReturnType<typeof cutStationBlock> = null;
  let base = 0;
  try {
    const from = Math.max(0, deps.memo.offset - NBM_WINDOW);
    const part = await deps.fetch(url, {
      headers: { 'user-agent': USER_AGENT, range: `bytes=${from}-${deps.memo.offset + NBM_WINDOW}` },
      signal: AbortSignal.timeout(Math.min(NBM_TIMEOUT_MS, left())),
    });
    if (part.status === 206) {
      cut = cutStationBlock(await part.text(), NBM_STATION, product);
      base = from;
      if (cut && !cut.complete) cut = null;
    } else if (part.status === 200) {
      cut = cutStationBlock(await part.text(), NBM_STATION, product);
      base = 0;
    }
    if (!cut) {
      const whole = await deps.fetch(url, {
        headers: { 'user-agent': USER_AGENT },
        signal: AbortSignal.timeout(Math.min(NBM_TIMEOUT_MS, left())),
      });
      if (!whole.ok) return upstreamFailed(`answered ${whole.status}`, origin);
      cut = cutStationBlock(await whole.text(), NBM_STATION, product);
      base = 0;
    }
  } catch (err) {
    return upstreamFailed(`unreachable: ${String(err)}`, origin);
  }
  if (!cut) return notFoundInFile(found.file, origin);

  deps.memo.offset = base + cut.at;
  const body = JSON.stringify({
    station: NBM_STATION,
    product,
    file: found.file,
    cycle: new Date(found.cycleMs).toISOString(),
    text: cut.block,
  });
  deps.memo.body = body;
  deps.memo.at = now;
  return json(200, body, origin, NBM_CACHE_SECONDS);
}

export { NBM_PATH, NBS_PATH };
