import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AboutPage } from '../src/components/AboutPage';
import { DashboardDisclaimer, DisclaimerLine } from '../src/components/DashboardDisclaimer';

/* The maintainer, 2026-12-06: the About page says she is a newly licensed
 * skydiver, with her licence number, and not an instructor, S&TA, or coach.
 * About only: the banner on the dashboard does not carry it. */
describe('who makes the site, on the About page', () => {
  const about = renderToStaticMarkup(createElement(AboutPage));
  const card = about.slice(about.indexOf('Who makes it, and how'));

  it('says under "Who makes it, and how" what the maintainer is and is not', () => {
    expect(card).toContain('The maintainer is a newly licensed skydiver (USPA A-126055), not an instructor, S&amp;TA, or coach.');
    // After the sentence that no instructor or S&TA has reviewed the rules.
    expect(card.indexOf('newly licensed skydiver')).toBeGreaterThan(card.indexOf('asks one to.'));
  });

  it('is not said on the dashboard’s banner, in full or as one line', () => {
    for (const html of [
      renderToStaticMarkup(createElement(DashboardDisclaimer)),
      renderToStaticMarkup(createElement(DisclaimerLine, { onReadFull: () => {} })),
    ]) {
      expect(html).not.toContain('newly licensed');
      expect(html).not.toContain('A-126055');
    }
  });
});
