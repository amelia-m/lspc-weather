import type {
  CurrentConditions,
  DailyPoint,
  HourlyPoint,
  OpenMeteoCloudHour,
  SkyCover,
  SkyDecodeCheck,
  SkyLayer,
  TafForecast,
} from './types';
import { hpaToInHg, mToFt, mToSm, round } from './units';
import type { RawWindSample } from './windsAloft';
import { weatherLabel, type RawWeatherValue } from './hourlySky';

/* ------------------------------------------------------------------ *
 *  METAR (AviationWeather.gov /api/data/metar?format=json)            *
 * ------------------------------------------------------------------ */

export interface RawMetar {
  icaoId: string;
  obsTime: number; // epoch seconds
  rawOb: string;
  temp: number | null;
  dewp: number | null;
  wdir: number | string | null; // number, "VRB", or null
  wspd: number | null; // kt
  wgst: number | null; // kt
  visib: number | string | null; // SM, may be "10+"
  altim: number | null; // hPa
  wxString: string | null;
  clouds?: Array<{ cover: string; base: number | null }>; // base ft AGL
  /** aviationweather.gov's own flight category for the report (VFR/MVFR/IFR/LIFR);
   *  absent from other feeds. The parity check compares the app's against it. */
  fltCat?: string | null;
}

export const CEILING_COVERS: readonly SkyCover[] = ['BKN', 'OVC', 'VV'];

/** The covers that mean "no cloud to report". They carry no height in the
 *  METAR text, but api.weather.gov's decode gives CLR a base anyway, 3,810 m,
 *  the 12,500 ft ceilometer limit an ASOS reports "clear below": so a no-cloud
 *  layer is the same layer as any other no-cloud layer, whatever the base and
 *  whichever token (a CLR text against an SKC decode is still agreement). */
export const NO_CLOUD_COVERS: readonly SkyCover[] = ['SKC', 'CLR', 'NSC', 'NCD'];

/** What a report establishes about the ceiling. A null `ceilingFtAgl` is
 *  ambiguous on its own: it is what a clear sky yields, and also what `BKN///`
 *  yields: a broken layer whose height the sensor could not measure, and
 *  what a report with no sky group yields. Only the first is "no ceiling". */
export type CeilingState = 'known' | 'height-unknown' | 'unreported';

/**
 * The ceiling a report's layers establish, and what they establish about it:
 * the one rule every feed, the TAF, and the archive chart's `reportedCeiling`
 * read, so the figure and the state cannot part.
 *
 * From the METAR text (`ordered`), the ceiling is the first BKN, OVC, or VV
 * layer, since a METAR lists its layers from the ground up; if that layer's
 * height was not measured (`BKN///`) the ceiling is unknown, and a heightless
 * layer above a measured ceiling leaves it known. Until 2026-12-08 every feed
 * dropped heightless layers first and took the lowest of the rest, so
 * `BKN/// OVC040` printed a 4,000 ft ceiling under a broken layer of unknown
 * height. From a feed's decode, whose order for a heightless layer is not
 * established (no saved fixture and none of 4,166 archived KPMV reports to
 * 2026-11-29 holds one), any heightless ceiling layer makes it unknown.
 * Returns the height as reported; the 12,000 ft top an automated station
 * sees to is `reportedCeiling`'s.
 */
export function ceilingFromLayers(
  layers: readonly SkyLayer[],
  ordered: boolean,
): { ftAgl: number | null; state: CeilingState } {
  if (layers.length === 0) return { ftAgl: null, state: 'unreported' };
  const ceilings = layers.filter((l) => CEILING_COVERS.includes(l.cover));
  if (ceilings.length === 0) return { ftAgl: null, state: 'known' };
  if (ordered) {
    const first = ceilings[0];
    return first.baseFtAgl == null ? { ftAgl: null, state: 'height-unknown' } : { ftAgl: first.baseFtAgl, state: 'known' };
  }
  if (ceilings.some((l) => l.baseFtAgl == null)) return { ftAgl: null, state: 'height-unknown' };
  return { ftAgl: Math.min(...ceilings.map((l) => l.baseFtAgl!)), state: 'known' };
}

/** The report's layers in its own order and codes, for where the ceiling is
 *  unknown but some layer was measured: "FEW008, BKN height not reported,
 *  OVC040". Every layer is listed, FEW and SCT too, so no one figure reads
 *  as the ceiling. Null where nothing in the report has a height, which the
 *  card's "Height not reported" already says. */
export function reportedLayersText(layers: readonly SkyLayer[]): string | null {
  if (!layers.some((l) => l.baseFtAgl != null)) return null;
  return layers
    .map((l) =>
      l.baseFtAgl != null
        ? `${l.cover}${String(Math.round(l.baseFtAgl / 100)).padStart(3, '0')}`
        : NO_CLOUD_COVERS.includes(l.cover)
          ? l.cover
          : `${l.cover} height not reported`,
    )
    .join(', ');
}

export function ceilingState(c: Pick<CurrentConditions, 'skyLayers' | 'skyFromText'>): CeilingState {
  return ceilingFromLayers(c.skyLayers, c.skyFromText === true).state;
}

const SKY_COVERS: readonly SkyCover[] = ['SKC', 'CLR', 'NSC', 'NCD', 'FEW', 'SCT', 'BKN', 'OVC', 'VV'];

/** A vendor's sky-cover string as a SkyCover, or null when it is none of
 *  them. Trimmed and upper-cased first: IEM is said to store the obscured
 *  cover as "VV " with a trailing space (from memory in the review of
 *  2026-12-09, not seen in a saved record). */
export function skyCoverOf(s: string | undefined | null): SkyCover | null {
  const c = (s ?? '').trim().toUpperCase();
  return SKY_COVERS.includes(c as SkyCover) ? (c as SkyCover) : null;
}

/** A decode's layers, or none when any layer's cover is not one the app
 *  knows. Each unknown string used to become "SKC", the strongest clear-sky
 *  claim there is, so a 200 ft vertical visibility read as a clear sky and
 *  VFR where a record had no text (review of 2026-12-09, lane 4 finding 1).
 *  Dropping only the unknown layer could drop the ceiling; an empty list is
 *  "not reported", which withholds the ceiling and VFR. */
export function decodedSkyLayers(layers: readonly { cover: string | undefined | null; baseFtAgl: number | null }[]): SkyLayer[] {
  const out: SkyLayer[] = [];
  for (const l of layers) {
    const cover = skyCoverOf(l.cover);
    if (cover == null) return [];
    out.push({ cover, baseFtAgl: l.baseFtAgl });
  }
  return out;
}

export function normalizeMetar(m: RawMetar): CurrentConditions {
  // The text first, the decode when the text has no sky group: the same
  // order normalizeNwsObservation uses. aviationweather.gov's decode leaves
  // `clouds` empty for a clear sky, which the app reads as "not reported",
  // so on that path a CLR report withheld its flight category while the
  // decoder it was being checked against said VFR (sky-parity run of
  // 2026-09-24), and the comparison skipped the very reports it had.
  const decodedSky = decodedSkyLayers((m.clouds ?? []).map((c) => ({ cover: c.cover, baseFtAgl: c.base ?? null })));
  const rawSky = m.rawOb ? parseSkyGroups(m.rawOb) : [];
  const skyLayers = rawSky.length > 0 ? rawSky : decodedSky;
  const ceiling = ceilingFromLayers(skyLayers, rawSky.length > 0).ftAgl;

  return {
    station: m.icaoId,
    observedAt: m.obsTime * 1000,
    raw: m.rawOb,
    wind: {
      directionDeg: typeof m.wdir === 'number' ? m.wdir : null,
      // null = wind speed not reported; a genuine calm comes through as 0.
      speedKt: m.wspd ?? null,
      gustKt: m.wgst ?? null,
    },
    visibilitySm: parseVisibility(m.visib),
    skyLayers,
    skyFromText: rawSky.length > 0,
    ceilingFtAgl: ceiling,
    tempC: m.temp ?? null,
    dewpointC: m.dewp ?? null,
    altimeterInHg: m.altim != null ? round2(hpaToInHg(m.altim)) : null,
    wxString: m.wxString ?? null,
  };
}

