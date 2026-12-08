/**
 * TAF group decoder. Pure: the reference time the day/hour groups are resolved
 * against is passed in.
 *
 * A Terminal Aerodrome Forecast is a run of groups (FMH-1 chapter 12; the
 * reader's guide is AC 00-45H chapter 5). Every period is a change group
 * followed by the elements it states, and the decode is only useful if a
 * reader knows which kind of period each row is:
 *
 *   base / FM   the prevailing forecast from that time on; a FM group states
 *               every element afresh, so nothing carries over from the row
 *               above it
 *   TEMPO       fluctuations lasting under an hour at a time inside the window,
 *               stated elements only; the rest stay as the prevailing row says
 *   BECMG       a gradual change through the window to the stated elements,
 *               which then prevail
 *   PROB30/40   the stated elements have that chance inside the window; NWS
 *               offices write PROB only for the 30 and 40 percent cases
 *
 * The decode records what each group states and leaves the unstated elements
 * null, so the table can print them blank rather than invent a value. The
 * one derived figure, the ceiling, is the first broken, overcast, or
 * vertical-visibility layer in the stated sky, and no figure when that layer's
 * height is not stated (`BKN///`): the same rule as the METAR text
 * (`ceilingFromLayers`, 2026-12-08). Time groups are day-of-month and hour, sometimes minutes, with no
 * month; the month and year come from the issuance time, and a day more than
 * fifteen below the issuance day is read as next month (a TAF issued on the
 * 30th that runs to the 1st; see `resolveTafTime`).
 *
 * Nothing here judges. A flight category per period is the FAA's own
 * classification of a ceiling and visibility and is computed by the card
 * through `flightCategory`, the same function the observation uses.
 */

import { flightCategory, withoutCeiling, type FlightCategory } from './flightCategory';
import type { SkyCover, SkyLayer , TafPassedOver } from './types';
import { M_PER_SM, round } from './units';
import { ceilingFromLayers } from './normalize';

export type TafChange = 'BASE' | 'FM' | 'TEMPO' | 'BECMG' | 'PROB';

export interface TafWind {
  /** Degrees true. null when the group reads VRB (variable) or is calm. */
  directionDeg: number | null;
  variable: boolean;
  speedKt: number;
  gustKt: number | null;
}

export interface TafPeriod {
  change: TafChange;
  /** 30 or 40 on a PROB group; null otherwise. */
  probability: number | null;
  /** Period bounds, ms since epoch. For a TEMPO or PROB group this is the
   *  window the fluctuation applies in; for BECMG it is the transition window;
   *  for the base and FM groups it runs to the next FM group or the end of the
   *  forecast. null when no issuance time was given to resolve the day. */
  fromMs: number | null;
  toMs: number | null;
  /** null = the group did not state it. */
  wind: TafWind | null;
  /** Statute miles. A `P6SM` group ("more than six") is recorded as 6 with
   *  `visibilityPlus` true, since six is the figure the category bands need
   *  (VFR is above five). null = not stated. */
  visibilitySm: number | null;
  visibilityPlus: boolean;
  /** Present-weather groups joined by a space, e.g. "-SHRA BR". An `NSW`
   *  (no significant weather) is kept as "NSW" so the table can show the
   *  weather ending. null = not stated. */
  wxString: string | null;
  /** null = not stated. An empty array never occurs: SKC is a layer. */
  skyLayers: SkyLayer[] | null;
  /** Lowest BKN/OVC/VV base in the stated sky, ft AGL; null when the sky was
   *  not stated or has no ceiling. `skyLayers` says which. */
  ceilingFtAgl: number | null;
  /** Low-level wind shear group, e.g. "WS020/21040KT", kept as text. */
  windShear: string | null;
  /** `QNH3017INS`: the lowest altimeter setting forecast for the period, in
   *  inches of mercury. Military and joint-use TAFs (Offutt's) carry it; NWS
   *  TAFs do not. null = not stated. See `QNH`. */
  qnhInHg: number | null;
  /** The group's own text, for showing beside the decode. */
  raw: string;
}

