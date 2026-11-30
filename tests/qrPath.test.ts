import { describe, expect, it } from 'vitest';
import { qrDarkRuns, qrPathData, qrSide } from '../src/domain/qrPath';
import { paintQrPath, withQuietZone } from './support/qrPaint';

// Every case a row can hold: a run to the right edge, one from the left
// edge, single modules, a whole row, an empty row.
const rows = ['10011', '00000', '11111', '01010', '11000'];

describe('qrDarkRuns', () => {
  it('gives each stretch of dark modules once, with its start and length', () => {
    expect(qrDarkRuns(rows)).toEqual([
      { x: 0, y: 0, length: 1 },
      { x: 3, y: 0, length: 2 },
      { x: 0, y: 2, length: 5 },
      { x: 1, y: 3, length: 1 },
      { x: 3, y: 3, length: 1 },
      { x: 0, y: 4, length: 2 },
    ]);
  });
});

describe('qrPathData', () => {
  it('covers the dark modules and no others, moved in by the quiet zone', () => {
    const side = qrSide(rows, 4);
    expect(side).toBe(13);
    expect(paintQrPath(qrPathData(rows, 4), side)).toEqual(withQuietZone(rows, 4));
  });
});
