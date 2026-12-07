import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { isBetaPath, placeOf, standardHash, trialHash, trialPageOf, PLACE_IDS } from '../src/domain/trialNav';
import { PLACES, trialCards } from '../src/config/places';
import { VIEW_CARDS, type CardId } from '../src/config/views';
import { CITATIONS } from '../src/config/thresholds';
import { SITE_PAGES } from '../src/components/sitePages';
import { FlagBar } from '../src/components/FlagBar';
import { PlaceBar } from '../src/components/PlaceBar';
import { MoreMenu } from '../src/components/MoreMenu';
import { TrialLayout } from '../src/components/TrialLayout';
import { AboutPage } from '../src/components/AboutPage';
import { DzLinks } from '../src/components/DzLinks';
import { DZ_LINKS } from '../src/config/dzLinks';
import { AppFooter } from '../src/components/AppFooter';
import type { Advisory } from '../src/domain/types';

/* The trial layout (the maintainer, 2026-11-30: "Build option C at beta with
 * the expandable flag bar"): five short pages on a bottom bar, served from
 * beta/. docs/mockups/layout-options-2026-11-25.html, C. */

describe('the trial layout’s addresses', () => {
  it('is the site’s beta folder, with or without its index file, and nothing else', () => {
    for (const p of ['/lspc-weather/beta/', '/lspc-weather/beta', '/lspc-weather/beta/index.html', '/beta/']) {
      expect(isBetaPath(p), p).toBe(true);
    }
    for (const p of ['/lspc-weather/', '/lspc-weather/index.html', '/', '/lspc-weather/ceiling-errors/index.html', '/lspc-weather/beta/x', '/lspc-weather/betamax/', '/alphabeta']) {
      expect(isBetaPath(p), p).toBe(false);
    }
  });

  it('opens Now from the plain address and from one it does not know, and each page from its own', () => {
    expect(trialPageOf('')).toBe('now');
    expect(trialPageOf('#')).toBe('now');
    // A stale or mistyped link still lands on the flags and the wind.
    expect(trialPageOf('#wind')).toBe('now');
    for (const page of ['aloft', 'sky', 'outlook', 'more', 'pilots', 'canopy'] as const) {
      expect(trialPageOf(trialHash(page))).toBe(page);
    }
    expect(trialHash('now')).toBe('');
  });

  it('marks More while Pilots or Canopy is open, and sends each page to the same thing on the standard layout', () => {
    expect(placeOf('pilots')).toBe('more');
    expect(placeOf('canopy')).toBe('more');
    expect(placeOf('sky')).toBe('sky');
    // The two tabs keep their addresses; the four weather pages are the Jumpers tab.
    expect(standardHash('pilots')).toBe('#pilots');
    expect(standardHash('canopy')).toBe('#canopy');
    for (const page of ['now', 'aloft', 'sky', 'outlook', 'more'] as const) expect(standardHash(page)).toBe('');
  });
});

describe('the five places', () => {
  it('are the bar’s five, in order, and together hold the Jumpers tab’s cards, each once', () => {
    expect(PLACES.map((p) => p.id)).toEqual([...PLACE_IDS]);
    const held = PLACES.flatMap((p) => p.cards);
    expect([...held].sort()).toEqual([...VIEW_CARDS.jumpers].sort());
    expect(new Set(held).size).toBe(held.length);
    expect(trialCards('more')).toEqual([]);
  });

  it('keep the two cards that share an hour on one page', () => {
    // The Drift card works from the hour the Wind card's buttons step to;
    // both lead Now since 2026-12-04.
    expect(trialCards('now').slice(0, 2)).toEqual(['windsAloft', 'drift']);
  });

  it('give Pilots and Canopy their tabs’ whole lists', () => {
    expect(trialCards('pilots')).toEqual(VIEW_CARDS.pilots);
    expect(trialCards('canopy')).toEqual(VIEW_CARDS.canopy);
  });
});