function parseVisibility(v: number | string | null): number | null {
  if (v == null) return null;
  if (typeof v === 'number') return v;
  const n = parseFloat(v.replace('+', ''));
  return Number.isFinite(n) ? n : null;
}

/* ------------------------------------------------------------------ *
 *  NWS latest observation (/stations/{id}/observations/latest)        *
 *  Used instead of AviationWeather.gov for the current METAR because  *
 *  api.weather.gov is CORS-enabled (Access-Control-Allow-Origin: *)   *
 *  while aviationweather.gov is not, so the browser blocks that fetch.*
 * ------------------------------------------------------------------ */

interface NwsQuantity {
  value: number | null;
  unitCode?: string;
}

export interface RawNwsObservation {
  properties: {
    station?: string; // URL ending in the station id
    timestamp: string;
    rawMessage?: string; // the METAR text
    temperature?: NwsQuantity; // degC
    dewpoint?: NwsQuantity; // degC
    windDirection?: NwsQuantity; // degrees
    windSpeed?: NwsQuantity; // km/h or m/s (per unitCode)
    windGust?: NwsQuantity;
    barometricPressure?: NwsQuantity; // Pa (station pressure)
    visibility?: NwsQuantity; // m
    presentWeather?: Array<{ rawString?: string }>;
    cloudLayers?: Array<{ base: NwsQuantity; amount: string }>;
  };
}

/** One sky-condition group in the body of a METAR: cover, height in hundreds
 *  of feet (or `///` when the sensor could not measure it), optional CB/TCU. */
const SKY_GROUP = /^(SKC|CLR|NSC|NCD|FEW|SCT|BKN|OVC|VV)(\d{3}|\/\/\/)?(CB|TCU)?$/;

/**
 * Sky layers from the body of a METAR, the text before RMK, because remarks
 * carry tokens that look like sky groups and are not ("SCT V BKN" is a
 * variable-sky remark with no heights). Heights are hundreds of feet AGL, so
 * OVC027 is an overcast at 2,700 ft; `///` means the sensor reported the cover
 * without a height.
 */
export function parseSkyGroups(raw: string): SkyLayer[] {
  const body = raw.split(' RMK ')[0];
  const layers: SkyLayer[] = [];
  for (const token of body.split(/\s+/)) {
    const m = SKY_GROUP.exec(token);
    if (!m) continue;
    const height = m[2];
    layers.push({
      cover: m[1] as SkyCover,
      baseFtAgl: height != null && height !== '///' ? Number(height) * 100 : null,
    });
  }
  return layers;
}

/** Bases from the text are hundreds of feet; the decode's are metres rounded
 *  to feet (OVC027 → 2,700 ft against 820 m → 2,690 ft), so "the same layer"
 *  allows that much slack and no more. */
const SKY_BASE_SLACK_FT = 60;

/** Grade the API's decode against the text, see SkyDecodeCheck. Exported so
 *  the grading is tested on its own, apart from which decode won. */
export function compareSkyDecodes(fromText: SkyLayer[], fromDecode: SkyLayer[]): SkyDecodeCheck {
  if (fromText.length === 0 && fromDecode.length === 0) return 'not-reported';
  if (fromText.length === 0) return 'text-empty';
  if (fromDecode.length === 0) return 'decode-empty';
  const same =
    fromText.length === fromDecode.length &&
    fromText.every((l, i) => {
      const d = fromDecode[i];
      if (NO_CLOUD_COVERS.includes(l.cover)) return NO_CLOUD_COVERS.includes(d.cover);
      if (l.cover !== d.cover) return false;
      if (l.baseFtAgl == null || d.baseFtAgl == null) return l.baseFtAgl === d.baseFtAgl;
      return Math.abs(l.baseFtAgl - d.baseFtAgl) <= SKY_BASE_SLACK_FT;
    });
  return same ? 'agrees' : 'decode-differs';
}

export function normalizeNwsObservation(
  obs: RawNwsObservation,
  fallbackStationId: string,
): CurrentConditions {
  const p = obs.properties;
  const raw = p.rawMessage ?? '';

  // The sky comes from the METAR text first and from the API's decoded
  // `cloudLayers` only when the text has no sky group, the same order this
  // function already uses for the altimeter. The decode is not reliable: on
  // 2026-09-23 api.weather.gov served seven consecutive KPMV observations with
  // `cloudLayers: []` and an empty `textDescription` while `rawMessage` read
  // OVC027–OVC035, and the dashboard showed "Clear", "No ceiling" and VFR under
  // a 2,700 ft overcast. The raw METAR is the observation; the decode is a
  // convenience. An empty result here means the sky was not reported at all
  // (four of the same forty observations had no rawMessage either), see the
  // `skyLayers` doc in types.ts for what the cards make of that.
  const rawSky = parseSkyGroups(raw);
  const decodedSky = decodedSkyLayers(
    (p.cloudLayers ?? []).map((l) => ({
      cover: l.amount,
      baseFtAgl: l.base?.value != null ? Math.round(mToFt(l.base.value)) : null,
    })),
  );
  const skyLayers: SkyLayer[] = rawSky.length > 0 ? rawSky : decodedSky;
  const skyDecode = compareSkyDecodes(rawSky, decodedSky);
  const ceiling = ceilingFromLayers(skyLayers, rawSky.length > 0).ftAgl;

  // The temperatures come from the METAR text, as the sky and the altimeter
  // do, and the pair from the decode only when the text has none. Of 500
  // records at five nearby stations read on 2026-10-09, one (KOFF,
  // 2026-10-08 01:55Z) had a null decoded temperature, quality flag "Z",
  // while its text read T01540118; where both were present they never
  // differed. Without the temperature the density-altitude card shows
  // nothing. A value NWS's quality control had rejected would come through
  // from the text too, as it already does on the IEM path, which serves
  // first and reads the same text; what the flags mean (MADIS's notes)
  // could not be read from here.
  const temps = tempsFromRaw(raw) ?? { tempC: p.temperature?.value ?? null, dewpointC: p.dewpoint?.value ?? null };

  // The wind and the visibility from the text too, the decode only where the
  // text has none in knots or statute miles (windFromRaw, visibilityFromRaw).
  const textWind = windFromRaw(raw);
  const textVisibilitySm = visibilityFromRaw(raw);

  const wxString =
    (p.presentWeather ?? [])
      .map((w) => w.rawString)
      .filter((s): s is string => !!s)
      .join(' ') || null;

  return {
    station: stationIdFromUrl(p.station) ?? fallbackStationId,
    observedAt: Date.parse(p.timestamp),
    raw,
    wind: textWind ?? {
      // Calm has no direction (SurfaceWind): NWS's decode gives calm 0°,
      // which no card shows, and the IEM path already nulls it.
      directionDeg:
        p.windSpeed?.value != null && round(convertObsSpeed(p.windSpeed)) === 0 ? null : (p.windDirection?.value ?? null),
      // null = wind speed not reported (NWS sends value:null when the sensor
      // reading fails QC); a genuine calm comes through as 0.
      speedKt: p.windSpeed?.value != null ? round(convertObsSpeed(p.windSpeed)) : null,
      gustKt: p.windGust?.value != null ? round(convertObsSpeed(p.windGust)) : null,
    },
    // To the sixteenth of a mile the METAR's fractions are in (1/4 SM is
    // 402 m; NWS encodes 10 SM as 16090 m, a sixteenth short), as IEM's
    // decode keeps them; rounded to a tenth, 1/4 SM read 0.3.
    visibilitySm: textVisibilitySm ?? (p.visibility?.value != null ? Math.round(mToSm(p.visibility.value) * 16) / 16 : null),
    skyLayers,
    skyFromText: rawSky.length > 0,
    ceilingFtAgl: ceiling,
    skyDecode,
    tempC: temps.tempC,
    dewpointC: temps.dewpointC,
    // Prefer the altimeter setting parsed from the raw METAR; fall back to
    // the API's barometricPressure (Pa → inHg) only if the raw text lacks an
    // A/Q group. Despite its name it carries the altimeter setting, not the
    // station pressure: KPMV's A2993 came back as 101360 Pa, 29.93 inHg,
    // read 2026-10-09, where the station pressure at 1,204 ft is near 28.6.
    altimeterInHg:
      altimeterFromRaw(raw) ??
      (p.barometricPressure?.value != null ? round2(p.barometricPressure.value / 3386.389) : null),
    wxString,
  };
}