/** A `TX`/`TN` group: the maximum or minimum temperature forecast, whole °C,
 *  and when it is expected. */
export interface TafTemperature {
  kind: 'max' | 'min';
  tempC: number;
  /** null when no issuance time was given to resolve the day. */
  atMs: number | null;
  raw: string;
}

export interface DecodedTaf {
  station: string;
  /** "AMD" or "COR" when the header carries one. */
  amendment: string | null;
  validFromMs: number | null;
  validToMs: number | null;
  periods: TafPeriod[];
  /** The `TX`/`TN` groups, in the order given; empty when there are none,
   *  as in every NWS TAF. */
  temperatures: TafTemperature[];
  /** Tokens no rule recognised, so a reader can see what the decode dropped
   *  rather than trust a silent gap. Since 2026-10-21 the joint-use
   *  altimeter and temperature groups are decoded (`QNH`, `TEMP_GROUP`);
   *  Offutt's in-period remarks (`WND … AFT …`, `LAST NO AMDS …`) still land
   *  here. */
  undecoded: string[];
}

const WIND = /^(\d{3}|VRB)(\d{2,3})(?:G(\d{2,3}))?(KT|MPS)$/;
const SKY = /^(SKC|CLR|NSC|NCD|FEW|SCT|BKN|OVC|VV)(\d{3}|\/\/\/)?(CB|TCU)?$/;
/** A present-weather group; METARs use the same codes (chances.ts reads them). */
export const WX =
  /^(\+|-|VC)?(MI|PR|BC|DR|BL|SH|TS|FZ)?((?:DZ|RA|SN|SG|IC|PL|GR|GS|UP|BR|FG|FU|VA|DU|SA|HZ|PY|PO|SQ|FC|SS|DS)+)$/;
export const WX_DESCRIPTOR_ONLY = /^(\+|-|VC)?(TS|SH|FZ)$/;
const VIS_SM = /^(M|P)?(\d{1,2})(?:\/(\d{1,2}))?SM$/;
const VIS_M = /^(\d{4})$/;
const WIND_SHEAR = /^WS\d{3}\/\d{3}\d{2,3}KT$/;
/**
 * The groups a joint-use (joint civilian/military) airport's TAF adds to the
 * NWS format, as the FAA's Aviation Weather Handbook describes them
 * (FAA-H-8083-28B, 27.4.2.10.4, read 2026-10-21): "a forecast of the lowest
 * barometric altimeter setting (QNH) during the forecast period in inches of
 * mercury" (`QNH3005INS`), and of "the maximum temperature (in whole degrees
 * Celsius) and expected time of occurrence" (`TX28/0420Z`), and the minimum
 * (`TN22/0410Z`). Offutt's TAF carries all three. An `M` before the figure
 * is read as minus, as in a METAR's temperature group; the handbook's
 * examples are all above zero, so that reading is not from it.
 */
const QNH = /^QNH(\d{4})INS$/;
const TEMP_GROUP = /^(TX|TN)(M?)(\d{2})\/(\d{2})(\d{2})Z$/;
const KT_PER_MPS = 1.943844;

/** Resolve a TAF day/hour[/minute] against the issuance time. TAF groups name
 *  the day of the month only. A day more than fifteen below the issuance day
 *  is the next month (issued the 30th, a group on the 1st): a TAF reaches 30
 *  hours, so no group of it can be that far before the issuance. A day
 *  within fifteen stays in the issuance month, one a little below the
 *  issuance day included (a period that began before the issuance hour),
 *  which a plain "below means next month" rule would put a month ahead.
 *  Hour 24 is midnight ending that day. */
export function resolveTafTime(
  day: number,
  hour: number,
  minute: number,
  refMs: number | null,
): number | null {
  if (refMs == null) return null;
  const ref = new Date(refMs);
  let year = ref.getUTCFullYear();
  let month = ref.getUTCMonth();
  if (day < ref.getUTCDate() - 15) {
    month += 1;
    if (month > 11) {
      month = 0;
      year += 1;
    }
  }
  // Date.UTC carries hour 24 into the next day on its own.
  return Date.UTC(year, month, day, hour, minute);
}