const NOW = Date.parse('2026-11-21T20:00:00Z');
const REPORT = { station: 'KPMV', observedAt: NOW - 5 * 60_000 };
const wind: Advisory = {
  id: 'surface-wind',
  level: 'caution',
  basis: 'report',
  metric: 'Surface wind',
  value: '12 kt (14 mph), gusting 22 kt',
  guidance: 'USPA BSR maximum ground winds for solo students: 14 mph.',
  citations: [CITATIONS.uspaStudentWinds],
};
const forecast: Advisory = { ...wind, id: 'forecast-wind', level: 'forecast', basis: 'forecast', metric: 'Forecast wind', value: '2pm–3am, to 22 kt' };

/** The bar's markup, split at the end of its summary: what shows closed,
 *  and what opens. */
function bar(props: Partial<Parameters<typeof FlagBar>[0]> = {}): { html: string; closed: string; opened: string } {
  const html = renderToStaticMarkup(
    createElement(FlagBar, { advisories: [wind, forecast], profile: 'Student', hasWindLimit: true, report: REPORT, now: NOW, ...props }),
  );
  // The bar's own summary is the first; each flag in the list has one too.
  const at = html.indexOf('</summary>');
  return { html, closed: html.slice(0, at), opened: html.slice(at) };
}

describe('the flag bar', () => {
  it('closed, names every flag with its level and figure: never a bare count', () => {
    const { html, closed } = bar();
    expect(html.startsWith('<details class="flag-bar">')).toBe(true);
    expect(closed).toContain('2 flags');
    expect(closed).toContain('<span class="advisory-badge badge-caution">Caution</span>');
    expect(closed).toContain('Surface wind');
    expect(closed).toContain('12 kt (14 mph), gusting 22 kt');
    expect(closed).toContain('<span class="advisory-badge badge-forecast">Forecast</span>');
    expect(closed).toContain('2pm–3am, to 22 kt');
    expect(closed).toContain('Latest report');
    expect(closed).toContain('5 min ago');
  });

  it('opens onto the list itself, with the rule and the source of each flag', () => {
    const { closed, opened } = bar();
    expect(opened).toContain('Not a go/no-go call. You decide.');
    expect(opened).toContain('USPA BSR maximum ground winds for solo students: 14 mph.');
    expect(opened).toContain(`href="${CITATIONS.uspaStudentWinds.url}"`);
    // The rule is behind the tap; the flag is not.
    expect(closed).not.toContain('USPA BSR maximum ground winds');
  });

  it('is open on arrival only where it is told to be', () => {
    expect(bar({ defaultOpen: true }).html.startsWith('<details class="flag-bar" open="">')).toBe(true);
    expect(bar().html).not.toContain('open=""');
  });

  it('with nothing firing, still says closed that the list is not clearance and what it cannot cover', () => {
    const licensed = bar({ advisories: [], profile: 'Licensed', hasWindLimit: false }).closed;
    expect(licensed).toContain('No flags from the available data');
    expect(licensed).toContain('Surface wind is not flagged at any speed on the Licensed profile');
    expect(licensed).toContain('This is not clearance to jump. Use your own judgment, and follow the drop zone’s guidance and USPA’s Basic Safety Requirements.');
    expect(licensed).not.toContain('instructor');
    // A profile with a limit has no such gap to name. A student is sent to
    // their instructor (the maintainer, 2026-12-04).
    const student = bar({ advisories: [], student: true }).closed;
    expect(student).toContain('This is not clearance to jump. Check with your instructor, and follow the drop zone’s guidance and USPA’s Basic Safety Requirements.');
    // The Pilots list sends nobody to an instructor or their own judgment:
    // the pilot in command decides, as its own sentence says.
    const pilots = bar({ advisories: [], forPilots: true }).closed;
    expect(pilots).toContain('This is not clearance to fly the load.');
    expect(pilots).not.toContain('Basic Safety Requirements');
    expect(student).not.toContain('is not flagged at any speed');
  });

  it('names the gap beside flags too: a gust ceiling alone leaves the steady wind unflagged', () => {
    expect(bar({ advisories: [wind], hasWindLimit: false, profile: 'Licensed' }).closed).toContain(
      'Surface wind is not flagged at any speed on the Licensed profile',
    );
  });

  it('on the Pilots page says closed that jumper wind limits are left out, and whose call the load is', () => {
    const { closed } = bar({ advisories: [], forPilots: true });
    expect(closed).toContain('Jumper wind limits are not flagged here.');
    expect(closed).toContain('This is not clearance to fly the load.');
    expect(closed).not.toContain('clearance to jump');
  });

  it('says closed that the flags fire at edited figures, and that reports are overdue', () => {
    expect(bar({ editedLimits: ['wind caution'] }).closed).toContain('Flags fire at figures edited in Settings (wind caution), not the published ones.');
    const late = bar({ report: { station: 'KPMV', observedAt: NOW - 75 * 60_000 } }).closed;
    expect(late).toContain('KPMV usually reports every 20 minutes.');
    expect(late).toContain('at least one later report has not arrived');
    // On time, no such line.
    expect(bar().closed).not.toContain('usually reports every');
  });
});

