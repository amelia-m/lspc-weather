import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  bearingOfPoint,
  feetToPixels,
  jumpRunLine,
  jumpRunTicks,
  metresPerPixel,
  nmToPixels,
  offsetFromPixels,
  offsetPixels,
  snapBearing,
  turnedBearing,
  zoomToFit,
} from '../src/domain/jumpRunMap';
import { JumpRunMap } from '../src/components/JumpRunMap';
import { ExitSeparation } from '../src/components/ExitSeparation';
import { DZ_IMAGERY_TILES } from '../src/config/sources';
import { SITE } from '../src/config/site';
import { pixelOffset, tileXY } from '../src/domain/slippyTiles';
import type { WindsAloftLevel } from '../src/domain/types';

/* The jump run's bearing drawn over a north-up map (the maintainer,
 * 2026-11-24): the line through the drop zone's point and an arrow in the
 * direction of flight. Screen y grows south. */

/** The image's scale and the frame's half-height on screen (JumpRunMap.tsx,
 *  app.css `.jumprun-frame` at 320 px): what the reader sees is the tiles'
 *  pixels times the first, inside the second. */
const IMAGE_SCALE = 1.15;
const FRAME_HALF_HEIGHT = 160;

const near = (p: { x: number; y: number }, x: number, y: number): void => {
  expect(p.x).toBeCloseTo(x, 6);
  expect(p.y).toBeCloseTo(y, 6);
};

describe('the jump-run line on a north-up map', () => {
  it('runs up the screen for a run toward north, and to the right for one toward east', () => {
    const north = jumpRunLine(360, 100, 40);
    near(north.from, 0, 100);
    near(north.to, 0, -100);
    const east = jumpRunLine(90, 100, 40);
    near(east.from, -100, 0);
    near(east.to, 100, 0);
    // South-west: down and to the left.
    const sw = jumpRunLine(225, 100, 40);
    expect(sw.to.x).toBeLessThan(0);
    expect(sw.to.y).toBeGreaterThan(0);
    expect(Math.hypot(sw.to.x, sw.to.y)).toBeCloseTo(100, 6);
  });

  it('puts the arrowhead on the half the plane flies toward, its tip ahead of its barbs and the barbs either side', () => {
    const { arrow } = jumpRunLine(90, 100, 40, 12);
    near(arrow[0], 52, 0);
    // To the right of an eastbound flight is south: screen y positive.
    near(arrow[1], 40, 7.2);
    near(arrow[2], 40, -7.2);
    const back = jumpRunLine(270, 100, 40, 12).arrow;
    near(back[0], -52, 0);
  });
});

describe('the map’s scale', () => {
  it('is Web Mercator’s: 156,543 m per pixel at the equator at zoom 0, halving each zoom, shrinking with latitude', () => {
    expect(metresPerPixel(0, 0)).toBeCloseTo(156543.03392, 4);
    expect(metresPerPixel(0, 1)).toBeCloseTo(156543.03392 / 2, 4);
    expect(metresPerPixel(60, 0)).toBeCloseTo(156543.03392 / 2, 3);
  });

  it('draws 1,000 ft as about 42 px at the drop zone’s latitude at zoom 14', () => {
    // 7.225 m per pixel at 40.87°N: 304.8 m is 42.2 px.
    expect(feetToPixels(1000, 40.8703, 14)).toBeCloseTo(42.2, 1);
    expect(feetToPixels(1000, 40.8703, 15)).toBeCloseTo(84.4, 1);
  });
});

