/**
 * Drawing a QR code that was made beforehand (scripts/shareQr.ts writes
 * the code's modules into src/config/shareQrRows.ts; the Share page draws
 * them). Nothing here makes a code: encoding an address needs a QR
 * library, and the page ships none, so the code cannot differ between
 * browsers and no reader downloads an encoder to look at one picture.
 *
 * A code is its rows, top to bottom, each a string with '1' for a dark
 * module and '0' for a light one.
 */

/** A run of dark modules side by side in one row: its first module's
 *  column and row, counted from the code's own corner, and its length. */
export interface QrRun {
  x: number;
  y: number;
  length: number;
}

/** The dark modules as runs, row by row. Runs rather than single modules,
 *  so neighbours along a row are one shape with no edge between them: at a
 *  fractional module size (this code in a 258 px card is 6.3 px a module)
 *  two squares side by side can leave a hairline of the ground where they
 *  meet. Between rows the drawing relies on `shape-rendering: crispEdges`
 *  (SharePage.tsx). In Chromium at pixel ratios of 1 to 3 no light pixel
 *  showed inside a solid stretch, along a row or down one (2026-11-30). */
export function qrDarkRuns(rows: readonly string[]): QrRun[] {
  const runs: QrRun[] = [];
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      if (row[x] !== '1') continue;
      let end = x;
      while (end < row.length && row[end] === '1') end++;
      runs.push({ x, y, length: end - x });
      x = end;
    }
  });
  return runs;
}

/** The side of the drawing in modules: the code plus its quiet zone, the
 *  light margin on every side. */
export function qrSide(rows: readonly string[], quietZone: number): number {
  return rows.length + 2 * quietZone;
}

/** An SVG path of the dark modules, one closed rectangle per run, in units
 *  of one module, moved in and down by the quiet zone. */
export function qrPathData(rows: readonly string[], quietZone: number): string {
  return qrDarkRuns(rows)
    .map((r) => `M${r.x + quietZone} ${r.y + quietZone}h${r.length}v1h-${r.length}z`)
    .join('');
}
