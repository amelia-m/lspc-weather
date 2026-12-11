import type { CurrentConditions } from '../domain/types';
import type { ReactNode } from 'react';
import { fmtLimitSpeed, fmtSpeed, round, toSpeed, type SpeedUnit } from '../domain/units';
import {
  CITATIONS,
  EDITABLE_LIMITS,
  isEdited,
  isOwnLimit,
  metarGustNote,
  ownLimits,
  windCautionReadingKt,
  type Thresholds,
} from '../config/thresholds';
import { lowerLimitPublished, lowerLimitUnchecked, windBandUse, withNotHere } from '../domain/advisories';
import { METAR_STATION_OFFSET, SITE } from '../config/site';
import { describeWind, fmtClock, windCells } from './format';
import { windLimitMarks } from './windLimitMarks';
import { agoText, overdueReportText } from '../domain/reportAge';
import { useNow } from '../hooks/useNow';
import { spreadLabels } from './format';
import { SourceLink } from './common/SourceLink';
import { MoreInfo } from './common/MoreInfo';
import { WaiverSignLink } from './common/WaiverSignLink';
import { SimTermSegments } from './common/SimTerm';
import { linkableTerms, splitGlossaryTerms } from '../config/simGlossary';
import { FORECAST_GUST_NOTE } from '../config/forecastGustNote';

/**
 * Surface wind, against whatever limit a source has actually published for the
 * active profile: the observed half of the Wind card (the maintainer,
 * 2026-12-04: the Surface wind card rolled into Winds aloft as one card
 * that leads the Jumpers tab, with "just make the observed visually
 * distinct from the forcast"). It draws no card of its own:
 * `WindsAloftPanel` places it above the forecast table and carries the unit
 * switch, the Data line, and the one fold. What sets it apart from the
 * forecast under it is the band it stands in (`.surface-observed`: the pale
 * slate and the edge bar the observed row of the Winds aloft table has had
 * since 2026-12-02, no flag's colour) and the word on its heading.
 *
 * This is the most-read part of the page, and the band is a marker, not a
 * verdict. Only a published limit, or one the reader set as their own, is
 * drawn or named: the USPA ground-wind
 * figure for students, the posted club policy for the waiver tiers, or the
 * reader's own edit of one in Settings, which is marked "(edited)" and never
 * shown under the source's name alone. On Licensed, where nobody publishes
 * one, a limit the reader sets in Settings is drawn and named as theirs.
 *
 * Where nobody published one and the reader set none, there is no band, and
 * no surface-wind flag fires anywhere in the app at any speed. That makes this
 * card the only place the profile's own account of that absence can reach a
 * reader, so it prints here as a standing note with its citation, in a 3 kt
 * breeze and in a 60 kt gale alike. It is the same treatment the winds-aloft
 * and density-altitude cards give guidance whose trigger was removed for being
 * a number nobody published: keep the sourced claim, drop the invented
 * threshold, put the claim where it is always readable. A profile whose band
 * leaves a published limit unchecked says so the same way (`windBandCaveat`).
 *
 * This half is the observation and its published limit. The model's winds,
 * 500 ft included, are the table under it, which is labelled a forecast for
 * an hour.
 *
 * Limits print through `fmtLimitSpeed`, not `fmtSpeed`: the waiver's top two
 * tiers post ceilings one mph apart, which collide at whole knots.
 */
