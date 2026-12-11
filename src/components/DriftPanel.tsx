import { useMemo, useState } from 'react';
import type { WindsAloftLevel, WindsAloftSource } from '../domain/types';
import { compass, round } from '../domain/units';
import { deployShown, estimateDrift, type DriftLeg } from '../domain/spot';
import { DATA_SOURCES, windsAloftSourceInUse } from '../config/sources';
import { FallbackSources } from './common/FallbackSources';
import { CITATIONS, LOWEST_OPENING_ALTITUDE_FT_AGL, OPENING_ALTITUDES_WORDING, openingMinimum, type License } from '../config/thresholds';
import { Panel } from './common/Panel';
import { SourceLink } from './common/SourceLink';
import { SimTerm } from './common/SimTerm';
import { SelectField } from './common/SelectField';
import { ForecastHourNav, type WindsHourNav } from './common/ForecastHourNav';
import { ExitSeparation } from './ExitSeparation';
import { useNow } from '../hooks/useNow';

/** Build an inclusive numeric range [lo, hi] stepping by `step`. */
const range = (lo: number, hi: number, step: number): number[] =>
  Array.from({ length: Math.floor((hi - lo) / step) + 1 }, (_, i) => lo + i * step);

// Exit / deploy altitudes in 500-ft steps; fall rate in 10-mph steps. Exit
// tops out at the DZ's usual 10k but allows higher: the winds table is asked
// for levels to 13k, and when the profile stops below the chosen exit the card
// says so rather than shrinking the selector, the exit altitude is the
// jumper's, and the estimate still needs a wind for every foot of it.
const EXIT_OPTIONS = range(3000, 13000, 500);
/** The exit the card opens on, the DZ's usual (the comment above). */
export const DEFAULT_EXIT_FT_AGL = 10000;
// From the lowest altitude BSR 2-1 I lets anyone open at (the C/D waiver
// floor): the box offers nothing the BSR does not.
const DEPLOY_OPTIONS = range(LOWEST_OPENING_ALTITUDE_FT_AGL, 6000, 500);
const FALL_RATE_OPTIONS = range(90, 180, 10);

// en-US, as the citations page and the flags print the same figures: the
// browser's locale would set "3.000 ft" here beside "3,000 ft" there.
const fmtFt = (ft: number): string => `${ft.toLocaleString('en-US')} ft`;
const fmtMph = (mph: number): string => `${mph} mph`;

const fmtDist = (ft: number): string =>
  `${Math.round(ft).toLocaleString()} ft · ${(ft / 5280).toFixed(2)} mi`;

const dir = (deg: number): string => `${compass(deg)} (${round(deg)}°)`;

/** Freefall + canopy drift / spot estimate from the winds-aloft layers, in the
 *  spirit of Mark Schulze's tool. Editable exit/deploy/fall-rate inputs. */
