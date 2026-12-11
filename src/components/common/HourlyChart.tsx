import { useId } from 'react';
import type { HourlyPoint } from '../../domain/types';
import { fmtLimitSpeed, toSpeed, type SpeedUnit } from '../../domain/units';
import { limitLines, type Thresholds } from '../../config/thresholds';
import { lowerLimitPublished, lowerLimitUnchecked, withNotHere } from '../../domain/advisories';
import { SourceLink } from './SourceLink';
import { MoreInfo } from './MoreInfo';
import { SimTermSegments } from './SimTerm';
import { linkableTerms, splitGlossaryTerms } from '../../config/simGlossary';
import { fmtShortHour, fmtWeekday, localDateKey } from '../format';
import { SITE } from '../../config/site';
import { nightIntervals, skySpans } from '../../domain/sun';

/** Compact, dependency-free SVG chart of the hours given (18 h to 7 days):
 *  surface wind (line),
 *  gust (dashed line) on a wind-speed axis, with precip probability as
 *  background bars, and the hours between sunset and sunrise at the drop
 *  zone as a dark band behind everything, gridlines included. A sun or a
 *  moon above the plot names each day and night span it can see. */
export function HourlyChart({
  points,
  unit,
  limits,
  dayNames = true,
  precip: showPrecip = true,
}: {
  points: HourlyPoint[];
  unit: SpeedUnit;
  /** Name the days under the hours. Off for a chart whose heading already
   *  names its one day (the 10-day outlook's day detail). Past 72 h the
   *  axis names days whatever this says, having no hour labels. */
  dayNames?: boolean;
  /** The jumper profile's limits, drawn as reference lines where a published
   *  source sets them (`limitLines`): the BSR student maximum, or a waiver
   *  tier's wind limit and gust ceiling. Nothing for Licensed, which has
   *  none published, unless the reader set their own in Settings, which
   *  `limitLines` marks as theirs and the legend calls "your". */
  limits?: Thresholds;
  /** Draw the precip chance as bars behind the wind. Off where the sky
   *  panel under the chart draws it (HourlyForecastPanel). */
  precip?: boolean;
}): JSX.Element {
  // Without the colons React puts in an id, so the url(#…) reference needs
  // no escaping.
  const maskId = useId().replace(/:/g, '');
  const W = HC_W;
  const padL = HC_PAD_L;
  const padR = HC_PAD_R;
  const plotW = W - padL - padR;
  const n = points.length;
  const xOf = (i: number): number => padL + (n <= 1 ? 0 : (i / (n - 1)) * plotW);

  // Each local day in view named at the middle of the part of it the chart
  // shows (local noon for a whole day), so the hours before the first noon
  // are named too; a part too narrow to hold its name gets none. Up to
  // three days this is a second row under about six clock-hour labels;
  // beyond that it is the only row, since a label every n/6 hours would
  // land on a different hour each day with no date to tell the days apart.
  const spans: { key: string; text: string; first: number; last: number }[] = [];
  points.forEach((p, i) => {
    const key = localDateKey(p.time);
    const s = spans[spans.length - 1];
    if (s && s.key === key) s.last = i;
    else spans.push({ key, text: fmtWeekday(p.time), first: i, last: i });
  });
  const longRange = n > DAY_LABELS_AFTER_H;
  const showDays = dayNames || longRange;
  const dayLabels = showDays
    ? spans.flatMap((s) =>
        xOf(s.last) - xOf(s.first) >= MIN_DAY_SPAN ? [{ x: (xOf(s.first) + xOf(s.last)) / 2, text: s.text, key: s.key }] : [],
      )
    : [];
  const labelEvery = Math.max(1, Math.round(n / 6));
  const hourLabels = longRange
    ? []
    : points.flatMap((p, i) => (i % labelEvery === 0 ? [{ i, text: fmtShortHour(p.time) }] : []));
  // The row for day names is kept whenever the chart names days under its
  // hours, even when no day is wide enough to name, so the card does not
  // change height as the hours roll by.
  const twoRows = !longRange && showDays;
  const H = 154 + (twoRows ? DAY_ROW : 0);
  // The top margin holds the sun and moon (ICON_Y), so no line or bar is
  // ever drawn through one: the plot starts below them.
  const padT = 24;
  const padB = 18 + (twoRows ? DAY_ROW : 0);
  const plotH = H - padT - padB;
  const hourY = padT + plotH + 12;
  const dayY = H - 6;

  const conv = (v: number | null): number | null => (v == null ? null : toSpeed(v, unit));
  const speeds = points.map((p) => conv(p.windSpeedKt));
  const gusts = points.map((p) => conv(p.windGustKt));
  const precip = showPrecip ? points.map((p) => p.precipProbPct) : [];

  const lines = limitLines(limits);
  const peak = Math.max(
    20,
    ...speeds.filter((v): v is number => v != null),
    ...gusts.filter((v): v is number => v != null),
  );
  // Every limit line clearly below the top gridline, where it would hide:
  // the 21+ tier's 20 mph gust ceiling (17.4 kt, 19.99… mph converted back)
  // lands on a 20 mph axis top, and a figure edited in Settings can be
  // anywhere. Measured in chart units, so it holds on any axis.
  // In the display unit, as `speeds` and `gusts` are: knots or mph.
  let maxSpeed = Math.ceil(peak / 5) * 5;
  while (lines.some((l) => (1 - toSpeed(l.kt, unit) / maxSpeed) * plotH < MIN_LIMIT_GAP)) maxSpeed += 5;

  const yOf = (speed: number): number => padT + (1 - speed / maxSpeed) * plotH;

  const path = (vals: (number | null)[]): string => {
    let d = '';
    let pen = false;
    vals.forEach((v, i) => {
      if (v == null) {
        pen = false;
        return;
      }
      d += `${pen ? 'L' : 'M'}${xOf(i).toFixed(1)},${yOf(v).toFixed(1)} `;
      pen = true;
    });
    return d.trim();
  };

  const gridSpeeds = [0, maxSpeed / 2, maxSpeed];
  // A 2-unit gap between bars where there is room; over a week (about 1.8
  // units an hour) a quarter of the step, so neighbouring translucent bars
  // never overlap into darker strips.
  const step = n > 1 ? plotW / n : plotW;
  const barW = n > 1 ? Math.max(1, step - Math.min(2, step / 4)) : plotW;

  // Night at the drop zone, sunset to sunrise: the same times the 14 CFR
  // 105.19 night flag and the Daylight card use (domain/sun.ts), so the shade
  // starts where the flag would. A plain fact of the sky, drawn in a neutral
  // shade with no word on it. The points are hourly, so time maps linearly
  // onto the same axis the lines use.
  const t0 = points[0]?.time;
  const tN = points[n - 1]?.time;
  const xAt = (t: number): number => padL + ((t - t0) / (tN - t0)) * plotW;
  const nights = n > 1 ? nightIntervals(SITE.dz.lat, SITE.dz.lon, t0, tN) : [];
  // A sun over each stretch of daylight on the chart and a moon over each
  // night, at the middle of the part that is shown, so a night that runs off
  // the right edge is still labelled over its visible part. A span too
  // narrow to hold the glyph without crowding the next one gets none; the
  // band and its edge lines still mark it.
  const icons =
    n > 1
      ? skySpans(nights, t0, tN)
          .map((s) => ({ kind: s.kind, x0: xAt(s.start), x1: xAt(s.end) }))
          .filter((s) => s.x1 - s.x0 >= MIN_ICON_SPAN_PX)
          .map((s) => ({ kind: s.kind, x: (s.x0 + s.x1) / 2 }))
      : [];

  return (
    <svg className="hchart" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Hourly wind forecast">
      {/* night, sunset to sunrise, as a dark band: drawn first so the
          gridlines, the (translucent) precip bars and the lines all sit on
          top of it. A grey band read lighter than the day around it on this
          dark theme; dark reads as night. */}
      {nights.map(([a, b]) => (
        <rect
          key={a}
          className="hc-night"
          x={xAt(a)}
          y={padT}
          width={Math.max(0, xAt(b) - xAt(a))}
          height={plotH}
        />
      ))}
      {/* A thin line at each sunset and sunrise inside the chart. No fill
          can get much darker than this dark panel (black is about 1.25:1
          against it), so the band's own edge is low contrast; the lines
          mark where night starts and ends. */}
      {nights
        .flatMap(([a, b]) => [a, b])
        .filter((t) => t > t0 && t < tN)
        .map((t) => (
          <line key={`edge-${t}`} className="hc-night-edge" x1={xAt(t)} y1={padT} x2={xAt(t)} y2={padT + plotH} />
        ))}

      {/* Day and night, named above the plot. They mark the spans the band
          and its lines already draw; they are not the sun's or the moon's
          place in the sky, and the crescent is not the moon's phase. */}
      {icons.some((i) => i.kind === 'night') && (
        <defs>
          <mask id={maskId}>
            <circle r={6} fill="white" />
            <circle cx={3} cy={-2} r={5} fill="black" />
          </mask>
        </defs>
      )}
      {icons.map((i) =>
        i.kind === 'day' ? (
          <g key={`sun-${i.x}`} className="hc-sun" transform={`translate(${i.x.toFixed(1)} ${ICON_Y})`}>
            <title>daylight, sunrise to sunset</title>
            {Array.from({ length: 8 }, (_, k) => {
              const a = (k * Math.PI) / 4;
              return (
                <line key={k} x1={6.5 * Math.cos(a)} y1={6.5 * Math.sin(a)} x2={8.5 * Math.cos(a)} y2={8.5 * Math.sin(a)} />
              );
            })}
            <circle r={4} />
          </g>
        ) : (
          <g key={`moon-${i.x}`} className="hc-moon" transform={`translate(${i.x.toFixed(1)} ${ICON_Y})`}>
            <title>night, sunset to sunrise</title>
            <circle r={5.5} mask={`url(#${maskId})`} />
          </g>
        ),
      )}

      {/* y gridlines + labels, in the display unit */}
      {gridSpeeds.map((kt) => (
        <g key={kt}>
          <line className="hc-grid" x1={padL} y1={yOf(kt)} x2={W - padR} y2={yOf(kt)} />
          <text className="hc-axis" x={padL - 4} y={yOf(kt) + 3} textAnchor="end">
            {Math.round(kt)}
          </text>
        </g>
      ))}

      {/* precip probability bars (background) */}
      {precip.map((p, i) =>
        p != null && p > 0 ? (
          <rect
            key={i}
            className="hc-precip"
            x={xOf(i) - barW / 2}
            y={padT + (1 - p / 100) * plotH}
            width={barW}
            height={(p / 100) * plotH}
          />
        ) : null,
      )}

      {/* The profile's limits (published, or edited in Settings and labelled
          so), under the forecast lines so those
          stay readable where they cross. The same colours as the Surface
          wind card's bands; dotted, so neither is taken for the dashed gust
          line. Their figures are in the legend, not on the plot, where a
          label would sit in the way of the forecast it is read against. */}
      {lines.map((l) => {
        const y = yOf(toSpeed(l.kt, unit));
        return (
          <g key={l.kind} className={`hc-limit hc-limit-${l.kind}`}>
            <line x1={padL} y1={y} x2={W - padR} y2={y} />
          </g>
        );
      })}

      {/* gust + wind lines */}
      <path className="hc-gust" d={path(gusts)} fill="none" />
      <path className="hc-wind" d={path(speeds)} fill="none" />

      {/* x labels */}
      {hourLabels.map(({ i, text }) => (
        <text key={points[i].time} className="hc-axis" x={xOf(i)} y={hourY} textAnchor="middle">
          {text}
        </text>
      ))}
      {dayLabels.map(({ x, text, key }) => (
        <text key={`day-${key}`} className="hc-axis hc-day" x={x} y={dayY} textAnchor="middle">
          {text}
        </text>
      ))}
    </svg>
  );
}

