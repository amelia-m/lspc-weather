import type { HourlyPoint } from '../../domain/types';
import { skyAxisTopFt, weatherSpans } from '../../domain/hourlySky';
import { CITATIONS } from '../../config/thresholds';
import { HC_PAD_L, HC_PAD_R, HC_W } from './HourlyChart';
import { SourceLink } from './SourceLink';
import { fmtShortHour, fmtWeekday, localDateKey } from '../format';

/** The exit altitude and the line it gives, when the page has an exit
 *  altitude to read (the Drift card's, on the Jumpers tab). */
export interface ExitCloudLine {
  exitFtAgl: number;
  clearanceFt: number;
  lineFtAgl: number;
}

const ft = (n: number): string => `${n.toLocaleString('en-US')} ft`;
const kft = (n: number): string => (n === 0 ? '0' : `${n / 1000}k`);

/**
 * The sky under the hourly wind chart, at the same hours and the same x
 * (HC_W, HC_PAD_L, HC_PAD_R): NWS's weather words on top, its ceiling
 * forecast as a step line in feet above the ground, and its precip chance
 * as a strip of bars, which this panel took from behind the wind lines.
 * One dotted line marks the reader's exit altitude plus 14 CFR 105.17's
 * distance below cloud (src/domain/hourlySky.ts). No colour by value, no
 * flag, and nothing says whether an hour is fit to jump: a ceiling under
 * the line is the rule's arithmetic, which the key says is not all of it.
 */
export function HourlySkyChart({ points, exitLine = null }: { points: HourlyPoint[]; exitLine?: ExitCloudLine | null }): JSX.Element {
  const W = HC_W;
  const padL = HC_PAD_L;
  const padR = HC_PAD_R;
  const plotW = W - padL - padR;
  const n = points.length;
  const xOf = (i: number): number => padL + (n <= 1 ? 0 : (i / (n - 1)) * plotW);
  const step = n > 1 ? plotW / (n - 1) : plotW;

  // Rows, in chart units: the weather words, the ceiling plot, the precip strip.
  const wxTop = 2;
  const wxH = 12;
  const plotT = wxTop + wxH + 4;
  const plotH = 54;
  const stripT = plotT + plotH + 6;
  const stripH = 14;
  const H = stripT + stripH + 2;

  const top = skyAxisTopFt(exitLine?.lineFtAgl ?? null);
  const yOf = (f: number): number => plotT + (1 - Math.min(f, top) / top) * plotH;

  // The ceiling as steps: each hour's figure held across its own width, the
  // steps joined where two hours in a row have one. A ceiling above the top
  // is drawn on the top edge; an hour the forecast covers with no ceiling
  // ("none") gets a hollow tick there; past the forecast's reach, nothing.
  const half = step / 2;
  const left = (i: number): number => Math.max(padL, xOf(i) - half);
  const right = (i: number): number => Math.min(W - padR, xOf(i) + half);
  let ceilPath = '';
  let pen = false;
  points.forEach((p, i) => {
    if (p.ceilingFtAgl == null) {
      pen = false;
      return;
    }
    const y = yOf(p.ceilingFtAgl).toFixed(1);
    ceilPath += `${pen ? 'L' : 'M'}${left(i).toFixed(1)},${y} L${right(i).toFixed(1)},${y} `;
    pen = true;
  });
  const none = points.flatMap((p, i) => (p.ceilingForecast && p.ceilingFtAgl == null ? [i] : []));
  const reachEnd = points.findIndex((p) => !p.ceilingForecast);

  const spans = weatherSpans(points.map((p) => p.weather));
  // About 4.3 chart units a character at the axis's 8px type.
  const fits = (label: string, width: number): boolean => label.length * 4.3 <= width - 2;

  const days = n > 72;
  const labelEvery = Math.max(1, Math.round(n / 6));

  return (
    <svg className="hchart hsky" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Hourly sky forecast: NWS weather, ceiling and precip chance">
      {/* weather words, one mark per run of hours with the same words */}
      {spans.map((s, k) => {
        const x0 = left(s.first);
        const x1 = right(s.last);
        return (
          <g key={`wx-${s.first}`} className="hsky-wx">
            <title>{`${fmtShortHour(points[s.first].time)} to ${fmtShortHour(points[s.last].time + 3600_000)}: ${s.label}`}</title>
            <rect x={x0} y={wxTop} width={Math.max(1, x1 - x0)} height={wxH} rx={2} />
            {/* The words where they fit; else the run's number, which the
                list under the key gives words to (HourlySkyKey). */}
            {(fits(s.label, x1 - x0) || x1 - x0 >= 7) && (
              <text x={(x0 + x1) / 2} y={wxTop + 8.5} textAnchor="middle">
                {fits(s.label, x1 - x0) ? s.label : String(k + 1)}
              </text>
            )}
          </g>
        );
      })}

      {/* ceiling gridlines, ft AGL */}
      {[0, top / 2, top].map((f) => (
        <g key={f}>
          <line className="hc-grid" x1={padL} y1={yOf(f)} x2={W - padR} y2={yOf(f)} />
          <text className="hc-axis" x={padL - 4} y={yOf(f) + 3} textAnchor="end">
            {kft(f)}
          </text>
        </g>
      ))}

      {/* where the ceiling forecast stops, inside the hours shown */}
      {reachEnd > 0 && (
        <line className="hsky-reach" x1={left(reachEnd)} y1={plotT} x2={left(reachEnd)} y2={plotT + plotH} />
      )}

      {exitLine && (
        <line className="hsky-exit" x1={padL} y1={yOf(exitLine.lineFtAgl)} x2={W - padR} y2={yOf(exitLine.lineFtAgl)} />
      )}

      {/* No ceiling forecast for the hour: a pale strip along the top edge,
          as the Ceiling & sky card marks a sky with nothing under its top;
          not a line, so it cannot be taken for the dotted exit line. */}
      {none.map((i) => (
        <rect key={`none-${i}`} className="hsky-none" x={left(i)} y={plotT - 3} width={Math.max(0.5, right(i) - left(i))} height={3} />
      ))}
      <path className="hsky-ceil" d={ceilPath.trim()} fill="none" />

      {/* precip chance, a bar per hour, full height 100% */}
      <line className="hc-grid" x1={padL} y1={stripT + stripH} x2={W - padR} y2={stripT + stripH} />
      <text className="hc-axis" x={padL - 4} y={stripT + stripH} textAnchor="end">
        %
      </text>
      {points.map((p, i) =>
        p.precipProbPct != null && p.precipProbPct > 0 ? (
          <rect
            key={`pop-${p.time}`}
            className="hc-precip"
            x={left(i) + 0.5}
            y={stripT + (1 - p.precipProbPct / 100) * stripH}
            width={Math.max(0.5, right(i) - left(i) - 1)}
            height={(p.precipProbPct / 100) * stripH}
          />
        ) : null,
      )}

      {/* hours for orientation, as sparse as the wind chart's; the wind
          chart above carries the full axis */}
      {!days &&
        points.map((p, i) =>
          i % labelEvery === 0 && i > 0 ? (
            <line key={`tick-${p.time}`} className="hsky-tick" x1={xOf(i)} y1={plotT + plotH} x2={xOf(i)} y2={plotT + plotH + 2} />
          ) : null,
        )}
      {days &&
        points.map((p, i) =>
          i > 0 && localDateKey(p.time) !== localDateKey(points[i - 1].time) ? (
            <line key={`day-${p.time}`} className="hsky-tick" x1={xOf(i)} y1={plotT + plotH} x2={xOf(i)} y2={plotT + plotH + 2}>
              <title>{fmtWeekday(p.time)}</title>
            </line>
          ) : null,
        )}
    </svg>
  );
}

