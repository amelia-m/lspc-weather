import type { Advisory } from '../domain/types';

/**
 * Which cards each tab of the dashboard shows, in order.
 *
 * Jumpers opens on the ground wind against the limit, then the hourly wind
 * chart, the winds aloft and drift, conditions now, and the rest of the
 * day's planning. Pilots gathers what the jump pilot plans the load on: the
 * sectional, the terminal forecast, density altitude for the climb, winds
 * aloft for the jump run, and links to the services a pilot briefs from.
 * Cards both read from (conditions now, sky, winds aloft, daylight, radar)
 * appear on both. The advisories and Data health sit outside the grid and
 * show on both; the wind-limit profile and the threshold settings are the
 * Jumpers tab's only (`VIEW_USES_PROFILE`).
 *
 * Canopy (the maintainer, 2026-11-25) holds what is about the wing and not
 * the weather: the exit weight and wing loading card, moved off the foot of
 * the Jumpers tab, and the pointer to USPA's Canopy Risk Quotient. Nothing
 * on it reads the weather, so it carries no advisory list and no Data
 * health (`VIEW_SHOWS_WEATHER`).
 *
 * Order is the reading order on a phone, where the grid is one column; at
 * wider widths MasonryGrid packs cards into the shortest column.
 */
export type View = 'jumpers' | 'pilots' | 'canopy';

export type CardId =
  | 'metar'
  | 'ceilingSky'
  | 'windsAloft'
  | 'drift'
  | 'hourly'
  | 'daily'
  | 'precip'
  | 'densityAltitude'
  | 'sun'
  | 'radar'
  | 'sectional'
  | 'taf'
  | 'pilotLinks'
  | 'nearbyMetars'
  | 'wingLoading'
  | 'canopyRisk';

export const VIEW_CARDS: Readonly<Record<View, readonly CardId[]>> = {
  // The Wind card first (the maintainer, 2026-12-04: the Surface wind card
  // rolled into Winds aloft, which leads): the observed ground wind against
  // its limit, the reading the day's first decision turns on (2026-10-10),
  // then the forecast winds through the climb and freefall. Drift directly
  // after it: it works from the hour that card's buttons step to, and on a
  // phone a card further down would change off screen. Then the hourly wind
  // chart, the rest of now (conditions, sky), planning (outlook, precip),
  // daylight and radar.
  jumpers: ['windsAloft', 'drift', 'hourly', 'metar', 'ceilingSky', 'daily', 'precip', 'sun', 'radar'],
  // Now (conditions, sky, the airports around), then the chart and the
  // forecast for the flight (sectional, TAF), the climb and the jump run
  // (density altitude, winds aloft), then daylight, radar, and the briefing
  // links.
  pilots: [
    'metar',
    'ceilingSky',
    'nearbyMetars',
    'sectional',
    'taf',
    'densityAltitude',
    'windsAloft',
    'sun',
    'radar',
    'pilotLinks',
  ],
  // The reader's own figures first, then the pointer to USPA's.
  canopy: ['wingLoading', 'canopyRisk'],
};

export const VIEW_LABEL: Readonly<Record<View, string>> = {
  jumpers: 'Jumpers',
  pilots: 'Pilots',
  canopy: 'Canopy',
};

/** The hash that selects each view: none for Jumpers, so the page's plain
 *  address keeps opening the dashboard it always has. */
export const VIEW_HASH: Readonly<Record<View, string>> = {
  jumpers: '',
  pilots: '#pilots',
  canopy: '#canopy',
};

/**
 * Whether the tab shows the wind-limit profile (Student or Licensed; for a
 * student, USPA BSR or the LSPC waiver and its tier) and the threshold settings. The profile picks a jumper's
 * ground-wind limit; the Pilots tab shows no card that reads it, and the
 * flags it drives in the advisory list (on the report and on the forecast)
 * are left off that tab
 * (`JUMPER_ONLY_ADVISORIES`). Offering it there would ask a pilot which
 * jumper they are. The settings go with it, and the Pilots list fires on the
 * published figures, not on edits made on the Jumpers tab (App.tsx).
 */
export const VIEW_USES_PROFILE: Readonly<Record<View, boolean>> = {
  jumpers: true,
  pilots: false,
  canopy: false,
};

/**
 * Whether the tab shows anything read from the weather. Where it does not
 * (Canopy), the advisory list, Data health, and the wind-speed unit switch
 * are left off: flags about the wind beside a wing-loading sum would read
 * as bearing on it, and a list with the jumper flags filtered out (as on
 * Pilots) would read as an all-clear on a tab that shows no weather at all.
 */
export const VIEW_SHOWS_WEATHER: Readonly<Record<View, boolean>> = {
  jumpers: true,
  pilots: true,
  canopy: false,
};

/** A page of the app by its address: the dashboard's Pilots and Canopy tabs
 *  and the pages behind the dashboard. The Jumpers tab is the plain
 *  address and has no route. */
export type Route = 'citations' | 'parity' | 'wind-errors' | 'winds-method' | 'about' | 'share' | 'pilots' | 'canopy';

/** The route an address's `#` part names; null for the plain address and
 *  for any hash that is not a page (a card's anchor, a place of the trial
 *  layout), which is the Jumpers tab. */
export function routeOf(hash: string): Route | null {
  if (hash === '#citations') return 'citations';
  if (hash === '#parity') return 'parity';
  if (hash === '#wind-errors') return 'wind-errors';
  if (hash === '#winds-method') return 'winds-method';
  if (hash === '#about') return 'about';
  if (hash === '#share') return 'share';
  if (hash === VIEW_HASH.pilots) return 'pilots';
  if (hash === VIEW_HASH.canopy) return 'canopy';
  return null;
}

/** Whether the page at a route draws anything from the weather feeds, and so
 *  whether the app fetches them there (the maintainer, 2026-12-06: "yes" to
 *  skipping the fetch on pages that show none). The dashboard's tabs answer
 *  by `VIEW_SHOWS_WEATHER`; `null` is the plain address, the Jumpers tab (and
 *  every page of the trial layout but its Pilots and Canopy). Any other
 *  route is a page behind the dashboard (#citations, #parity, #wind-errors,
 *  #winds-method, #about, #share), which reads files of its own and no
 *  weather. Until then every page asked for all of it: 10.6 of the reader's
 *  Open-Meteo calls a visit, and 66 requests in a live-site run where 24
 *  were for pages that showed the answer. */
export function routeShowsWeather(route: string | null): boolean {
  if (route === null) return VIEW_SHOWS_WEATHER.jumpers;
  return Object.prototype.hasOwnProperty.call(VIEW_SHOWS_WEATHER, route) && VIEW_SHOWS_WEATHER[route as View];
}

/** The advisories that are jumper limits: the ground wind against the
 *  profile's limit (the BSR's student figure or the club waiver's) and the
 *  waiver's gust ceiling, and the same two against the forecast. Not aircraft limits, so off the Pilots tab, which
 *  says where they are instead. Visibility (14 CFR 105.17 binds the pilot
 *  dropping jumpers too), flight category, thunderstorms, and night stay. */
export const JUMPER_ONLY_ADVISORIES: readonly string[] = ['surface-wind', 'gust-limit', 'forecast-wind', 'forecast-gust'];

/** The advisory list as the tab shows it. */
export function advisoriesFor(view: View, advisories: readonly Advisory[]): Advisory[] {
  return VIEW_USES_PROFILE[view] ? [...advisories] : advisories.filter((a) => !JUMPER_ONLY_ADVISORIES.includes(a.id));
}