describe('the trial’s bar and menu', () => {
  it('links each place by its own address and marks the current one', () => {
    const html = renderToStaticMarkup(createElement(PlaceBar, { current: 'aloft' }));
    expect(html.match(/<a /g)).toHaveLength(5);
    expect(html).toContain('<a href="#"><svg');
    expect(html).toContain('<a href="#aloft" aria-current="page">');
    expect(html).toContain('<a href="#more">');
    for (const label of ['Now', 'Hourly', 'Sky', 'Outlook', 'More']) expect(html).toContain(`</svg>${label}</a>`);
  });

  it('lists the two tabs and every page behind the dashboard, each with what it is', () => {
    const html = renderToStaticMarkup(createElement(MoreMenu));
    expect(html).toContain('<a href="#pilots">Pilots</a>');
    expect(html).toContain('<a href="#canopy">Canopy</a>');
    expect(html).toContain('<a href="#about">About this site</a>');
    for (const page of SITE_PAGES) {
      expect(html).toContain(page.label.replace(/&/g, '&amp;'));
      expect(html).toContain(page.about.replace(/’/g, '’'));
    }
  });
});

describe('a trial page', () => {
  const card = (id: CardId) => createElement('section', { 'data-test-card': id }, id);
  const cards = Object.fromEntries(
    [...VIEW_CARDS.jumpers, ...VIEW_CARDS.pilots, ...VIEW_CARDS.canopy].map((id) => [id, card(id)]),
  ) as Record<CardId, JSX.Element>;
  const flags = { advisories: [wind], profile: 'Student', hasWindLimit: true, report: REPORT, now: NOW };
  const page = (p: Parameters<typeof TrialLayout>[0]['page'], withFlags = true) =>
    renderToStaticMarkup(
      createElement(TrialLayout, {
        page: p,
        header: createElement('header', null, 'HEAD'),
        flags: withFlags ? flags : null,
        cards,
        settings: createElement('div', null, 'SETTINGS'),
        dataHealth: createElement('div', null, 'HEALTH'),
        base: '/lspc-weather/',
      }),
    );
  const shown = (html: string) => [...html.matchAll(/data-test-card="(\w+)"/g)].map((m) => m[1]);

  it('Now: the flags open, its three cards, and Settings at its foot', () => {
    const html = page('now');
    expect(html).toContain('<details class="flag-bar" open="">');
    expect(shown(html)).toEqual(['windsAloft', 'drift', 'metar']);
    expect(html).toContain('SETTINGS');
    expect(html).not.toContain('HEALTH');
    expect(html).toContain('<a href="#" aria-current="page">');
    expect(html).toContain('<a href="/lspc-weather/">The standard layout</a>');
  });

  it('Hourly (#aloft): the flags closed above its card, no Settings', () => {
    const html = page('aloft');
    expect(html).toContain('<details class="flag-bar">');
    expect(html.indexOf('flag-bar')).toBeLessThan(html.indexOf('data-test-card'));
    expect(shown(html)).toEqual(['hourly']);
    expect(html).not.toContain('SETTINGS');
  });

  it('More: the menu and Data health, no cards and no flag bar', () => {
    const html = page('more');
    expect(html).toContain('class="more-menu"');
    expect(html).toContain('HEALTH');
    expect(shown(html)).toEqual([]);
    expect(html).not.toContain('flag-bar');
  });

  it('Canopy: its cards with no flags, More marked, and the way back to the Canopy tab', () => {
    const html = page('canopy', false);
    expect(shown(html)).toEqual(['wingLoading', 'canopyRisk']);
    expect(html).not.toContain('flag-bar');
    expect(html).toContain('<a href="#more" aria-current="page">');
    expect(html).toContain('<a href="/lspc-weather/#canopy">The standard layout</a>');
  });

  it('keeps the disclaimer and the footer’s credit on every page', () => {
    for (const p of ['now', 'aloft', 'sky', 'outlook', 'more', 'pilots', 'canopy'] as const) {
      const html = page(p);
      expect(html, p).toContain('Not endorsed by USPA, LSPC, or by any instructor or S&amp;TA');
      expect(html, p).toContain('Open-Meteo');
    }
  });
});