function stationIdFromUrl(url?: string): string | null {
  if (!url) return null;
  const parts = url.split('/').filter(Boolean);
  return parts.length ? parts[parts.length - 1] : null;
}

/** NWS observation speeds: km/h by default, sometimes m/s. Returns knots. */
function convertObsSpeed(q: NwsQuantity): number {
  const v = q.value ?? 0;
  if (q.unitCode && /m_s|m\/s/i.test(q.unitCode)) return v * 1.943844;
  return v / 1.852; // km/h
}

/** Parse the altimeter setting from a raw METAR: A2996 → 29.96 inHg, or
 *  Q1015 (QNH hPa) → inHg. Returns null if absent. */
export function altimeterFromRaw(raw: string): number | null {
  const a = /\bA(\d{2})(\d{2})\b/.exec(raw);
  if (a) return Number(`${a[1]}.${a[2]}`);
  const q = /\bQ(\d{3,4})\b/.exec(raw);
  if (q) return round2(hpaToInHg(Number(q[1])));
  return null;
}

/** The report's body, without its remarks: a remark such as a peak wind
 *  (`PK WND 21030/1855`) or a tower visibility never reads as the report's. */
const metarBody = (raw: string): string => raw.split(/\sRMK\s/)[0];

/**
 * The wind group from the METAR text (`21018G27KT`, `VRB04KT`, `00000KT`),
 * in knots: direction null for a calm or variable wind, gust null where the
 * group has none. Null where the body has no wind group in knots (`/////KT`,
 * a missing group, another unit), so the caller falls back to its decode.
 * The NWS path read the wind only from api.weather.gov's decode, which
 * missed it at KP08 on 2026-12-01 while the text had it; a missed wind
 * there shows "not reported" and raises no wind flag (the review of
 * 2026-12-08, item 2; the maintainer's "y", 2026-12-09). Held to IEM's
 * decode of 34,305 KPMV and KP08 reports (docs/metar-text-wind.md).
 */
export function windFromRaw(raw: string): { directionDeg: number | null; speedKt: number; gustKt: number | null } | null {
  const m = metarBody(raw).match(/(?:^|\s)(\d{3}|VRB)(\d{2,3})(?:G(\d{2,3}))?KT(?=\s|$)/);
  if (!m) return null;
  const speedKt = Number(m[2]);
  return {
    directionDeg: m[1] === 'VRB' || speedKt === 0 ? null : Number(m[1]),
    speedKt,
    gustKt: m[3] !== undefined ? Number(m[3]) : null,
  };
}

/**
 * The prevailing visibility from the METAR text, in statute miles: `10SM`,
 * `1/2SM`, `1 1/2SM`. Null where the body has none in statute miles, and for
 * an `M` (less than) figure such as `M1/4SM`, whose bare number would read
 * as more than the report says: the caller falls back to its decode.
 */
export function visibilityFromRaw(raw: string): number | null {
  const m = metarBody(raw).match(/(?:^|\s)(?:(\d{1,2}) )?(\d{1,2})(?:\/(\d{1,2}))?SM(?=\s|$)/);
  if (!m) return null;
  const whole = m[1] !== undefined ? Number(m[1]) : 0;
  const part = m[3] !== undefined ? Number(m[2]) / Number(m[3]) : Number(m[2]);
  // `1 1/2SM` is one and a half; a bare `1 5SM` is not a visibility.
  if (m[1] !== undefined && m[3] === undefined) return null;
  const sm = whole + part;
  return Number.isFinite(sm) ? sm : null;
}

/**
 * Temperature and dew point from the METAR text, as a pair: the remarks' T
 * group (T02500173: 25.0 °C over 17.3 °C, a 1 for minus) when present, else
 * the body group (25/17, M for minus). Both observation feeds read it before
 * their own decode and take the pair from one source, so the two feeds agree
 * on one report and a dew point never comes from a different source than
 * its temperature. IEM's own dew point is whole °F, which converts back a
 * tenth or more off; NWS's decode can be missing while the text has the
 * figure (normalizeNwsObservation).
 */
export function tempsFromRaw(raw: string): { tempC: number | null; dewpointC: number | null } | null {
  const t = /\bT([01])(\d{3})(?:([01])(\d{3}))?\b/.exec(raw.split(' RMK ')[1] ?? '');
  if (t) {
    const val = (sign: string, digits: string): number => (sign === '1' ? -1 : 1) * (Number(digits) / 10);
    return { tempC: val(t[1], t[2]), dewpointC: t[3] != null ? val(t[3], t[4]) : null };
  }
  const body = /\s(M?\d{2})\/(M?\d{2})?\s/.exec(` ${raw.split(' RMK ')[0]} `);
  if (body) {
    const val = (s: string): number => (s.startsWith('M') ? -Number(s.slice(1)) : Number(s));
    return { tempC: val(body[1]), dewpointC: body[2] ? val(body[2]) : null };
  }
  return null;
}

/* ------------------------------------------------------------------ *
 *  NWS text product: TAF (/products/{id})                            *
 * ------------------------------------------------------------------ */

export interface RawNwsProduct {
  productText?: string;
  issuanceTime?: string;
}

/** Extract a station's TAF from an NWS text product. The productText carries a
 *  communications header then the TAF body. Anchor on the body's
 *  "STATION ddhhmmZ" (with any leading "TAF AMD/COR") rather than the first
 *  occurrence of the station id, which can also appear in the WMO header line
 *  (military TAFs are transmitted under the field's own ICAO). */
export function parseTaf(
  productText: string,
  station: string,
  issuanceTime?: string,
): TafForecast | null {
  if (!productText) return null;
  // Optional same-line "TAF AMD/COR" prefix (military style); NWS products put
  // "TAF" on its own line, which stays out of the slice.
  const body = new RegExp(`(?:TAF(?:[ \\t]+(?:AMD|COR))?[ \\t]+)?${station}\\s+\\d{6}Z`).exec(
    productText,
  );
  const idx = body ? body.index : productText.indexOf(station);
  if (idx < 0) return null;

  const raw = productText
    .slice(idx)
    .replace(/\$\$[\s\S]*$/, '') // strip trailing product separator
    .replace(/=\s*$/, '')
    .trimEnd();

  const valid = /\b(\d{4}\/\d{4})\b/.exec(raw);
  const issuedMs =
    issuanceTime && !Number.isNaN(Date.parse(issuanceTime)) ? Date.parse(issuanceTime) : null;

  return { station, raw, issuedMs, validRaw: valid ? valid[1] : null };
}

