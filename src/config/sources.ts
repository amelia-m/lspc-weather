import { NEARBY_METAR_STATIONS, SITE } from './site';
import { chartSupplementCycle } from '../domain/chartSupplement';
import type { DailySource, WindsAloftSource } from '../domain/types';

/** A data source shown in a card's "Data:" footer, linking to where the
 *  numbers actually come from. */
export interface DataSource {
  label: string;
  url: string;
  /** The licence the data are served under, where it asks for a link to
   *  itself beside the data. Rendered after the source in each card's
   *  "Data:" line (SourceLinks). The Data health card's links are to the
   *  services, beside a status rather than their data, and carry none. */
  licence?: { label: string; url: string };
}

/** The query both live-traffic links take, in tar1090's terms (the map
 *  software adsb.lol runs, read from its script on 2026-10-03; adsb.fi's
 *  globe is reported to run it too but sits behind a bot check, see
 *  `adsbFiTraffic`): `lat`/`lon`/`zoom` centre the map and
 *  `baseMap=VFR_Sectional` draws it over FAA's sectional, the same tiles as
 *  the Sectional card. One string, so the two maps cannot open on different
 *  spots.
 *
 *  No `SiteLat`/`SiteLon`, though they would ring the drop zone: tar1090
 *  saves them in the visitor's own storage until `?SiteClear`, so one tap
 *  would leave every later visit to that site, for the visitor's own
 *  flying, centred and marked on Brown's. `lat`/`lon` are not saved. */
const TRAFFIC_MAP_QUERY = `lat=${SITE.dz.lat}&lon=${SITE.dz.lon}&zoom=10&baseMap=VFR_Sectional`;

/** One station's TAF on aviationweather.gov: the page a TAF read through
 *  the relay came from, and where a reader can check it. */
export function awcTafFor(station: string): { label: string; url: string } {
  return { label: `AWC TAF · ${station}`, url: `https://aviationweather.gov/data/taf/?ids=${station}` };
}