/** The chart's width and side margins, in chart units: the sky panel under
 *  it (HourlySkyChart) draws its hours at the same x, so the two read as one
 *  time axis. */
export const HC_W = 340;
export const HC_PAD_L = 26;
export const HC_PAD_R = 8;

/** The least gap, in chart units, between a limit line and the top
 *  gridline: enough to see the dotted line apart from the solid one. */
const MIN_LIMIT_GAP = 4;

/** Longer than this many hours, the axis names days and not hours. */
const DAY_LABELS_AFTER_H = 72;
/** The height, in chart units, of the row of day names under the hours. */
const DAY_ROW = 11;
/** The narrowest part of a day, in chart units, that gets its name: a
 *  little over a three-letter name's width, so names never touch. */
const MIN_DAY_SPAN = 20;

/** Where the sun and moon sit: the middle of the chart's top margin. */
const ICON_Y = 11;
/** The narrowest day or night span, in chart units, that gets a glyph: a
 *  little over the sun's 17-unit width, so two glyphs never touch. */
const MIN_ICON_SPAN_PX = 20;


/** Each mark the chart draws, by its swatch class, and its name. */
const LEGEND: readonly (readonly [string, string])[] = [
  ['wind', 'wind'],
  ['gust', 'gust'],
  ['precip', 'precip chance'],
  ['night', 'sunset to sunrise'],
];