/* ------------------------------------------------------------------ *
 *  Day-hour-minute codes (METAR time groups)                           *
 * ------------------------------------------------------------------ */

/** Resolve a bare UTC "DDHHMM" stamp to an epoch using the month/year of
 *  `referenceMs`, testing the previous, same and next month, and keeping the
 *  candidate closest to the reference. Day codes that do not exist in a
 *  candidate month are rejected rather than letting Date.UTC roll them over
 *  into the following month. A METAR's time group is the same code, read
 *  the same way by `metarObservedMs` (usairnet.ts): a report is near its
 *  reference on either side of a month's turn, where a TAF's groups
 *  (`resolveTafTime`, taf.ts) run forward from the issuance only. */
export function ddhhmmToEpoch(code: string, referenceMs: number): number | null {
  const dd = Number(code.slice(0, 2));
  const hh = Number(code.slice(2, 4));
  const mm = Number(code.slice(4, 6));
  if (dd < 1 || dd > 31 || hh > 23 || mm > 59) return null;
  if (!Number.isFinite(referenceMs)) return null;

  const ref = new Date(referenceMs);
  let best: number | null = null;
  for (const monthDelta of [-1, 0, 1]) {
    const t = Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth() + monthDelta, dd, hh, mm);
    if (new Date(t).getUTCDate() !== dd) continue; // e.g. "31" in a 30-day month
    if (best == null || Math.abs(t - referenceMs) < Math.abs(best - referenceMs)) best = t;
  }
  return best;
}

/* ------------------------------------------------------------------ *
 *  NWS gridpoint forecast (/gridpoints/{office}/{x},{y})              *
 * ------------------------------------------------------------------ */

interface GridValue {
  validTime: string; // e.g. "2026-06-27T12:00:00+00:00/PT3H"
  value: number | null;
}
interface GridProp {
  uom?: string;
  values: GridValue[];
}
export interface RawGridpoint {
  properties: {
    /** When the forecast was made (ISO 8601); newerGridpoint compares it. */
    updateTime?: string;
    skyCover?: GridProp;
    ceilingHeight?: GridProp;
    visibility?: GridProp;
    windSpeed?: GridProp;
    windGust?: GridProp;
    windDirection?: GridProp;
    probabilityOfPrecipitation?: GridProp;
    probabilityOfThunder?: GridProp;
    quantitativePrecipitation?: GridProp;
    temperature?: GridProp;
    /** NWS's weather words per period (hourlySky.weatherLabel). */
    weather?: { values: { validTime: string; value: RawWeatherValue[] | null }[] };
    [k: string]: unknown;
  };
}

/** The gridpoint properties normalizeGridpoint reads: what the forecast
 *  keeper (scripts/forecastKeep.ts) stores, so a kept snapshot rebuilds the
 *  card's hours exactly (tests/forecastKeep.test.ts). */
export const GRIDPOINT_FIELDS = [
  'skyCover',
  'ceilingHeight',
  'visibility',
  'windSpeed',
  'windGust',
  'windDirection',
  'probabilityOfPrecipitation',
  'probabilityOfThunder',
  'quantitativePrecipitation',
  'temperature',
  'weather',
] as const;

/** Expand NWS gridpoint properties into a contiguous hourly series. Generation
 *  stops at the last hour any property carries data, so callers get the real
 *  horizon without a tail of all-null hours. The series starts at the
 *  gridpoint's first validTime, which is hours in the past (6.6 h on
 *  2026-10-09, when the DZ's ran 177 h in all), so the default bound sits
 *  above a week: a 168 h cap counted from there cut the chart's 7-day view
 *  short by hours NWS did serve. */
export function normalizeGridpoint(gp: RawGridpoint, maxHours = 192): HourlyPoint[] {
  const p = gp.properties;
  const sky = expand(p.skyCover);
  // The hours the ceiling and visibility forecasts cover, their null ("no
  // ceiling") values included: past them a missing figure is not forecast,
  // and a missing ceiling is not a clear sky (HourlyPoint.ceilingForecast).
  const ceilCovered = new Set<number>();
  const visCovered = new Set<number>();
  const ceil = expand(p.ceilingHeight, (v, uom) => convertLength(v, uom), ceilCovered); // → ft
  const vis = expand(p.visibility, (v, uom) => (isMeters(uom) ? mToSm(v) : v), visCovered); // → SM
  const spd = expand(p.windSpeed, (v, uom) => convertSpeed(v, uom)); // → kt
  const gst = expand(p.windGust, (v, uom) => convertSpeed(v, uom));
  const dir = expand(p.windDirection);
  const pop = expand(p.probabilityOfPrecipitation);
  const tstm = expand(p.probabilityOfThunder);
  // QPF: gridpoint reports mm (or kg m⁻², numerically equal) → inches.
  const qpf = expand(p.quantitativePrecipitation, (v, uom) =>
    uom && /inch|\bin\b/i.test(uom) ? v : v / 25.4,
  );
  const temp = expand(p.temperature); // °C
  // NWS's weather words by hour; not among the maps that set the series'
  // reach, since a week of "no weather" is a value on every hour.
  const wx = new Map<number, string | null>();
  for (const { validTime, value } of p.weather?.values ?? []) {
    const parsed = parseValidTime(validTime);
    if (!parsed) continue;
    const label = weatherLabel(value);
    for (let h = 0; h < parsed.hours; h++) wx.set(hourFloor(parsed.start + h * 3600_000), label);
  }

  const all = [sky, ceil, vis, spd, gst, dir, pop, tstm, qpf, temp];
  const start = earliestHour(all);
  const end = latestHour(all);
  if (start == null || end == null) return [];
  const available = Math.floor((end - start) / 3600_000) + 1;
  const count = Math.min(maxHours, Math.max(0, available));

  const out: HourlyPoint[] = [];
  for (let i = 0; i < count; i++) {
    const t = start + i * 3600_000;
    out.push({
      time: t,
      skyCoverPct: sky.get(t) ?? null,
      ceilingFtAgl: ceil.get(t) ?? null,
      ceilingForecast: ceilCovered.has(t),
      visibilitySm: vis.get(t) ?? null,
      visibilityForecast: visCovered.has(t),
      windSpeedKt: spd.get(t) ?? null,
      windGustKt: gst.get(t) ?? null,
      windDirectionDeg: dir.get(t) ?? null,
      precipProbPct: pop.get(t) ?? null,
      thunderProbPct: tstm.get(t) ?? null,
      precipAmountIn: qpf.get(t) ?? null,
      tempC: temp.get(t) ?? null,
      weather: p.weather ? (wx.get(t) ?? null) : undefined,
    });
  }
  return out;
}

type Converter = (value: number, uom?: string) => number;

/** A gridpoint property's values by hour. `covered`, when given, collects
 *  every hour the validTimes cover, null values included: a null inside the
 *  forecast is a value ("no ceiling"), past it there is none. */