export const DATA_SOURCES = {
  /** Current observation from the Iowa Environmental Mesonet, read first
   *  because it carries each report within minutes (see src/domain/iem.ts).
   *  The label names IEM's own id (PMV), which is what the link selects.
   *  The link is IEM's page for the station; the API answers JSON. */
  iemObservation: {
    label: `IEM observation · ${SITE.metarStation.iemId}`,
    url: `https://mesonet.agron.iastate.edu/sites/site.php?station=${SITE.metarStation.iemId}&network=${SITE.metarStation.iemNetwork}`,
  },
  /** Current observation (the METAR), the backup to IEM's. The app fetches
   *  the CORS-enabled api.weather.gov JSON endpoint, but that link points to
   *  the human-readable NWS observation-history page (the API endpoint
   *  downloads as JSON). */
  nwsObservation: {
    label: `NWS observation · ${SITE.metarStation.id}`,
    url: `https://forecast.weather.gov/data/obhistory/${SITE.metarStation.id}.html`,
  },
  /** Gridded hourly forecast for the drop zone (the original NOAA graph). */
  nwsForecast: {
    label: 'NWS forecast · NOAA',
    url: `https://forecast.weather.gov/MapClick.php?lat=${SITE.dz.lat}&lon=${SITE.dz.lon}`,
  },
  /** Winds aloft (10 to 180 m and pressure-level winds), the drift estimate worked from
   *  them, and the 10-day outlook's day rows. Its terms
   *  (open-meteo.com/en/licence, read 2026-10-08) put the data under CC BY
   *  4.0: credit, a link to the licence, a note of what was changed, and a
   *  link to Open-Meteo beside wherever its data are shown. Each card that
   *  shows them links this, licence included, in its "Data:" footer; what
   *  this app changes is OpenMeteoCredit, on the page footer, #parity, and
   *  #wind-errors, each saying what that page does with the data. */
  openMeteo: {
    label: 'Open-Meteo',
    url: 'https://open-meteo.com/',
    licence: { label: 'CC BY 4.0', url: 'https://creativecommons.org/licenses/by/4.0/' },
  },
  /** Mark Schulze's Winds Aloft — same Open-Meteo source; cross-reference.
   *  The page reads `lat` and `lon` from its query string and asks the
   *  browser for the reader's own position only when they are missing
   *  (getPos_maptest.js, read 2026-09-26), so the bare URL opened on
   *  wherever the reader was standing, not the drop zone. */
  markschulze: {
    label: 'Winds Aloft · Mark Schulze',
    url: `https://www.markschulze.net/winds/?lat=${SITE.dz.lat}&lon=${SITE.dz.lon}`,
  },
  /** The VFR sectional chart around the drop zone on SkyVector, the chart a
   *  pilot plans the jump run on: airspace, the airport, and what is near it.
   *  Read from SkyVector's own script on 2026-10-03: its Link button writes
   *  `ll` (the centre), `chart` (the chart's protoid) and `zoom` (its scale),
   *  and zooming in lowers the scale to a minimum of 1, so 2 is one step out
   *  from the closest view; its chart service names protoid 301 "World VFR"
   *  (type vfr) at the drop zone's coordinates. The view itself was not
   *  seen in a browser when this was written: on 2026-10-03 the sandbox's
   *  browser could not load https pages (it can since 2026-10-17, CLAUDE.md,
   *  "The deployed site in a browser"; nothing here records a look since). */
  skyvector: {
    label: 'Sectional chart · SkyVector',
    url: `https://skyvector.com/?ll=${SITE.dz.lat},${SITE.dz.lon}&chart=301&zoom=2`,
  },
  /** FAA's VFR sectional as a tile service, published by FAA Aeronautical
   *  Information Services on ArcGIS (the item page this links; the tiles the
   *  Sectional card shows come from `FAA_SECTIONAL_TILES`). */
  faaSectional: {
    label: 'FAA VFR sectional',
    url: 'https://faa.maps.arcgis.com/home/item.html?id=6ab79dc5de5743adb3e3b6e3c803aa59',
  },
  /** The aerial image under the jump-run line on the Drift card: the US
   *  Geological Survey's National Map orthoimagery, a work of the US
   *  government (the tiles come from `DZ_IMAGERY_TILES`). The label is the
   *  service's own credit line ("USDA, USGS The National Map:
   *  Orthoimagery. Data refreshed June, 2024", its MapServer description,
   *  read 2026-11-24). */
  usgsImagery: {
    label: 'USDA, USGS The National Map: Orthoimagery',
    url: 'https://www.usgs.gov/programs/national-geospatial-program/national-map',
  },
  /** Live air traffic around the drop zone on adsb.lol, a community-run
   *  ADS-B network whose data is open (ODbL). Groundwork for a receiver at
   *  the field, which would cover the jump plane low over it: see
   *  docs/adsb-receiver.md. The query (`TRAFFIC_MAP_QUERY`)
   *  was read from its map's own script on 2026-10-03. A link and not an
   *  embedded frame: the map's aircraft feed answers only with a
   *  cookie its own page sets, without SameSite=None, so inside a frame on
   *  this site the browser would not send it and the map would show no
   *  aircraft (checked 2026-10-03: the feed returned 207 and no body without
   *  the cookie, 200 and data with it). */
  adsbTraffic: {
    label: 'Live traffic · adsb.lol',
    url: `https://adsb.lol/?${TRAFFIC_MAP_QUERY}`,
  },
  /** The same query on adsb.fi's globe, a second volunteer network, for when
   *  adsb.lol is down. Its page sits behind Cloudflare's bot check, so it
   *  could not be read from a script: the query is upstream tar1090's
   *  (wiedehopf/tar1090 on GitHub, html/script.js and html/layers.js, read
   *  2026-10-04, where the sectional layer is unconditional). Opened in a
   *  browser by the maintainer on 2026-10-08, it showed the VFR sectional
   *  centred on the drop zone. tar1090 falls back to a street map, silently,
   *  on a base map its deployment lacks, so the card's text still says only
   *  what the link asks for. Not drawn on this card: its aircraft feed
   *  sends no CORS header for this site (checked 2026-10-04). Whether its
   *  map would work in a frame was not checkable. */
  adsbFiTraffic: {
    label: 'Live traffic · adsb.fi',
    url: `https://globe.adsb.fi/?${TRAFFIC_MAP_QUERY}`,
  },
  /** The nearby stations' observations, from IEM's Nebraska ASOS network
   *  (the Nearby METARs card). */
  iemNebraska: {
    label: 'IEM observations · Nebraska ASOS',
    url: 'https://mesonet.agron.iastate.edu/ASOS/current.phtml?network=NE_ASOS',
  },
  /** usairnet aviation forecast for KPMV — a page many jumpers use. Presents
   *  the same NWS forecast data; cross-reference only. */
  usairnet: {
    label: 'usairnet · KPMV',
    url: `https://www.usairnet.com/cgi-bin/launch/code.cgi?state=NE&sta=${SITE.metarStation.id}`,
  },
  /** TAF — fetched from the NWS text-products API; link is the NOAA viewer
   *  showing every station in the fallback chain. */
  taf: {
    label: 'NWS TAF',
    url: `https://aviationweather.gov/data/taf/?ids=${SITE.tafStations.map((s) => s.id).join('%2C')}`,
  },
  /** Offutt's own TAF on aviationweather.gov. api.weather.gov, the only TAF
   *  feed a browser here can read, has never had it (no product under any
   *  lookup on 2026-09-27 or 2026-09-30, while Omaha's had 59); AWC and
   *  NOAA's raw files carry it but send no CORS header. So the TAF card
   *  shows the next station and links here for Offutt's, and names this as
   *  the source when it reads Offutt's through the TAF relay
   *  (src/config/tafRelay.ts). AWC's TAF page reads
   *  `ids` (or `id`) from the query string (its own script, read 2026-09-30). */
  awcTafPrimary: awcTafFor(SITE.tafStations[0].id),
  /** The NWS National Blend of Models' hourly station bulletin (NBH), the
   *  Ceiling & sky card's lowest cloud base, read through the relay from
   *  NOAA's open data bucket. The link is MDL's page for the text
   *  bulletins, which names the products and where their files are; no
   *  page opens on one station. */
  nbm: {
    label: 'NWS NBM hourly bulletin',
    url: 'https://www.weather.gov/mdl/nbm_text',
  },
  /** The same page for the three-hourly bulletin (NBS), which reaches three
   *  days; since 2026-11-12. */
  nbs: {
    label: 'NWS NBM three-hourly bulletin',
    url: 'https://www.weather.gov/mdl/nbm_text',
  },
  /** NWS radar (image loop + interactive viewer). */
  radar: {
    label: `NWS radar · ${SITE.radarSite.id}`,
    url: `https://radar.weather.gov/station/${SITE.radarSite.id}/standard`,
  },
  /** Sunrise/sunset computed locally via the NOAA solar-position algorithm. */
  computed: {
    label: 'Computed locally · NOAA solar algorithm',
    url: 'https://gml.noaa.gov/grad/solcalc/calcdetails.html',
  },
} satisfies Record<string, DataSource>;