describe('an offset called in nautical miles, and the ticks that count them', () => {
  const LAT = SITE.gpsPin.lat;

  it('draws a tenth of a nautical mile as 185.2 m on the ground: about 25.6 px at the drop zone at zoom 14', () => {
    expect(nmToPixels(0.1, LAT, 14) * metresPerPixel(LAT, 14)).toBeCloseTo(185.2, 6);
    expect(nmToPixels(0.1, LAT, 14)).toBeCloseTo(25.6, 1);
    // The same ground as the feet scale: a nautical mile is 6,076.1 ft.
    expect(nmToPixels(1, LAT, 14)).toBeCloseTo(feetToPixels(1852 / 0.3048, LAT, 14), 6);
  });

  it('puts north up the screen, east to the right, and a diagonal the same distance out', () => {
    const px = nmToPixels(0.1, LAT, 14);
    near(offsetPixels(0.1, 0, LAT, 14), 0, -px);
    near(offsetPixels(0.1, 90, LAT, 14), px, 0);
    near(offsetPixels(0.1, 180, LAT, 14), 0, px);
    const sw = offsetPixels(0.1, 225, LAT, 14);
    expect(sw.x).toBeLessThan(0);
    expect(sw.y).toBeGreaterThan(0);
    expect(Math.hypot(sw.x, sw.y)).toBeCloseTo(px, 6);
    near(offsetPixels(0, 45, LAT, 14), 0, 0);
  });

  it('finds the closest zoom that keeps an offset within the frame, and the widest when none does', () => {
    // 0.1 nm is 25.6 px at zoom 14 and doubles each level in.
    expect(zoomToFit(0, LAT, 100, 12, 15)).toBe(15);
    expect(zoomToFit(0.1, LAT, 100, 12, 15)).toBe(15); // 51 px
    expect(zoomToFit(0.3, LAT, 100, 12, 15)).toBe(14); // 77 px; 154 at 15
    expect(zoomToFit(0.4, LAT, 100, 12, 15)).toBe(13); // 103 px at 14
    expect(zoomToFit(1, LAT, 100, 12, 15)).toBe(12); // 128 px at 13
    expect(zoomToFit(3, LAT, 100, 12, 15)).toBe(12); // 192 px even at 12: the widest there is
  });

  it('sets ticks square to the line at each step either side of the point, none on it, every fifth longer', () => {
    const ticks = jumpRunTicks(90, 10, 57);
    expect(ticks.map((t) => t.n)).toEqual([-5, -4, -3, -2, -1, 1, 2, 3, 4, 5]);
    const at = (n: number) => ticks.find((t) => t.n === n)!;
    // Eastbound: two steps ahead is 20 px right, the tick up and down from it.
    near(at(2).a, 20, -5);
    near(at(2).b, 20, 5);
    near(at(-3).a, -30, -5);
    near(at(5).a, 50, -9);
    near(at(-5).b, -50, 9);
    // Northbound: ahead is up the screen, the tick left and right.
    const north = jumpRunTicks(0, 10, 25);
    near(north.find((t) => t.n === 1)!.a, -5, -10);
    near(north.find((t) => t.n === 1)!.b, 5, -10);
    expect(jumpRunTicks(90, 0, 57)).toEqual([]);
  });
});

