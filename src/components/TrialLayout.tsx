import { useEffect, type ComponentProps, type ReactNode } from 'react';
import { trialCards } from '../config/places';
import { VIEW_LABEL, type CardId } from '../config/views';
import { placeOf, standardHash, type TrialPage } from '../domain/trialNav';
import { AdvisoryPanel } from './AdvisoryPanel';
import { AppFooter } from './AppFooter';
import { CardAnchor } from './common/cardAnchor';
import { DashboardDisclaimer } from './DashboardDisclaimer';
import { FlagBar } from './FlagBar';
import { MasonryGrid } from './common/MasonryGrid';
import { MoreMenu } from './MoreMenu';
import { PlaceBar } from './PlaceBar';

/**
 * The trial layout (option C of docs/mockups/layout-options-2026-11-25.html,
 * the maintainer, 2026-11-30: "Build option C at beta with the expandable
 * flag bar"): five short pages on a bottom bar in place of one long page.
 *
 * What every page keeps, because the standard page's rules do not depend on
 * its length: the disclaimer, the flags above the cards on every page that
 * shows weather (as a bar that names each one, FlagBar; open on Now), each
 * card as it is on the standard page, and the footer with its credit line.
 * Settings is at the foot of Now, under the Surface wind card that points
 * to it; Data health and the Refresh button are on More, the one page with
 * no card to push down.
 *
 * App owns the state and builds the pieces; this only arranges them, so the
 * two layouts cannot drift in what a card is given.
 */
export function TrialLayout({
  page,
  header,
  flags,
  cards,
  settings,
  dataHealth,
  base,
}: {
  page: TrialPage;
  header: ReactNode;
  /** The flag list's own props, or null on a page that shows no weather
   *  (Canopy): wind flags beside a wing-loading sum would read as bearing
   *  on it. */
  flags: ComponentProps<typeof AdvisoryPanel> | null;
  cards: Readonly<Record<CardId, JSX.Element>>;
  settings: ReactNode;
  dataHealth: ReactNode;
  /** The site's base path, ending in a slash: the standard layout's address. */
  base: string;
}): JSX.Element {
  // A new page starts at its top: the address's `#` names no element, so
  // the browser would leave the reader as far down as the last page was.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);
  const ids = trialCards(page);
  const tab = page === 'pilots' || page === 'canopy' ? page : null;
  return (
    <div className="app has-section-bar trial">
      {header}
      <p className="trial-note muted small">
        Trial layout: five short pages on the bar{tab ? ` (${VIEW_LABEL[tab]} opens from More)` : ''}.{' '}
        <a href={`${base}${standardHash(page)}`}>The standard layout</a>
      </p>
      <DashboardDisclaimer />
      {page !== 'more' && flags && <FlagBar key={`flags-${page}`} defaultOpen={page === 'now'} {...flags} />}
      {page === 'more' ? (
        <>
          <MoreMenu />
          {dataHealth}
        </>
      ) : (
        // Keyed apart from the flag bar: two siblings with one key leave the
        // old page's nodes behind when the page changes.
        <MasonryGrid key={`cards-${page}`}>
          {ids.map((id) => (
            <CardAnchor.Provider key={id} value={id}>
              {cards[id]}
            </CardAnchor.Provider>
          ))}
        </MasonryGrid>
      )}
      {page === 'now' && settings}
      <AppFooter />
      <PlaceBar current={placeOf(page)} />
    </div>
  );
}