export function SurfaceWindObserved({
  current,
  thresholds: t,
  label,
  unit,
  now: nowProp,
}: {
  current: CurrentConditions | null;
  thresholds: Thresholds;
  label: string;
  unit: SpeedUnit;
  /** The time the report's age is counted to; the minute's tick when left
   *  out (a test passes one). */
  now?: number;
}): JSX.Element {
  // Ticks each minute so the report's age keeps counting between refreshes.
  const tick = useNow(60_000);
  const now = nowProp ?? tick;
  const station = current?.station ?? SITE.metarStation.id;
  const overdue = current
    ? overdueReportText(station, current.observedAt, now, SITE.metarStation.reportIntervalMin)
    : null;
  const speed = current?.wind.speedKt ?? null;
  const cells = current ? windCells(current, unit) : null;
  const gust = current?.wind.gustKt ?? null;
  // Room past the highest mark, so a gust or limit at the top of the scale
  // draws inside the bar rather than on its right edge, where a 22 kt gust's
  // tick could not be seen (2026-10-10).
  const max = Math.max(t.windCautionKt + 6, t.gustCautionKt ?? 0, gust ?? 0, speed ?? 0) + 2;
  const pct = (v: number): number => Math.min(100, (v / max) * 100);
  const caveat = t.windBandCaveat;
  const windEdited = isEdited(t, 'windCautionKt');
  const gustEdited = isEdited(t, 'gustCautionKt');
  // The reader's own limits, set in Settings on Licensed where no source
  // publishes one: drawn and named like a published limit, and always
  // called theirs.
  const windOwn = isOwnLimit(t, 'windCautionKt');
  const gustOwn = isOwnLimit(t, 'gustCautionKt');
  // The limits drawn on the bar and checked below it, in that order: the
  // profile's (windLimitMarks, the list the Winds aloft card's ticks read
  // too), each with the reading it is held to.
  const limits: CardLimit[] = windLimitMarks(t, unit).map((m) =>
    m.kind === 'wind'
      ? {
          ...m,
          // The caution is held to the higher of the two, as its flag is, or
          // on a waiver tier to the steady wind alone (windCautionSteadyOnly).
          heldTo: t.windCautionSteadyOnly ? 'wind' : 'wind or gust',
          // The flag's own reading (advisories.ts): with no steady speed, the
          // gust where the caution counts gusts, and nothing where it does not.
          readingKt: windCautionReadingKt(t, speed, gust),
          readingName: t.windCautionSteadyOnly ? 'steady wind not reported' : 'no wind reported',
        }
      : { ...m, heldTo: 'gust', readingKt: gust, readingName: 'no gust reported' },
  );
  // The note naming the reader's own limits, by the labels Settings and the
  // advisory list use. The figures go in only with no wind reading, when the
  // bar and the limit lines that print them are not shown.
  const ownNamed = ownLimits(t).map((k, i) => {
    const label = EDITABLE_LIMITS[k].ownLabel;
    const figure = speed == null && gust == null ? ` (${fmtLimitSpeed(t[k] as number, unit)})` : '';
    return `${i === 0 ? label : label.charAt(0).toLowerCase() + label.slice(1)}${figure}`;
  });
  const ownBoth = ownNamed.length > 1;
  // The two standing notes come from the thresholds as plain strings, and
  // at most one of them shows (the caveat needs a published limit, the
  // guidance note its absence). A glossary term in either is linked unless
  // the note's own citation is the document the term names.
  const showCaveat = caveat != null && lowerLimitUnchecked(t);
  const caveatText = showCaveat
    ? splitGlossaryTerms(
        withNotHere(`${lowerLimitPublished(t, unit)} ${windBandUse(t, unit)}, so neither checks it.`, t),
        linkableTerms([caveat.citation]),
      )
    : [];
  const guidanceText = splitGlossaryTerms(t.windGuidance, linkableTerms([t.windCitation]));

  // The profile alone where a source sets its limits; the source is named
  // on the citation line. On Licensed it says whose limits, if any, the bar
  // draws, since no source sets one.
  const whose = t.windLimitCitation
    ? label
    : windOwn || gustOwn
      ? `${label}, your own limits`
      : `${label}, no published limit`;

  return (
    <section className="surface-observed" aria-label="Surface wind, observed nearby">
      <WindHalfTitle title="Surface wind" kind="observed" note={whose} />
      {/* What the card is, said first (the maintainer, 2026-10-30: make it
          very clear): KPMV's latest METAR, a measurement at the station
          about 11 mi from the DZ, not a forecast of either place. The forecast
          enters only through the Forecast flag and the hourly chart, which
          read the NWS gridpoint, and the table under this half, whose
          Surface row is a forecast too and says so there. Outside the reading below on
          purpose: with no wind reported the line still says what the card
          would show. */}
      {/* The reading, large, first under the heading (the maintainer,
          2026-12-06, of two mock-ups: "A: figure first"): the number is
          what a jumper scans for, and the chip beside the heading has said
          what it is. The old card's big figure went on 2026-12-04, when
          the reading moved into the sentence below; that sentence keeps
          the station, the time, and the age. In the text's own colour: a
          colour on a measured wind reads as a judgement on it. A screen
          reader gets the reading as the one phrase the sentence used to
          carry; the pieces are for the eye. */}
      {current && (speed != null || gust != null) && cells && (
        <p className="wind-figure">
          <span className="sr-only">Observed wind: {describeWind(current, unit)}.</span>
          {speed === 0 ? (
            <span className="wind-figure-speed" aria-hidden="true">
              Calm
            </span>
          ) : (
            <>
              <span className="wind-figure-dir" aria-hidden="true">
                {cells.fromDeg != null ? `${cells.wind} ${cells.fromDeg}°` : cells.wind}
              </span>
              {cells.speed ? (
                <span className="wind-figure-speed" aria-hidden="true">
                  {cells.speed.value} <small>{cells.speed.unit}</small>
                </span>
              ) : (
                <span className="wind-figure-gust" aria-hidden="true">
                  wind not reported
                </span>
              )}
              {cells.gust && (
                <span className="wind-figure-gust" aria-hidden="true">
                  gusting {cells.gust.value} <small>{cells.gust.unit}</small>
                </span>
              )}
            </>
          )}
        </p>
      )}
      <p className="wind-observed">
        <strong>Observed</strong> at {station} (
        {Math.round(METAR_STATION_OFFSET.distanceMi)} mi {METAR_STATION_OFFSET.compass} of the DZ)
        {current ? `, ${fmtClock(current.observedAt)}, ${agoText(current.observedAt, now)}` : ''}. The latest report, not a
        forecast.
      </p>
      {/* What a report cannot do, in the card's ordinary type and not the
          small grey of a note (the maintainer, 2026-11-24, after AXIS's
          page said the like in red): it is one moment at another place.
          A caveat about the data, at any wind; no threshold, no verdict.
          One line since 2026-12-06 (her "Shorten"): it was two sentences. */}
      <p className="wind-report-limit">
        {station}&rsquo;s wind when the report was taken: not the wind now, and not the wind at the DZ.
      </p>
      {/* The station's own cadence against the report's age, stated and
          left there (reportAge.ts): no colour, and the reading below is
          still the newest the page has. */}
      {overdue && <p className="wind-overdue">{overdue}</p>}
      {speed == null && gust == null ? (
        <p className="muted">No wind data.</p>
      ) : (
        <>
          {/* One bar, every mark on it labelled with its figure: the limits
              above it, the wind (at the fill's end) and the gust below. Then
              one line per limit saying what it is held to and how far the
              reading is from it. Two bars and a key (2026-10-10) said each
              thing twice; one bar with a legend before that left the marks
              unnamed (the maintainer, both times). Only a limit a published
              source sets, the reader's marked edit of it, or the reader's
              own limit where none is published (set in Settings on Licensed,
              and called theirs) is drawn or named. There is no earlier
              "watch" marker: the one that used to sit a few knots under this
              was the app's own arithmetic, and putting an unsourced number
              beside sourced ones lent it their authority. */}
          {/* The bar only where it has a limit to draw against
              (2026-12-04): with none, the reading is in the line above and
              a bar with no mark on it says nothing more. */}
          {limits.length > 0 && <WindScale limits={limits} speedKt={speed} gustKt={gust} pct={pct} unit={unit} />}
          {limits.length > 0 && (
            <ul className="wind-checks">
              {limits.map((l) => (
                <LimitCheck key={l.markClass} limit={l} unit={unit} />
              ))}
            </ul>
          )}
          {/* In view beside a posted gust ceiling, since "no gust reported"
              beside it reads as no gust: a report's gust window is 10
              minutes and needs a 10 kt swing (metarGustNote; the FAA's
              handbook linked, FMH-1 beside it on #citations). Beside a
              reader's own ceiling too since 2026-12-11 (her "y"): the note
              is about the report, not whose ceiling it is; there it names
              no window, since an own ceiling names none. */}
          {t.gustCautionKt != null && (gustOwn || t.windLimitCitation === CITATIONS.lspcWaiver) && (
            <p className="muted small metar-gust-note">
              {metarGustNote(unit, gustOwn ? null : 30)} <SourceLink citation={CITATIONS.faaMetarObs} />
            </p>
          )}
          {t.windLimitCitation && (
            <>
              {/* An edited figure is the reader's, from Settings, and the
                  link below does not set it; so when either is edited the
                  line names the published figures the link does vouch for. */}
              <p className="muted small">
                {windEdited || gustEdited ? (
                  <>
                    Edited in Settings. Published caution{' '}
                    {fmtLimitSpeed(t.published?.windCautionKt ?? t.windCautionKt, unit)}
                    {t.published?.gustCautionKt != null &&
                      `, gust ceiling ${fmtLimitSpeed(t.published.gustCautionKt, unit)}`}
                    :{' '}
                  </>
                ) : (
                  <>Caution{t.gustCautionKt != null ? ' and gust ceiling' : ''}: </>
                )}
                <SourceLink citation={t.windLimitCitation} />
                {/* A waiver tier's figures were typed from a photo of the
                    club's sign; the link above is the typing, this the
                    photo, so the two can be set side by side. */}
                {t.windLimitCitation === CITATIONS.lspcWaiver && (
                  <>
                    {' '}
                    (<WaiverSignLink />)
                  </>
                )}
              </p>
            </>
          )}
        </>
      )}
      {/* Standing note: a lower published limit the band does not check.
          BSR 2-1 H gives solo students two ground-wind maxima and the band
          acts on one; without this a student on a round reserve reads a card
          with no flag at their own limit. Both figures print in the card's
          unit from the live thresholds, and the band's half is the same
          phrase and the same test the flag uses (windBandUse,
          lowerLimitUnchecked), so the two cannot disagree. Outside the
          reading: it is about the profile, with or without one. Folded
          since 2026-12-05 (the maintainer: it "does not need to be visible
          on main page"; MoreInfo has why this caveat and no other); the
          flag folds the round-reserve figure too since 2026-12-06. */}
      {showCaveat && (
        <MoreInfo label="More on this limit">
          <p className="muted small">
            <SimTermSegments segments={caveatText} />{' '}
            <SourceLink citation={caveat.citation} />
          </p>
        </MoreInfo>
      )}
      {/* Standing note, outside the reading above on purpose: it explains why
          this profile has no limit to draw and no flag to raise, which is true
          whether or not the station reported a wind this minute. */}
      {!t.windLimitCitation && (
        <>
          {/* Split in two: what this dashboard does, then what a source says.
              Running them together would let the app's own silence borrow the
              citation's authority. With an own limit set the band and flag
              are the reader's, and the first half says that instead. */}
          <p className="muted small">
            {windOwn || gustOwn ? (
              <>
                <strong>No published limit for this profile.</strong>{' '}
                {`${ownNamed.join(' and ')} ${ownBoth ? 'come' : 'comes'} from Settings, not a published source, and only you can check ${
                  ownBoth ? 'them' : 'it'
                }; the ${ownBoth ? 'bands and flags here fire at your figures' : 'band and flag here fire at your figure'}.`}
                {/* A gust ceiling alone leaves the steady wind unchecked:
                    said here, or a 35 kt wind with no gust group reads as
                    covered. */}
                {!windOwn &&
                  ' No wind limit is set, so the sustained wind draws no band and raises no flag at any speed.'}
              </>
            ) : (
              <>
                <strong>No published limit for this profile</strong>: no surface-wind flag appears under
                &ldquo;Flags&rdquo; at any speed.
              </>
            )}
          </p>
          {/* The rest behind a fold since 2026-12-06 (the maintainer, of the
              Licensed card: "way too long for a default view. Much of that
              should be collapsed"). In view stays the line above, which is
              what keeps this profile's silence from reading as an
              all-clear, and with an own limit the lines about the reader's
              own figures. Folded: that the judgement is the reader's and
              where to set a limit, and what USPA says with its source. */}
          <MoreInfo label="Why no limit, and what USPA says">
            {!(windOwn || gustOwn) && (
              <p className="muted small">
                Judging the reading is yours; set your own limit in Settings (foot of the page) to draw one.
              </p>
            )}
            <p className="muted small">
              <SimTermSegments segments={guidanceText} /> Source: <SourceLink citation={t.windCitation} />
            </p>
          </MoreInfo>
        </>
      )}
    </section>
  );
}