describe('the jump run over the aerial image', () => {
  const map = (trackDeg: number) => renderToStaticMarkup(createElement(JumpRunMap, { trackDeg }));
  const attr = (html: string, cls: string, name: string): number =>
    Number(new RegExp(`class="${cls}"[^>]*\\b${name}="([^"]+)"`).exec(html)?.[1]);

  it('asks USGS for the tiles round the drop zone’s GPS point, the one holding it among them', () => {
    const html = map(230);
    const srcs = [...html.matchAll(/<img[^>]*src="([^"]+)"/g)].map((m) => m[1]);
    expect(srcs.length).toBeGreaterThan(3);
    expect(srcs.every((s) => s.startsWith(`${DZ_IMAGERY_TILES.origin}/arcgis/rest/services/USGSImageryOnly/MapServer/tile/14/`))).toBe(true);
    const p = tileXY(SITE.gpsPin.lat, SITE.gpsPin.lon, 14);
    // Row before column in the address, as an ArcGIS tile service takes it.
    expect(srcs).toContain(DZ_IMAGERY_TILES.url(14, Math.floor(p.y), Math.floor(p.x)));
    expect(DZ_IMAGERY_TILES.url(14, 6150, 3817)).toMatch(/\/tile\/14\/6150\/3817$/);
    // That tile is placed so the GPS point, not the landing area, is the
    // image's centre: its corner sits up and left of the centre by the
    // point's place within it.
    const own = new RegExp(`tile/14/${Math.floor(p.y)}/${Math.floor(p.x)}"[^>]*style="left:calc\\(50% \\+ (-?[\\d.]+)px\\);top:calc\\(50% \\+ (-?[\\d.]+)px\\)`).exec(html);
    expect(Number(own?.[1])).toBeCloseTo(-(p.x - Math.floor(p.x)) * 256, 3);
    expect(Number(own?.[2])).toBeCloseTo(-(p.y - Math.floor(p.y)) * 256, 3);
  });

  it('draws the line along the bearing through the centre, in the tiles’ own pixels', () => {
    const north = map(0);
    expect(attr(north, 'jumprun-line', 'x1')).toBeCloseTo(0, 3);
    expect(attr(north, 'jumprun-line', 'x2')).toBeCloseTo(0, 3);
    // Toward north is up the screen: the far end's y is negative.
    expect(attr(north, 'jumprun-line', 'y2')).toBeLessThan(-200);
    const east = map(90);
    expect(attr(east, 'jumprun-line', 'x2')).toBeGreaterThan(200);
    expect(attr(east, 'jumprun-line', 'y2')).toBeCloseTo(0, 3);
    // An SVG of no size is painted by no browser: the overlay keeps a pixel.
    expect(north).toContain('<svg class="jumprun-overlay" width="1" height="1"');
  });

  it('marks two places: the GPS point at the centre, where the line passes, and the landing area where it lies from it', () => {
    // Mark Schulze's point for the club, which the maintainer believes is
    // the GPS pin, and the landing-area pin she dropped.
    expect(SITE.gpsPin).toEqual({ lat: 40.8675, lon: -96.11 });
    const off = pixelOffset(SITE.gpsPin, SITE.dz, 14);
    // 336 m to the north-north-east: 17.5 px east and 43.1 px north at
    // 7.2 m per pixel (worked by hand from the two coordinates).
    expect(off.x).toBeCloseTo(17.5, 1);
    expect(off.y).toBeCloseTo(-43.1, 1);
    const html = map(230);
    expect(html).toContain('<circle class="jumprun-dz" r="7" cx="17.5" cy="-43.1"');
    // The cross is drawn about the origin, which the line passes through.
    expect(html).toContain('<path class="jumprun-pin" d="M-8,0H8M0,-8V8"');
    // The same place at any zoom: twice the pixels one level in, which at
    // the closest zoom offered is still inside the frame's half-height.
    const closest = pixelOffset(SITE.gpsPin, SITE.dz, DZ_IMAGERY_TILES.maxZoom);
    expect(closest.x).toBeCloseTo(off.x * 2 ** (DZ_IMAGERY_TILES.maxZoom - 14), 6);
    expect(Math.abs(closest.y) * IMAGE_SCALE).toBeLessThan(FRAME_HALF_HEIGHT - 7);
  });

  it('sizes the bar to 1,000 ft on the ground and says what each mark is, and is not', () => {
    const html = map(230);
    // 42.2 px of tiles at zoom 14, drawn at the image's scale.
    expect(html).toContain(`class="jumprun-scale" style="width:${(feetToPixels(1000, SITE.gpsPin.lat, 14) * IMAGE_SCALE).toFixed(1)}px"`);
    // The GPS point is a belief, the maintainer's and an instructor's (her
    // word of 2026-11-27), and the key says whose, when, and what it was
    // not held to.
    expect(html).toContain(
      'Blue cross: the drop zone’s GPS point, as the maintainer and an instructor believe it (2026-11-27; not confirmed against a pilot’s GPS). Orange ring: the landing area.',
    );
    expect(html).toContain('The bearing only: where the run lies and exits start is the spotter’s and the pilot’s.');
    expect(html).toContain('>USDA, USGS The National Map: Orthoimagery</a>');
    expect(html).toContain('with a line through the drop zone’s GPS point on a true bearing of 230° SW');
    expect(map(0)).toContain('GPS point on a true bearing of 360° N');
  });

  const offsetMap = (trackDeg: number, tenths: number, towardDeg: number) =>
    renderToStaticMarkup(createElement(JumpRunMap, { trackDeg, initialOffset: { tenths, towardDeg } }));
  const tickXs = (html: string): number[] =>
    [...(/class="jumprun-tick" d="([^"]+)"/.exec(html)?.[1] ?? '').matchAll(/M(-?[\d.]+),/g)].map((m) => Number(m[1]));

  it('with no offset draws the run through the GPS point, ticked every 0.1 nautical mile from it', () => {
    const html = map(90);
    expect(html).not.toContain('jumprun-offset');
    expect(html).not.toContain('translate(');
    // One box until an offset is set: a direction for no distance is nothing.
    expect(html.match(/<select/g)).toHaveLength(1);
    // The boxes are under the image: a box that comes and goes above it
    // would move the image under a finger dragging the mark.
    expect(html.indexOf('Offset from the GPS point')).toBeGreaterThan(html.indexOf('class="jumprun-frame"'));
    expect(html).toContain('Offset from the GPS point (nautical miles)');
    expect(html).toContain('<option value="0" selected="">none</option>');
    expect(html).toContain('<option value="10">1.0</option>');
    // Eastbound, so each tick's x is its distance along: 25.6 px a tenth.
    const xs = tickXs(html);
    expect(xs).toContain(25.6);
    expect(xs).toContain(-51.3);
    expect(xs).not.toContain(0);
    expect(html).toContain('Ticks: every 0.1 nautical mile from the cross.');
    expect(html).not.toContain('Diamond:');
  });

  it('moves the run, its ticks and a diamond to the offset point, and leaves the cross and the ring where they are', () => {
    const html = offsetMap(270, 1, 0);
    // 0.1 nm north: 25.6 px up the screen at zoom 14.
    expect(html).toContain('<g transform="translate(0.0,-25.6)">');
    expect(html).toMatch(/<g transform="translate\(0\.0,-25\.6\)">.*class="jumprun-line".*class="jumprun-tick".*class="jumprun-offset" d="M0,-6L6,0L0,6L-6,0Z".*<\/g>.*class="jumprun-dz"/s);
    expect(html).toContain('<circle class="jumprun-dz" r="7" cx="17.5" cy="-43.1"');
    expect(html).toContain('<path class="jumprun-pin" d="M-8,0H8M0,-8V8"');
    expect(html.match(/<select/g)).toHaveLength(2);
    expect(html.indexOf('Offset toward')).toBeGreaterThan(html.indexOf('class="jumprun-frame"'));
    expect(html).toContain('<option value="0" selected="">north</option>');
    expect(html).toContain('<option value="225">south-west</option>');
    expect(html).toContain('with a line through a point 0.1 nm north of the GPS point on a true bearing of 270° W');
    expect(html).toContain('Diamond: a point 0.1 nm north of the GPS point. Ticks: every 0.1 nautical mile from the diamond.');
    expect(html).toContain('The bearing and offset only:');
    // East of the point is to the right.
    expect(offsetMap(270, 2, 90)).toContain('<g transform="translate(51.3,0.0)">');
  });

  it('holds the offsets the club flies at the opening zoom, drawn slightly larger, and steps out only for a longer one', () => {
    // The maintainer, 2026-11-25: "might zoom the map in slightly. we
    // usually don't go outside of .5 north of the pin or maybe .4 south".
    const north = offsetMap(90, 5, 0);
    expect(north).toContain(`<div class="jumprun-layer" style="transform:scale(${IMAGE_SCALE})">`);
    expect(IMAGE_SCALE).toBeGreaterThan(1);
    for (const html of [north, offsetMap(90, 4, 180)]) expect(html).toContain('/MapServer/tile/14/');
    // Half a nautical mile north: 128.2 tile px up, on screen inside the
    // frame's half-height with the diamond's 7 px to spare.
    expect(north).toContain('<g transform="translate(0.0,-128.2)">');
    expect(nmToPixels(0.5, SITE.gpsPin.lat, 14) * IMAGE_SCALE + 7).toBeLessThan(FRAME_HALF_HEIGHT);
    expect(north).toContain('Ticks: every 0.1 nautical mile from the diamond.');
    // Past that the image steps out a level, and a mile still fits there.
    expect(offsetMap(90, 6, 0)).toContain('/MapServer/tile/13/');
    const mile = offsetMap(90, 10, 180);
    expect(mile).toContain('/MapServer/tile/13/');
    expect(mile).toContain('<g transform="translate(0.0,128.2)">');
    // Drawn about the offset point, the line reaches that much farther, so
    // a run that crosses the frame never stops short inside it: its ends
    // are the mosaic's 500 px reach plus the offset's distance from the point.
    expect(attr(mile, 'jumprun-line', 'x2')).toBeCloseTo(500 + nmToPixels(1, SITE.gpsPin.lat, 13), 3);
    expect(attr(map(90), 'jumprun-line', 'x2')).toBeCloseTo(500, 3);
  });

  it('counts half miles at the widest zoom, where tenths would run together', () => {
    const html = renderToStaticMarkup(
      createElement(JumpRunMap, { trackDeg: 90, initialOffset: { tenths: 10, towardDeg: 180 }, initialZoom: 12 }),
    );
    const srcs = [...html.matchAll(/<img[^>]*src="([^"]+)"/g)].map((m) => m[1]);
    expect(srcs.every((s) => s.includes('/MapServer/tile/12/'))).toBe(true);
    expect(html).toContain('<g transform="translate(0.0,64.1)">');
    expect(html).toContain('Ticks: every 0.5 nautical mile at this zoom from the diamond.');
    const xs = tickXs(html);
    expect(xs).toContain(Number(nmToPixels(0.5, SITE.gpsPin.lat, 12).toFixed(1)));
    expect(xs).not.toContain(Number(nmToPixels(0.1, SITE.gpsPin.lat, 12).toFixed(1)));
    // The 1,000 ft bar shrinks with the image: a quarter of its zoom-14 width.
    expect(html).toContain(`style="width:${(feetToPixels(1000, SITE.gpsPin.lat, 12) * IMAGE_SCALE).toFixed(1)}px"`);
  });

  it('is under the bearing box on the Drift card’s exit-separation section, and absent with no wind to fly into', () => {
    const level = (agl: number): WindsAloftLevel => ({ altitudeFtAgl: agl, altitudeFtMsl: agl + 1182, directionDeg: 270, speedKt: 35, tempC: -5 });
    const html = renderToStaticMarkup(createElement(ExitSeparation, { levels: [level(10000)], exitFtAgl: 10000 }));
    expect(html.indexOf('jumprun-frame')).toBeGreaterThan(html.indexOf('<select'));
    expect(html).toContain('GPS point on a true bearing of 270° W');
    const none = renderToStaticMarkup(createElement(ExitSeparation, { levels: [level(10000)], exitFtAgl: 12500 }));
    expect(none).not.toContain('jumprun');
  });
});

