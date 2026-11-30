/**
 * Make the Share page's QR code and write it where the page reads it
 * (src/config/shareQrRows.ts, committed). Run by hand, once, and again
 * only when the address or the level in src/config/share.ts changes:
 *
 *   npx tsx scripts/shareQr.ts
 *
 * Made here and not in the browser so the site ships no QR library and
 * asks no service for the picture; the page draws the committed rows
 * (src/domain/qrPath.ts). tests/sharePage.test.ts fails when the committed
 * rows are not what this would write.
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SHARE_QR_LEVEL, SHARE_QR_URL } from '../src/config/share';
import { qrRows, shareQrRowsSource } from './qrRows';

const out = fileURLToPath(new URL('../src/config/shareQrRows.ts', import.meta.url));
const rows = qrRows(SHARE_QR_URL, SHARE_QR_LEVEL);
writeFileSync(out, shareQrRowsSource(rows));
console.log(`Wrote ${rows.length} x ${rows.length} modules for ${SHARE_QR_URL} (level ${SHARE_QR_LEVEL}) to ${out}`);
