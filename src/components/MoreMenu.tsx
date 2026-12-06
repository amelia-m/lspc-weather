import { VIEW_HASH, VIEW_LABEL } from '../config/views';
import { PageLink } from './AppFooter';
import { Panel } from './common/Panel';
import { SITE_PAGES } from './sitePages';
import { DzLinks } from './DzLinks';

/**
 * The trial layout's "More" page (option C): what is not today's weather
 * for a jumper. The two tabs the standard layout keeps beside Jumpers,
 * then the pages behind the dashboard, each with the line that says what it
 * is. The pages come from `SITE_PAGES`, the list the footer and `#about`
 * read, so a page added there is here too. Under it, the drop zone's own
 * pages (`DzLinks`), which the standard layout shows on `#about`.
 */
export function MoreMenu(): JSX.Element {
  return (
    <>
      <Panel title="More" subtitle="what is not today’s weather">
        <ul className="more-menu">
          <li>
            <a href={VIEW_HASH.pilots}>{VIEW_LABEL.pilots}</a>
            <span className="muted small">: the TAF, the sectional, density altitude, and the briefing links.</span>
          </li>
          <li>
            <a href={VIEW_HASH.canopy}>{VIEW_LABEL.canopy}</a>
            <span className="muted small">: exit weight and wing loading, and USPA’s Canopy Risk Quotient.</span>
          </li>
          <li>
            <a href="#about">About this site</a>
            <span className="muted small">: where the data come from, and who makes it.</span>
          </li>
          {SITE_PAGES.map((page) => (
            <li key={page.href}>
              <PageLink page={page} />
              <span className="muted small">: {page.about}</span>
            </li>
          ))}
        </ul>
      </Panel>
      <DzLinks />
    </>
  );
}