/**
 * The heading of one half of the Wind card: its name, then whether it is
 * observed or a forecast, said in a word on a chip, then a note. The
 * observed chip is filled in the band's own slate and the forecast's is an
 * outline: the two differ by more than a word, and neither is a flag's
 * colour (the maintainer, 2026-12-04: "just make the observed visually
 * distinct from the forcast").
 */
export function WindHalfTitle({
  title,
  kind,
  note,
}: {
  title: string;
  kind: 'observed' | 'forecast';
  note?: ReactNode;
}): JSX.Element {
  return (
    <h3 className="wind-half-title">
      {/* "observed nearby", not "observed" (the maintainer, 2026-12-06):
          the station is 11 miles from the drop zone, and the chip is the
          first thing read beside the figure. The line under it gives the
          distance. */}
      {title} <span className={`wind-half-kind wind-half-${kind}`}>{kind === 'observed' ? 'observed nearby' : kind}</span>
      {note != null && <span className="wind-half-note muted small">{note}</span>}
    </h3>
  );
}

/**
 * The note on the forecast gust the Forecast flag reads: how it has compared
 * with the station, with the typical size of the difference (the maintainer,
 * 2026-10-28). One dated reading of the six-month comparison, with its
 * figures and its doc; no colour, no threshold, and it changes nothing that
 * fires. Shown for every profile, since the gust is the same forecast
 * whichever limit reads it. In the Wind card's "Stats for nerds" (one fold
 * to a card; behind a fold since 2026-11-25): a comparison of two sources,
 * which no reading of the card depends on.
 */