/** The chart's key, one copy for every card that shows the chart, so a key
 *  cannot drift from the marks it names. Given the same `limits` as the
 *  chart, it names the limit lines too, whose profile they are, and the
 *  source that sets them, or that a figure was edited in Settings, in which
 *  case the source does not set it. */
export function HourlyLegend({
  unit,
  limits,
  profile,
  precip = true,
}: {
  unit: SpeedUnit;
  limits?: Thresholds;
  /** The profile's name as the header selector shows it. */
  profile?: string;
  /** Whether the chart drew the precip bars (HourlyChart's `precip`). */
  precip?: boolean;
}): JSX.Element {
  const lines = limitLines(limits);
  const edited = lines.filter((l) => l.edited);
  return (
    <>
      <p className="hc-legend">
        {/* Each swatch and its words wrap as one, so a narrow card never
            leaves a swatch at the end of one line and its name on the next. */}
        {LEGEND.filter(([key]) => precip || key !== 'precip').map(([key, label]) => (
          <span key={key} className="hc-legend-item">
            <span className={`hc-key hc-key-${key}`} /> {key === 'gust' ? `${label} (${unit})` : label}
          </span>
        ))}
        {lines.map((l) => (
          <span key={l.kind} className="hc-legend-item">
            <span className={`hc-key hc-key-limit-${l.kind}`} /> {l.own ? 'your ' : ''}
            {l.kind === 'wind' ? 'wind limit' : 'gust ceiling'}{' '}
            {fmtLimitSpeed(l.kt, unit)}
            {/* A figure the reader edited is not the source's: said beside
                the figure, not only in the note under it. */}
            {l.edited ? ' (edited)' : ''}
          </span>
        ))}
      </p>
      {/* An own limit has no source: the reader set it in Settings. */}
      {lines.some((l) => l.own) && (
        <p className="muted small">
          Limit lines: your own, set in Settings. No published source sets them for{' '}
          {profile ?? 'this profile'}.
        </p>
      )}
      {lines.length > 0 && limits?.windLimitCitation && (
        <p className="muted small">
          Limit lines: {profile ?? 'this profile'}. Source: <SourceLink citation={limits.windLimitCitation} />.
          {edited.length > 0 &&
            ` The ${edited.map((l) => (l.kind === 'wind' ? 'wind limit' : 'gust ceiling')).join(' and ')} ${
              edited.length > 1 ? 'are' : 'is'
            } edited in Settings, so the source does not set ${edited.length > 1 ? 'them' : 'it'}; the published figures are on the Wind card.`}
        </p>
      )}
      {/* The BSR's second student figure, which no line here marks: the
          Wind card's sentence and test (lowerLimitPublished,
          lowerLimitUnchecked), so the two cannot disagree. Folded with the
          Wind card's since 2026-12-05 (MoreInfo has why). */}
      {lines.length > 0 && limits?.windLimitCitation && lowerLimitUnchecked(limits) && (
        <MoreInfo label="More on the limit line">
          <p className="muted small">
            <SimTermSegments
              segments={splitGlossaryTerms(
                withNotHere(`${lowerLimitPublished(limits, unit)} The limit line is not it.`, limits),
                // The legend cites the limit lines' source, and the
                // sentence's figure is the caveat's: neither may sit
                // beside a glossary link to the document it cites.
                linkableTerms([limits.windLimitCitation, limits.windBandCaveat?.citation]),
              )}
            />
          </p>
        </MoreInfo>
      )}
    </>
  );
}