/** FAA's VFR sectional tiles, z/y/x, 256 px JPEG, levels 8 to 12 (the
 *  MapServer's own description, read 2026-10-03). Loaded as <img>, so no CORS
 *  is needed; the CSP's img-src names the host. */
export const FAA_SECTIONAL_TILES = {
  url: (z: number, y: number, x: number): string =>
    `https://tiles.arcgis.com/tiles/ssFJjBXIUyZDrSYZ/arcgis/rest/services/VFR_Sectional/MapServer/tile/${z}/${y}/${x}`,
  minZoom: 8,
  maxZoom: 12,
} as const;

/** USGS's imagery-only base map as tiles, z/y/x, 256 px, Web Mercator
 *  (its MapServer description, read 2026-11-24: a fused cache of 256 px
 *  tiles in WKID 102100, levels 0 to 23, "visible to the 1:9,028 zoom
 *  scale", which is level 16; the drop zone's tile answered with a JPEG at
 *  each of levels 12 to 16). Loaded as <img>, so no CORS is needed; the
 *  CSP's img-src names the host, which a test holds to `origin`. */
export const DZ_IMAGERY_TILES = {
  origin: 'https://basemap.nationalmap.gov',
  url: (z: number, y: number, x: number): string =>
    `https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/${z}/${y}/${x}`,
  minZoom: 12,
  // One step in from the image's opening zoom and no further: at 16 the
  // landing area, 1,100 ft from the GPS point at the centre, is out of the
  // frame, and the caption would name a ring that is not there.
  maxZoom: 15,
} as const;

/** A link on the Pilots tab's resources card: where a pilot briefs from. */
export interface PilotLink {
  label: string;
  url: string;
  /** What the page is for, in a line. */
  note: string;
}

/** The stations of the Nearby METARs card (config/site.ts). All six
 *  answered aviationweather.gov's METAR API on 2026-10-03. */