export function DriftPanel({
  levels,
  source,
  validMs,
  hourNav,
  license = null,
  exitFt: sharedExit,
  onExitChange,
}: {
  /** The exit altitude, held by the page so the hourly chart's sky panel
   *  draws its line from the same figure; the card keeps its own when not
   *  given. */
  exitFt?: number;
  onExitChange?: (ft: number) => void;
  levels: WindsAloftLevel[];
  /** The license chosen under Licensed, or null on a student profile. Only
   *  the Deploy box's default reads it (`openingMinimum`). */
  license?: License | null;
  /** The forecast hour `levels` are for, so the estimate says which winds it
   *  used. It is the Winds aloft card's hour, always: a drift worked from one
   *  hour beside a table for another would be two answers to one question. */
  validMs?: number | null;
  /** The Winds aloft card's own step buttons, the same object, so stepping
   *  here moves that table and stepping there moves this estimate. On a phone
   *  the two cards are a screen apart, and a reader changing the hour for
   *  the drift should not have to scroll up to do it. */
  hourNav?: WindsHourNav | null;
  /** Which source produced `levels`, null when none has loaded, so the Data
   *  line credits Open-Meteo only for numbers that came from it. */
  source?: WindsAloftSource | null;
}): JSX.Element {
  const now = useNow(60_000);
  const [ownExit, setOwnExit] = useState(DEFAULT_EXIT_FT_AGL);
  const exitFt = sharedExit ?? ownExit;
  const setExit = (ft: number): void => (onExitChange ? onExitChange(ft) : setOwnExit(ft));
  // The deploy altitude the jumper changed it to, or null to open on the BSR
  // minimum for the profile and license. Null until a change, so a license
  // switch moves a default nobody has touched and never one the jumper
  // changed. (Picking the value already shown is no change, so that one
  // still follows the license.)
  const opening = openingMinimum(license);
  const [chosenDeploy, setDeploy] = useState<number | null>(null);
  const [fallRate, setFallRate] = useState(120);

  // Deploy must stay below exit, so only lower altitudes are offered
  // (`deployShown`). Derived rather than written back, so raising the exit
  // again returns the deploy altitude the jumper wanted.
  const deployOptions = DEPLOY_OPTIONS.filter((a) => a < exitFt);
  const deploy = deployShown(chosenDeploy ?? opening.ft, exitFt, DEPLOY_OPTIONS);
  const deployFt = deploy.ft;

  const drift = useMemo(
    () =>
      estimateDrift(levels, {
        exitFtAgl: exitFt,
        deployFtAgl: deployFt,
        fallRateMph: fallRate,
        canopyRateFpm: 1000,
      }),
    [levels, exitFt, deployFt, fallRate],
  );

  const spotToward = (drift.total.towardDeg + 180) % 360;

  return (
    <Panel
      title="Freefall drift / spot"
      subtitle="estimate"
      footer={
        <FallbackSources
          inUse={windsAloftSourceInUse(source)}
          usual={[DATA_SOURCES.openMeteo]}
        />
      }
    >
      {levels.length === 0 ? (
        <p className="muted">No winds-aloft data.</p>
      ) : (
        <>
          {/* Only with an hour to name: an answer with no valid time has no
              hour to work from, and the note says so. The offset here is
              not a live region; the Wind card's announces the step. */}
          {validMs != null && (
            <>
              <ForecastHourNav
                validMs={validMs}
                now={now}
                hourNav={hourNav}
                forLabel="for the drift estimate"
                live={false}
              />
              <p className="muted small">
                {hourNav
                  ? 'Worked from the Wind card’s forecast hour and table (all levels, or as Schulze); the hour buttons here and there step the same hour.'
                  : 'Worked from the same forecast hour as the Wind card.'}
              </p>
            </>
          )}
          <div className="drift-inputs">
            <SelectField
              label="Exit (ft AGL)"
              value={exitFt}
              options={EXIT_OPTIONS}
              format={fmtFt}
              onChange={setExit}
            />
            <SelectField
              label="Deploy (ft AGL)"
              value={deployFt}
              options={deployOptions}
              format={fmtFt}
              onChange={setDeploy}
            />
            <SelectField
              label="Fall rate (mph)"
              value={fallRate}
              options={FALL_RATE_OPTIONS}
              format={fmtMph}
              onChange={setFallRate}
            />
          </div>
          {/* Under the inputs rather than in the BSR note further down: it is
              about the default the Deploy box opened on, and which choice at
              the top of the page set it. */}
          <p className="muted small">
            Deploy opens on {fmtFt(opening.ft)}, the BSR minimum for {opening.who}, listed below.
            {license !== null && ' The license is the one chosen under Licensed at the top of the page.'}
            {/* The Deploy box would otherwise show a figure other than the
                one this note names, with nothing saying why. */}
            {deploy.held &&
              ` With the exit at ${fmtFt(exitFt)}, Deploy shows ${fmtFt(deployFt)}, the highest option below the exit${
                deployFt < opening.ft ? `, which is under the ${fmtFt(opening.ft)} minimum` : ''
              }.`}
          </p>

          <dl className="kv">
            <dt>Freefall drift</dt>
            <dd>{legText(drift.freefall)}</dd>
            <dt>Canopy drift*</dt>
            <dd>{legText(drift.canopy)}</dd>
            <dt>Total drift</dt>
            <dd>{legText(drift.total)}</dd>
          </dl>

          <p className="drift-spot">
            Plan to spot <strong>upwind</strong>: exit ~{fmtDist(drift.total.distanceFt)} toward{' '}
            <strong>{dir(spotToward)}</strong> of the target so you drift back over it.
          </p>

          {/* Seconds between groups, from the exit altitude and the hour
              this card already has (the maintainer, 2026-11-24). After the
              spot, since it is the next thing counted on jump run. */}
          <ExitSeparation levels={levels} exitFtAgl={exitFt} />

          {/* Only when the profile stops above the ground (an hour whose low
              samples came back null). The assumption is
              invisible in the result otherwise: the drift figure looks the same
              whether the bottom of the descent was integrated over real levels
              or an assumed one, and the bottom is the wind the jumper lands in.

              Phrased around the level's own altitude, which is true whatever
              the exit and deploy altitudes are. Naming the depth of descent
              affected instead made this sentence claim a wind "at 1,500 ft"
              when the wind had come from the 2,000 ft level. */}
          {drift.lowestLevelFtAgl > 0 && (
            <p className="muted small">
              <strong>
                No winds below {drift.lowestLevelFtAgl.toLocaleString()} ft AGL: this assumes the{' '}
                {drift.lowestLevelFtAgl.toLocaleString()} ft wind all the way down.
              </strong>{' '}
              The source in use has no level under that, so the last{' '}
              {drift.lowestLevelFtAgl.toLocaleString()} ft of descent carries that wind rather than a
              forecast one: the stretch where wind usually changes most. Read the ground wind off
              the Wind card and treat this as the rougher half of the estimate.
            </p>
          )}

          {/* The mirror at the top: only when the chosen exit is above the
              highest level the source covers. The integral carries that level's
              wind up to exit (see `integrate`), which is invisible in the
              figure: a 10,000 ft exit over a profile that stopped at 9,000 ft
              looks fully sampled. Normally the profile reaches every exit the
              selector offers and this never renders; it exists for the report
              that answers for fewer levels than were asked for (Open-Meteo
              serving nulls above 700 hPa). Same phrasing as the bottom
              note: the level's own altitude, then the depth it stands in for,
              which here is a plain subtraction from the exit the reader set. */}
          {drift.highestLevelFtAgl != null && exitFt > drift.highestLevelFtAgl && (
            <p className="muted small">
              <strong>
                No winds above {fmtFt(drift.highestLevelFtAgl)} AGL: this assumes the{' '}
                {fmtFt(drift.highestLevelFtAgl)} wind up to exit.
              </strong>{' '}
              The source in use has no level over that, so the top{' '}
              {fmtFt(exitFt - drift.highestLevelFtAgl)} of the descent carries that wind rather
              than a forecast one.
            </p>
          )}

          <p className="muted small">
            USPA BSR minimum container-opening altitudes:{' '}
            <strong>{OPENING_ALTITUDES_WORDING.lead}</strong>
            {OPENING_ALTITUDES_WORDING.rest}
            <SimTerm term="sta">{OPENING_ALTITUDES_WORDING.sta}</SimTerm>
            {OPENING_ALTITUDES_WORDING.tail}. Source: <SourceLink citation={CITATIONS.uspaOpeningAltitude} />
          </p>
          <p className="muted small">
            *Canopy drift assumes no steering (1,000 ft/min descent); you normally fly it out. A rough
            estimate from a model forecast; choosing the <SimTerm term="exitPoint">exit point</SimTerm> is the
            spotter&rsquo;s job, not this card&rsquo;s. Source:{' '}
            <SourceLink citation={CITATIONS.uspaSpottingWho} />
          </p>
        </>
      )}
    </Panel>
  );
}

const legText = (leg: DriftLeg): string => `${fmtDist(leg.distanceFt)} toward ${dir(leg.towardDeg)}`;
