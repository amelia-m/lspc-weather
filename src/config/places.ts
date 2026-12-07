import type { PlaceId, TrialPage } from '../domain/trialNav';
import type { SectionIcon } from './sections';
import { VIEW_CARDS, type CardId } from './views';

/**
 * The trial layout's five places (option C, src/domain/trialNav.ts) and the
 * cards each holds. Together the four weather places hold the Jumpers tab's
 * cards, each once (a test holds that against `VIEW_CARDS.jumpers`), so
 * nothing on the standard page is missing from the trial.
 *
 * How they are grouped:
 * - Now: the Wind card (the ground wind against the limit, then the winds
 *   through the climb and freefall), the drift worked from the same hour
 *   (the two cards share an hour stepper, so they stay on one page), and
 *   the report itself. The flags open above them.
 * - Hourly: the day's wind, as the hourly chart.
 * - Sky: cloud, rain, and radar.
 * - Outlook: the days ahead and the daylight left.
 * - More: no cards; a menu of what is not today's weather.
 */
export interface Place {
  id: PlaceId;
  label: string;
  icon: SectionIcon;
  cards: readonly CardId[];
}

export const PLACES: readonly Place[] = [
  // The Wind card leads Now since 2026-12-04 (the maintainer: the Surface
  // wind card rolled into Winds aloft), with Drift, which shares its hour.
  // The second place is the hourly chart; its id and address stay
  // `aloft`/#aloft, so a saved link still opens a page.
  { id: 'now', label: 'Now', icon: 'now', cards: ['windsAloft', 'drift', 'metar'] },
  { id: 'aloft', label: 'Hourly', icon: 'chart', cards: ['hourly'] },
  { id: 'sky', label: 'Sky', icon: 'sky', cards: ['ceilingSky', 'precip', 'radar'] },
  { id: 'outlook', label: 'Outlook', icon: 'outlook', cards: ['daily', 'sun'] },
  { id: 'more', label: 'More', icon: 'more', cards: [] },
];

/** The cards a trial page shows: a place's, or the tab's whole list for the
 *  two tabs that open from More. */
export function trialCards(page: TrialPage): readonly CardId[] {
  if (page === 'pilots' || page === 'canopy') return VIEW_CARDS[page];
  return PLACES.find((p) => p.id === page)?.cards ?? [];
}