const NEARBY_METAR_IDS = NEARBY_METAR_STATIONS.map((s) => s.id);

/**
 * The briefing services, each opened from here on 2026-10-03 unless its note
 * in this comment says otherwise. NOTAM Search answered the sandbox with an
 * Akamai "Access Denied" (it refuses scripts), so that page was not seen;
 * the address is FAA's NOTAM Search. G-AIRMETs are not listed on their own:
 * aviationweather.gov refused /gairmet, and the GFA carries the same AIRMETs.
 * 1-800-WX-BRIEF is not listed because it could not be opened from here.
 *
 * Opened on the drop zone where the service allows (2026-10-08):
 * - The GFA and the SIGMET map take `center=lat,lon&zoom=N`, the form
 *   aviationweather.gov's own "jump to station" builds (its init script),
 *   and a Chromium given the live site opened both centred on these
 *   coordinates at that zoom. Each names its tab (`gairmet`, `sigmet`): the
 *   GFA otherwise opens on the visitor's last one, so after the SIGMET
 *   link the GFA link would open on SIGMETs too. The page at
 *   /sigmet/ is AWC's "SIGMET Preview" for signed-in collaborators (their
 *   Outreach menu), not the public map, and asked for a login.
 * - The Chart Supplement's search takes the edition (`cycle`) and an
 *   identifier. NE69 is a private-use field with no entry (the search
 *   answers 500), so the link opens Plattsmouth's, the nearest public
 *   airport, in the current edition (`chartSupplementCycle`, whose
 *   numbering is an inference that the daily live run checks).
 */
export function pilotLinks(now: number): PilotLink[] {
  const { lat, lon } = SITE.dz;
  const station = SITE.metarStation.id;
  return [
    {
      label: 'NOTAM Search (FAA)',
      url: 'https://notams.aim.faa.gov/notamSearch/',
      note: 'NOTAMs for KPMV and the airports around the drop zone.',
    },
    {
      label: 'TFRs (FAA)',
      url: 'https://tfr.faa.gov/',
      note: 'Temporary flight restrictions, list and map.',
    },
    {
      label: 'Nearby METARs (aviationweather.gov)',
      url: `https://aviationweather.gov/data/metar/?ids=${NEARBY_METAR_IDS.join(',')}&hours=0`,
      note: `The latest reports at ${NEARBY_METAR_IDS.join(', ')}.`,
    },
    {
      label: 'PIREPs (aviationweather.gov)',
      url: `https://aviationweather.gov/data/pirep/?id=${SITE.metarStation.id}&distance=100`,
      note: `Pilot reports within 100 nm of ${SITE.metarStation.id}.`,
    },
    {
      label: 'Graphical Forecasts for Aviation (aviationweather.gov)',
      url: `https://aviationweather.gov/gfa/?tab=gairmet&center=${lat},${lon}&zoom=8`,
      note: 'G-AIRMETs (icing, turbulence, low ceilings) on a map centred on the drop zone; its tabs switch to clouds, winds, and the rest.',
    },
    {
      label: 'SIGMETs (aviationweather.gov)',
      url: `https://aviationweather.gov/gfa/?tab=sigmet&center=${lat},${lon}&zoom=7`,
      note: 'SIGMETs and convective SIGMETs in force, centred on the drop zone.',
    },
    {
      label: 'Chart Supplement (FAA)',
      url: `https://www.faa.gov/air_traffic/flight_info/aeronav/digital_products/dafd/search/results/?cycle=${chartSupplementCycle(now).id}&ident=${station}`,
      note: `Plattsmouth (${station}), the nearest public airport; ${SITE.dz.icao} is private-use and has no entry.`,
    },
  ];
}

/** Which of a card's sources answered: its usual one, its fallback, or
 *  neither (nothing loaded yet, or both failed). */
export type SourceInUse = 'usual' | 'fallback' | null;

/** The outlook's day-row source, as its Data line reads it. */
export function dailySourceInUse(source: DailySource | null | undefined): SourceInUse {
  return source === 'open-meteo' ? 'usual' : source === 'nws-gridpoint' ? 'fallback' : null;
}

/** The winds-aloft source, as the Data line of the two cards built on it
 *  (Winds aloft, Drift) reads it. It has no fallback since 2026-11-23. */
export function windsAloftSourceInUse(source: WindsAloftSource | null | undefined): SourceInUse {
  return source === 'open-meteo' ? 'usual' : null;
}