function expand(prop: GridProp | undefined, convert?: Converter, covered?: Set<number>): Map<number, number> {
  const map = new Map<number, number>();
  if (!prop) return map;
  for (const { validTime, value } of prop.values) {
    const parsed = parseValidTime(validTime);
    if (!parsed) continue;
    const v = value == null ? null : convert ? convert(value, prop.uom) : value;
    for (let h = 0; h < parsed.hours; h++) {
      const t = hourFloor(parsed.start + h * 3600_000);
      covered?.add(t);
      if (v != null) map.set(t, v);
    }
  }
  return map;
}

/** Parse "<ISO start>/<ISO8601 duration>" into a start epoch and hour count. */
export function parseValidTime(s: string): { start: number; hours: number } | null {
  const slash = s.indexOf('/');
  if (slash < 0) return null;
  const start = Date.parse(s.slice(0, slash));
  if (Number.isNaN(start)) return null;
  return { start, hours: Math.max(1, durationToHours(s.slice(slash + 1))) };
}

/** ISO8601 duration → whole hours (days + hours; minutes rounded up). */
export function durationToHours(d: string): number {
  const m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/.exec(d);
  if (!m) return 1;
  const days = Number(m[1] ?? 0);
  const hours = Number(m[2] ?? 0);
  const mins = Number(m[3] ?? 0);
  return days * 24 + hours + (mins > 0 ? 1 : 0);
}

const hourFloor = (t: number): number => Math.floor(t / 3600_000) * 3600_000;

function earliestHour(maps: Map<number, number>[]): number | null {
  let min: number | null = null;
  for (const m of maps) {
    for (const k of m.keys()) if (min == null || k < min) min = k;
  }
  return min;
}

function latestHour(maps: Map<number, number>[]): number | null {
  let max: number | null = null;
  for (const m of maps) {
    for (const k of m.keys()) if (max == null || k > max) max = k;
  }
  return max;
}

const isMeters = (uom?: string): boolean => !!uom && /(?:^|:)m$|metre|meter/i.test(uom);

function convertLength(v: number, uom?: string): number {
  return isMeters(uom) ? mToFt(v) : v;
}

/** NWS wind defaults to km/h; handle m/s too. Returns knots. */
function convertSpeed(v: number, uom?: string): number {
  if (uom && /m_s|m\/s/i.test(uom)) return v * 1.943844;
  if (uom && /km|kmh|km_h/i.test(uom)) return v / 1.852;
  return v / 1.852; // default assumption: km/h
}

const round2 = (n: number): number => Math.round(n * 100) / 100;

/* ------------------------------------------------------------------ *
 *  Open-Meteo winds aloft (pressure levels + 10 m)                    *
 * ------------------------------------------------------------------ */

export interface RawOpenMeteo {
  hourly: {
    time: string[]; // ISO local times
    [variable: string]: string[] | number[];
  };
  // wind_speed_unit requested as "kn"
}

/**
 * Mark Schulze's pressure levels below 18,000 ft, lowest first: the "As
 * Schulze" table's levels (schulzeSamplesAtIndex). The request and the
 * default table use OPEN_METEO_ALL_PRESSURE_LEVELS, these plus
 * OPEN_METEO_EXTRA_PRESSURE_LEVELS, built from this list so the two cannot
 * drift.
 *
 * It was six levels, 1000, 925, 850, 700, 600, 500 hPa, until 2026-09-23,
 * when a same-hour comparison against Mark Schulze's Winds Aloft (the same
 * Open-Meteo data) put the two tables 38° apart at 6,000 ft and 25° at
 * 3,000 ft while agreeing within 3° at the surface and from 9,000 ft up. The
 * cause was the gaps: 850 hPa sits near 4,000 ft AGL here and 700 hPa near
 * 9,300, and a wind that backed 56° between them was drawn as a straight
 * line. These are the levels that tool samples below 18,000 ft, read from
 * its API's `altFtRaw` that day (it samples 20 in all, the rest higher). From
 * 2026-09-23 to 2026-10-08 they were this app's levels too; since then the
 * default table adds the levels between them, and these build the As Schulze
 * table. Among them the widest gap in the 13,000 ft column is about 2,100 ft
 * (650 to 600 hPa). Each was confirmed served with values by api.open-meteo.com on
 * 2026-09-23. docs/markschulze-altitude-reference.md carries the numbers.
 */
export const OPEN_METEO_PRESSURE_LEVELS = [
  1000, 975, 950, 925, 900, 850, 800, 750, 700, 650, 600, 550, 500,
] as const;

/**
 * The pressure levels between those, every 25 hPa from 875 to 575, which
 * Mark Schulze's tool does not sample. With his they make one every 25 hPa
 * from 1000 to 550 hPa (about 15,600 ft AGL here), above the table's top row
 * at 13,000 ft; nothing is added between 550 and 500, which no row reaches.
 * Read 2026-10-08 at the DZ, each was
 * served with values that are not the average of its neighbours (875 hPa
 * 5.7 kt where the neighbours average 6.6; 800 hPa, which the tool does
 * sample, 11.9 against 13.2), so they are model levels, not filler. Over the
 * next 48 hours adding them moved the table a median of under 0.5 kt and at
 * most 2.6 kt and 11° (at 3,000 ft); below 2,000 ft nothing changed, every
 * level there already being sampled. They are in the default table; the
 * "as Schulze's tool" table leaves them out, so that the comparison can show
 * both that this app reproduces his table and what the extra levels change.
 */
export const OPEN_METEO_EXTRA_PRESSURE_LEVELS = [875, 825, 775, 725, 675, 625, 575] as const;

/** Every pressure level requested, highest pressure (lowest height) first. */
export const OPEN_METEO_ALL_PRESSURE_LEVELS: readonly number[] = [
  ...OPEN_METEO_PRESSURE_LEVELS,
  ...OPEN_METEO_EXTRA_PRESSURE_LEVELS,
].sort((a, b) => b - a);

/**
 * The fixed heights above the model's ground, in metres, sampled between the
 * 10 m wind and the lowest pressure levels: the canopy layer.
 *
 * Where the lowest pressure levels sit depends on the day's pressure: at NE69
 * over the 92 days to 2026-10-08, 975 hPa ran from below ground to about
 * 290 ft up and 950 hPa from about 400 to 1,000 ft (1,200 ft in winter highs).
 * Without these heights the table drew a straight line from the 10 m wind to
 * the first level above ground through the canopy descent and pattern. Read
 * 2026-10-08 over the next 48 hours, Open-Meteo's own 80, 120, and 180 m
 * winds differed from that line by a median of 1 to 3 kt and up to 9 kt.
 * They are the same forecast (Open-Meteo's `best_match`), not a measurement.
 * Which model levels Open-Meteo builds the 120 and 180 m values from has not
 * been confirmed; 80 m is a native HRRR and GFS output.
 *
 * They are placed at Open-Meteo's `elevation` + h, the datum the 10 m sample
 * already uses. That field is the elevation Open-Meteo downscales to, which
 * need not equal the model grid's terrain height, while pressure levels are
 * placed by their own geopotential height; where a pressure level falls among
 * these heights, a difference between the two would shift them against each
 * other by that much. Not measured here.
 *
 * Mark Schulze's tool samples pressure levels only. These decide this table's
 * 500 ft row, which his does not have, and move its Surface row by a fraction
 * of a knot; on hours when 950 hPa is above 1,000 ft they decide the 1,000 ft
 * row too, which the comparison does cover
 * (docs/markschulze-altitude-reference.md).
 */
export const OPEN_METEO_HEIGHT_LEVELS_M = [80, 120, 180] as const;

/** The hourly variables the winds-aloft request asks for: the 10 m wind and
 *  2 m temperature, the cloud cover (OPEN_METEO_CLOUD_VARIABLES), the
 *  canopy-layer heights, then wind, height, and temperature at every
 *  pressure level. Built here, beside the list the
 *  normaliser reads, so the request and the reader cannot name different
 *  levels. Pure: a list of strings. */
