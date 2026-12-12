import { SITE_PAGES } from './sitePages';
import { PageLink } from './AppFooter';
import { OpenMeteoCredit } from './OpenMeteoCredit';
import { Panel } from './common/Panel';
import { PageFoot } from './PageFoot';
import { DzLinks } from './DzLinks';
import { SourceLink } from './common/SourceLink';
import { resolveThresholds } from '../config/thresholds';
import { lowerLimitPublished, windBandUse, withNotHere } from '../domain/advisories';

/**
 * About this site (`#about`, since 2026-11-25): what belongs to no one card
 * or page. The maintainer, that day, of the dashboard's footer: "this block
 * is getting huge", and of the three options put to her, names only in the
 * footer and a small About page. So this page holds the full statement of
 * Open-Meteo's credit and what the dashboard changes in its data, the line
 * that says what each page behind the dashboard is, and who makes the site
 * and how. Nothing here is a reading of the weather, and the one limit named
 * is the one no card checks (below).
 */
/** The BSR's second student ground-wind figure, which the Student band, the
 *  flag, and the hourly chart's limit line do not check. It was in a fold
 *  under the chart's legend until 2026-12-12, when the maintainer moved it
 *  here ("does not need to be in the wind forecast card and can movve to
 *  about page/docs"). Built from the Student thresholds with the Wind card's
 *  own functions, in the source's unit, so the page cannot say the figure or
 *  the drop zone's dated fact differently from the card. */
function StudentSecondLimit(): JSX.Element | null {
  const t = resolveThresholds('student');
  const caveat = t.windBandCaveat;
  if (!caveat) return null;
  return (
    <Panel title="The student wind limit the dashboard does not check">
      <p className="muted small">
        {withNotHere(
          `${lowerLimitPublished(t, 'mph')} ${windBandUse(t, 'mph')}, and the hourly chart’s limit line is that figure too, so none of the three checks it.`,
          t,
        )}{' '}
        <SourceLink citation={caveat.citation} />
      </p>
    </Panel>
  );
}

/** Who the maintainer is to the sport, said on this page and nowhere else
 *  (her word, 2026-12-06, after "note that maintainer is a shiny new
 *  A-license?" and "just add my license # ... instead of date?" on a copy
 *  of this dashboard, About only, not the banner): a reader weighing the
 *  site should know its facts about the drop zone come from a new jumper,
 *  not from someone who instructs or holds a rating. The licence number is
 *  hers to publish: "It's not a secret." */
const MAINTAINER_STANDING =
  'The maintainer is a newly licensed skydiver (USPA A-126055), not an instructor, S&TA, or coach.';

export function AboutPage(): JSX.Element {
  return (
    <div className="app">
      <header className="app-head">
        <div>
          <h1>About this site</h1>
          <p className="app-sub">
            Where the data come from, the pages behind the dashboard, and who makes it ·{' '}
            <a href="#">back to the dashboard</a>
          </p>
        </div>
      </header>

      <Panel title="Where the data come from">
        <p className="muted small">
          Observations: Iowa Environmental Mesonet and NWS / NOAA (api.weather.gov). Each card names its own
          sources in its Data line.
        </p>
        <p className="muted small">
          <OpenMeteoCredit scope="dashboard" />
        </p>
      </Panel>

      <Panel title="The pages behind the dashboard">
        <ul className="about-pages">
          {SITE_PAGES.map((page) => (
            <li key={page.href}>
              <PageLink page={page} />
              <span className="muted small">: {page.about}</span>
            </li>
          ))}
        </ul>
      </Panel>

      <StudentSecondLimit />

      <DzLinks />

      {/* The trial layout (option C, src/domain/trialNav.ts) is linked from
          here and nowhere else on the standard pages (the maintainer,
          2026-11-30: "y for now" to the About page only): a reader who goes
          looking finds it, and a first-timer on the dashboard is not sent
          into a layout still being settled. */}
      <Panel title="A layout on trial">
        <p className="muted small">
          The same cards on five short pages, with a bar at the foot and the flags as one bar that opens:{' '}
          <a href={`${import.meta.env.BASE_URL}beta/`}>the trial layout</a>. It may change or go; this layout
          is the site.
        </p>
      </Panel>

      <Panel title="Who makes it, and how">
        <p className="muted small">
          Nearly all of this site was written by AI coding agents (Anthropic&rsquo;s Claude Code) at the
          maintainer&rsquo;s direction. She sets what it should do, decides what ships, and supplies the facts
          about the drop zone, which the cards date and attribute to her. The cited rules were read at their
          sources by the agents; no instructor or S&amp;TA has reviewed them, and the{' '}
          <a href="#citations">citations page</a> asks one to. {MAINTAINER_STANDING}
        </p>
      </Panel>

      <PageFoot />
    </div>
  );
}
