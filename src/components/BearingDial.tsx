import { useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { compass } from '../domain/units';
import { bearingOfPoint, snapBearing } from '../domain/jumpRunMap';

/** Tick marks round the rim: every 30°, the four cardinal ones longer. */
const TICKS = Array.from({ length: 12 }, (_, i) => i * 30);
/** A press this near the hub, in px, points nowhere: no bearing is read. */
const HUB_PX = 5;

/**
 * A bearing set by hand: a compass dial whose needle points where the jump
 * run flies toward (the maintainer, 2026-12-02: "Make the direction a dial
 * that's clickable or draggable"). A tap sets the bearing to where it
 * landed; a drag turns the needle after the finger, which may leave the
 * dial once it is down, so a small dial still turns finely. The value moves
 * in the caller's steps, the same ones its list offers.
 *
 * A slider to a keyboard and a screen reader: the arrow keys move it a
 * step, and its value is spoken as the card prints a bearing ("270° W").
 * The list beside it is the other way to the same value, for one typed or
 * picked exactly.
 *
 * It draws no wind and no colour of a flag's: north at the top, a needle,
 * nothing that reads as advice on where to point it.
 */
export function BearingDial({
  value,
  stepDeg,
  label,
  onChange,
}: {
  /** Degrees true, 0 (north) up to 360 less a step. */
  value: number;
  stepDeg: number;
  /** What the dial sets, for a screen reader. */
  label: string;
  onChange: (deg: number) => void;
}): JSX.Element {
  const dial = useRef<HTMLDivElement>(null);
  const held = useRef(false);

  const pointAt = (e: PointerEvent<HTMLDivElement>): void => {
    const box = dial.current?.getBoundingClientRect();
    if (!box) return;
    const x = e.clientX - (box.left + box.width / 2);
    const y = e.clientY - (box.top + box.height / 2);
    if (Math.hypot(x, y) < HUB_PX) return;
    const next = snapBearing(bearingOfPoint(x, y), stepDeg);
    if (next !== value) onChange(next);
  };
  const step = (by: number): void => onChange(snapBearing(value + by, stepDeg));
  const onKey = (e: KeyboardEvent<HTMLDivElement>): void => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowUp') step(stepDeg);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') step(-stepDeg);
    else if (e.key === 'PageUp') step(90);
    else if (e.key === 'PageDown') step(-90);
    else return;
    e.preventDefault();
  };

  return (
    <div
      ref={dial}
      className="bearing-dial"
      role="slider"
      tabIndex={0}
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={360 - stepDeg}
      aria-valuenow={value}
      aria-valuetext={`${value === 0 ? 360 : value}° ${compass(value)}`}
      onKeyDown={onKey}
      onPointerDown={(e) => {
        held.current = true;
        // A finger that slides off the dial keeps turning it.
        e.currentTarget.setPointerCapture?.(e.pointerId);
        pointAt(e);
      }}
      onPointerMove={(e) => {
        if (held.current) pointAt(e);
      }}
      onPointerUp={() => {
        held.current = false;
      }}
      onPointerCancel={() => {
        held.current = false;
      }}
    >
      <svg viewBox="-50 -50 100 100" width="96" height="96" aria-hidden="true">
        <circle className="bearing-dial-rim" r="36" />
        {TICKS.map((t) => (
          <line key={t} className="bearing-dial-tick" y1={-36} y2={t % 90 === 0 ? -28 : -32} transform={`rotate(${t})`} />
        ))}
        <text className="bearing-dial-north" y="-40" textAnchor="middle">
          N
        </text>
        {/* The needle: from the hub toward where the run flies. */}
        <g transform={`rotate(${value})`}>
          <line className="bearing-dial-needle" y1="8" y2="-27" />
          <path className="bearing-dial-tip" d="M0,-37L7,-24L-7,-24Z" />
        </g>
        <circle className="bearing-dial-hub" r="3.5" />
      </svg>
    </div>
  );
}
