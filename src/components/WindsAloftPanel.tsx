import { useState, type ReactNode } from 'react';
import type { CurrentConditions, WindsAloftLevel, WindsAloftSource, WindsAloftValidity, WindsMethod } from '../domain/types';
import { compass, fmtSpeed, fmtTemp, type SpeedUnit, type TempUnit } from '../domain/units';
import { windsAloftTop } from '../domain/windsAloft';
import { TEMP_SCALE_STOPS, tempColour, tempScaleGradient, tempScalePercent } from '../domain/tempScale';
import { SPEED_BAR_FULL_KT, arrowOpacity, arrowSize, shortAltitude, speedBarOver, speedBarPercent } from '../domain/aloftTable';
import { METAR_STATION_OFFSET, SITE, WINDS_ALOFT_LEVELS_AGL } from '../config/site';
import { DATA_SOURCES, windsAloftSourceInUse } from '../config/sources';
import { SourceLinks } from './common/SourceLinks';
import { ForecastGustStats, WindHalfTitle } from './SurfaceWindPanel';
import { FallbackSources } from './common/FallbackSources';
import { CITATIONS, type Thresholds } from '../config/thresholds';
import { agoText } from '../domain/reportAge';
import { useNow } from '../hooks/useNow';
import { Panel } from './common/Panel';
import { NerdStats } from './common/NerdStats';
import { SourceLink } from './common/SourceLink';
import { MoreInfo } from './common/MoreInfo';
import { ReadingKey } from './common/ReadingKey';
import { SimTerm } from './common/SimTerm';
import { ForecastHourNav, type WindsHourNav } from './common/ForecastHourNav';
import { fmtClock, windCells } from './format';
import { windLimitMarks, type WindLimitMark } from './windLimitMarks';

/** Altitudes (ft AGL) shown when the card is collapsed. LSPC jumps top out
 *  around 10,000 ft, so the default view stops there and keeps the low levels
 *  that matter for the landing pattern and opening (surface, 500, 1k, 3k) plus a
 *  couple in between for the exit/freefall drift. Expanding reveals every
 *  level the source answered for, up to the top of `WINDS_ALOFT_LEVELS_AGL`
 *  when the profile is complete. */
const COLLAPSED_ALTITUDES_FT = new Set([0, 500, 1000, 3000, 5000, 7000, 10000]);

/** "9,000 ft": the form every altitude on this card takes. */
const fmtFt = (ft: number): string => `${ft.toLocaleString()} ft`;

/** Winds aloft at jump altitudes, the skydiver-specific centerpiece. An arrow
 *  points the direction the wind is blowing TOWARD (drift direction).
 *
 *  The card leads with the forecast valid time in both local and Zulu. These
 *  levels are a forecast FOR one hour, never a reading of the current moment,
 *  and without the hour stated a jumper comparing them against another winds
 *  tool cannot tell an ordinary hour offset from a real data disagreement. */