/** Whether a decoded TX/TN group's time is the day and hour its text
 *  gives ("TN12/2510Z": the 25th at 10Z). The live decode comparison asks
 *  this when aviationweather.gov dates a group differently: on 2026-10-24
 *  its decoder put Offutt's `TN12/2510Z` (TAF issued 241000Z) on the 24th
 *  at 10Z, the forecast's start, a day before the text, and the app's
 *  dating was the text's. An hour of 24 is midnight ending that day. */
export function temperatureAsWritten(t: TafTemperature): boolean {
  const m = TEMP_GROUP.exec(t.raw);
  if (!m || t.atMs == null) return false;
  const written = `${m[4]}${m[5]}`;
  const at = new Date(m[5] === '24' ? t.atMs - 3600_000 : t.atMs);
  const dayHour = `${String(at.getUTCDate()).padStart(2, '0')}${String(at.getUTCHours()).padStart(2, '0')}`;
  return m[5] === '24' ? dayHour === `${m[4]}23` : dayHour === written;
}

/** A wind group, `18012G20KT`, `VRB03KT` or `00000KT` (knots or m/s), as
 *  TAFs and METARs both write it. keptForecasts.ts reads KPMV's with it. */
export function windOf(token: string): TafWind | null {
  const m = WIND.exec(token);
  if (!m) return null;
  const toKt = (n: string): number => (m[4] === 'MPS' ? Math.round(Number(n) * KT_PER_MPS) : Number(n));
  const variable = m[1] === 'VRB';
  const speedKt = toKt(m[2]);
  return {
    directionDeg: variable || speedKt === 0 ? null : Number(m[1]),
    variable,
    speedKt,
    gustKt: m[3] != null ? toKt(m[3]) : null,
  };
}

/** A visibility in statute miles: `6SM`, `1/2SM`, `P6SM` (more than),
 *  `M1/4SM` (less than, read as the figure), or a whole number then a
 *  fraction across two tokens (`1 1/2SM`, `next` the second). `tokens` is
 *  how many it took. keptForecasts.ts reads KPMV's with it. */
export function visibilityOf(token: string, next?: string): { sm: number; plus: boolean; tokens: 1 | 2 } | null {
  const vis = VIS_SM.exec(token);
  if (vis) {
    const whole = Number(vis[2]);
    return { sm: vis[3] != null ? whole / Number(vis[3]) : whole, plus: vis[1] === 'P', tokens: 1 };
  }
  const frac = next != null && /^\d$/.test(token) ? /^(\d)\/(\d)SM$/.exec(next) : null;
  return frac ? { sm: Number(token) + Number(frac[1]) / Number(frac[2]), plus: false, tokens: 2 } : null;
}

/** A period's ceiling, by the METAR's rule (`ceilingFromLayers`): a TAF's
 *  sky groups are in the text's order, lowest first. */
function ceilingOf(layers: SkyLayer[]): number | null {
  return ceilingFromLayers(layers, true).ftAgl;
}

function emptyPeriod(change: TafChange): TafPeriod {
  return {
    change,
    probability: null,
    fromMs: null,
    toMs: null,
    wind: null,
    visibilitySm: null,
    visibilityPlus: false,
    wxString: null,
    skyLayers: null,
    ceilingFtAgl: null,
    windShear: null,
    qnhInHg: null,
    raw: '',
  };
}

interface Cursor {
  tokens: string[];
  i: number;
}

/** DDHH/DDHH validity window, as the two resolved instants. */
function windowOf(token: string, refMs: number | null): [number | null, number | null] | null {
  const m = /^(\d{2})(\d{2})\/(\d{2})(\d{2})$/.exec(token);
  if (!m) return null;
  return [
    resolveTafTime(Number(m[1]), Number(m[2]), 0, refMs),
    resolveTafTime(Number(m[3]), Number(m[4]), 0, refMs),
  ];
}