/* The image and the dial worked by hand (the maintainer, 2026-12-02): a
 * finger's place as a bearing, a two-finger turn, and a dragged mark as an
 * offset in the words a run is called with. */
describe('a finger on the dial or the image, as a bearing', () => {
  it('reads north up, east right, south down and west left, on a screen whose y grows downward', () => {
    expect(bearingOfPoint(0, -10)).toBeCloseTo(0, 6);
    expect(bearingOfPoint(10, 0)).toBeCloseTo(90, 6);
    expect(bearingOfPoint(0, 10)).toBeCloseTo(180, 6);
    expect(bearingOfPoint(-10, 0)).toBeCloseTo(270, 6);
    expect(bearingOfPoint(-1, -10)).toBeGreaterThan(350);
    expect(bearingOfPoint(-1, -10)).toBeLessThan(360);
  });

  it('snaps to the step, and writes a bearing that rounds up to 360 as 0', () => {
    expect(snapBearing(274, 10)).toBe(270);
    expect(snapBearing(275, 10)).toBe(280);
    expect(snapBearing(356, 10)).toBe(0);
    expect(snapBearing(-4, 10)).toBe(0);
    expect(snapBearing(-6, 10)).toBe(350);
    expect(snapBearing(30, 22.5)).toBe(22.5);
  });
});

