/**
 * The trial layout's addresses: which address is the trial, and which of its
 * pages an address opens.
 *
 * The maintainer, 2026-11-30: "Build option C at beta with the expandable
 * flag bar" (option C of docs/mockups/layout-options-2026-11-25.html). C
 * replaces the one long page with five short ones on a bottom bar: Now,
 * Aloft, Sky, Outlook, and More. It is served from `beta/` beside the site
 * (the build copies the page there, vite.config.ts), as option B was while
 * it was tried, so the standard address is unchanged.
 *
 * Each page is an address, the `#` part: none for Now, so the trial's plain
 * address opens the flags and the surface wind, and `#pilots` and `#canopy`
 * as on the standard page, so a link to either lands on the same thing in
 * both layouts.
 *
 * Pure.
 */

/** Whether this address is the trial layout's: the site's `beta/` folder,
 *  with or without its index file or the closing slash. */
export function isBetaPath(pathname: string): boolean {
  return /\/beta(\/(index\.html)?)?$/.test(pathname);
}

/** The five places on the trial's bar. */
export const PLACE_IDS = ['now', 'aloft', 'sky', 'outlook', 'more'] as const;
export type PlaceId = (typeof PLACE_IDS)[number];

/** A page of the trial: a place on the bar, or one of the two tabs that
 *  open from More. */
export type TrialPage = PlaceId | 'pilots' | 'canopy';

const PAGE_OF_HASH: Readonly<Record<string, TrialPage>> = {
  '': 'now',
  '#': 'now',
  '#now': 'now',
  '#aloft': 'aloft',
  '#sky': 'sky',
  '#outlook': 'outlook',
  '#more': 'more',
  '#pilots': 'pilots',
  '#canopy': 'canopy',
};

/** The trial page an address's `#` part opens. Anything it does not know is
 *  Now: a mistyped or stale link still lands on the flags and the wind. */
export function trialPageOf(hash: string): TrialPage {
  return PAGE_OF_HASH[hash] ?? 'now';
}

/** The `#` part that opens a trial page: none for Now. */
export function trialHash(page: TrialPage): string {
  return page === 'now' ? '' : `#${page}`;
}

/** The place the bar marks while a page is open: Pilots and Canopy open
 *  from More, so More is where the reader is. */
export function placeOf(page: TrialPage): PlaceId {
  return page === 'pilots' || page === 'canopy' ? 'more' : page;
}

/** The standard layout's `#` part for the same thing: its tabs for Pilots
 *  and Canopy, and the Jumpers tab (none) for everything else, since the
 *  trial's four weather pages are that one tab. */
export function standardHash(page: TrialPage): string {
  return page === 'pilots' || page === 'canopy' ? `#${page}` : '';
}