/** Read one period's element groups from the cursor until the next change
 *  group or the end. Unrecognised tokens go to `undecoded`. */
function readElements(c: Cursor, p: TafPeriod, undecoded: string[]): void {
  const wx: string[] = [];
  const sky: SkyLayer[] = [];
  while (c.i < c.tokens.length) {
    const t = c.tokens[c.i];
    if (/^FM\d{6}$/.test(t) || t === 'TEMPO' || t === 'BECMG' || /^PROB\d{2}$/.test(t) || t === 'RMK') {
      break;
    }
    const prev = c.i > 0 ? c.tokens[c.i - 1] : '';
    c.i += 1;
    // USAF TAFs (Offutt's, KOFF) add remarks inside a period with no RMK
    // before them: `WND 06006KT AFT 0218`, the wind after 02/18Z, and
    // `LAST NO AMDS AFT 0303 NEXT 0315`. The wind there is not the period's
    // wind and the day-and-hour is not a visibility in metres, but each
    // matches those groups, and until 2026-10-03 the decoder took them as
    // such: the 0218 above read as 0.14 SM and the wind as 060° where the
    // period's own groups said VRB06KT 9999. aviationweather.gov's decoder
    // reads the main groups (the daily TAF decode comparison failed on
    // Oct 1 and 2 over it). The remark's tokens are left undecoded, which
    // the card lists under the table.
    if ((prev === 'WND' && WIND.test(t)) || ((prev === 'AFT' || prev === 'NEXT') && /^\d{4}$/.test(t))) {
      undecoded.push(t);
      continue;
    }
    const w = windOf(t);
    if (w) {
      p.wind = w;
      continue;
    }
    if (t === 'P6SM') {
      p.visibilitySm = 6;
      p.visibilityPlus = true;
      continue;
    }
    // "1 1/2SM": a whole-mile token followed by the fraction token. The whole
    // number on its own is not a visibility, so it is only consumed when the
    // fraction follows.
    const vis = visibilityOf(t, c.tokens[c.i]);
    if (vis) {
      c.i += vis.tokens - 1;
      p.visibilitySm = round(vis.sm, 2);
      p.visibilityPlus = vis.plus;
      continue;
    }
    // ICAO-format TAFs (military fields issue them) give visibility in metres;
    // 9999 means ten kilometres or more, the same "more than" reading as P6SM.
    const visM = VIS_M.exec(t);
    if (visM) {
      if (t === '9999') {
        p.visibilitySm = 6;
        p.visibilityPlus = true;
      } else {
        p.visibilitySm = round(Number(t) / M_PER_SM, 2);
        p.visibilityPlus = false;
      }
      continue;
    }
    const s = SKY.exec(t);
    if (s) {
      sky.push({
        cover: s[1] as SkyCover,
        baseFtAgl: s[2] != null && s[2] !== '///' ? Number(s[2]) * 100 : null,
      });
      continue;
    }
    if (t === 'NSW' || WX.test(t) || WX_DESCRIPTOR_ONLY.test(t)) {
      wx.push(t);
      continue;
    }
    if (WIND_SHEAR.test(t)) {
      p.windShear = t;
      continue;
    }
    // One QNH per period; a second is listed rather than silently
    // replacing the first.
    const qnh = QNH.exec(t);
    if (qnh && p.qnhInHg == null) {
      p.qnhInHg = Number(qnh[1]) / 100;
      continue;
    }
    undecoded.push(t);
  }
  if (wx.length > 0) p.wxString = wx.join(' ');
  if (sky.length > 0) {
    p.skyLayers = sky;
    p.ceilingFtAgl = ceilingOf(sky);
  }
}

/**
 * Decode a TAF body (the text `parseTaf` returns: from the station id or a
 * "TAF AMD" prefix through the last group, no communications header) into
 * its periods. Returns null when the header is not a TAF header. A `NIL` or
 * `CNL` forecast decodes to no periods.
 */
