import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import viteConfig from '../vite.config.ts?raw';
import App from '../src/App';
import { countPage } from '../src/api/pageCount';
import { AboutPage } from '../src/components/AboutPage';
import { AppFooter } from '../src/components/AppFooter';
import { CitationsPage } from '../src/components/CitationsPage';
import { ParityPage } from '../src/components/ParityPage';
import { SharePage } from '../src/components/SharePage';
import { WindErrorsPage } from '../src/components/WindErrorsPage';
import { WindsMethodPage } from '../src/components/WindsMethodPage';
import { SHARE_PAGE } from '../src/components/sitePages';
import { QR_QUIET_ZONE_MODULES, SHARE_QR_LEVEL, SHARE_QR_REF, SHARE_QR_URL } from '../src/config/share';
import { SHARE_QR_ROWS } from '../src/config/shareQrRows';
import { SITE_URL } from '../src/config/site';
import { qrRows } from '../scripts/qrRows';
import { paintQrPath, withQuietZone } from './support/qrPaint';

/* The Share page (`#share`, the maintainer, 2026-11-30): the site's address
 * as a QR code made beforehand by scripts/shareQr.ts and committed, drawn
 * with no QR library in the page. These hold the committed code to the
 * address, the page to the code, the links that reach the page, and the two
 * counts the maintainer reads in GoatCounter: the page's own views and the
 * visits that began with a scan. */

afterEach(() => vi.unstubAllGlobals());

const share = (): string => renderToStaticMarkup(createElement(SharePage));
const text = (html: string): string => html.replace(/<[^>]+>/g, '');

describe('the committed QR code', () => {
  it('is the code the script makes for the address, so neither changes without the other', () => {
    expect(
      SHARE_QR_ROWS,
      'src/config/shareQrRows.ts is not the code for SHARE_QR_URL: run `npx tsx scripts/shareQr.ts` and commit it',
    ).toEqual(qrRows(SHARE_QR_URL, SHARE_QR_LEVEL));
  });

  it('opens the main address with the one tag GoatCounter reads as where a visit came from', () => {
    const url = new URL(SHARE_QR_URL);
    expect(url.origin + url.pathname).toBe(SITE_URL);
    expect([...url.searchParams]).toEqual([['ref', SHARE_QR_REF]]);
    expect(url.hash).toBe('');
  });

  it('leads to the path the build is served under by default', () => {
    // vite.config.ts does not import the app's config, so the two are held
    // here: a code for an address the deploy does not serve opens a 404.
    expect(/base: process\.env\.BASE_PATH \?\? '([^']+)'/.exec(viteConfig)?.[1]).toBe(new URL(SITE_URL).pathname);
  });
});

describe('the Share page', () => {
  it('draws the committed code, black on white, inside a four-module quiet zone', () => {
    const html = share();
    const side = SHARE_QR_ROWS.length + 2 * QR_QUIET_ZONE_MODULES;
    expect(QR_QUIET_ZONE_MODULES).toBe(4);
    expect(html).toContain(`viewBox="0 0 ${side} ${side}"`);
    // The white ground covers the whole drawing and comes before the
    // modules; the colours are the drawing's own, not the dark theme's.
    const svg = /<svg class="share-qr"[^>]*>(.*?)<\/svg>/.exec(html)?.[1] ?? '';
    const d = /^<rect width="(\d+)" height="(\d+)" fill="#fff"><\/rect><path d="([^"]*)" fill="#000"><\/path>$/.exec(svg);
    expect(d?.slice(1, 3)).toEqual([String(side), String(side)]);
    expect(paintQrPath(d?.[3] ?? '', side)).toEqual(withQuietZone(SHARE_QR_ROWS, 4));
  });

  it('says in words what the picture is and where it leads', () => {
    expect(share()).toMatch(
      new RegExp(`<svg class="share-qr"[^>]* role="img" aria-label="QR code: scanning it opens this dashboard at ${SITE_URL}"`),
    );
  });

  it('prints the plain address under the code as a link, without the tag', () => {
    const html = share();
    const link = /<p class="share-url"><a href="([^"]+)">(.*?)<\/a><\/p>/.exec(html);
    expect(link?.[1]).toBe(SITE_URL);
    expect(text(link?.[2] ?? '')).toBe(SITE_URL);
    // The tag is the scan's alone: no link on the page carries it.
    expect(html).not.toContain(`href="${SHARE_QR_URL}"`);
    expect(html.indexOf('share-url')).toBeGreaterThan(html.indexOf('</svg>'));
  });

  it('says the code carries a tag so scans can be counted, and that counting sets no cookies', () => {
    expect(text(share())).toContain(
      `The code’s address carries a tag (?ref=${SHARE_QR_REF}) so the site can count how many visits began with a scan; counting sets no cookies.`,
    );
  });

  it('has the way back in its header and its foot, and no link to itself', () => {
    const html = share();
    expect(html).toContain('<h1>Share this site</h1>');
    expect(html).toContain('<a href="#">back to the dashboard</a>');
    expect(html).toContain('<footer class="app-foot"><a href="#">← Back to the dashboard</a></footer>');
    expect(html).not.toContain(`href="${SHARE_PAGE.href}"`);
  });
});