export function openMeteoHourlyVariables(): string[] {
  const vars = ['wind_speed_10m', 'wind_direction_10m', 'temperature_2m', ...OPEN_METEO_CLOUD_VARIABLES];
  for (const h of OPEN_METEO_HEIGHT_LEVELS_M) {
    vars.push(`wind_speed_${h}m`, `wind_direction_${h}m`, `temperature_${h}m`);
  }
  for (const p of OPEN_METEO_ALL_PRESSURE_LEVELS) {
    vars.push(
      `wind_speed_${p}hPa`,
      `wind_direction_${p}hPa`,
      `geopotential_height_${p}hPa`,
      `temperature_${p}hPa`,
    );
  }
  return vars;
}

/**
 * Open-Meteo's cloud cover, asked for with the winds (one request, the same
 * hours): the total, and the low, mid, and high bands, each a percentage of
 * the sky. A model's cloud fraction, not a base: nothing here says where a
 * layer starts, so the Ceiling & sky card shows it beside the NWS sky cover
 * and never as a ceiling. Open-Meteo's documentation (open-meteo.com/en/docs,
 * read 2026-10-08) gives the total as "an area fraction" and the bands as
 * "Low level clouds and fog up to 3 km altitude", "Mid level clouds from 3 to
 * 8 km" and "High level clouds from 8 km", each an instant value.
 */
export const OPEN_METEO_CLOUD_VARIABLES = ['cloud_cover', 'cloud_cover_low', 'cloud_cover_mid', 'cloud_cover_high'] as const;

/** Every hour of the winds response's cloud cover, in time order. Times are
 *  the response's own (epoch ms after `coerceOpenMeteoTimes`). Pure. */
export function normalizeOpenMeteoClouds(data: RawOpenMeteo): OpenMeteoCloudHour[] {
  const at = (key: string, i: number): number | null => {
    const v = (data.hourly[key] as (number | null)[] | undefined)?.[i];
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
  };
  // The keys the request asked for, in OPEN_METEO_CLOUD_VARIABLES' order, so
  // the reader cannot name a variable the request did not.
  const [total, low, mid, high] = OPEN_METEO_CLOUD_VARIABLES;
  return data.hourly.time
    .map((t, i) => ({
      time: Date.parse(t),
      totalPct: at(total, i),
      lowPct: at(low, i),
      midPct: at(mid, i),
      highPct: at(high, i),
    }))
    .filter((h) => Number.isFinite(h.time));
}

export const OPEN_METEO_FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

/** The winds-aloft request, as one string, so the app's fetch and the live
 *  comparison script (scripts/schulzeCompare.live.ts) ask Open-Meteo the same
 *  question. Two days of hourly steps, knots, Unix times in UTC.
 *
 *  `model` is for the comparison alone: the app names none and takes
 *  Open-Meteo's default, which here has been the HRRR with the GFS. Naming
 *  one (`OPEN_METEO_RRFS_MODEL`) asks the same question of that model, so
 *  the two tables can be set side by side before Open-Meteo retires the
 *  HRRR (its GFS & RRFS page, read 2026-11-24: "will be discontinued in the
 *  future with the release of RRFSv2"). */
export function openMeteoWindsUrl(lat: number, lon: number, model?: string): string {
  return (
    `${OPEN_METEO_FORECAST_URL}?latitude=${lat}&longitude=${lon}` +
    `&hourly=${openMeteoHourlyVariables().join(',')}` +
    `&wind_speed_unit=kn&forecast_days=2&timeformat=unixtime&timezone=UTC` +
    (model ? `&models=${model}` : '')
  );
}

/** NOAA's Rapid Refresh Forecast System over the contiguous US, 3 km, as
 *  Open-Meteo names it (its GFS & RRFS page, read 2026-11-24). The model
 *  that replaced the NAM on 2026-11-03 and is to replace the HRRR. */
export const OPEN_METEO_RRFS_MODEL = 'ncep_rrfs_conus';

/** The 10-day outlook request (temps, wind and gust maxima, precip chance,
 *  WMO weather code), as one string, so the app's fetch and the forecast
 *  keeper (scripts/forecastKeep.ts) ask the same question. timezone is the
 *  drop zone's, so daily aggregates follow local days. */
export function openMeteoDailyUrl(lat: number, lon: number, timeZone: string): string {
  return (
    `${OPEN_METEO_FORECAST_URL}?latitude=${lat}&longitude=${lon}` +
    `&daily=weather_code,temperature_2m_max,temperature_2m_min,` +
    `precipitation_probability_max,wind_speed_10m_max,wind_gusts_10m_max,wind_direction_10m_dominant` +
    `&forecast_days=10&wind_speed_unit=kn&timeformat=unixtime` +
    `&timezone=${encodeURIComponent(timeZone)}`
  );
}

/** `timeformat=unixtime` returns seconds; the normaliser reads ISO strings,
 *  so the times are coerced once here to keep it single-pathed. */
export function coerceOpenMeteoTimes(data: RawOpenMeteo): RawOpenMeteo {
  const t = data.hourly.time as unknown[];
  if (t.length > 0 && typeof t[0] === 'number') {
    return {
      ...data,
      hourly: {
        ...data.hourly,
        time: (t as number[]).map((sec) => new Date(sec * 1000).toISOString()),
      },
    };
  }
  return data;
}

/**
 * Winds-aloft samples for ONE forecast hour, together with which hour that was.
 *
 * The hour travels with the samples because the pick is a nearest-neighbour
 * snap in EITHER direction (see normalizeOpenMeteo): at 12:31 local the 13:00
 * step is closer than the 12:00 one, so the numbers being displayed are the
 * 13:00 forecast. Skydivers routinely cross-check this card against Mark
 * Schulze's Winds Aloft, which states an explicit valid time ("1600Z"); with
 * the selected hour discarded, an ordinary one-hour offset is indistinguishable
 * from a genuine model disagreement, and during a frontal passage the two are
 * the same size.
 */
export interface OpenMeteoWindsAtHour {
  samples: RawWindSample[];
  /** Epoch ms of the hourly step actually used; null when the series is empty. */
  validMs: number | null;
  /** The same hour as Mark Schulze's tool samples it, for
   *  `interpolateAsSchulze`: his pressure levels below 18,000 ft only, underground
   *  ones kept, and the ground they are measured from (Open-Meteo's
   *  `elevation`, ft MSL; null when the response gives none). */
  schulze: { levels: RawWindSample[]; groundFtMsl: number | null };
}

/** Build wind samples (MSL height + kt) for the hour nearest `now`, and report
 *  which hour that was. Pure: `now` is a parameter, never Date.now(). */
export function normalizeOpenMeteo(data: RawOpenMeteo, now: number): OpenMeteoWindsAtHour {
  const times = data.hourly.time.map((t) => Date.parse(t));
  if (times.length === 0) return { samples: [], validMs: null, schulze: { levels: [], groundFtMsl: null } };
  const idx = nearestIndex(times, now);
  return { samples: samplesAtIndex(data, idx), validMs: times[idx], schulze: schulzeSamplesAtIndex(data, idx) };
}

/** Every hour the response carries, in the order served (ascending), each
 *  with its samples. The Winds aloft card steps through these a hour at a
 *  time, as Mark Schulze's page does; one request already holds them all
 *  (forecast_days=2), so stepping costs no fetch. */