export function ForecastGustStats(): JSX.Element {
  return (
    <p className="muted small forecast-gust-note">
      {FORECAST_GUST_NOTE.sentence}{' '}
      <a href={FORECAST_GUST_NOTE.url} target="_blank" rel="noopener noreferrer">
        The comparison
      </a>
      .
    </p>
  );
}

/** A limit as the card draws and checks it. */
interface CardLimit {
  /** "Caution ≥ 15.6 kt", "Your gust ceiling 20 kt (edited)". */
  label: string;
  /** What the limit is held to, as its flag holds it. */
  heldTo: string;
  markClass: 'band-caution' | 'band-gust';
  limitKt: number;
  /** The reading it is held to, or null with none reported. */
  readingKt: number | null;
  /** What to call a missing reading: "no gust reported". */
  readingName: string;
}

/** Bar label positions are kept this far from each other and from the
 *  ends, in percent of the bar: wide enough for "17.4" at 320 px. */
const LABEL_GAP = 14;
const LABEL_EDGE = 6;

function WindScale({
  limits,
  speedKt,
  gustKt,
  pct,
  unit,
}: {
  limits: readonly CardLimit[];
  /** Null where the report gives a gust and no steady speed: no fill. */
  speedKt: number | null;
  gustKt: number | null;
  pct: (v: number) => number;
  unit: SpeedUnit;
}): JSX.Element {
  const top = spreadLabels(limits.map((l) => pct(l.limitKt)), LABEL_GAP, LABEL_EDGE, 100 - LABEL_EDGE);
  const readings = [...(speedKt != null ? [speedKt] : []), ...(gustKt != null ? [gustKt] : [])];
  const bottom = spreadLabels(readings.map(pct), LABEL_GAP, LABEL_EDGE, 100 - LABEL_EDGE);
  // The figures alone: the unit is the readout's and the toggle's, and a
  // limit's name is on its line below, beside the same coloured mark.
  const figure = (kt: number, limit: boolean): string =>
    (limit ? fmtLimitSpeed(kt, unit) : fmtSpeed(kt, unit)).replace(` ${unit}`, '');
  const described = [
    speedKt != null ? `Wind ${fmtSpeed(speedKt, unit)}` : 'Wind not reported',
    ...(gustKt != null ? [`gust ${fmtSpeed(gustKt, unit)}`] : []),
    ...limits.map((l) => l.label),
  ].join('; ');
  return (
    <div className="wind-scale" role="img" aria-label={described}>
      {limits.length > 0 && (
        <div className="wind-scale-labels" aria-hidden="true">
          {limits.map((l, i) => (
            <span key={l.markClass} className={`wind-scale-label ${l.markClass}-text`} style={{ left: `${top[i]}%` }}>
              {figure(l.limitKt, true)}
            </span>
          ))}
        </div>
      )}
      <div className="wind-bar">
        {limits.map((l) => (
          <div key={l.markClass} className={`wind-band ${l.markClass}`} style={{ left: `${pct(l.limitKt)}%` }} />
        ))}
        {speedKt != null && <div className="wind-fill" style={{ width: `${pct(speedKt)}%` }} />}
        {gustKt != null && <div className="wind-gust-tick" style={{ left: `${pct(gustKt)}%` }} />}
      </div>
      <div className="wind-scale-labels" aria-hidden="true">
        {speedKt != null && (
          <span className="wind-scale-label wind-label" style={{ left: `${bottom[0]}%` }}>
            {figure(speedKt, false)}
          </span>
        )}
        {gustKt != null && (
          <span className="wind-scale-label gust-label" style={{ left: `${bottom[speedKt != null ? 1 : 0]}%` }}>
            {figure(gustKt, false)}
          </span>
        )}
      </div>
    </div>
  );
}

