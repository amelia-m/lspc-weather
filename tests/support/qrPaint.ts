/** Paint a path made by `qrPathData` (src/domain/qrPath.ts) back onto a
 *  grid of `side` modules, '1' where a rectangle covers a module, so a
 *  drawing can be compared with the rows it was made from. Throws on
 *  anything but the one shape the path is made of, and on a module drawn
 *  twice, so a malformed path is a failure and not a blank grid. */
export function paintQrPath(d: string, side: number): string[] {
  const grid = Array.from({ length: side }, () => Array<string>(side).fill('0'));
  const shape = /M(\d+) (\d+)h(\d+)v1h-(\d+)z/y;
  let at = 0;
  while (at < d.length) {
    shape.lastIndex = at;
    const m = shape.exec(d);
    if (!m) throw new Error(`not a run's rectangle at ${at}: ${d.slice(at, at + 20)}`);
    const [x, y, across, back] = m.slice(1).map(Number);
    if (across !== back) throw new Error(`a rectangle that does not close: ${m[0]}`);
    for (let i = 0; i < across; i++) {
      if (grid[y]?.[x + i] !== '0') throw new Error(`module ${x + i},${y} is outside the grid or drawn twice`);
      grid[y][x + i] = '1';
    }
    at = shape.lastIndex;
  }
  return grid.map((r) => r.join(''));
}

/** `rows` as they should be drawn: with `quiet` light modules on every side. */
export function withQuietZone(rows: readonly string[], quiet: number): string[] {
  const side = rows.length + 2 * quiet;
  const blank = '0'.repeat(side);
  return [
    ...Array<string>(quiet).fill(blank),
    ...rows.map((r) => '0'.repeat(quiet) + r + '0'.repeat(quiet)),
    ...Array<string>(quiet).fill(blank),
  ];
}