export function WindsAloftPanel({
  levels,
  source,
  validity,
  hourNav,
  unit,
  onUnitChange,
  tempUnit = 'F',
  onTempUnitChange,
  method = 'all',
  onMethodChange,
  schulzeAvailable = false,
  schulzeGroundFtMsl = null,
  observed = null,
  limits = null,
  surface = null,
}: {
  levels: WindsAloftLevel[];
  source: WindsAloftSource | null | undefined;
  /** When these levels are valid. Undefined until winds aloft have loaded. */
  validity?: WindsAloftValidity | null;
  /** Step buttons; absent on a source with one hour. */
  hourNav?: WindsHourNav | null;
  unit: SpeedUnit;
  /** Page-wide unit setter, handed to the header toggle. Required rather than
   *  optional: the level speeds here are what a jumper cross-checks against
   *  another winds tool, and those tools differ in which unit they print, so
   *  the switch belongs with every rendering of this table. */
  onUnitChange: (u: SpeedUnit) => void;
  /** Page-wide temperature unit and its setter, for the card's °F/°C switch.
   *  Optional so a test can render the card without them; App passes both. */
  tempUnit?: TempUnit;
  onTempUnitChange?: (u: TempUnit) => void;
  /** Which table to show: every sample this app takes, or the table as Mark
   *  Schulze's tool builds it. Page-wide, shared with the drift card. */
  method?: WindsMethod;
  onMethodChange?: (m: WindsMethod) => void;
  /** Whether this hour has the Schulze-method table (Open-Meteo only). */
  schulzeAvailable?: boolean;
  /** The ground Mark Schulze's altitudes count from, ft MSL (useWindsHour);
   *  null where it is not known. */
  schulzeGroundFtMsl?: number | null;
  /** KPMV's latest report, shown as a marked row at the foot of the table,
   *  the one measured figure beside the forecast (the maintainer,
   *  2026-10-30; a row since 2026-12-02); null until
   *  it has loaded, or in a test that has none. On both tabs: the Jumpers
   *  tab's card has the report at its top as well (`surface`), and from
   *  2026-12-04 to 12-06 drew no row for that reason, until her word of
   *  that card: "Observed row at bottom for easy comparison". The row
   *  sits one line under the forecast's Surface row, which the top half
   *  does not. */
  observed?: CurrentConditions | null;
  /** The profile's limits, whose wind limit and gust ceiling are ticked on
   *  the surface rows' bars (the maintainer, 2026-12-04). Null where the
   *  tab takes no profile (Pilots), and in a test that has none. */
  limits?: Thresholds | null;
  /** The observed surface wind with its limits (`SurfaceWindObserved`),
   *  drawn first: since 2026-12-04 the Surface wind card is this card's
   *  top half on the Jumpers tab, and the card is then called "Wind" (the
   *  maintainer). The report is still a row under the table where
   *  `observed` is passed, with the limits ticked on its bars. Null on the
   *  Pilots tab, which keeps the table as it was, and in a test of the
   *  table alone. */
  surface?: ReactNode;
}): JSX.Element {
  const [expanded, setExpanded] = useState(false);
  // The table on screen is his way only when asked for AND this hour has it;
  // otherwise useWindsHour passed the default through, and the text must say
  // so whatever the stored setting.
  const schulzeView = method === 'schulze' && schulzeAvailable;
  // Ticks each minute so the "ahead of now" offset stays true between the
  // 10-minute data polls rather than freezing at fetch time.
  const now = useNow(60_000);
  const validMs = validity?.validMs ?? null;
  const shifted = hourNav != null && !hourNav.following;
  // Always keep the lowest level the source offers, whether or not it lands on
  // the key set. That set assumes the lowest row is the surface; a profile
  // that starts higher (an hour whose low samples came back null) would
  // otherwise open the collapsed table above its own floor and hide the
  // level the drift card names as the one it assumes all the way down.
  const lowestFtAgl = levels.length > 0 ? Math.min(...levels.map((l) => l.altitudeFtAgl)) : null;
  const collapsedLevels = levels.filter(
    (l) => COLLAPSED_ALTITUDES_FT.has(l.altitudeFtAgl) || l.altitudeFtAgl === lowestFtAgl,
  );
  // The key set assumes the whole-thousand grid. If the level altitudes ever
  // stop intersecting it, don't hide every row behind a collapse, show all and
  // drop the toggle. Only collapse when it actually thins a non-empty subset.
  const canCollapse = collapsedLevels.length > 0 && collapsedLevels.length < levels.length;
  const shown = expanded || !canCollapse ? levels : collapsedLevels;
  const toggleable = canCollapse;
  // Where the profile actually ends, against the altitudes the hook asked for
  // (the same list, so the two cannot disagree). Every "up to" on this card is
  // derived from it: the toggle and the collapsed note used to hard-code the
  // configured top, so a profile that stopped short, Open-Meteo serving nulls
  // above 700 hPa ends the table at 9,000 ft, was offered as running to
  // 13k, with nothing to say the upper rows were missing rather than folded.
  const top = windsAloftTop(levels, WINDS_ALOFT_LEVELS_AGL);
  const collapsedTopFtAgl =
    collapsedLevels.length > 0 ? Math.max(...collapsedLevels.map((l) => l.altitudeFtAgl)) : null;
  const observedCells = observed ? windCells(observed, unit) : null;
  // The drift arrow, beside the direction it is drawn from (the maintainer,
  // 2026-12-03; it had a column of its own at the row's end). The words say
  // where the wind is from and the arrow where it pushes, as the note under
  // the table says: the two point opposite ways on purpose.
  // Larger and brighter with the row's speed, on the bars' scale
  // (aloftTable.ts has why it is size and not colour). Scaled in the
  // transform, so the arrow's box, and the compass point after it, stay put.
  const driftArrow = (fromDeg: number, speedKt: number): JSX.Element => (
    <span
      className="aloft-arrow"
      style={{
        transform: `rotate(${(fromDeg + 180) % 360}deg) scale(${arrowSize(speedKt).toFixed(2)})`,
        opacity: Number(arrowOpacity(speedKt).toFixed(2)),
      }}
      aria-hidden
    >
      ↑
    </span>
  );
  // The profile's wind limits, ticked on the bars of the rows a ground-wind
  // limit is about (the maintainer, 2026-12-04: "the bars on the observed
  // and surface rows should show the limits on the bar when in student
  // mode"): the report's speed and gust, and the forecast's Surface row.
  // The same limits, in the same words and colours, as the bar of the
  // card's observed half. The wind limit is held to the higher of wind and gust, so
  // it is ticked on every one of those bars (on a waiver tier, held to the
  // steady wind alone, not on the gust's: windCautionSteadyOnly); the gust ceiling is held to
  // the gust, so on the gust's bar alone. Not on the Surface row of the "As
  // Schulze" view: that row is his line through pressure levels read at
  // 0 ft, a wind a couple of hundred feet up
  // (docs/markschulze-altitude-reference.md), and a ground-wind limit is
  // not about it.
  const limitMarks = limits ? windLimitMarks(limits, unit) : [];
  const windMarks = limitMarks.filter((m) => m.kind === 'wind');
  // A wind speed as a length, in the column after its figure (the
  // maintainer, 2026-12-04; src/domain/aloftTable.ts has why it is a
  // neutral bar on a fixed scale and not a colour). Hidden from a screen
  // reader with its column: the figure beside it says the same, and the
  // limits are in words under the table and in the card's observed half.
  const speedBar = (speedKt: number | null | undefined, marks: readonly WindLimitMark[] = []): JSX.Element => (
    <td className="aloft-bar-cell" aria-hidden="true">
      {speedKt != null && (
        <span className="speed-bar">
          <span style={{ width: `${speedBarPercent(speedKt).toFixed(1)}%` }} />
          {marks.map((m) => (
            <i key={m.kind} className={`speed-tick speed-tick-${m.kind} ${m.markClass}`} style={{ left: `${speedBarPercent(m.limitKt).toFixed(1)}%` }} />
          ))}
          {/* A wind past the bar's end: the bar is full and says so with
              a ">" on its end, in the text's own colour (aloftTable.ts
              has why not a "!" or another colour). */}
          {speedBarOver(speedKt) && <b className="speed-over">&gt;</b>}
        </span>
      )}
    </td>
  );
  // An altitude in thousands, "10k", its unit in the column's heading (her
  // word the same day, to make the bars room). Spoken in full: "10k" under
  // a heading is plain to the eye and not to a screen reader.
  const altitude = (ftAgl: number): JSX.Element => (
    <>
      <span aria-hidden="true">{shortAltitude(ftAgl)}</span>
      <span className="sr-only">{fmtFt(ftAgl)}</span>
    </>
  );
  // The surface, as the Alt column prints it: "Sfc" (the maintainer,
  // 2026-12-04: it was the widest thing in the column once the altitudes
  // were in thousands, and the bars get its room). Spoken, and shown on a
  // pointer's hover, in full; the notes under the table still say "the
  // Surface row", which the full word answers to.
  const sfcLabel = (
    <>
      <span aria-hidden="true" title="Surface">
        Sfc
      </span>
      <span className="sr-only">Surface</span>
    </>
  );
  // Which bars on screen carry a tick, for the key's second line: it names
  // a limit only where its tick is drawn. The gust ceiling's is on the
  // gust's bar alone, so a report with no gust has none to name.
  const forecastSurfaceTicked = !schulzeView && windMarks.length > 0 && shown.some((l) => l.altitudeFtAgl === 0);
  const gustBarTicked = limitMarks.length > 0 && observedCells?.gust != null;
  const observedTicked = (windMarks.length > 0 && observedCells?.speed != null) || gustBarTicked;
  const namedMarks = limitMarks.filter((m) => (m.kind === 'wind' ? forecastSurfaceTicked || observedTicked : gustBarTicked));
  // A direction in two cells: the compass point, the drift arrow before it,
  // and the degrees in a column of their own, right aligned in digits of
  // one width so they line up down the table (the maintainer, 2026-12-04,
  // of a screenshot: "make the degrees a separate column so they line up
  // and consider dropping the parentheses"; it was one cell, "WSW (239°)",
  // whose degrees started wherever the word ended).
  const direction = (fromDeg: number, speedKt: number): JSX.Element => (
    <>
      <td className="aloft-dir">
        <span className="aloft-wind">
          {driftArrow(fromDeg, speedKt)}
          <span>{compass(fromDeg)}</span>
        </span>
      </td>
      <td className="aloft-deg">{fromDeg}°</td>
    </>
  );
  const anyTemp = levels.some((l) => l.tempC != null) || observed?.tempC != null;
  // The speed's and the gust's figures share the wider one's width, right
  // aligned, so "5 kt" over "12 kt" still sets kt under kt (the maintainer,
  // 2026-12-02). Only where there is a gust: a lone speed stays flush left
  // as the forecast rows' are.
  const figureCh = observedCells?.gust ? Math.max(observedCells.speed?.value.length ?? 0, observedCells.gust.value.length) : null;
  const figure = (s: { value: string; unit: string }) => (
    <>
      <span className={figureCh != null ? 'aloft-figure' : undefined} style={figureCh != null ? { minWidth: `${figureCh}ch` } : undefined}>
        {s.value}
      </span>{' '}
      {s.unit}
    </>
  );
  return (
    <Panel
      title={surface != null ? 'Wind' : 'Winds aloft'}
      subtitle={surface != null ? 'observed at the surface, forecast aloft' : 'freefall drift / spot'}
      footer={
        <>
          <FallbackSources
            inUse={windsAloftSourceInUse(source)}
            usual={[DATA_SOURCES.openMeteo]}
            withUsual={[DATA_SOURCES.markschulze]}
          />
          {/* The observed half's sources, which were the Surface wind
              card's Data line. */}
          {surface != null && (
            <>
              {' '}
              · observed: <SourceLinks sources={[DATA_SOURCES.iemObservation, DATA_SOURCES.nwsObservation]} />
            </>
          )}
        </>
      }
      unit={unit}
      onUnitChange={onUnitChange}
      tempUnit={tempUnit}
      onTempUnitChange={onTempUnitChange}
    >
      {surface}
      {/* Under the observed half, the forecast says it is one on its
          heading, outside the band the observation stands in. */}
      {surface != null && <WindHalfTitle title="Winds aloft" kind="forecast" note="freefall drift / spot" />}
      {levels.length > 0 && (
        <>
          {validMs != null ? (
            <>
              <ForecastHourNav validMs={validMs} now={now} hourNav={hourNav} />
              <p className="muted small">
                {shifted
                  ? 'You stepped to this hour, so the table no longer follows the clock.'
                  : 'Follows the hour nearest the clock; moves on at half past.'}
              </p>
            </>
          ) : (
            <p className="muted small">
              This source stated no forecast valid time, so the hour these winds
              are for cannot be shown.
            </p>
          )}
          {schulzeAvailable && onMethodChange && (
            <>
              <div className="range-toggle" role="group" aria-label="How the table is built">
                {(['all', 'schulze'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={m === method ? 'active' : ''}
                    aria-pressed={m === method}
                    onClick={() => onMethodChange(m)}
                  >
                    {m === 'all' ? 'All levels' : 'As Schulze'}
                  </button>
                ))}
              </div>
              <p className="muted small">
                {method === 'schulze'
                  ? 'As Schulze: his pressure levels only, his ground, his Surface row, to check this table against his.'
                  : 'All levels: every sample this app takes. As Schulze: his pressure levels only, and his Surface row.'}
              </p>
            </>
          )}
        </>
      )}
      {levels.length === 0 ? (
        <p className="muted">
          No winds-aloft data.
          {/* With nothing loaded the Data line credits nobody, so the
              second place to look is offered here instead. */}
          {source == null && (
            <>
              {' '}
              <a href={DATA_SOURCES.markschulze.url} target="_blank" rel="noopener noreferrer">
                Mark Schulze&rsquo;s Winds Aloft
              </a>{' '}
              is another place to look.
            </>
          )}
        </p>
      ) : (
        <div className="aloft-wrap">
        <table className="aloft-table">
          <thead>
            <tr>
              {/* Two lines, the unit under the word: on one, or as "Alt
                  (ft AGL)", the heading was the column's widest thing and
                  set its width over every "10k" under it. */}
              <th>
                Alt
                <br />
                ft{'\u00a0'}AGL
              </th>
              <th colSpan={2}>Wind</th>
              <th>Speed</th>
              <th className="aloft-bar-cell" aria-hidden="true" />
              <th>Temp</th>
            </tr>
          </thead>
          <tbody>
            {[...shown].reverse().map((l) => (
              <tr key={l.altitudeFtAgl}>
                <td>{l.altitudeFtAgl === 0 ? sfcLabel : altitude(l.altitudeFtAgl)}</td>
                {direction(l.directionDeg, l.speedKt)}
                <td className="aloft-speed">{fmtSpeed(l.speedKt, unit)}</td>
                {speedBar(l.speedKt, l.altitudeFtAgl === 0 && !schulzeView ? windMarks : [])}
                <td className="aloft-temp" style={l.tempC != null ? { color: tempColour(l.tempC) } : undefined}>
                  {l.tempC != null ? fmtTemp(l.tempC, tempUnit) : '\u2014'}
                </td>
              </tr>
            ))}
          </tbody>
          {/* The measurement beside the forecast (the maintainer, 2026-10-30:
              put KPMV's observation where the forecast is read). It is the
              one measured figure on this card, from another place and time
              than the table's Surface row, so its heading says the station,
              its distance from the DZ, the report's time, and that it is a
              report. Since 2026-12-02 (her word, of a screenshot: "more
              similar format to the rows above but separate it visually")
              the figures sit in the table's own columns, in a body of their
              own under a heading in capitals, on a lighter band (app.css,
              `.aloft-observed`: no flag's colour, since a colour here would
              read as a judgement on the wind). It was a sentence under the
              table. On the Jumpers tab the report, with its limits, is the
              card's top half as well (`surface`); this row is there to be
              read against the forecast's Surface row, a line above it. */}
          {observed && observedCells && (
            <tbody className="aloft-observed">
              <tr className="aloft-observed-head">
                <th colSpan={6} scope="rowgroup">
                  {/* Two short lines (her words the same day: "Break up this
                      text" of the first version's one run of it, then, of
                      the caveat as a third line, "(report, not forecast)"
                      to the right of the heading): what it is and that it
                      is a report, then where and when. */}
                  <span className="aloft-observed-span">
                    <span className="aloft-observed-line">
                      <strong>Observed at {observed.station}</strong>{' '}
                      <span className="aloft-observed-kind">(report, not forecast)</span>
                    </span>{' '}
                    <span className="aloft-observed-line">
                      {Math.round(METAR_STATION_OFFSET.distanceMi)} mi {METAR_STATION_OFFSET.compass} of the DZ ·{' '}
                      {fmtClock(observed.observedAt)} · {agoText(observed.observedAt, now)}
                    </span>
                  </span>
                </th>
              </tr>
              <tr>
                <td>{sfcLabel}</td>
                {/* A direction in the forecast rows' two cells; with none
                    (a calm, a variable wind, one not reported) the words
                    take both. */}
                {observedCells.fromDeg != null ? (
                  direction(observedCells.fromDeg, observed.wind.speedKt ?? 0)
                ) : (
                  <td colSpan={2}>{observedCells.wind}</td>
                )}
                {/* A gust with no steady speed (describeWind has why): the
                    speed's cell says so, and the gust keeps its row. */}
                <td className="aloft-speed">
                  {observedCells.speed ? figure(observedCells.speed) : observedCells.gust && 'not reported'}
                </td>
                {speedBar(observedCells.speed ? observed.wind.speedKt : null, windMarks)}
                <td className="aloft-temp" style={observed.tempC != null ? { color: tempColour(observed.tempC) } : undefined}>
                  {observed.tempC != null ? fmtTemp(observed.tempC, tempUnit) : 'Not reported'}
                </td>
              </tr>
              {/* The gust on a row of its own: in the Speed cell, after the
                  speed, it widened that column and wrapped every forecast
                  row's wind on a phone. Its word is at the right of the
                  Wind column and its figure in the Speed column, under the
                  speed's, so the two read "gusting 22 kt" with kt under kt
                  (it was one phrase from the Speed column's edge, its unit
                  well right of the speed's). */}
              {observedCells.gust && (
                <tr className="aloft-observed-gust">
                  <td />
                  <td colSpan={2} className="aloft-observed-gust-label">
                    gusting
                  </td>
                  <td className="aloft-speed">{figure(observedCells.gust)}</td>
                  {speedBar(observed.wind.gustKt, limits?.windCautionSteadyOnly ? limitMarks.filter((m) => m.kind === 'gust') : limitMarks)}
                  <td />
                </tr>
              )}
              {/* A wind with no gust in the report says so, in the gust's
                  place (the maintainer, 2026-12-02, of a live row that
                  showed a speed and nothing under it: "this should indicate
                  no gusts observed if that's the case"). The report's fact,
                  in the limit lines' words: "no gust reported". */}
              {observedCells.noGust && (
                <tr className="aloft-observed-gust">
                  <td colSpan={3} />
                  <td colSpan={3} className="aloft-observed-nogust">
                    <span className="aloft-observed-span">no gust reported</span>
                  </td>
                </tr>
              )}
            </tbody>
          )}
        </table>
          {/* The table's keys, folded under "How to read this" since
              2026-12-12 (the maintainer, of a screenshot of the ticks' key,
              the temperature key, and the cold note: "this can probably get
              folded", and "Both" to whether she meant the keys too). In view
              until then, on the reasoning that a colour or a bar with no key
              reads as a verdict; her call. Inside the table's wrapper, so the
              bars' and ticks' lines go when a card too narrow for the bars
              drops them, and the fold with them where it would hold nothing
              else (no temperature to colour). */}
          <ReadingKey className={anyTemp ? undefined : 'aloft-keys-bars-only'}>
          <p className="muted small aloft-bar-key">
            The bars are wind speed on one fixed scale: a full bar is {fmtSpeed(SPEED_BAR_FULL_KT, unit)}, and &gt; on its end is a wind over that. Their
            length marks no limit.
          </p>
          {/* The ticks' key: which rows carry them, each limit by the name
              and figure the card's observed half gives it, and that a bar this
              short does not settle a knot (at 390 px a knot is two thirds
              of a pixel), so the comparison is read there. */}
          {namedMarks.length > 0 && (
            <p className="muted small aloft-bar-key aloft-tick-key">
              Ticks on the {forecastSurfaceTicked && observedTicked ? 'Surface rows' : observedTicked ? 'observed row' : 'Surface row'}:{' '}
              {namedMarks.map((m, i) => (
                <span key={m.kind}>
                  {i > 0 && ', '}
                  <span className={`${m.markClass}-text`}>{m.label}</span>
                  {m.kind === 'gust' ? ' (on the gust)' : ''}
                </span>
              ))}
              . Too coarse to read a knot from: {surface != null ? 'the limit lines at the top of this card have' : 'the Wind card on the Jumpers tab has'} the figures.
            </p>
          )}
          {anyTemp && <TempScaleKey unit={tempUnit} />}
          </ReadingKey>
        </div>
      )}
      {levels.length > 0 && anyTemp && <ColdNote />}
      {/* An observed fact about this report, in words: the rows are absent
          because no sample covered them (see `windsAloftTop`), not folded away
          by the collapse. Both figures are derived, never typed in. */}
      {top.stopsShort && top.highestFtAgl != null && top.requestedFtAgl != null && (
        <p className="muted small">
          This report has no wind above {fmtFt(top.highestFtAgl)} AGL, so the rows above it are
          not shown. The table normally runs to {fmtFt(top.requestedFtAgl)}.
        </p>
      )}
      {toggleable && top.highestFtAgl != null && (
        <button
          type="button"
          className="aloft-toggle"
          onClick={() => setExpanded((v) => !v)}
          aria-expanded={expanded}
        >
          {expanded
            ? 'Show fewer altitudes'
            : `Show more altitudes (more increments, up to ${fmtFt(top.highestFtAgl)})`}
        </button>
      )}
      <p className="muted small">
        Arrow shows drift direction (where wind pushes you). A larger, brighter arrow is a faster wind, on the bars&rsquo;
        scale; its size marks no limit.
      </p>
      {/* This used to reach the reader as a flag that fired at 20/30 kt, numbers
          nobody published. The guidance is real practice, so it stands here for
          any wind rather than appearing only once an invented threshold is
          crossed. Read the speeds above and judge them. */}
      <p className="muted small">
        Strong upper winds increase freefall drift and lengthen the spot: plan <SimTerm term="jumpRun">jump run</SimTerm> and
        exit separation accordingly. Source: <SourceLink citation={CITATIONS.uspaSpotting} />
      </p>
      {!expanded && toggleable && collapsedTopFtAgl != null && top.highestFtAgl != null && (
        <p className="muted small">
          Showing key altitudes to {fmtFt(collapsedTopFtAgl)}
          {collapsedTopFtAgl === 10000 ? ' (LSPC’s usual max)' : ''}. Expand for every
          level up to {fmtFt(top.highestFtAgl)}.
        </p>
      )}
      {/* What a reader needs to read the numbers right stays out, in one
          line: that they are a forecast and what the Surface row is. How
          the table differs from Mark Schulze's (its samples, its hour, the
          ground his altitudes count from) is a comparison of two tools,
          behind the fold since 2026-11-25 with the link to #winds-method,
          the page that has the why of each. The missing-levels note under
          the table is about this report and stays out too. */}
      {levels.length > 0 && (
          <p className="muted small">
            A model <strong>forecast</strong> for the DZ, not a measurement.
            {source === 'open-meteo' && (
              <>
                {' '}
                {schulzeView
                  ? 'In this view the Surface row is built his way, not the model’s 10\u00a0m wind;'
                  : 'The Surface row is the model’s 10\u00a0m wind;'}{' '}
                {surface == null
                  ? 'the observed wind is under the table and on the Current conditions card.'
                  : observed
                    ? 'the observed wind is the row under it, and at the top of this card with its limits.'
                    : 'the observed wind is at the top of this card.'}
              </>
            )}
          </p>
      )}
      {/* The card's one fold (one to a card): with the observed half, the
          forecast gust's comparison, which was the Surface wind card's
          fold; with a table, how it differs from Mark Schulze's. */}
      {(levels.length > 0 || surface != null) && (
          <NerdStats>
            {surface != null && <ForecastGustStats />}
            {levels.length > 0 && (
            <>
            <p className="muted small">
              Mark Schulze&rsquo;s tool reads the same data;{' '}
              {schulzeView
                ? 'this view is built his way'
                : `this table takes samples his does not${schulzeAvailable ? ' (“As Schulze” rebuilds it his way)' : ''}`}
              , and after half past his is the hour before this one.
            </p>
            {/* The why of each line above, and how the levels are worked out,
                is a page of its own (#winds-method, since 2026-11-22: the card
                folded 464 words here). The one figure that changes with the
                hour stays on the card: which ground his table counts from,
                read off the his-way table (useWindsHour), not typed. */}
            <p className="muted small">
              {source === 'open-meteo' && schulzeGroundFtMsl != null && schulzeGroundFtMsl !== SITE.dz.elevationFt && (
                <>
                  His altitudes count from Open-Meteo&rsquo;s ground at the pin, {schulzeGroundFtMsl.toLocaleString()}&nbsp;ft,
                  against the field&rsquo;s {SITE.dz.elevationFt.toLocaleString()}&nbsp;ft, so his rows sit about{' '}
                  {Math.abs(SITE.dz.elevationFt - schulzeGroundFtMsl)}&nbsp;ft{' '}
                  {schulzeGroundFtMsl < SITE.dz.elevationFt ? 'lower' : 'higher'}
                  {schulzeView ? ' than the All levels table’s' : ''}.{' '}
                </>
              )}
              <a href="#winds-method">How this table is built, and how it compares with Mark Schulze&rsquo;s tool</a>.
            </p>
            </>
            )}
          </NerdStats>
      )}
    </Panel>
  );
}

