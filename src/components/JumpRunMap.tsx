import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { SITE } from '../config/site';
import { DATA_SOURCES, DZ_IMAGERY_TILES } from '../config/sources';
import { compass } from '../domain/units';
import {
  bearingOfPoint,
  feetToPixels,
  jumpRunLine,
  jumpRunTicks,
  nmToPixels,
  offsetFromPixels,
  offsetPixels,
  turnedBearing,
  zoomToFit,
} from '../domain/jumpRunMap';
import { TILE_PX, pixelOffset, tilesAround } from '../domain/slippyTiles';
import { SelectField } from './common/SelectField';

/** About a mile and a half across a phone-width card: the field, the roads
 *  round it, and room for a run either side. */
const DEFAULT_ZOOM = 14;
/** Half the window the mosaic covers, in px: wider than any card, as the
 *  Sectional card's is, so the frame never shows an edge. */
const HALF_WIDTH = 360;
const HALF_HEIGHT = 140;
/** Half the frame's height on screen (app.css `.jumprun-frame`, 320 px). */
const FRAME_HALF_HEIGHT_PX = 160;
/**
 * The image is drawn a little larger than its tiles: tiles come in whole
 * zoom levels, each twice the last, and the maintainer wanted it "slightly"
 * closer while still holding the offsets the club flies (2026-11-25: "we
 * usually don't go outside of .5 north of the pin or maybe .4 south"). At
 * zoom 14 half a nautical mile is 128 tile px; scaled by this it is 147 px
 * of the frame's 160, so that whole range shows at the opening zoom with a
 * tenth's ticks 29 px apart. The overlay is scaled with the tiles, so the
 * two stay registered.
 */
const IMAGE_SCALE = 1.15;
const SCALE_FT = 1000;

/** The offset a jump run is called with, from the GPS point: tenths of a
 *  nautical mile, as a pilot's GPS reads, toward a compass point ("0.1
 *  north"; the maintainer, 2026-11-25). Up to a mile, in whole tenths, so
 *  the box holds only values the picture can draw. */
export interface JumpRunOffset {
  tenths: number;
  towardDeg: number;
}
const MAX_TENTHS = 10;
const OFFSET_TENTHS: readonly number[] = Array.from({ length: MAX_TENTHS + 1 }, (_, i) => i);
/** Sixteen compass points, the app's own rose (`compass()`): eight until
 *  2026-12-02, when the mark became one to drag, and a mark that could
 *  stand only on eight spokes jumped 45 degrees under the finger. */
const TOWARD_STEP_DEG = 22.5;
const TOWARD_WORD: Record<number, string> = {
  0: 'north',
  22.5: 'north-north-east',
  45: 'north-east',
  67.5: 'east-north-east',
  90: 'east',
  112.5: 'east-south-east',
  135: 'south-east',
  157.5: 'south-south-east',
  180: 'south',
  202.5: 'south-south-west',
  225: 'south-west',
  247.5: 'west-south-west',
  270: 'west',
  292.5: 'west-north-west',
  315: 'north-west',
  337.5: 'north-north-west',
};
const OFFSET_TOWARD: readonly number[] = Array.from({ length: 16 }, (_, i) => i * TOWARD_STEP_DEG);
const fmtTenths = (t: number): string => (t / 10).toFixed(1);
/** The offset point is kept this near the centre, in tile px, by stepping
 *  the zoom out when an offset is set: inside the frame's half-height with
 *  10 px of margin for the diamond. 130 px, so the club's half mile (128 px
 *  at zoom 14) does not step it out. */
const OFFSET_FIT_PX = (FRAME_HALF_HEIGHT_PX - 10) / IMAGE_SCALE;
/** Ticks nearer than this run together, so the tenths give way to half
 *  miles (at the widest zoom a tenth is 6 px). */
const MIN_TICK_GAP_PX = 10;
const fitZoom = (tenths: number): number =>
  zoomToFit(tenths / 10, SITE.gpsPin.lat, OFFSET_FIT_PX, DZ_IMAGERY_TILES.minZoom, DZ_IMAGERY_TILES.maxZoom);

/** One decimal, and never "-0.0": a pure east offset's y is minus nothing. */
const px1 = (v: number): string => (Math.abs(v) < 0.05 ? 0 : v).toFixed(1);
const pts = (ps: readonly { x: number; y: number }[]): string => ps.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

