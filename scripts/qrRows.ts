/**
 * The one place a QR library is used: turning an address into the rows of
 * modules the Share page draws (src/domain/qrPath.ts has the row format).
 * Kept apart from scripts/shareQr.ts, which writes a file on import, so a
 * test can make the code again and hold the committed one to it.
 *
 * The library is qrcode-generator (Kazuhiko Arase, MIT), a dev dependency:
 * one package with no dependencies of its own and its own types, where the
 * other common choice, `qrcode`, brings pngjs and yargs with it and needs a
 * second package for types (read on the registry, 2026-11-30). It is never
 * imported under src/, so it is not in the site's bundle.
 */
import qrcode from 'qrcode-generator';

export type QrLevel = 'L' | 'M' | 'Q' | 'H';

/** `text` as a QR code at error correction `level`, in the smallest version
 *  that holds it (the library's type 0), as rows of '1' (dark) and '0'. */
export function qrRows(text: string, level: QrLevel): string[] {
  const code = qrcode(0, level);
  code.addData(text, 'Byte');
  code.make();
  const n = code.getModuleCount();
  return Array.from({ length: n }, (_, row) =>
    Array.from({ length: n }, (_, col) => (code.isDark(row, col) ? '1' : '0')).join(''),
  );
}

/** The source of src/config/shareQrRows.ts for a code's rows. */
export function shareQrRowsSource(rows: readonly string[]): string {
  return [
    '/**',
    ' * The Share page\'s QR code, as rows of modules: \'1\' dark, \'0\' light.',
    ' * Written by scripts/shareQr.ts from SHARE_QR_URL and SHARE_QR_LEVEL',
    ' * (src/config/share.ts); do not edit it by hand. After changing either,',
    ' * run `npx tsx scripts/shareQr.ts` and commit the result: a test makes',
    ' * the code again and fails when this file is not what it gets',
    ' * (tests/sharePage.test.ts).',
    ' */',
    'export const SHARE_QR_ROWS: readonly string[] = [',
    ...rows.map((r) => `  '${r}',`),
    '];',
    '',
  ].join('\n');
}