describe('a turn with two fingers', () => {
  it('moves the bearing by as much as the line between the fingers turned, whichever way it began', () => {
    // Fingers side by side (the line between them at 90°), turned a quarter
    // clockwise: a run toward 270 becomes one toward 360, written 0.
    expect(turnedBearing(270, 90, 180, 10)).toBe(0);
    // The same turn begun with the fingers the other way round.
    expect(turnedBearing(270, 270, 0, 10)).toBe(0);
    // Anticlockwise, and through north.
    expect(turnedBearing(20, 100, 60, 10)).toBe(340);
    // Less than half a step turns nothing.
    expect(turnedBearing(270, 90, 94, 10)).toBe(270);
    expect(turnedBearing(270, 90, 96, 10)).toBe(280);
  });
});

describe('a mark dragged over the image, as an offset', () => {
  const LAT = 40.8675;
  it('is the inverse of where an offset is drawn, for every tenth and compass point offered', () => {
    for (const zoom of [12, 14, 16]) {
      for (let tenths = 1; tenths <= 10; tenths++) {
        for (let toward = 0; toward < 360; toward += 22.5) {
          const p = offsetPixels(tenths / 10, toward, LAT, zoom);
          expect(offsetFromPixels(p.x, p.y, LAT, zoom, 10, 22.5), `${tenths} toward ${toward} at ${zoom}`).toEqual({ tenths, towardDeg: toward });
        }
      }
    }
  });

  it('takes the nearest tenth and compass point, stops at the most offered, and reads a point on the origin as no offset', () => {
    const tenthPx = nmToPixels(0.1, LAT, 14);
    // 0.26 nm a little east of north: 0.3 toward north.
    expect(offsetFromPixels(tenthPx * 0.2, -tenthPx * 2.6, LAT, 14, 10, 22.5)).toEqual({ tenths: 3, towardDeg: 0 });
    // Two miles east: the most offered, a mile.
    expect(offsetFromPixels(tenthPx * 20, 0, LAT, 14, 10, 22.5)).toEqual({ tenths: 10, towardDeg: 90 });
    // Under half a tenth from the point: none.
    expect(offsetFromPixels(tenthPx * 0.4, 0, LAT, 14, 10, 22.5).tenths).toBe(0);
    expect(offsetFromPixels(0, 0, LAT, 14, 10, 22.5).tenths).toBe(0);
  });
});