/** The sky panel's key, in view under it: each mark, whose figure the line
 *  is, and what the line does not settle (her "yes" of 2026-12-11 to a key
 *  that says 105.17 cannot be settled by a ceiling line alone). */
export function HourlySkyKey({ points, exitLine = null }: { points: HourlyPoint[]; exitLine?: ExitCloudLine | null }): JSX.Element {
  const reachEnd = points.find((p) => !p.ceilingForecast);
  const top = skyAxisTopFt(exitLine?.lineFtAgl ?? null);
  const spans = weatherSpans(points.map((p) => p.weather));
  const anyWx = spans.length > 0;
  const wxKnown = points.some((p) => p.weather !== undefined);
  return (
    <>
      <p className="hc-legend">
        <span className="hc-legend-item">
          <span className="hc-key hsky-key-ceil" /> ceiling, ft AGL ({kft(top)} or higher on the top line)
        </span>
        <span className="hc-legend-item">
          <span className="hc-key hsky-key-none" /> no ceiling
        </span>
        <span className="hc-legend-item">
          <span className="hc-key hsky-key-wx" /> NWS weather words
        </span>
        <span className="hc-legend-item">
          <span className="hc-key hc-key-precip" /> precip chance
        </span>
        {exitLine && (
          // Long enough to wrap at 320 px (it ran the page to 371 px on
          // one line): the swatch and the figure stay together.
          <span className="hc-legend-item hsky-exit-item">
            <span className="hsky-exit-head">
              <span className="hc-key hsky-key-exit" /> {ft(exitLine.lineFtAgl)} AGL:
            </span>{' '}
            your exit, {ft(exitLine.exitFtAgl)}, plus {ft(exitLine.clearanceFt)} below cloud
          </span>
        )}
      </p>
      {/* Every run of weather words with its hours, numbered as the chart's
          marks are: on a phone most marks are too narrow for their words. */}
      {anyWx && (
        <ol className="hsky-wx-list small">
          {spans.map((s) => (
            <li key={s.first}>
              {fmtWeekday(points[s.first].time)} {fmtShortHour(points[s.first].time)} to {fmtShortHour(points[s.last].time + 3600_000)}:{' '}
              {s.label}
            </li>
          ))}
        </ol>
      )}
      {exitLine && (
        <p className="muted small">
          Exit altitude from the Drift card. 14 CFR 105.17 bars jumping into or through cloud and sets{' '}
          {ft(exitLine.clearanceFt)} below cloud at this exit; it also sets distances above and beside cloud and a flight
          visibility, and a broken layer has gaps, so a ceiling above or below the line does not settle it. Source:{' '}
          <SourceLink citation={CITATIONS.far10517} />.
        </p>
      )}
      {(reachEnd || !anyWx) && (
        <p className="muted small">
          {reachEnd ? `The NWS ceiling forecast ends ${fmtWeekday(reachEnd.time)} ${fmtShortHour(reachEnd.time)}.` : ''}
          {reachEnd && !anyWx ? ' ' : ''}
          {anyWx ? '' : wxKnown ? 'No NWS weather words in these hours.' : 'No NWS weather words in this forecast.'}
        </p>
      )}
    </>
  );
}
