import { SITE_URL } from '../config/site';
import { QR_QUIET_ZONE_MODULES, SHARE_QR_REF } from '../config/share';
import { SHARE_QR_ROWS } from '../config/shareQrRows';
import { qrPathData, qrSide } from '../domain/qrPath';
import { Panel } from './common/Panel';
import { PageFoot } from './PageFoot';

/**
 * Share this site (`#share`, since 2026-11-30): the site's address as a QR
 * code, for the maintainer to hold up at the drop zone, with the address
 * printed under it for anyone who would sooner type it. A page and not a
 * pop-up, so it has an address of its own to open and is counted like any
 * other page.
 *
 * The code is drawn from rows made beforehand (src/config/shareQrRows.ts,
 * scripts/shareQr.ts): no QR library ships with the site and no service is
 * asked for a picture. It always opens the deployed site, whatever host
 * this build is served from: a code that led to a preview or to localhost
 * would be no use to the person scanning it.
 *
 * The page says nothing about the weather, and so carries no flag, source
 * line, or credit.
 */
export function SharePage(): JSX.Element {
  const side = qrSide(SHARE_QR_ROWS, QR_QUIET_ZONE_MODULES);
  const address = new URL(SITE_URL);
  return (
    <div className="app">
      <header className="app-head">
        <div>
          <h1>Share this site</h1>
          <p className="app-sub">
            A code to scan, and the address to type · <a href="#">back to the dashboard</a>
          </p>
        </div>
      </header>

      <Panel title="Scan to open the dashboard">
        <div className="share">
          {/* Black on white whatever the page's colours: a scanner needs a
              dark code on a light ground, and this site's ground is dark.
              The white square is the code's quiet zone, so nothing may be
              drawn on it or laid over its edge. */}
          <svg
            className="share-qr"
            viewBox={`0 0 ${side} ${side}`}
            role="img"
            aria-label={`QR code: scanning it opens this dashboard at ${SITE_URL}`}
            shapeRendering="crispEdges"
          >
            <rect width={side} height={side} fill="#fff" />
            <path d={qrPathData(SHARE_QR_ROWS, QR_QUIET_ZONE_MODULES)} fill="#000" />
          </svg>
          {/* In two pieces that each stay whole (`.share-url span`), so a
              page too narrow for the address breaks it after the host. Left
              to itself the browser broke it at the hyphen of the path
              (320 px, 2026-11-30), which reads as a hyphen the address does
              not have. */}
          <p className="share-url">
            <a href={SITE_URL}>
              <span>{address.origin}/</span>
              <span>{address.pathname.slice(1)}</span>
            </a>
          </p>
          <p className="muted small">
            Point a phone&rsquo;s camera at the code to open the dashboard, or type the address under it.
          </p>
          <p className="muted small">
            The code&rsquo;s address carries a tag (?ref={SHARE_QR_REF}) so the site can count how many visits began
            with a scan; counting sets no cookies.
          </p>
        </div>
      </Panel>

      <PageFoot share={false} />
    </div>
  );
}
