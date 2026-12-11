/** Normalized internal model. All API responses are mapped onto these shapes
 *  by src/domain/normalize.ts so the UI and advisory engine never touch raw
 *  vendor JSON. Units are explicit in field names. */

/** METAR sky covers. SKC, CLR, NSC, and NCD all mean no cloud to report (NCD is
 *  the automated-station form used outside the US); FEW/SCT are layers that
 *  are not a ceiling; BKN/OVC/VV are. */
export type SkyCover = 'SKC' | 'CLR' | 'NSC' | 'NCD' | 'FEW' | 'SCT' | 'BKN' | 'OVC' | 'VV';

export interface SurfaceWind {
  /** Degrees true. null when calm or variable. */
  directionDeg: number | null;
  /** Sustained speed, kt. null = missing/unreported (e.g. sensor failed QC);
   *  0 = a genuine calm observation. The two must never be conflated. */
  speedKt: number | null;
  gustKt: number | null;
}

export interface SkyLayer {
  cover: SkyCover;
  /** Cloud base, ft AGL. null for clear layers. */
  baseFtAgl: number | null;
}

/** How the two decodes of one observation compared, the METAR text the
 *  normaliser parses itself, and api.weather.gov's `cloudLayers`. The text
 *  wins whenever it has a sky group; this records whether the decode agreed,
 *  so Data health can show when it did not. On 2026-09-23 the decode was
 *  empty for a two-hour overcast and nothing on screen said so. */
export type SkyDecodeCheck =
  | 'agrees' // same layers, bases within rounding
  | 'decode-empty' // text has sky groups, the decode has none
  | 'decode-differs' // both present, different layers
  | 'text-empty' // text has no sky group; layers came from the decode
  | 'not-reported'; // neither has anything

/** Current observation, from a METAR (KPMV). */
/** Which feed served an observation: the Iowa Environmental Mesonet
 *  (primary, minutes after the report) or api.weather.gov (the backup). */
export type ObservationSource = 'iem' | 'nws';

export interface CurrentConditions {
  station: string;
  observedAt: number; // epoch ms
  raw: string;
  /** Which feed the report came from. chooseObservation sets it on the one
   *  shown; normalizeNwsObservation leaves it unset, having been written
   *  when there was one feed. */
  source?: ObservationSource;
  wind: SurfaceWind;
  visibilitySm: number | null;
  /** Sky groups as reported. A clear sky is a CLR/SKC/NCD layer with no base,
   *  so an EMPTY list means the sky was not reported (an observation with no
   *  METAR text, or one whose sensor reported nothing), not that it was clear.
   *  The cards say "Not reported" for it and withhold the VFR label, which
   *  needs a ceiling to be established. */
  skyLayers: SkyLayer[];
  /** The ceiling, ft AGL, as `ceilingFromLayers` (normalize.ts) reads the
   *  layers: from the text, the first BKN/OVC/VV layer in report order; from
   *  a decode, the lowest, unless any is heightless. null means no ceiling
   *  could be established, which is NOT the same as "no ceiling": a `BKN///`
   *  (a broken layer whose height the sensor could not measure) as the first
   *  ceiling layer, and a report with no sky group, both leave it null.
   *  `ceilingState()` says which; the cards and `observedFlightCategory` go
   *  through it. */
  ceilingFtAgl: number | null;
  /** Whether `skyLayers` came from the METAR text, so are in report order
   *  (lowest first). Absent or false: from a feed's decode, whose order for a
   *  heightless layer is not established, so the strict rule applies. */
  skyFromText?: boolean;
  /** Set by normalizeNwsObservation, which has two decodes to compare. Absent
   *  on the aviationweather path (normalizeMetar), which has one. */
  skyDecode?: SkyDecodeCheck;
  tempC: number | null;
  dewpointC: number | null;
  altimeterInHg: number | null;
  /** Present-weather string from the METAR (e.g. "TSRA", "-RA"). */
  wxString: string | null;
}