export function normalizeOpenMeteoHours(data: RawOpenMeteo): OpenMeteoWindsAtHour[] {
  return data.hourly.time.map((t, idx) => ({
    samples: samplesAtIndex(data, idx),
    validMs: Date.parse(t),
    schulze: schulzeSamplesAtIndex(data, idx),
  }));
}

/**
 * One hour's samples as Mark Schulze's tool takes them: his pressure levels
 * below 18,000 ft (OPEN_METEO_PRESSURE_LEVELS; the tool samples seven more
 * above, which no row of this table reaches) and nothing else, no 10 m wind, no
 * fixed heights, and the levels below the model's ground KEPT, since his
 * Surface row runs a line through the level below the ground and the one
 * above (docs/markschulze-altitude-reference.md, "How the surface row was
 * worked out"). The ground is Open-Meteo's `elevation`: his `groundElev`
 * is that figure, and his altitudes are measured from it.
 */
function schulzeSamplesAtIndex(data: RawOpenMeteo, idx: number): { levels: RawWindSample[]; groundFtMsl: number | null } {
  const elevM = (data as unknown as { elevation?: number }).elevation;
  return {
    levels: pressureSamples(data, idx, OPEN_METEO_PRESSURE_LEVELS, { keepUnderground: true }),
    groundFtMsl: typeof elevM === 'number' ? mToFt(elevM) : null,
  };
}

/** The wind at each of `levels` (hPa) for one hour, placed at its
 *  geopotential height. Levels below the model's ground are dropped unless
 *  `keepUnderground` (see samplesAtIndex for why the default table drops
 *  them, and schulzeSamplesAtIndex for why the As Schulze table keeps them). */
function pressureSamples(
  data: RawOpenMeteo,
  idx: number,
  levels: readonly number[],
  { keepUnderground }: { keepUnderground: boolean },
): RawWindSample[] {
  const num = (key: string): number | null => {
    const v = (data.hourly[key] as number[] | undefined)?.[idx];
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
  };
  const elevM = (data as unknown as { elevation?: number }).elevation;
  const out: RawWindSample[] = [];
  for (const p of levels) {
    const spd = num(`wind_speed_${p}hPa`);
    const dir = num(`wind_direction_${p}hPa`);
    const gph = num(`geopotential_height_${p}hPa`); // m MSL
    if (spd == null || dir == null || gph == null) continue;
    if (!keepUnderground && elevM != null && gph < elevM) continue;
    out.push({ heightFtMsl: mToFt(gph), speedKt: spd, directionDeg: dir, tempC: num(`temperature_${p}hPa`) });
  }
  return out;
}

function samplesAtIndex(data: RawOpenMeteo, idx: number): RawWindSample[] {
  const samples: RawWindSample[] = [];
  const num = (key: string): number | null => {
    const arr = data.hourly[key] as number[] | undefined;
    const val = arr?.[idx];
    return typeof val === 'number' && Number.isFinite(val) ? val : null;
  };

  // 10 m AGL surface wind. Open-Meteo elevation is the model surface height (m MSL).
  const surfaceSpd = num('wind_speed_10m');
  const surfaceDir = num('wind_direction_10m');
  const elevM = (data as unknown as { elevation?: number }).elevation;
  if (surfaceSpd != null && surfaceDir != null && typeof elevM === 'number') {
    samples.push({
      heightFtMsl: mToFt(elevM + 10),
      speedKt: surfaceSpd,
      directionDeg: surfaceDir,
      tempC: num('temperature_2m'),
      // This one is the ground wind. Now that sub-surface pressure levels are
      // dropped above, it is normally the lowest sample; lowest or not, it is
      // what lets interpolateWindsAloft fill down to a field elevation that
      // sits below the model's surface + 10 m. See RawWindSample.isSurface.
      isSurface: true,
    });
  }

  // The canopy layer: winds at fixed heights above the model's ground, so
  // placed on the same datum as the 10 m sample. See OPEN_METEO_HEIGHT_LEVELS_M.
  if (typeof elevM === 'number') {
    for (const h of OPEN_METEO_HEIGHT_LEVELS_M) {
      const spd = num(`wind_speed_${h}m`);
      const dir = num(`wind_direction_${h}m`);
      if (spd == null || dir == null) continue;
      samples.push({
        heightFtMsl: mToFt(elevM + h),
        speedKt: spd,
        directionDeg: dir,
        tempC: num(`temperature_${h}m`),
        fixedHeightM: h,
      });
    }
  }

  // Drop pressure levels that sit below the model's own terrain.
  //
  // A pressure surface can lie underground, at NE69 the 1000 hPa level runs
  // 85–738 ft MSL against a 1,145 ft model surface (at the point used until
  // 2026-10-08; 1,165 ft at the landing area since), i.e. below ground in every
  // hour of the 384-hour window. The wind reported there is not model output:
  // NOAA's Unified Post Processor, which writes these fields, fills
  // underground levels with "WIND TO BE THE SAME AS THE LOWEST LEVEL ABOVE
  // GOUND" (sorc/ncep_post.fd/MDL2P.f), and the temperature with a 6.5 K/km
  // lapse rate. So the value is a real near-surface wind wearing a false
  // altitude, and the temperature is manufactured outright. Open-Meteo's own
  // docs say it plainly, on the GEM page: "If geopotential height is below
  // ground, data should not be used." Evidence, measurements, and the sources
  // that could not be read: docs/subsurface-pressure-levels.md.
  //
  // Compared against the model's surface height rather than the DZ's
  // published field elevation, because "below ground" is a fact about the
  // model's terrain, not about the airport. They differ by ~17 ft at the
  // landing area (1,165 against 1,182 ft), and by 37 ft at the old point.
  //
  // In this, the default table, that changes nothing on screen today: the
  // 10 m sample already outranks the 1000 hPa level, so no row draws on it.
  // It matters because that depends on a DEM lookup landing within 10 m of
  // the field elevation: and because without it, an hour missing
  // `wind_speed_10m` would build the Surface row 70% out of a wind stamped
  // 600 ft underground. (The As Schulze table keeps underground levels on
  // purpose, in schulzeSamplesAtIndex: his Surface row is built through one.)
  samples.push(...pressureSamples(data, idx, OPEN_METEO_ALL_PRESSURE_LEVELS, { keepUnderground: false }));
  return samples;
}

function nearestIndex(times: number[], target: number): number {
  let best = 0;
  let bestDiff = Infinity;
  for (let i = 0; i < times.length; i++) {
    const d = Math.abs(times[i] - target);
    if (d < bestDiff) {
      bestDiff = d;
      best = i;
    }
  }
  return best;
}

/* ------------------------------------------------------------------ *
 *  Open-Meteo daily forecast (10-day outlook)                          *
 * ------------------------------------------------------------------ */

export interface RawOpenMeteoDaily {
  daily: {
    /** Epoch seconds (timeformat=unixtime) or ISO date strings. */
    time: (number | string)[];
    weather_code?: (number | null)[];
    temperature_2m_max?: (number | null)[];
    temperature_2m_min?: (number | null)[];
    precipitation_probability_max?: (number | null)[];
    wind_speed_10m_max?: (number | null)[];
    wind_gusts_10m_max?: (number | null)[];
    wind_direction_10m_dominant?: (number | null)[];
  };
  // wind_speed_unit requested as "kn"
}