/* The maintainer, 2026-11-30, asked whether the standard page should link
 * the trial: "y for now" to the About page only. A reader who goes looking
 * finds it; the dashboard, its footer, and the list of pages do not send a
 * first-timer into a layout still being settled. */
describe('where the standard pages link the trial', () => {
  it('links it from #about, saying it may change or go', () => {
    const about = renderToStaticMarkup(createElement(AboutPage));
    expect(about).toContain('<a href="/beta/">the trial layout</a>. It may change or go; this layout is the site.');
  });

  it('does not link it from the footer or list it among the pages', () => {
    expect(renderToStaticMarkup(createElement(AppFooter))).not.toMatch(/beta|trial/i);
    for (const page of SITE_PAGES) expect(`${page.href} ${page.label} ${page.about}`).not.toMatch(/beta|trial/i);
  });
});

/* The drop zone's own pages, "At the DZ" (the maintainer, 2026-11-30): links
 * to them on #about and on the trial's More page, and nothing copied from
 * them. */
describe('the drop zone’s own pages', () => {
  const link = (l: { url: string; label: string }) => `<a href="${l.url.replace(/&/g, '&amp;')}" target="_blank" rel="noopener noreferrer">${l.label}</a>`;

  it('lists each of the club’s links on #about, opening outside this site, and says whose pages they are', () => {
    const about = renderToStaticMarkup(createElement(AboutPage));
    expect(DZ_LINKS.length).toBeGreaterThan(0);
    for (const l of DZ_LINKS) expect(about, l.label).toContain(link(l));
    expect(about).toContain('>At the DZ</');
    expect(about).toContain('These are the drop zone’s pages, not this site’s, and nothing on them is copied here.');
  });

  it('lists them on the trial’s More page too', () => {
    const more = renderToStaticMarkup(createElement(MoreMenu));
    for (const l of DZ_LINKS) expect(more, l.label).toContain(link(l));
  });

  it('draws no card for a drop zone that lists none', () => {
    expect(renderToStaticMarkup(createElement(DzLinks, { links: [] }))).toBe('');
  });

  it('leaves them out of the footer, which is not to grow', () => {
    const footer = renderToStaticMarkup(createElement(AppFooter));
    for (const l of DZ_LINKS) expect(footer, l.label).not.toContain(l.url);
  });
});