/** A single forecast hour, from NWS gridpoint data. */
export interface HourlyPoint {
  time: number; // epoch ms
  skyCoverPct: number | null;
  /** Null is "no ceiling" only where `ceilingForecast` is true. */
  ceilingFtAgl: number | null;
  /** Whether the gridpoint's ceiling forecast covers this hour. Inside it
   *  the API serves "no ceiling" as a null value, so a null `ceilingFtAgl`
   *  is a clear sky; past it (the ceiling runs about a day and a half, the
   *  sky cover a week) the ceiling is simply not forecast, and a null says
   *  nothing. `forecastFlightCategory` reads the two apart. */
  ceilingForecast: boolean;
  visibilitySm: number | null;
  /** Whether the gridpoint's visibility forecast covers this hour: the
   *  same reach as the ceiling's in every forecast read to 2026-10-23, kept
   *  apart so neither can stand in for the other if they part. */
  visibilityForecast: boolean;
  windSpeedKt: number | null;
  windGustKt: number | null;
  windDirectionDeg: number | null;
  precipProbPct: number | null;
  /** Forecast thunderstorm probability, percent (NWS gridpoint). */
  thunderProbPct: number | null;
  /** Forecast precipitation amount for the period, inches (NWS QPF). */
  precipAmountIn: number | null;
  tempC: number | null;
  /** NWS's own weather words for the hour ("chance rain showers"), null for
   *  none forecast; undefined where the source has no such field (the
   *  hourly chart's sky panel, src/domain/hourlySky.ts). */
  weather?: string | null;
}

/** One day of the extended outlook, from Open-Meteo's daily forecast. */
export interface DailyPoint {
  /** Epoch ms marking the forecast day (local day per SITE.timeZone). */
  date: number;
  /** WMO weather interpretation code (0 clear … 99 thunderstorm w/ hail). */
  weatherCode: number | null;
  tempMaxC: number | null;
  tempMinC: number | null;
  /** Daily maximum 10 m wind speed / gust, knots. */
  windMaxKt: number | null;
  gustMaxKt: number | null;
  /** The day's dominant 10 m wind direction, degrees true (the direction it
   *  blows FROM): the speed-weighted vector mean of its hourly winds. See
   *  `dominantWindDirectionDeg`. A mean, not the direction of the maximum. */
  windDirDominantDeg: number | null;
  precipProbMaxPct: number | null;
}

/** Wind at one altitude, from Open-Meteo, interpolated to a jump altitude. */
export interface WindsAloftLevel {
  altitudeFtAgl: number;
  altitudeFtMsl: number;
  directionDeg: number;
  speedKt: number;
  /** Temperature at this altitude, °C (null if the model didn't provide it). */
  tempC: number | null;
}

export interface DensityAltitudeResult {
  /** Dry: from the thermometer reading, FAA-P-8740-2's density altitude. */
  densityAltitudeFt: number;
  /** With the dew point folded in through the virtual temperature, as the
   *  NWS calculator computes it; null when the report has no dew point. */
  humidDensityAltitudeFt: number | null;
  pressureAltitudeFt: number;
  /** The altimeter setting reduced to the field's elevation by the NWS
   *  station-pressure formula, to two decimals: what the NWS Density
   *  Altitude calculator asks for. */
  stationPressureInHg: number;
  /** Unrounded: the card rounds it once, in the unit it prints. */
  isaDeviationC: number;
  fieldElevationFt: number;
  /** The temperature and dew point the figures were worked from, so the
   *  card can print them to the tenth the report carries. */
  oatC: number;
  dewpointC: number | null;
}

export interface SunTimes {
  sunrise: number; // epoch ms
  sunset: number; // epoch ms
}

/** Terminal Aerodrome Forecast (from the nearest TAF station). */
export interface TafForecast {
  station: string;
  raw: string; // the TAF body text
  issuedMs: number | null;
  /** Raw valid-period token, e.g. "2718/2824" (UTC day/hour). */
  validRaw: string | null;
  /** Where the text came from: api.weather.gov's products feed, or
   *  aviationweather.gov through the TAF relay (relay/, src/config/tafRelay.ts),
   *  so the card can name and link the source it read. */
  via?: 'nws' | 'aviationweather';
  /** Stations before this one in the chain, each with why it was passed
   *  over: no TAF in its feed, a TAF that had ended or carried no forecast,
   *  or a fetch that failed (fetchTafChain). The card, Data health, and the
   *  source log say why from it (`passedOverReason`). */
  passedOver?: TafPassedOver[];
}

/** A station the TAF chain skipped, and why (`tafStanding`). */
export type TafPassedOver =
  | { station: string; endedMs: number }
  | { station: string; noForecast: 'CNL' | 'NIL' }
  /** The fetch failed: the error's message, its HTTP status when it had
   *  one (502 from the relay is aviationweather.gov failing behind it), and
   *  `upstream` when the answer arrived but its content, aviationweather.gov's,
   *  could not be read (`tafFromAwcJson`). */
  | { station: string; failed: string; status?: number; upstream?: true }
  /** The station's feed answered with no TAF for it: api.weather.gov has
   *  never had Offutt's, and aviationweather.gov has none in its window over
   *  Offutt's weekend gaps. */
  | { station: string; none: true };

