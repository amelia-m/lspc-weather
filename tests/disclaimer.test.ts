import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { DashboardDisclaimer, DisclaimerFull, DisclaimerLine } from '../src/components/DashboardDisclaimer';
import { DISCLAIMER_ACK_LABEL, DISCLAIMER_RETURNS_AFTER_DAYS, DISCLAIMER_WORDING } from '../src/domain/disclaimerSeen';
import { METAR_STATION_OFFSET, SITE } from '../src/config/site';
import { withoutGlossaryLinks } from './support/glossaryLinks';

/** The words alone: tags out, React's text separators out. */
const text = (html: string): string => html.replace(/<!-- -->/g, '').replace(/<[^>]+>/g, '');

/* The banner keeps in view what every reader needs before acting, and closes
 * the provenance behind it. renderToStaticMarkup runs no CSS, so "in view"
 * here means outside the <details>, and "closed" means no open attribute. */
describe('the dashboard banner', () => {
  const html = renderToStaticMarkup(createElement(DashboardDisclaimer));
  const [shown, more] = html.split('<details');

  it('keeps who has not endorsed it, that it decides nothing, that its limits are readings and not a sign-off, and who decides outside the closed section', () => {
    expect(shown).toContain('not endorsed or approved by USPA, LSPC, or any instructor or S&amp;TA.');
    // Not "licensed professional" (the maintainer, 2026-11-30): a licensed
    // skydiver is not who the note means.
    expect(html).not.toMatch(/licensed professional/i);
    expect(shown).toContain('it does not decide whether it is safe to jump');
    // A reading is not a sign-off, and CLAUDE.md says the difference is not a
    // detail to smooth over: it stays in view.
    expect(shown).toContain('not an instructor’s or S&amp;TA’s sign-off: verify each against its source');
    expect(shown).toContain('href="#citations"');
    expect(withoutGlossaryLinks(shown)).toContain('the S&amp;TA, and the pilot in command');
  });

  it('moves the reading dates and the photo of the sign into a section closed by default', () => {
    expect(more).toBeDefined();
    expect(more).not.toMatch(/^[^>]*\bopen\b/);
    for (const detail of ['2026-09-22 and 2026-09-23', 'undated photo of the posted sign']) {
      expect(more).toContain(detail);
      expect(shown).not.toContain(detail);
    }
  });

  it('keeps where the observations are taken in view, not in the closed section (the maintainer, 2026-11-24)', () => {
    const station = `Observations are from ${SITE.metarStation.id}, about ${Math.round(METAR_STATION_OFFSET.distanceMi)} mi ${METAR_STATION_OFFSET.compass}, not at the drop zone`;
    expect(text(shown!)).toContain(station);
    expect(more).not.toContain('Observations are from');
    // The phrase is bold (the maintainer, 2026-12-04, over an underline,
    // which would read as a fourth link in the note).
    expect(shown).toContain(', <strong>not at the drop zone</strong>; forecasts and winds are gridded to the drop zone.');
    expect(shown).not.toContain('<u>');
  });
});

/* The maintainer, 2026-11-30: in full until the reader taps the button, then
 * one line. Which of the two shows is src/domain/disclaimerSeen.ts (its own
 * tests); these are the two forms. */
describe('the banner in full and as one line', () => {
  const station = `Observations are from ${SITE.metarStation.id}, about ${Math.round(METAR_STATION_OFFSET.distanceMi)} mi ${METAR_STATION_OFFSET.compass}, not at the drop zone`;
  const noop = (): void => {};
  const line = renderToStaticMarkup(createElement(DisclaimerLine, { onReadFull: noop }));

  it('shows a reader with nothing stored the note in full, with the button that shortens it', () => {
    // Node has no localStorage, which is the browser that refuses storage.
    const first = renderToStaticMarkup(createElement(DashboardDisclaimer));
    expect(first).toContain('verify each against its source');
    expect(first).toContain('<details class="disclaimer-more">');
    expect(first).toContain('<button type="button" class="disclaimer-button">Acknowledge and dismiss for 90 days</button>');
    expect(first).not.toContain('Read in full');
  });

  it('says on the button what the tap does and for how long, by the period a tap is held, and under it that one line stays', () => {
    // The maintainer, 2026-12-02: "Got it" did not say what it did. The
    // days on the button and in the sentence are the period itself, so a
    // changed period cannot leave either saying the old one.
    expect(DISCLAIMER_ACK_LABEL).toBe(`Acknowledge and dismiss for ${DISCLAIMER_RETURNS_AFTER_DAYS} days`);
    const full = renderToStaticMarkup(createElement(DisclaimerFull, { onGotIt: noop }));
    const act = full.slice(full.indexOf('<p class="disclaimer-act">'));
    expect(act).toContain(`>${DISCLAIMER_ACK_LABEL}</button>`);
    expect(act).not.toContain('Got it');
    // "Dismiss" alone would say the note goes; a line of it stays, and it
    // is back in full when its words change.
    expect(act.replace(/<[^>]+>/g, '')).toContain(
      `This shortens the note to one line in this browser. The full note returns after ${DISCLAIMER_RETURNS_AFTER_DAYS} days, or sooner if its words change.`,
    );
  });

  it('keeps on the one line who has not endorsed it, that it does not decide, and where the observations are taken', () => {
    expect(line).toContain('In development: not endorsed by USPA or LSPC.');
    expect(line).toContain('It does not decide whether it is safe to jump.');
    expect(text(line)).toContain(station);
    expect(line).toContain(', <strong>not at the drop zone</strong>.');
  });

  it('puts nothing of the one line in a fold, and offers the full note from it', () => {
    expect(line).not.toContain('<details');
    expect(line).toMatch(/<button type="button" class="disclaimer-link">Read in full<\/button>/);
    expect(line).not.toContain('Acknowledge');
  });

  it('draws the full note with no button where there is nothing to tap for', () => {
    expect(renderToStaticMarkup(createElement(DisclaimerFull))).not.toContain('<button');
  });

  it('holds the words in view to the date a tap is recorded against: reword them and the date has to move', async () => {
    // Node's own module, reached as tests/profileSelector.test.ts reaches
    // the file system: the app's TypeScript settings carry no Node types.
    const { createHash } = (await import(/* @vite-ignore */ 'node:' + 'crypto')) as {
      createHash: (algorithm: string) => { update: (text: string) => { digest: (encoding: string) => string } };
    };
    // A tap on the button is a tap on these words. When they change, move
    // DISCLAIMER_WORDING to the day of the change (every reader then sees
    // the note in full again) and put the new fingerprint here beside it.
    const [inView] = renderToStaticMarkup(createElement(DisclaimerFull)).split('<details');
    const words = inView!.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    const sha = createHash('sha256').update(words).digest('hex');
    expect({ wording: DISCLAIMER_WORDING, sha }).toEqual({
      wording: '2026-12-04',
      sha: '2d07c358df3b3cf8eaf6d6be8438c831c477bac63d4f2009b9d2dd23433972c5',
    });
  });
});
