import { afterEach, describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import App from '../src/App';
import { CanopyPointer } from '../src/components/CanopyPointer';

/** The app as a static render at an address: no effect runs, so nothing is
 *  fetched, and the cards say they are waiting for data. */
function appAt(hash: string, pathname = '/'): string {
  vi.stubGlobal('window', { location: { hash, pathname } });
  return renderToStaticMarkup(createElement(App));
}

const LINE =
  '<p class="muted small canopy-pointer">Wing loading and USPA’s Canopy Risk Quotient are on the <a href="#canopy">Canopy tab</a>.</p>';

describe('the pointer to the Canopy tab', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('is one sentence with a link to the tab: no figure, and nothing of a flag or a card', () => {
    const html = renderToStaticMarkup(createElement(CanopyPointer));
    expect(html).toBe(LINE);
    expect(html).not.toMatch(/\d/);
    expect(html).not.toMatch(/advisory|panel|level|data-card/);
  });

  it('is at the foot of the Jumpers tab’s cards: after the grid, before Data health, once', () => {
    const html = appAt('');
    expect(html.split('canopy-pointer').length - 1).toBe(1);
    const at = html.indexOf(LINE);
    expect(at).toBeGreaterThan(html.lastIndexOf('data-card='));
    expect(at).toBeLessThan(html.indexOf('Data health'));
    expect(at).toBeLessThan(html.indexOf('class="app-foot"'));
  });

  it('is not on Pilots, not on the Canopy tab itself, and not on the trial layout’s pages', () => {
    for (const hash of ['#pilots', '#canopy']) expect(appAt(hash), hash).not.toContain('canopy-pointer');
    for (const hash of ['', '#aloft', '#more', '#canopy']) expect(appAt(hash, '/beta/'), `beta ${hash}`).not.toContain('canopy-pointer');
  });
});