/** Where the winds-aloft levels came from: Open-Meteo (its 10 to 180 m
 *  winds and pressure levels), the one source since 2026-11-23, when the
 *  NOAA FD bulletin fallback was dropped (api.weather.gov's products feed
 *  no longer carried a CONUS bulletin). Kept as a type so "loaded" and "not
 *  loaded" (null) stay distinct and a second source has a place to go. */
export type WindsAloftSource = 'open-meteo';

/**
 * WHEN the winds-aloft levels are valid, a first-class fact, not a detail.
 *
 * The levels are a forecast for a specific time, not an observation of now:
 * Open-Meteo is snapped to the nearest hourly step (which can be up to half an
 * hour ahead of the clock). Jumpers cross-check this card against Mark Schulze's Winds Aloft, which
 * prints its own valid time in Z; unless this app states its valid time too,
 * a routine one-hour offset looks exactly like a data disagreement.
 */
export interface WindsAloftValidity {
  /** Epoch ms the levels verify at. null when the source states no valid time
   *  (an Open-Meteo answer with no hours in it). */
  validMs: number | null;
}

/** How the Open-Meteo winds table is built: from every sample this app takes
 *  (`all`, the default), or as Mark Schulze's tool builds his (`schulze`). */
export type WindsMethod = 'all' | 'schulze';

/** The levels for one forecast hour. */
export interface WindsAloftHour {
  validMs: number;
  levels: WindsAloftLevel[];
  /** The same hour as Mark Schulze's tool builds it (interpolateAsSchulze). */
  schulzeLevels?: WindsAloftLevel[];
}

/** One hour of Open-Meteo cloud cover, percentages of the sky (total, and
 *  the low, mid, and high bands); null where not served. */
export interface OpenMeteoCloudHour {
  time: number;
  totalPct: number | null;
  lowPct: number | null;
  midPct: number | null;
  highPct: number | null;
}

/** One fetch of winds aloft: the interpolated levels and the time they are
 *  for, together, so the UI is never handed altitudes without a valid time.
 *  The Schulze-method table rides on `hours` only, which is where the card
 *  reads it. */
export interface WindsAloftForecast {
  levels: WindsAloftLevel[];
  validity: WindsAloftValidity;
  /** Open-Meteo's cloud cover for the same hours, served in the same
   *  response. */
  clouds?: OpenMeteoCloudHour[];
  /** Every hour the source served, ascending, for stepping the card through
   *  them. */
  hours?: WindsAloftHour[];
}

/** Where the daily outlook came from: Open-Meteo (10 days) or the NWS
 *  gridpoint aggregate fallback (~7 days). */
export type DailySource = 'open-meteo' | 'nws-gridpoint';

/** Merged, normalized snapshot fed to the advisory engine and the UI. */
/** One hour of the NBM's hourly bulletin for the METAR station
 *  (src/domain/nbm.ts). Heights in feet AGL: a number, `null` for the
 *  bulletin's "unlimited" (no layer), `undefined` where the bulletin gave
 *  no figure. */
export interface NbmHour {
  time: number;
  lowestBaseFtAgl: number | null | undefined;
  ceilingFtAgl: number | null | undefined;
  skyCoverPct: number | null;
}

/** The two NBM station bulletins the app reads: the hourly NBH, 25 hours
 *  ahead, and the three-hourly NBS, 6 to 72 hours ahead (the one usairnet's
 *  three-day table reads; since 2026-11-12). */
export type NbmProduct = 'NBH' | 'NBS';

export interface NbmForecast {
  station: string;
  product: NbmProduct;
  /** Hours between the bulletin's columns: 1 for the NBH, 3 for the NBS. */
  stepHours: number;
  /** The bulletin's "NBM V5.0"; null when the header names none, as the
   *  bucket's has not since the 2026-11-03 12Z cycle. */
  version: string | null;
  /** The model cycle the header names, "0100 UTC": the hours run from the
   *  one after it. The file lands about an hour later, so this is not when
   *  it was published. */
  cycleMs: number;
  hours: NbmHour[];
  /** The bucket file the relay cut it from, for the source log. */
  file?: string;
}

