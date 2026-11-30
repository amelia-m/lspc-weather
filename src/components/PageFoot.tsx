import { SHARE_PAGE } from './sitePages';

/**
 * The foot of a page that renders in place of the dashboard: the way back,
 * and the Share page (the maintainer, 2026-11-30: a QR code of the site
 * that anyone can open from any page). These pages do not carry the
 * dashboard's footer with its list of pages, so without this the code
 * would be two taps away from them. One component, so a page added later
 * gets both links by using it. The Share page itself passes `share={false}`:
 * a link to the page one is on goes nowhere.
 */
export function PageFoot({ share = true }: { share?: boolean }): JSX.Element {
  return (
    <footer className="app-foot">
      <a href="#">← Back to the dashboard</a>
      {share && (
        <>
          {' · '}
          <a href={SHARE_PAGE.href}>{SHARE_PAGE.label}</a>
        </>
      )}
    </footer>
  );
}