/**
 * The jump run's bearing drawn over an aerial image of the drop zone (the
 * maintainer, 2026-11-24): a line through the drop zone's GPS point with an
 * arrow in the direction of flight, a cross on that point, a ring on the
 * landing area, and a 1,000 ft bar, the SIM's separation between solo
 * jumpers, for scale.
 *
 * Two points, because they are two places (her correction the same day):
 * the GPS pin a run is flown on (`SITE.gpsPin`, in the field south-west of
 * the runway) and the middle of the main landing area (`SITE.dz`, the pin
 * she dropped, about 1,100 ft north-north-east of it). The line goes through the
 * GPS point, which is the centre of the image, or through a point the
 * reader offsets from it, as a run is called ("0.1 north"), marked with a
 * diamond. Ticks across the line every 0.1 nautical mile from that point
 * make it a ruler in the unit the pilot's GPS counts (both hers,
 * 2026-11-25). The offset moves the picture only: no figure on the card
 * depends on where the run lies.
 *
 * A picture of the bearing, not a plan: the caption says that where the run
 * lies and where exits start is the spotter's and the pilot's. No colour means anything; the line is white with a dark casing
 * so it shows over fields and trees alike.
 *
 * Static tiles and an SVG over them, as the Sectional card does it, with no
 * map library. The overlay is a one-pixel SVG at the frame's centre that
 * lets its drawing overflow, drawn in the tiles' own pixels, so it stays
 * registered with them at any card width. One pixel, not none: a browser
 * paints nothing for an SVG of zero size, overflow or not (seen in Chromium
 * 2026-11-24, where the first version drew the image and no line).
 *
 * Worked by hand since 2026-12-02 (her word: two fingers to turn the run,
 * a drag to move the offset). The offset's mark has a handle on it, a
 * dashed ring, and dragging the handle moves the mark to the finger, in the
 * tenths and compass points the boxes offer. Only the handle takes a
 * one-finger drag: the image is nearly half a phone's screen, and if all
 * of it took one, a thumb scrolling the page past it would move the run
 * instead. Two fingers anywhere on the image turn the bearing by as much as
 * they turn, in the caller's steps; a turn changes the card's figures, as
 * picking the bearing from the list does, and the offset still changes
 * none. The boxes stay, as the way in for a keyboard.
 */