export interface WeatherSnapshot {
  current: CurrentConditions | null;
  /** When the observation feed NOT shown had its latest report taken (see
   *  chooseObservation); null when that feed failed or had none. */
  currentOtherObservedAt?: number | null;
  hourly: HourlyPoint[];
  daily: DailyPoint[];
  /** null until the daily outlook has loaded. */
  dailySource?: DailySource | null;
  windsAloft: WindsAloftLevel[];
  /** null until winds aloft have loaded. */
  windsAloftSource?: WindsAloftSource | null;
  /** Forecast time the `windsAloft` levels are valid for. null until they load. */
  windsAloftValidity?: WindsAloftValidity | null;
  /** Every forecast hour behind `windsAloft`, for the card's hour buttons.
   *  null until the winds load. */
  windsAloftHours?: WindsAloftHour[] | null;
  /** Open-Meteo's hourly cloud cover, from the winds request; null until it
   *  loads. When the request fails, the last answer is kept, as the winds
   *  are, and Data health marks the source stale. */
  openMeteoClouds?: OpenMeteoCloudHour[] | null;
  sun: SunTimes | null;
  densityAltitude: DensityAltitudeResult | null;
  taf: TafForecast | null;
  /** The NBM's hourly bulletin for the METAR station, through the relay;
   *  null until it loads and without the relay. */
  nbm?: NbmForecast | null;
  /** The NBM's three-hourly bulletin (NBS), the same way; its ceiling, base,
   *  and sky cover reach three days where the NWS ceiling and the NBH stop. */
  nbs?: NbmForecast | null;
}

// ---- Advisories (flags, never a go/no-go verdict) ----

export interface Citation {
  source: string; // e.g. "USPA SIM 2-1", "14 CFR 105.17"
  ref: string; // short human label, e.g. "Basic Safety Requirements"
  url: string;
  /** Optional caveat, e.g. "value not live-verified from this environment". */
  note?: string;
}

/** Neutral severity. NOT a recommendation: the human makes the call. */
/** `forecast` is a published limit the forecast reaches in the coming hours,
 *  not a reading: it ranks below every observed flag. */
export type AdvisoryLevel = 'info' | 'forecast' | 'watch' | 'caution';

export interface Advisory {
  id: string;
  level: AdvisoryLevel;
  /** What the flag reads: the latest report, the forecast, or the clock
   *  (the daylight flag, from the computed sun times). A flag on the report
   *  names it and its age in the list (AdvisoryPanel), so a flag read late
   *  does not read as now; required, so a new flag has to say. */
  basis: 'report' | 'forecast' | 'clock';
  metric: string; // "Surface wind"
  value: string; // "21 kt (24 mph), gusting 28"
  guidance: string; // brief paraphrase of the cited rule
  /** Every authority the guidance rests on, the trigger's first, then the
   *  rest in the order the guidance names them; the panel links each. One
   *  list, because a claim with no link is the failure the list exists to
   *  rule out: the after-sunset flag once offered only 14 CFR 105.19 for a
   *  sentence that also makes a USPA licence claim, so a reader checking
   *  that half landed on a reg that says nothing about licences; and the
   *  flight-category flag's comparison under IFR and LIFR names 105.17 and
   *  BSR 2-1 I beside the AIM and 91.155. When these were three fields
   *  (one, an optional second, an optional list) every consumer had to
   *  splice them, and the panel once dropped the second for a while. */
  citations: [Citation, ...Citation[]];
  /** The start of `guidance` that the list keeps in view, where that is
   *  not its first sentence (`guidanceParts`, advisories.ts). The rest of
   *  the guidance opens from the flag. */
  lead?: string;
}

export type JumperClass = 'student' | 'licensed';

// ---- Per-source fetch status ----

/** Every source Data health and the source log know, in the card's order.
 *  The type is derived from the list so the two cannot drift: until
 *  2026-11-03 the source log kept a list of its own that lacked `nbm`, and
 *  dropped every NBM entry on reload. */
export const SOURCE_KEYS = ['metar', 'nws', 'windsAloft', 'taf', 'daily', 'nbm', 'nbs'] as const;
export type SourceKey = (typeof SOURCE_KEYS)[number];

/** The sources a refresh fetches: all of them, or all but the two NBM
 *  bulletins when nothing fetches them (no relay set, no fixtures). The refresh marks only
 *  these pending, and Data health lists only these: a source never fetched
 *  would otherwise sit pending for the life of the page, and the Refresh
 *  button, disabled while any source is pending, with it (2026-11-03). */
export function sourcesFetched(nbmFetched: boolean): SourceKey[] {
  return nbmFetched ? [...SOURCE_KEYS] : SOURCE_KEYS.filter((k) => k !== 'nbm' && k !== 'nbs');
}

export interface SourceStatus {
  ok: boolean;
  fetchedAt: number | null;
  stale: boolean;
  error: string | null;
  /** True while a fetch for this source is in flight. */
  pending: boolean;
}