export function decodeTaf(raw: string, issuedMs: number | null): DecodedTaf | null {
  const all = raw.replace(/=\s*$/, '').trim().split(/\s+/).filter(Boolean);
  // TX/TN groups belong to the whole forecast, not the period they are
  // written in (Offutt's follow the last change group), so they are taken
  // out before the periods are read and no period's text carries them.
  const temperatures: TafTemperature[] = [];
  const tokens = all.filter((t) => {
    const tt = TEMP_GROUP.exec(t);
    if (!tt) return true;
    temperatures.push({
      kind: tt[1] === 'TX' ? 'max' : 'min',
      tempC: (tt[2] === 'M' ? -1 : 1) * Number(tt[3]),
      atMs: resolveTafTime(Number(tt[4]), Number(tt[5]), 0, issuedMs),
      raw: t,
    });
    return false;
  });
  const c: Cursor = { tokens, i: 0 };
  if (tokens[c.i] === 'TAF') c.i += 1;
  let amendment: string | null = null;
  if (tokens[c.i] === 'AMD' || tokens[c.i] === 'COR') {
    amendment = tokens[c.i];
    c.i += 1;
  }
  const station = tokens[c.i];
  if (!station || !/^[A-Z]{4}$/.test(station)) return null;
  c.i += 1;
  // Issuance group DDHHMMZ. Optional in the decode: the products feed gives the
  // issuance time separately, and the group only repeats it.
  if (/^\d{6}Z$/.test(tokens[c.i] ?? '')) c.i += 1;
  if (tokens[c.i] === 'AMD' || tokens[c.i] === 'COR') {
    amendment = tokens[c.i];
    c.i += 1;
  }
  const valid = windowOf(tokens[c.i] ?? '', issuedMs);
  if (!valid) {
    if (tokens[c.i] === 'NIL' || tokens[c.i] === 'CNL') {
      return { station, amendment, validFromMs: null, validToMs: null, periods: [], temperatures: [], undecoded: [] };
    }
    return null;
  }
  c.i += 1;
  const [validFromMs, validToMs] = valid;

  const periods: TafPeriod[] = [];
  const undecoded: string[] = [];

  const base = emptyPeriod('BASE');
  base.fromMs = validFromMs;
  base.toMs = validToMs;
  let start = c.i;
  readElements(c, base, undecoded);
  base.raw = tokens.slice(start, c.i).join(' ');
  periods.push(base);

  while (c.i < tokens.length) {
    const t = tokens[c.i];
    if (t === 'RMK') break;
    start = c.i;
    c.i += 1;
    const fm = /^FM(\d{2})(\d{2})(\d{2})$/.exec(t);
    if (fm) {
      const p = emptyPeriod('FM');
      p.fromMs = resolveTafTime(Number(fm[1]), Number(fm[2]), Number(fm[3]), issuedMs);
      p.toMs = validToMs;
      // The previous prevailing period ends where this one starts.
      const prev = [...periods].reverse().find((q) => q.change === 'BASE' || q.change === 'FM');
      if (prev) prev.toMs = p.fromMs;
      readElements(c, p, undecoded);
      p.raw = tokens.slice(start, c.i).join(' ');
      periods.push(p);
      continue;
    }
    if (t === 'TEMPO' || t === 'BECMG' || /^PROB\d{2}$/.test(t)) {
      const p = emptyPeriod(t.startsWith('PROB') ? 'PROB' : (t as TafChange));
      if (p.change === 'PROB') {
        p.probability = Number(t.slice(4));
        // "PROB30 TEMPO 2720/2723": the TEMPO after a PROB is part of the
        // same group, not a second period.
        if (tokens[c.i] === 'TEMPO') c.i += 1;
      }
      const w = windowOf(tokens[c.i] ?? '', issuedMs);
      if (w) {
        [p.fromMs, p.toMs] = w;
        c.i += 1;
        // A BECMG ends the prevailing period where its window starts, as a
        // FM group does: from then on the conditions are in transition, and
        // after the window the BECMG's elements prevail (see prevailingFor).
        // aviationweather.gov's decoder draws the same boundary (KOFF,
        // 2026-09-24, five BECMG groups). A TEMPO or PROB ends nothing.
        // Only the first BECMG after a prevailing period ends it; a later
        // one follows a BECMG, whose window is already bounded.
        if (p.change === 'BECMG' && p.fromMs != null) {
          const prev = [...periods].reverse().find((q) => q.change !== 'TEMPO' && q.change !== 'PROB');
          if (prev && (prev.change === 'BASE' || prev.change === 'FM')) prev.toMs = p.fromMs;
        }
      }
      readElements(c, p, undecoded);
      p.raw = tokens.slice(start, c.i).join(' ');
      periods.push(p);
      continue;
    }
    undecoded.push(t);
  }
  return { station, amendment, validFromMs, validToMs, periods, temperatures, undecoded };
}