export function JumpRunMap({
  trackDeg,
  onTrackChange,
  trackStepDeg = 10,
  initialOffset,
  initialZoom,
}: {
  trackDeg: number;
  /** Told the bearing a two-finger turn on the image asks for; without it
   *  the image turns nothing. */
  onTrackChange?: (deg: number) => void;
  /** The steps a turn moves the bearing in: the caller's list's. */
  trackStepDeg?: number;
  /** For tests, which cannot work the boxes: the offset the image opens on. */
  initialOffset?: JumpRunOffset;
  /** For tests, which cannot press the zoom buttons. */
  initialZoom?: number;
}): JSX.Element {
  const [tenths, setTenths] = useState(initialOffset?.tenths ?? 0);
  const [toward, setToward] = useState(initialOffset?.towardDeg ?? 0);
  const [zoom, setZoom] = useState(() => initialZoom ?? Math.min(DEFAULT_ZOOM, fitZoom(initialOffset?.tenths ?? 0)));
  const [failed, setFailed] = useState(false);
  const { dz, gpsPin } = SITE;
  const frame = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const turning = useRef(false);
  // What a gesture's handlers read: the newest values, without the handlers
  // being made again on every render.
  const live = useRef({ trackDeg, onTrackChange, tenths });
  live.current = { trackDeg, onTrackChange, tenths };

  // Two fingers on the image turn the run. Touch events, added by hand so
  // the move can be refused to the browser (React's own touch listeners
  // are passive, and the browser would zoom the page under the fingers).
  // One finger is left alone, so the page still scrolls under it.
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    let from: { angle: number; track: number } | null = null;
    const between = (t: TouchList): number => bearingOfPoint(t[1]!.clientX - t[0]!.clientX, t[1]!.clientY - t[0]!.clientY);
    const begin = (e: TouchEvent): void => {
      if (e.touches.length !== 2 || !live.current.onTrackChange) return;
      from = { angle: between(e.touches), track: live.current.trackDeg };
      turning.current = true;
      if (e.cancelable) e.preventDefault();
    };
    const move = (e: TouchEvent): void => {
      if (!from || e.touches.length !== 2) return;
      if (e.cancelable) e.preventDefault();
      const next = turnedBearing(from.track, from.angle, between(e.touches), trackStepDeg);
      if (next !== live.current.trackDeg) live.current.onTrackChange?.(next);
    };
    const end = (e: TouchEvent): void => {
      if (e.touches.length < 2) {
        from = null;
        turning.current = false;
      }
    };
    el.addEventListener('touchstart', begin, { passive: false });
    el.addEventListener('touchmove', move, { passive: false });
    el.addEventListener('touchend', end);
    el.addEventListener('touchcancel', end);
    return () => {
      el.removeEventListener('touchstart', begin);
      el.removeEventListener('touchmove', move);
      el.removeEventListener('touchend', end);
      el.removeEventListener('touchcancel', end);
    };
  }, [trackStepDeg]);
  const tiles = tilesAround(gpsPin.lat, gpsPin.lon, zoom, HALF_WIDTH, HALF_HEIGHT);
  const scalePx = feetToPixels(SCALE_FT, gpsPin.lat, zoom) * IMAGE_SCALE;
  const landing = pixelOffset(gpsPin, dz, zoom);
  const bearing = `${trackDeg === 0 ? 360 : trackDeg}° ${compass(trackDeg)}`;
  const offset = offsetPixels(tenths / 10, toward, gpsPin.lat, zoom);
  // The line and its ticks are drawn about the offset point, so they reach
  // that much farther: zoomed in on a long offset, a run that still crosses
  // the frame would otherwise stop short inside it.
  const reach = HALF_WIDTH + HALF_HEIGHT + Math.hypot(offset.x, offset.y);
  const line = jumpRunLine(trackDeg, reach, 70);
  const offsetPoint = `a point ${fmtTenths(tenths)} nm ${TOWARD_WORD[toward]} of the GPS point`;
  // A tenth of a nautical mile apart where that leaves room, else half a mile.
  const tenthPx = nmToPixels(0.1, gpsPin.lat, zoom);
  const tenthTicks = tenthPx >= MIN_TICK_GAP_PX;
  const ticks = tenthTicks
    ? jumpRunTicks(trackDeg, tenthPx, reach)
    : jumpRunTicks(trackDeg, tenthPx * 5, reach, 9, 9);
  const tickPath = ticks.map((t) => `M${t.a.x.toFixed(1)},${t.a.y.toFixed(1)}L${t.b.x.toFixed(1)},${t.b.y.toFixed(1)}`).join('');
  // Setting an offset steps the image out, never in, until its point is in
  // the frame; the reader's own zoom stands otherwise.
  const changeOffset = (t: number): void => {
    setTenths(t);
    setZoom((z) => Math.min(z, fitZoom(t)));
  };
  // The mark under a finger on its handle: the offset the finger's place
  // on the image stands for. The zoom is left alone until the finger lifts,
  // or the image would step out from under it mid-drag.
  const dragTo = (e: PointerEvent<HTMLSpanElement>): void => {
    const box = frame.current?.getBoundingClientRect();
    if (!box) return;
    const o = offsetFromPixels(
      (e.clientX - (box.left + box.width / 2)) / IMAGE_SCALE,
      (e.clientY - (box.top + box.height / 2)) / IMAGE_SCALE,
      gpsPin.lat,
      zoom,
      MAX_TENTHS,
      TOWARD_STEP_DEG,
    );
    live.current.tenths = o.tenths;
    setTenths(o.tenths);
    if (o.tenths > 0) setToward(o.towardDeg);
  };
  const drop = (): void => {
    if (!dragging.current) return;
    dragging.current = false;
    setZoom((z) => Math.min(z, fitZoom(live.current.tenths)));
  };

  if (failed) {
    return <p className="muted small">The aerial image could not be loaded, so the jump run is not drawn. The figures above do not need it.</p>;
  }
  return (
    <figure className="jumprun">
      <div
        ref={frame}
        className="jumprun-frame"
        role="img"
        aria-label={`Aerial image of ${dz.name}, north up, with a line through ${tenths > 0 ? offsetPoint : 'the drop zone’s GPS point'} on a true bearing of ${bearing}`}
      >
        {/* Tiles and overlay in one layer, scaled together about the centre. */}
        <div className="jumprun-layer" style={{ transform: `scale(${IMAGE_SCALE})` }}>
          {tiles.map((t) => (
            <img
              key={`${t.z}/${t.y}/${t.x}`}
              className="sectional-tile"
              src={DZ_IMAGERY_TILES.url(t.z, t.y, t.x)}
              alt=""
              width={TILE_PX}
              height={TILE_PX}
              loading="lazy"
              style={{ left: `calc(50% + ${t.left}px)`, top: `calc(50% + ${t.top}px)` }}
              onError={() => setFailed(true)}
            />
          ))}
          <svg className="jumprun-overlay" width="1" height="1" aria-hidden="true">
            {/* The run, drawn about the point it passes through: the GPS
                point, or the offset from it. */}
            <g transform={tenths > 0 ? `translate(${px1(offset.x)},${px1(offset.y)})` : undefined}>
              {/* Dark under light: the line reads over pale fields and dark trees. */}
              <line className="jumprun-casing" x1={line.from.x} y1={line.from.y} x2={line.to.x} y2={line.to.y} />
              <line className="jumprun-line" x1={line.from.x} y1={line.from.y} x2={line.to.x} y2={line.to.y} />
              <path className="jumprun-tick-casing" d={tickPath} />
              <path className="jumprun-tick" d={tickPath} />
              <polygon className="jumprun-arrow" points={pts(line.arrow)} />
              {/* The offset point: a diamond, a third shape beside the cross
                  and the ring. */}
              {tenths > 0 && <path className="jumprun-offset" d="M0,-6L6,0L0,6L-6,0Z" />}
            </g>
            {/* The landing area, where it lies from the GPS point. */}
            <circle className="jumprun-dz" r="7" cx={landing.x.toFixed(1)} cy={landing.y.toFixed(1)} />
            {/* The GPS point, at the centre: a cross, in blue beside the
                ring's orange (the maintainer, 2026-11-30), so the two marks
                differ by shape and by colour, and both from the white run. */}
            <path className="jumprun-pin-casing" d="M-8,0H8M0,-8V8" />
            <path className="jumprun-pin" d="M-8,0H8M0,-8V8" />
          </svg>
        </div>
        {/* The handle on the offset's mark (the cross, while there is no
            offset): what a finger or a mouse takes hold of to move it. */}
        <span
          className="jumprun-handle"
          aria-hidden="true"
          style={{ left: `calc(50% + ${px1(offset.x * IMAGE_SCALE)}px)`, top: `calc(50% + ${px1(offset.y * IMAGE_SCALE)}px)` }}
          onPointerDown={(e) => {
            dragging.current = true;
            e.currentTarget.setPointerCapture?.(e.pointerId);
          }}
          onPointerMove={(e) => {
            if (dragging.current && !turning.current) dragTo(e);
          }}
          onPointerUp={drop}
          onPointerCancel={drop}
        />
        <span className="jumprun-north" aria-hidden="true">
          N ↑
        </span>
        <span className="jumprun-scale" style={{ width: `${scalePx.toFixed(1)}px` }} aria-hidden="true">
          {SCALE_FT.toLocaleString('en-US')} ft
        </span>
      </div>
      {/* A class of their own, styled as the hour stepper's buttons are: the
          Drift card's tests and the live-site check read `fc-step` as an
          hour step. */}
      <div className="sectional-zoom" role="group" aria-label="Image zoom">
        <button type="button" className="jumprun-step" onClick={() => setZoom((z) => z - 1)} disabled={zoom <= DZ_IMAGERY_TILES.minZoom}>
          − Zoom out
        </button>
        <button type="button" className="jumprun-step" onClick={() => setZoom((z) => z + 1)} disabled={zoom >= DZ_IMAGERY_TILES.maxZoom}>
          + Zoom in
        </button>
      </div>
      {/* The offset as figures, under the image since 2026-12-02: above it,
          a drag that made an offset brought the second box into the row,
          the row wrapped, and the image moved down from under the finger,
          so the mark landed twice as far out (seen in a browser). Under
          it, nothing they do moves the image. */}
      <div className="drift-inputs jumprun-boxes">
        <SelectField
          label="Offset from the GPS point (nautical miles)"
          value={tenths}
          options={OFFSET_TENTHS}
          format={(t) => (t === 0 ? 'none' : fmtTenths(t))}
          onChange={changeOffset}
        />
        {tenths > 0 && (
          <SelectField label="Offset toward" value={toward} options={OFFSET_TOWARD} format={(d) => TOWARD_WORD[d] ?? ''} onChange={setToward} />
        )}
      </div>
      {/* A key, not a paragraph (the maintainer, 2026-11-25: the card was
          "super wordy"). North and the bar's length are on the image. */}
      <figcaption className="muted small">
        Drag the ringed {tenths > 0 ? 'diamond' : 'cross'} to offset the run
        {onTrackChange ? '; two fingers on the image, or the dial, turn it' : ''}. Blue cross: the drop zone&rsquo;s GPS point, as the maintainer and an instructor believe it (2026-11-27; not confirmed against a
        pilot&rsquo;s GPS). Orange ring: the landing area.{tenths > 0 ? ` Diamond: ${offsetPoint}.` : ''} Ticks:{' '}
        {tenthTicks ? 'every 0.1 nautical mile' : 'every 0.5 nautical mile at this zoom'} from the{' '}
        {tenths > 0 ? 'diamond' : 'cross'}. The bearing{tenths > 0 ? ' and offset' : ''} only: where the run lies
        and exits start is the spotter&rsquo;s and the pilot&rsquo;s. Image:{' '}
        <a href={DATA_SOURCES.usgsImagery.url} target="_blank" rel="noopener noreferrer">
          {DATA_SOURCES.usgsImagery.label}
        </a>
      </figcaption>
    </figure>
  );
}
