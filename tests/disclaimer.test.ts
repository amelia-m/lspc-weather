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

  it('keeps who has not endorsed it, that no instructor has signed off its rules, that it decides nothing, and who decides outside the closed section', () => {
    expect(shown).toContain('<strong>Not endorsed by USPA, LSPC, or by any instructor or S&amp;TA</strong>');
    // Not "licensed professional" (the maintainer, 2026-11-30): a licensed
    // skydiver is not who the note means.
    expect(html).not.toMatch(/licensed professional/i);
    expect(shown).toContain('it does not decide whether it is safe to jump');
    // A reading is not a sign-off, and CLAUDE.md says the difference is not a
    // detail to smooth over: it stays in view, in the shorter note's words
    // (the maintainer, 2026-12-06: "reduce redundancy").
    expect(text(shown!)).toContain('and no instructor has signed off its cited rules (the citations page lists them).');
    expect(shown).toContain('href="#citations"');
    expect(text(withoutGlossaryLinks(shown!))).toContain('Confirm with the drop zone’s staff, the S&amp;TA, and the pilot in command.');
    // What the shorter note dropped stays dropped.
    for (const gone of ['In development', 'Advisory only', 'verify each against its source']) expect(html).not.toContain(gone);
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

  it('shows a reader with nothing stored the note in full, as a pop-up over the page, with the button that closes it', () => {
    // Node has no localStorage, which is the browser that refuses storage.
    const first = renderToStaticMarkup(createElement(DashboardDisclaimer));
    // The maintainer, 2026-12-06: a pop-up is noticed as a piece apart from
    // the page. A dialog, modal, named, holding the whole note.
    expect(first).toMatch(/^<div class="disclaimer-modal" role="dialog" aria-modal="true" aria-label="About this page"><div class="disclaimer">/);
    expect(first).toContain('no instructor has signed off its cited rules');
    expect(first).toContain('<details class="disclaimer-more">');
    expect(first).toContain('<button type="button" class="disclaimer-button">Got it, hide notice for 90 days</button>');
    expect(first).not.toContain('Read in full');
    // Only that button closes it: no close mark, no second button.
    expect(first.match(/<button/g)).toHaveLength(1);
  });

  it('leaves the one line in the page, not in a pop-up', () => {
    expect(line).toMatch(/^<div class="disclaimer disclaimer-short">/);
    expect(line).not.toContain('disclaimer-modal');
    expect(line).not.toContain('role="dialog"');
  });

  it('says on the button what the tap does and for how long, by the period a tap is held, and nothing under it', () => {
    // The maintainer, 2026-12-02: "Got it" alone did not say what it did;
    // 2026-12-06, her words for the pop-up's button. The days on it are the
    // period itself, so a changed period cannot leave it saying the old one.
    expect(DISCLAIMER_ACK_LABEL).toBe(`Got it, hide notice for ${DISCLAIMER_RETURNS_AFTER_DAYS} days`);
    const full = renderToStaticMarkup(createElement(DisclaimerFull, { onGotIt: noop }));
    const act = full.slice(full.indexOf('<p class="disclaimer-act">'));
    expect(act).toContain(`>${DISCLAIMER_ACK_LABEL}</button>`);
    expect(act).not.toContain('Acknowledge');
    // The sentence that stood under the button went with the banner.
    expect(act.replace(/<[^>]+>/g, '')).toBe(DISCLAIMER_ACK_LABEL);
  });

  it('keeps on the one line who has not endorsed it, that it does not decide, and where the observations are taken', () => {
    expect(line).toContain('<strong>Not endorsed by USPA, LSPC, or by any instructor or S&amp;TA.</strong>');
    expect(line).toContain('It does not decide whether it is safe to jump.');
    expect(text(line)).toContain(station);
    expect(line).toContain(', <strong>not at the drop zone</strong>.');
  });

  it('puts nothing of the one line in a fold, and offers the full note from it', () => {
    expect(line).not.toContain('<details');
    expect(line).toMatch(/<button type="button" class="disclaimer-link">Read in full<\/button>/);
    expect(line).not.toContain('Got it');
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
      wording: '2026-12-06',
      sha: '49bc44253fc78a1bb466aa10c02e4255216f0a9d8a5113843f25c3cf396cfcf6',
    });
  });
});