/** Where a TAF stands at `nowMs`: in force, ended, or a TAF that carries no
 *  forecast at all (`CNL`, a cancellation, which keeps its valid group; `NIL`,
 *  none issued). Offutt's TAF is not issued over weekends and holidays: one
 *  read on 2026-10-13 was issued Saturday 10Z, valid to Sunday 16Z, with the
 *  next issue Tuesday 10Z. So a feed can serve a TAF for days after it
 *  stopped saying anything about now, and the chain and the card need this
 *  to say so (docs/open-questions.md, "KOFF's TAF"). A TAF whose end cannot
 *  be read is in force: its text is printed either way. */
export type TafStanding =
  | { state: 'in-force' }
  | { state: 'ended'; atMs: number }
  | { state: 'no-forecast'; word: 'CNL' | 'NIL' };

export function tafStanding(raw: string, issuedMs: number | null, nowMs: number): TafStanding {
  const word = /(?:^|\s)(CNL|NIL)(?=\s|=|$)/.exec(raw)?.[1] as 'CNL' | 'NIL' | undefined;
  if (word) return { state: 'no-forecast', word };
  const end = decodeTaf(raw, issuedMs)?.validToMs ?? null;
  return end != null && end <= nowMs ? { state: 'ended', atMs: end } : { state: 'in-force' };
}

/**
 * The conditions prevailing at a row: the last BASE or FM period before it,
 * with every BECMG between the two laid over it, since a BECMG's stated
 * elements prevail once its window has passed. An NSW on a BECMG clears
 * the weather. Returns the period itself when no BECMG intervenes, so a
 * caller can tell an untouched row from a merged one by identity.
 */
export function prevailingFor(periods: TafPeriod[], index: number): TafPeriod | null {
  const becoming: TafPeriod[] = [];
  let base: TafPeriod | null = null;
  for (let i = index; i >= 0; i -= 1) {
    const p = periods[i];
    if (p.change === 'BASE' || p.change === 'FM') {
      base = p;
      break;
    }
    if (p.change === 'BECMG') becoming.unshift(p);
  }
  if (!base || becoming.length === 0) return base;
  const merged: TafPeriod = { ...base };
  for (const b of becoming) {
    if (b.wind) merged.wind = b.wind;
    if (b.visibilitySm != null) {
      merged.visibilitySm = b.visibilitySm;
      merged.visibilityPlus = b.visibilityPlus;
    }
    if (b.wxString != null) merged.wxString = b.wxString === 'NSW' ? null : b.wxString;
    if (b.skyLayers) {
      merged.skyLayers = b.skyLayers;
      merged.ceilingFtAgl = b.ceilingFtAgl;
    }
  }
  return merged;
}

/**
 * The FAA flight category a period's ceiling and visibility fall in, read
 * the way a TAF is read: a change row takes what it states and keeps the
 * prevailing row's figure for what it does not. A row with no usable sky
 * (neither it nor the prevailing row stated one) is treated the way
 * `observedFlightCategory` treats an observation with no sky group: the
 * visibility can still establish MVFR, IFR, or LIFR, never VFR.
 */