/* The controls a hand works (the maintainer, 2026-12-02). What a tap, a
 * drag, and a two-finger turn do is the geometry above; these are the marks
 * they are made on. The gestures themselves need a browser, and were run in
 * one (docs/open-questions.md, the day's record). */
describe('the handle on the image, and the dial', () => {
  const LEVELS: WindsAloftLevel[] = [{ altitudeFtAgl: 10000, altitudeFtMsl: 11182, directionDeg: 270, speedKt: 35, tempC: -5 }];
  const at = (html: string): { left: string; top: string } => {
    const m = /class="jumprun-handle" aria-hidden="true" style="left:calc\(50% \+ (-?[\d.]+)px\);top:calc\(50% \+ (-?[\d.]+)px\)"/.exec(html);
    return { left: m?.[1] ?? 'none', top: m?.[2] ?? 'none' };
  };

  it('puts the handle on the GPS point with no offset, and on the diamond with one, at the image’s scale', () => {
    expect(at(renderToStaticMarkup(createElement(JumpRunMap, { trackDeg: 90 })))).toEqual({ left: '0.0', top: '0.0' });
    // 0.2 nm north at zoom 14 is 51.3 px of tiles, drawn 1.15 times that.
    const north = renderToStaticMarkup(createElement(JumpRunMap, { trackDeg: 90, initialOffset: { tenths: 2, towardDeg: 0 } }));
    expect(at(north)).toEqual({ left: '0.0', top: (-nmToPixels(0.2, SITE.gpsPin.lat, 14) * IMAGE_SCALE).toFixed(1) });
    const east = renderToStaticMarkup(createElement(JumpRunMap, { trackDeg: 90, initialOffset: { tenths: 2, towardDeg: 90 } }));
    expect(at(east)).toEqual({ left: (nmToPixels(0.2, SITE.gpsPin.lat, 14) * IMAGE_SCALE).toFixed(1), top: '0.0' });
  });

  it('offers the sixteen compass points a dragged mark can land on, each in words', () => {
    const html = renderToStaticMarkup(createElement(JumpRunMap, { trackDeg: 90, initialOffset: { tenths: 3, towardDeg: 67.5 } }));
    const toward = html.slice(html.indexOf('Offset toward<select'));
    const options = [...toward.slice(0, toward.indexOf('</select>')).matchAll(/<option value="([\d.]+)"[^>]*>([^<]+)<\/option>/g)].map((m) => `${m[1]} ${m[2]}`);
    expect(options).toHaveLength(16);
    expect(options).toContain('22.5 north-north-east');
    expect(options).toContain('337.5 north-north-west');
    expect(html).toContain('<option value="67.5" selected="">east-north-east</option>');
    expect(html).toContain('Diamond: a point 0.3 nm east-north-east of the GPS point.');
  });

  it('says in the key how the run is moved by hand, and names the turn only where a turn is taken', () => {
    const noop = (): void => {};
    expect(renderToStaticMarkup(createElement(JumpRunMap, { trackDeg: 90, onTrackChange: noop }))).toContain(
      'Drag the ringed cross to offset the run; two fingers on the image, or the dial, turn it. Blue cross:',
    );
    expect(renderToStaticMarkup(createElement(JumpRunMap, { trackDeg: 90, onTrackChange: noop, initialOffset: { tenths: 2, towardDeg: 0 } }))).toContain(
      'Drag the ringed diamond to offset the run; two fingers on the image, or the dial, turn it. Blue cross:',
    );
    const alone = renderToStaticMarkup(createElement(JumpRunMap, { trackDeg: 90 }));
    expect(alone).toContain('Drag the ringed cross to offset the run. Blue cross:');
    expect(alone).not.toContain('two fingers');
  });

  it('draws the dial as a slider holding the card’s bearing, its needle turned to it, beside the list', () => {
    const html = renderToStaticMarkup(createElement(ExitSeparation, { levels: LEVELS, exitFtAgl: 10000, initialTrackDeg: 270 }));
    expect(html).toContain('class="bearing-dial" role="slider" tabindex="0" aria-label="Jump run toward, degrees true" aria-valuemin="0" aria-valuemax="350" aria-valuenow="270" aria-valuetext="270° W"');
    expect(html).toMatch(/<g transform="rotate\(270\)"><line class="bearing-dial-needle"/);
    // After the list that holds the same value, before the airspeed box.
    expect(html.indexOf('bearing-dial')).toBeGreaterThan(html.indexOf('<option value="270" selected="">270° W</option>'));
    expect(html.indexOf('bearing-dial')).toBeLessThan(html.indexOf('Airspeed on jump run'));
    // North is spoken as 360, as the list prints it.
    expect(renderToStaticMarkup(createElement(ExitSeparation, { levels: LEVELS, exitFtAgl: 10000, initialTrackDeg: 0 }))).toContain('aria-valuenow="0" aria-valuetext="360° N"');
  });
});
