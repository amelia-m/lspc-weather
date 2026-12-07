import { haversineMiles, initialBearingDeg } from '../domain/geo';
import { compass } from '../domain/units';
import { radarImageFraction, type RadarImageGeoref } from '../domain/radarGeo';

/**
 * Fixed site configuration for the Lincoln Sport Parachute Club (LSPC).
 *
 * The drop zone operates from Brown's Airport (NE69) in Weeping Water, NE.
 * The nearest official reporting station (METAR/TAF) is Plattsmouth
 * Municipal (KPMV), about 11 miles to the east-northeast, so surface
 * observations are a proxy, while gridded forecasts use the actual DZ
 * coordinates.
 */

export interface SiteConfig {
  /** Drop zone — used for NWS gridpoint + Open-Meteo lookups. */
  dz: {
    name: string;
    icao: string; // FAA local id (NE69 has no ICAO; used for display)
    lat: number;
    lon: number;
    elevationFt: number;
  };
  /** The drop zone's GPS point: the pin a jump run is flown on, which is
   *  not the landing area (`dz`). The Drift card's jump-run image draws
   *  the bearing through it and marks both. */
  gpsPin: { lat: number; lon: number };
  /** Nearest reporting station for METARs. */
  metarStation: {
    id: string; // ICAO
    /** The Iowa Environmental Mesonet's id and network for the same station
     *  (the ICAO id without the K, and the state ASOS network), which its
     *  currents API needs both of. */
    iemId: string;
    iemNetwork: string;
    name: string;
    lat: number;
    lon: number;
    elevationFt: number;
    /** How often the station usually reports, in minutes: an observed fact
     *  about it, which the "reports overdue" line states (reportAge.ts). */
    reportIntervalMin: number;
  };
  /** TAF stations near the DZ, in preference order (KPMV issues no TAF).
   *  Offutt is closest, but its TAF is issued by the USAF and the NWS
   *  text-product feed, the only TAF source a browser here can read, does
   *  not carry it: no product under any lookup on 2026-09-27 or 2026-09-30.
   *  It stays first: once the TAF relay is set (src/config/tafRelay.ts) the
   *  card reads Offutt's through it, and until then it asks the NWS feed in
   *  case that ever changes (two small requests a refresh). The civilian
   *  stations follow, and the card links Offutt's TAF on aviationweather.gov
   *  (DATA_SOURCES.awcTafPrimary). */
  tafStations: Array<{
    id: string; // ICAO
    name: string;
    lat: number;
    lon: number;
    /** NWS text-product location code (ICAO minus leading "K"). */
    nwsProductLocation: string;
  }>;
  /** NWS WSR-88D radar covering the drop zone. */
  radarSite: {
    id: string; // e.g. KOAX
    name: string;
    lat: number;
    lon: number;
  };
  timeZone: string;
}