export function periodFlightCategory(periods: TafPeriod[], index: number): FlightCategory | null {
  const p = periods[index];
  const base = p.change === 'BASE' || p.change === 'FM' ? null : prevailingFor(periods, index - 1);
  const skySource = p.skyLayers != null ? p : base?.skyLayers != null ? base : null;
  const vis = p.visibilitySm ?? base?.visibilitySm ?? null;
  // A stated sky whose first ceiling layer has no height says nothing about
  // the ceiling, so it is read as no sky at all: never VFR (until 2026-12-08
  // `P6SM BKN/// OVC040` read VFR, the heightless layer taken for none).
  if (skySource && ceilingFromLayers(skySource.skyLayers!, true).state !== 'height-unknown') {
    return flightCategory(skySource.ceilingFtAgl, vis);
  }
  return withoutCeiling(vis);
}

/** Plain words for the present-weather codes NWS offices write in TAFs
 *  (FMH-1 table 12-2; the same table a METAR uses). An unknown code comes
 *  back unchanged so nothing is hidden. */
const WX_WORDS: Record<string, string> = {
  DZ: 'drizzle',
  RA: 'rain',
  SN: 'snow',
  SG: 'snow grains',
  IC: 'ice crystals',
  PL: 'ice pellets',
  GR: 'hail',
  GS: 'small hail',
  UP: 'unknown precipitation',
  BR: 'mist',
  FG: 'fog',
  FU: 'smoke',
  VA: 'volcanic ash',
  DU: 'dust',
  SA: 'sand',
  HZ: 'haze',
  PY: 'spray',
  PO: 'dust whirls',
  SQ: 'squalls',
  FC: 'funnel cloud',
  SS: 'sandstorm',
  DS: 'duststorm',
};
const WX_DESCRIPTOR: Record<string, string> = {
  MI: 'shallow',
  PR: 'partial',
  BC: 'patches of',
  DR: 'drifting',
  BL: 'blowing',
  FZ: 'freezing',
};

export function describeWx(wxString: string): string {
  if (wxString === 'NSW') return 'no significant weather';
  return wxString
    .split(/\s+/)
    .map((code) => {
      const m = WX.exec(code);
      if (!m) {
        const d = WX_DESCRIPTOR_ONLY.exec(code);
        if (!d) return code;
        const word = d[2] === 'TS' ? 'thunderstorm' : d[2] === 'SH' ? 'showers' : 'freezing';
        return [d[1] === '+' ? 'heavy' : d[1] === '-' ? 'light' : d[1] === 'VC' ? 'nearby' : '', word]
          .filter(Boolean)
          .join(' ');
      }
      const intensity = m[1] === '+' ? 'heavy' : m[1] === '-' ? 'light' : m[1] === 'VC' ? 'nearby' : '';
      const phenomena = (m[3].match(/.{2}/g) ?? []).map((ph) => WX_WORDS[ph] ?? ph).join(' and ');
      // The intensity belongs to the precipitation, not the descriptor:
      // +TSRA is a thunderstorm with heavy rain (FMH-1 12.6.8).
      if (m[2] === 'TS') return `thunderstorm with ${[intensity, phenomena].filter(Boolean).join(' ')}`;
      if (m[2] === 'SH') return `${[intensity, phenomena].filter(Boolean).join(' ')} showers`;
      const descriptor = m[2] ? WX_DESCRIPTOR[m[2]] : '';
      return [intensity, descriptor, phenomena].filter(Boolean).join(' ');
    })
    .join(', ');
}

/** Whether the TAF on screen should go after a refresh found no station
 *  with a TAF in force: when its own station was just found ended or
 *  cancelled (CNL, NIL). Kept, it would read as current with nothing on the
 *  card to say otherwise. When its station only failed to fetch, it stays,
 *  as any stale source does, and the card's ended check still covers it. */
export function tafOnScreenGone(station: string, passedOver: readonly TafPassedOver[]): boolean {
  return passedOver.some((p) => p.station === station && ('endedMs' in p || 'noForecast' in p));
}
