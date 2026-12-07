import { SITE_URL } from './site';

/**
 * What the Share page's QR code opens (`#share`, the maintainer, 2026-11-30:
 * a code to hold up at the drop zone, and a count of how often it is
 * scanned). The site's main address with one tag. GoatCounter reads `ref`
 * from a visit's query as where the visit came from, and the app already
 * sends the query with every count (docs/page-counts.md), so a scan is
 * listed under this word with no counting code of its own. The address
 * printed under the code is `SITE_URL`, without the tag: a typed address
 * is not a scan.
 */
export const SHARE_QR_REF = 'qr';
export const SHARE_QR_URL = `${SITE_URL}?ref=${SHARE_QR_REF}`;

/**
 * The code's error correction level. For this address the library gives 29
 * modules a side at L, 33 at M, 37 at Q, and 41 at H (its output, read
 * 2026-11-30). M: one step of tolerance above the least, for glare or a
 * cracked screen, at four modules more; each step after it shrinks the
 * modules at the same printed size, which costs more at a step's distance
 * than the tolerance returns on a clean screen. A judgement, not a measured
 * one. The script that makes the code (scripts/shareQr.ts) reads this.
 */
export const SHARE_QR_LEVEL = 'M';

/** The margin of light modules left on every side of the code so a scanner
 *  can find it: four, the standard quiet zone as the maintainer's brief for
 *  this page gave it (the standard itself, ISO/IEC 18004, was not opened). */
export const QR_QUIET_ZONE_MODULES = 4;