/**
 * A day's dominant wind direction: the vector mean of its hourly winds, each
 * weighted by its speed, as the direction the wind blows FROM.
 *
 * This is how Open-Meteo's `wind_direction_10m_dominant` is worked out. Its
 * docs say only "Dominant wind direction"; recomputed from its own hourly
 * 10 m winds at the DZ it matched on 7 of 7 days to the degree (read
 * 2026-10-08), where an unweighted mean of the directions was off by up to
 * 55°. The NWS fallback has no such field, so its outlook is given the same
 * figure from its hourlies rather than a different statistic under the same
 * heading.
 *
 * A mean of a wind that swings through the day (a front passing) can point
 * where the wind seldom blew from; the card says so. Null when no hour has
 * both a speed and a direction, or when they cancel exactly (all calm).
 */
export function dominantWindDirectionDeg(
  hours: { speedKt: number | null; directionDeg: number | null }[],
): number | null {
  let x = 0;
  let y = 0;
  let any = false;
  for (const { speedKt, directionDeg } of hours) {
    if (speedKt == null || directionDeg == null) continue;
    const r = (directionDeg * Math.PI) / 180;
    x += speedKt * Math.sin(r);
    y += speedKt * Math.cos(r);
    any = true;
  }
  if (!any || Math.hypot(x, y) < 1e-9) return null;
  return Math.round(((Math.atan2(x, y) * 180) / Math.PI + 360) % 360);
}

/**
 * Aggregate an hourly series into one DailyPoint per LOCAL calendar day,
 * the 10-day-outlook fallback when Open-Meteo is unreachable (the NWS
 * gridpoint carries ~7 days of hourlies).
 *
 * `weatherCode` is always null here. A WMO weather-interpretation code is the
 * forecasting service's own reading of its own model: Open-Meteo publishes one
 * per day, the NWS gridpoint publishes none, and this function used to fill the
 * gap by deriving one from mean sky cover and max precip probability. The
 * cutoffs it derived one through (50 % precip chance → rain; 10/30/60 % cover →
 * clear / mostly clear / partly cloudy / overcast) were this app's own. They
 * turned a one-point difference in a model's rain chance into the difference
 * between "Partly cloudy" and "Rain" in the outlook's Sky column: a one-word
 * verdict a jumper picks a day on, with no source behind it to check. A worded
 * judgement asserts as much as a figure in a warning colour, so the derivation
 * is gone rather than relabelled: on this path the outlook prints the day's
 * mean cloud cover from the same hourlies instead, which is a figure the grid
 * actually carries.
 *
 * Re-expressing the cover buckets in the okta FEW/SCT/BKN/OVC boundaries the
 * ceiling card uses (25/50/88 %) would have made the CUT POINTS sourced, but
 * not the claim: those categories describe an observed layer's amount, no
 * source maps one onto a WMO code, and the outlook's words ("Mainly clear",
 * "Partly cloudy") are not the okta words either. A day mean of model total
 * cover is not a METAR cloud amount, so it is printed as the percentage it is.
 */
export function aggregateDailyFromHourly(hourly: HourlyPoint[], timeZone: string): DailyPoint[] {
  const dayKey = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  });

  const byDay = new Map<string, HourlyPoint[]>();
  for (const h of hourly) {
    const key = dayKey.format(h.time);
    const arr = byDay.get(key);
    if (arr) arr.push(h);
    else byDay.set(key, [h]);
  }

  const max = (vals: (number | null)[]): number | null =>
    vals.reduce<number | null>((m, v) => (v != null && (m == null || v > m) ? v : m), null);
  const min = (vals: (number | null)[]): number | null =>
    vals.reduce<number | null>((m, v) => (v != null && (m == null || v < m) ? v : m), null);

  return (
    [...byDay.values()]
      .map((points) => {
        const pop = max(points.map((p) => p.precipProbPct));
        const day: DailyPoint = {
          date: points[0].time,
          // No published code on this source, see the note above.
          weatherCode: null,
          tempMaxC: max(points.map((p) => p.tempC)),
          tempMinC: min(points.map((p) => p.tempC)),
          windMaxKt: max(points.map((p) => p.windSpeedKt)),
          gustMaxKt: max(points.map((p) => p.windGustKt)),
          windDirDominantDeg: dominantWindDirectionDeg(
            points.map((p) => ({ speedKt: p.windSpeedKt, directionDeg: p.windDirectionDeg })),
          ),
          precipProbMaxPct: pop,
        };
        return { day, hasSky: points.some((p) => p.skyCoverPct != null) };
      })
      // The hourly series is padded with all-null points past the end of the
      // grid data; drop days that carry no values at all. Sky cover keeps a day
      // even though it reaches no DailyPoint field: the gridpoint's cover series
      // can run past its temperature and wind series, and the outlook reads that
      // day's cover straight from the hourlies it is handed.
      .filter(
        ({ day, hasSky }) =>
          hasSky ||
          day.tempMaxC != null ||
          day.windMaxKt != null ||
          day.gustMaxKt != null ||
          day.precipProbMaxPct != null,
      )
      .map(({ day }) => day)
  );
}

/** Normalize the Open-Meteo daily block into one DailyPoint per day. */
export function normalizeOpenMeteoDaily(data: RawOpenMeteoDaily): DailyPoint[] {
  const d = data.daily;
  const at = (arr: (number | null)[] | undefined, i: number): number | null => {
    const v = arr?.[i];
    return typeof v === 'number' && Number.isFinite(v) ? v : null;
  };

  return d.time
    .map((t, i): DailyPoint | null => {
      const date = typeof t === 'number' ? t * 1000 : Date.parse(t);
      if (!Number.isFinite(date)) return null;
      return {
        date,
        weatherCode: at(d.weather_code, i),
        tempMaxC: at(d.temperature_2m_max, i),
        tempMinC: at(d.temperature_2m_min, i),
        windMaxKt: at(d.wind_speed_10m_max, i),
        gustMaxKt: at(d.wind_gusts_10m_max, i),
        windDirDominantDeg: at(d.wind_direction_10m_dominant, i),
        precipProbMaxPct: at(d.precipitation_probability_max, i),
      };
    })
    .filter((p): p is DailyPoint => p != null);
}

/** A station's TAF from aviationweather.gov's JSON (`/api/data/taf?format=json`),
 *  as the TAF relay passes it on unchanged: an array of TAFs, each with the
 *  full text in `rawTAF` ("TAF KOFF 201000Z 2010/2116 …") and the issue time
 *  in `issueTime`. Read 2026-10-20; an empty array is no TAF in its window.
 *  The text goes through `parseTaf`, the same reading as the NWS feed's.
 *  Null only for that: no entry for the station. An answer it cannot read
 *  (not a list, or a station entry with no TAF text it can parse) throws,
 *  so the chain records a failure and does not call it Offutt's gap. The
 *  error is marked `upstream`: the content is aviationweather.gov's, which
 *  the relay passed on, so it is not the relay's own fault. */
export function tafFromAwcJson(body: unknown, station: string): TafForecast | null {
  const upstream = (message: string): Error => Object.assign(new Error(message), { upstream: true });
  if (!Array.isArray(body)) throw upstream('aviationweather.gov answer is not a list of TAFs');
  const entry = body.find(
    (e): e is { icaoId: string; rawTAF?: unknown; issueTime?: unknown } =>
      typeof e === 'object' && e != null && (e as { icaoId?: unknown }).icaoId === station,
  );
  if (!entry) return null;
  if (typeof entry.rawTAF !== 'string') throw upstream(`aviationweather.gov ${station} entry has no TAF text`);
  const issued = typeof entry.issueTime === 'string' ? entry.issueTime : undefined;
  const taf = parseTaf(entry.rawTAF, station, issued);
  if (!taf) throw upstream(`aviationweather.gov ${station} TAF text could not be read`);
  return { ...taf, via: 'aviationweather' };
}