export const SITE: SiteConfig = {
  dz: {
    name: "Lincoln Sport Parachute Club (Brown's Airport)",
    icao: 'NE69',
    // The middle of the main landing area by the pea gravel, given by the
    // maintainer on 2026-10-08 (40°52'13.0"N 96°06'30.5"W). Until then the
    // point sat in the field south-west of the runway, downhill of it, where
    // Mark Schulze's own pin for the club still is. Four decimals (about
    // 10 m), because api.weather.gov's points endpoint refuses more.
    lat: 40.8703,
    lon: -96.1085,
    // The airport's published elevation (the FAA's record for NE69, data
    // effective 2026-11-26): its highest runway end, the west end of
    // runway 11/29, which USGS's 1 m data also puts at 1,182 ft. The ground
    // at this pin, about 1,000 ft east of that end, is 1,165 ft by the same
    // data. Kept at the published figure, the one a pilot sets against (the
    // maintainer, 2026-12-06, after asking for USGS's elevations around the
    // field); 17 ft moves nothing a reader would see.
    elevationFt: 1182,
  },
  // The point Mark Schulze's Winds Aloft uses for the club (40.8675006,
  // -96.11001 in his dropzones.geojson, docs/markschulze-altitude-reference.md),
  // in the field south-west of the runway, where this app's own point sat
  // until 2026-10-08. The maintainer, 2026-11-24: the actual GPS pin is not
  // the landing-area pin she dropped, and "I think it's the same as the
  // point Mark Schulze's winds aloft uses". Her belief, not yet confirmed
  // with a pilot's GPS (docs/open-questions.md); the image's caption says so.
  gpsPin: { lat: 40.8675, lon: -96.11 },
  metarStation: {
    id: 'KPMV',
    iemId: 'PMV',
    iemNetwork: 'NE_ASOS',
    name: 'Plattsmouth Municipal / Douglas V Duey Field',
    // The station's point, within about 100 ft of api.weather.gov's record
    // for KPMV (40.95, -95.91778, read 2026-12-06). The weekly data job and
    // scripts/cloudCoverStations.ts hold the FAA's point for it instead
    // (40.9484, -95.9174, also the airport's reference point), 0.13 mi
    // away, which their archives were built with. Two sources' points, not
    // a slip; the maintainer, 2026-12-06: keep both. The distance prints
    // as 11 mi from either.
    lat: 40.9502,
    lon: -95.9179,
    elevationFt: 1204,
    // KPMV reports at 15, 35, and 55 past the hour. In IEM's archive of it
    // from 2026-10-10 to 11-22 (data/parity/metar-*.jsonl.gz, 3,135
    // reports) the gap to the next report was 20 minutes in 3,110 of
    // 3,134, longer in 18, over 40 minutes in 4, the longest 6 h 5 min on
    // 2026-11-03 (scripts/reportCadence.ts prints the count; measured
    // 2026-11-24). A measured figure, not derived at build time: measure
    // it again before changing it.
    reportIntervalMin: 20,
  },
  tafStations: [
    { id: 'KOFF', name: 'Offutt AFB', lat: 41.1183, lon: -95.9124, nwsProductLocation: 'OFF' },
    {
      id: 'KOMA',
      name: 'Omaha Eppley Airfield',
      lat: 41.3032,
      lon: -95.8941,
      nwsProductLocation: 'OMA',
    },
    { id: 'KLNK', name: 'Lincoln Airport', lat: 40.851, lon: -96.759, nwsProductLocation: 'LNK' },
  ],
  radarSite: {
    id: 'KOAX',
    name: 'NWS Omaha / Valley',
    lat: 41.3203,
    lon: -96.3667,
  },
  timeZone: 'America/Chicago',
};

/**
 * The airports around the drop zone whose METARs a pilot reads beside
 * KPMV's, for the Pilots tab: Offutt, Eppley, Millard, Lincoln, and Nebraska
 * City. Each is in IEM's Nebraska ASOS network (`NE_ASOS`) under its id
 * without the K, so one IEM request returns all six (2026-10-03), and IEM's
 * record carries each station's position, from which distance and bearing
 * are worked out rather than written here.
 */
export const NEARBY_METAR_STATIONS: readonly { id: string; iemId: string; name: string }[] = [
  { id: 'KPMV', iemId: 'PMV', name: 'Plattsmouth' },
  { id: 'KOFF', iemId: 'OFF', name: 'Offutt AFB' },
  { id: 'KOMA', iemId: 'OMA', name: 'Omaha Eppley' },
  { id: 'KMLE', iemId: 'MLE', name: 'Omaha Millard' },
  { id: 'KLNK', iemId: 'LNK', name: 'Lincoln' },
  { id: 'KAFK', iemId: 'AFK', name: 'Nebraska City' },
];
export const NEARBY_METAR_NETWORK = 'NE_ASOS';

/** The RIDGE "standard" loop's size in pixels (naturalWidth and
 *  naturalHeight 600 and 550 in the live page, 2026-10-17). The card gives
 *  the image these as its width and height so the browser keeps the box at
 *  this shape before the lazily loaded GIF arrives; without them the box sat
 *  60 px tall and the drop-zone ring floated in it, away from where it lands. */
export const RADAR_IMAGE_PX = { width: 600, height: 550 } as const;