/** One limit's line under the bar: its mark, its name and what it is held
 *  to, and how far the reading is from it. The distance is worked from the
 *  two figures as printed, so they add up on screen: rounded apart, a 17.6
 *  mph reading (18) and a 20.4 mph limit (20) left "3 mph under". In mph a
 *  reading can round up to the limit it is still under; that one says so
 *  without a figure, and one that rounds to the figure of a limit it reached
 *  or passed says "at or above", the flag's own words. */
function LimitCheck({ limit: l, unit }: { limit: CardLimit; unit: SpeedUnit }): JSX.Element {
  const over = l.readingKt != null && l.readingKt >= l.limitKt;
  const places = unit === 'kt' ? 1 : 0;
  const diff =
    l.readingKt == null
      ? 0
      : round(Math.abs(round(toSpeed(l.limitKt, unit), places) - round(toSpeed(l.readingKt, unit))), places);
  const status =
    l.readingKt == null
      ? l.readingName
      : over
        ? diff > 0
          ? `${diff} ${unit} over`
          : 'at or above'
        : diff > 0
          ? `${diff} ${unit} under`
          : 'just under';
  return (
    <li className="wind-check">
      <span className={`key-mark ${l.markClass}`} aria-hidden="true" />
      <span className="wind-check-label">
        {l.label} <span className="muted">· {l.heldTo}</span>
      </span>
      <span className={`wind-check-status${over ? ' over' : ''}`}>{status}</span>
    </li>
  );
}