describe('reaching the Share page', () => {
  const shareLink = `<a href="#share">Share this site</a>`;

  it('is named in the dashboard footer and has its line on #about', () => {
    const footer = renderToStaticMarkup(createElement(AppFooter));
    expect(footer.slice(footer.indexOf('<nav'), footer.indexOf('</nav>'))).toContain(shareLink);
    expect(renderToStaticMarkup(createElement(AboutPage))).toContain(
      `${shareLink}<span class="muted small">: ${SHARE_PAGE.about}</span>`,
    );
  });

  it('is linked beside the way back at the foot of every page that renders in place of the dashboard', () => {
    const pages: Record<string, JSX.Element> = {
      citations: createElement(CitationsPage),
      parity: createElement(ParityPage, { summary: null, state: 'loading' }),
      'wind-errors': createElement(WindErrorsPage, { data: null, state: 'loading' }),
      'winds-method': createElement(WindsMethodPage),
      about: createElement(AboutPage),
    };
    for (const [name, page] of Object.entries(pages)) {
      expect(renderToStaticMarkup(page), name).toContain(
        `<footer class="app-foot"><a href="#">← Back to the dashboard</a> · ${shareLink}</footer>`,
      );
    }
  });

  it('is the page the app shows at #share, in place of the dashboard', () => {
    // No effect runs in a static render, so nothing is fetched or counted:
    // this is the hash's route alone.
    vi.stubGlobal('window', { location: { hash: SHARE_PAGE.href } });
    const html = renderToStaticMarkup(createElement(App));
    expect(html).toContain('<svg class="share-qr"');
    expect(html).not.toContain('Surface wind');
  });
});

describe('what GoatCounter is sent', () => {
  /** The browser of a reader on the deployed site, as src/api/pageCount.ts
   *  reads it, at `search`; returns the image requests it makes. */
  function reader(search: string): string[] {
    const sent: string[] = [];
    const site = new URL(SITE_URL);
    const win: Record<string, unknown> = { screen: { width: 390 } };
    win.self = win;
    win.top = win;
    vi.stubGlobal('window', win);
    vi.stubGlobal('location', { hostname: site.hostname, pathname: site.pathname, search, hash: '' });
    vi.stubGlobal('document', { visibilityState: 'visible', title: 'LSPC Weather', referrer: '' });
    vi.stubGlobal('navigator', { webdriver: false });
    vi.stubGlobal('localStorage', { getItem: () => null });
    vi.stubGlobal(
      'Image',
      class {
        set src(url: string) {
          sent.push(url);
        }
      },
    );
    return sent;
  }

  it('counts a view of the Share page under its own path', () => {
    const sent = reader('');
    countPage('share', 'https://count.example/count');
    expect(sent).toHaveLength(1);
    expect(new URL(sent[0]).searchParams.get('p')).toBe('/lspc-weather/#share');
  });

  it('sends the tag of a visit that began with a scan, which is all that marks it as one', () => {
    // The dashboard as the code opens it: the main page, the code's query.
    const sent = reader(new URL(SHARE_QR_URL).search);
    countPage(null, 'https://count.example/count');
    expect(sent).toHaveLength(1);
    const params = new URL(sent[0]).searchParams;
    expect(params.get('p')).toBe('/lspc-weather/');
    expect(new URLSearchParams(params.get('q') ?? '').get('ref')).toBe(SHARE_QR_REF);
  });
});