/**
 * Georeferencing of the NWS RIDGE "standard" radar image the Radar card shows.
 *
 * **Measured, not published.** NWS serves no world file, `.aux.xml` or bbox
 * alongside these GIFs (`/ridge/standard/` contains GIFs and nothing else),
 * and radar.weather.gov's own viewer treats the file as an ungeoreferenced
 * picture. These figures come from registering the image against county
 * boundary geometry fetched from `api.weather.gov/zones/county/...`:
 * projecting 11,000 authoritative boundary vertices into the image and fitting
 * the transform that puts them on the drawn lines.
 *
 * Measured 2026-09-22 against KOAX, and cross-checked on KUEX and KDMX so the
 * figures describe the product rather than one image:
 *
 * | site | bbox span | centre lon − radar | centre lat − radar |
 * |------|-----------|--------------------|--------------------|
 * | KOAX | 4.286°    | +0.001°            | +0.061°            |
 * | KUEX | 4.288°    | +0.001°            | +0.059°            |
 * | KDMX | 4.288°    | +0.001°            | +0.060°            |
 *
 * All three registered at a median residual of 0 px (90th percentile 1 px)
 * under an equirectangular model; Mercator and azimuthal-equidistant models
 * fitted an order of magnitude worse, and forcing the bbox to be centred on
 * the radar — the obvious assumption — was off by a median of 2 px and 8 px at
 * the 90th percentile. Hence `centreLatOffsetDeg`: the image is centred on the
 * radar in longitude but not in latitude.
 *
 * Nothing upstream promises these will hold. If NWS changes the product the
 * marker moves silently, so `docs/open-questions.md` carries the method for
 * re-measuring it.
 */
export const RADAR_IMAGE_GEOREF: RadarImageGeoref = {
  spanDeg: 4.287,
  centreLatOffsetDeg: 0.0603,
  // The image carries a 24 px NWS header bar and a 24 px colour-scale and
  // timestamp bar, both drawn over the map.
  barTopFrac: 24 / RADAR_IMAGE_PX.height,
  barBottomFrac: 1 - 24 / RADAR_IMAGE_PX.height,
};

/** Where the drop zone falls inside the radar loop image, as fractions of its
 *  width and height — null if it is not on the visible map. Derived from the
 *  DZ and radar coordinates above rather than written down as a pixel offset,
 *  so a correction to either moves the marker with it. */
export const DZ_ON_RADAR_IMAGE = radarImageFraction(
  SITE.dz.lat,
  SITE.dz.lon,
  { lat: SITE.radarSite.lat, lon: SITE.radarSite.lon },
  RADAR_IMAGE_GEOREF,
);

/** Jump-run / drift altitudes (ft AGL) shown in the winds-aloft panel —
 *  surface, 500 ft, then 1,000-ft steps to 13,000 ft (covers C-182 exit
 *  altitudes). The 500 ft row is the landing pattern's altitude, and it is
 *  bracketed by real samples: Open-Meteo's 120 and 180 m winds
 *  (OPEN_METEO_HEIGHT_LEVELS_M), with 975 hPa among them on some days, so the
 *  row is interpolated, not extrapolated. */
export const WINDS_ALOFT_LEVELS_AGL: readonly number[] = [
  0,
  500,
  ...Array.from({ length: 13 }, (_, i) => (i + 1) * 1000),
];

/** How far a point lies from the drop zone, and in which direction. */
export interface DzOffset {
  distanceMi: number;
  bearingDeg: number;
  /** Compass label for `bearingDeg`, e.g. "ENE". */
  compass: string;
}

/** Great-circle offset of any point from the DZ. Derived rather than written
 *  down: the coordinates above are the single source of truth, so a station
 *  that moves or a correction to its position cannot leave a stale mileage
 *  behind in the config. */
export function offsetFromDz(lat: number, lon: number): DzOffset {
  const bearingDeg = initialBearingDeg(SITE.dz.lat, SITE.dz.lon, lat, lon);
  return {
    distanceMi: haversineMiles(SITE.dz.lat, SITE.dz.lon, lat, lon),
    bearingDeg,
    compass: compass(bearingDeg),
  };
}

/** Offset of the METAR station (KPMV) from the DZ : about 11 mi ENE. Surface
 *  observations are a proxy from there, so the UI states the gap. */
export const METAR_STATION_OFFSET: DzOffset = offsetFromDz(
  SITE.metarStation.lat,
  SITE.metarStation.lon,
);

/** The deployed site's main address: where the Share page's link and its QR
 *  code lead (src/config/share.ts), the one host page views are counted on
 *  (src/config/pageCount.ts) and the site the live-site check loads. Written
 *  here and not read from the page's own location: a local or preview build
 *  must still print and encode the address a reader can open. Its path is
 *  the build's default base (vite.config.ts; a test holds the two). */
export const SITE_URL = 'https://amelia-m.github.io/lspc-weather/';

/** Where this dashboard's source lives. The citations page sends a reviewer's
 *  answers here as a new issue, and the club-policy citation links here. */
export const REPO_URL = 'https://github.com/amelia-m/lspc-weather';

/** A file in this repository as GitHub shows it on main: where a card or
 *  page links its own write-up. */
export const repoDoc = (path: string): string => `${REPO_URL}/blob/main/${path}`;