/** The temperatures the key's bar is labelled at, °C: the scale's ends,
 *  freezing, and two between, spaced so five labels fit a 320 px card. */
const KEY_MARKS_C: readonly number[] = [TEMP_SCALE_STOPS[0]![0], -15, 0, 20, TEMP_SCALE_STOPS[TEMP_SCALE_STOPS.length - 1]![0]];

/** A face at each end of the key and an ice cube at freezing (the
 *  maintainer, 2026-12-09: "put an emoji at each end and an ice cube at
 *  32 F/0C"). On a row of the key's own, never in the table: each end is where
 *  the colour stops changing and freezing is water's, so no figure the app
 *  chose gains a mark, and no reading gains one. */
const KEY_MARK_EMOJI: Readonly<Record<number, string>> = {
  [KEY_MARKS_C[0]!]: '🥶',
  0: '🧊',
  [KEY_MARKS_C[KEY_MARKS_C.length - 1]!]: '🥵',
};

/**
 * The key to the temperatures' colour (src/domain/tempScale.ts): the whole
 * scale as a bar, labelled in the card's unit, and a line saying what the
 * colour is and is not. Inside the table's "How to read this" fold since
 * 2026-12-12, at the maintainer's word; in view until then.
 */
function TempScaleKey({ unit }: { unit: TempUnit }): JSX.Element {
  return (
    <div className="temp-scale">
      {/* Its own row above the bar: on the labels' row the hot end's face ran
       *  into the next label at 320 px. */}
      <div className="temp-scale-marks temp-scale-emoji" aria-hidden="true">
        {KEY_MARKS_C.filter((c) => KEY_MARK_EMOJI[c]).map((c, i, all) => (
          <span
            key={c}
            className={i === 0 ? 'temp-scale-first' : i === all.length - 1 ? 'temp-scale-last' : undefined}
            style={{ left: `${tempScalePercent(c).toFixed(1)}%` }}
          >
            {KEY_MARK_EMOJI[c]}
          </span>
        ))}
      </div>
      <div className="temp-scale-bar" style={{ background: tempScaleGradient() }} aria-hidden="true" />
      <div className="temp-scale-marks" aria-hidden="true">
        {KEY_MARKS_C.map((c, i) => (
          <span
            key={c}
            className={i === 0 ? 'temp-scale-first' : i === KEY_MARKS_C.length - 1 ? 'temp-scale-last' : undefined}
            style={{ left: `${tempScalePercent(c).toFixed(1)}%` }}
          >
            {fmtTemp(c, unit)}
          </span>
        ))}
      </div>
      <p className="muted small">The temperatures&rsquo; colour is temperature only, on one fixed scale. It marks no limit.</p>
    </div>
  );
}

/**
 * USPA's advice on jumping in the cold, under the table's keys in a fold of
 * its own: it is advice for a cold day, not a key to the table, so it is not
 * inside "How to read this". Neither article sets a temperature, so this
 * prints none and is there whatever the weather.
 */
function ColdNote(): JSX.Element {
  return (
    <>
      {/* Folded since 2026-12-12 (the maintainer, of a screenshot of the
       *  key and this note: "this can probably get folded"): advice for a
       *  cold day, not a caveat on a figure in the table, so the key's own
       *  line stays in view and this opens from a name that says what it
       *  holds. In view from 2026-12-09 until then. */}
      <MoreInfo label="USPA on jumping in the cold">
      <p className="muted small winter-note">
        In the cold, USPA advises gloves thin enough to work handles, risers, and the visor, and practising emergency procedures fully
        geared; it warns that a visor that fogs in the plane can ice over in freefall. Sources: <SourceLink citation={CITATIONS.uspaWinterWarm} /> and{' '}
        <SourceLink citation={CITATIONS.uspaWinterSafetyCheck} />
      </p>
      </MoreInfo>
    </>
  );
}
