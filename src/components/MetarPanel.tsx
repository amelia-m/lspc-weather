import { agoText } from '../domain/reportAge';
import { useNow } from '../hooks/useNow';
import type { CurrentConditions } from '../domain/types';
import { fmtTemp, round, toTemp, type SpeedUnit, type TempUnit, fmtVisibilitySm } from '../domain/units';
import { relativeHumidity } from '../domain/humidity';
import { Panel } from './common/Panel';
import { describeWind, fmtTime } from './format';
import { METAR_STATION_OFFSET, SITE } from '../config/site';
import { DATA_SOURCES } from '../config/sources';

export function MetarPanel({
  current,
  unit,
  onUnitChange,
  tempUnit = 'F',
  onTempUnitChange,
}: {
  current: CurrentConditions | null;
  unit: SpeedUnit;
  /** Page-wide temperature unit and its setter, for the card's °F/°C switch.
   *  Optional so a test can render the card without them; App passes both. */
  tempUnit?: TempUnit;
  onTempUnitChange?: (u: TempUnit) => void;
  /** Page-wide unit setter, handed to the header toggle. Required, not
   *  optional: the METAR wind is reported in knots and read by jumpers who
   *  think in mph, so a call site that rendered this card without a way to
   *  switch would be the one place the conversion is hardest to do in the
   *  head. Failing to pass it should be a type error, not a missing control. */
  onUnitChange: (u: SpeedUnit) => void;
}): JSX.Element {
  // Ticks each minute so the report's age keeps counting between refreshes.
  const now = useNow(60_000);
  return (
    <Panel
      title="Current conditions"
      subtitle={
        current ? `${current.station} · obs ${fmtTime(current.observedAt)}, ${agoText(current.observedAt, now)}` : SITE.metarStation.id
      }
      sources={[DATA_SOURCES.iemObservation, DATA_SOURCES.nwsObservation]}
      unit={unit}
      onUnitChange={onUnitChange}
      tempUnit={tempUnit}
      onTempUnitChange={onTempUnitChange}
    >
      {!current ? (
        <p className="muted">No METAR available.</p>
      ) : (
        <>
          {/* Spell out the station behind the ICAO id, "KPMV" alone says nothing
              to a jumper who hasn't memorised the identifier. Only label it from
              config when the observation really is the configured station; a
              METAR from anywhere else must not inherit KPMV's name. */}
          {current.station === SITE.metarStation.id && (
            <p className="muted small station-name">
              {SITE.metarStation.name} ·{' '}
              <span>
                ~{round(METAR_STATION_OFFSET.distanceMi)} mi {METAR_STATION_OFFSET.compass} of the
                DZ
              </span>
            </p>
          )}
          <dl className="kv">
            <dt>Wind</dt>
            <dd>{describeWind(current, unit)}</dd>
            <dt>Visibility</dt>
            <dd>{current.visibilitySm != null ? `${fmtVisibilitySm(current.visibilitySm)} SM` : '—'}</dd>
            <dt>Sky</dt>
            <dd>{describeSky(current)}</dd>
            <dt>Temp / Dew</dt>
            <dd>
              {fmtT(current.tempC, tempUnit)} / {fmtT(current.dewpointC, tempUnit)}
            </dd>
            <dt>Humidity</dt>
            <dd>{describeHumidity(current, tempUnit)}</dd>
            <dt>Altimeter</dt>
            <dd>{current.altimeterInHg != null ? `${current.altimeterInHg.toFixed(2)} inHg` : '—'}</dd>
          </dl>
          <pre className="metar-raw">{current.raw}</pre>
        </>
      )}
    </Panel>
  );
}

/** "Clear" only when the report says so (CLR/SKC). An empty layer list used to
 *  print "Clear" too, which is the wrong word for a sky nobody reported, and
 *  was what the card said under a 2,700 ft overcast when the API's decode came
 *  back empty (2026-09-23). "Not reported" is the observed fact. */
function describeSky(c: CurrentConditions): string {
  if (c.skyLayers.length === 0) return 'Not reported';
  return c.skyLayers
    .map((l) => {
      // CLR is an automated station's word: no layers detected at or below
      // 12,000 ft (FMH-1 12.6.9 c; FAA-H-8083-28B p. 24-16; read
      // 2026-12-09). SKC is an observer's clear sky, no layers present. Until 2026-12-09 both printed "Clear", under
      // an exit at 13,000 ft at some drop zones.
      if (l.cover === 'CLR') return 'No cloud detected at or below 12,000 ft';
      if (l.cover === 'SKC') return 'Clear';
      if (l.cover === 'NSC') return 'No significant cloud';
      if (l.cover === 'NCD') return 'No cloud detected';
      return l.baseFtAgl != null ? `${l.cover} ${l.baseFtAgl.toLocaleString()} ft` : l.cover;
    })
    .join(', ');
}

const fmtT = (c: number | null, u: TempUnit): string => (c != null ? fmtTemp(c, u) : '—');

/** RH % and the temp–dew point spread, both as measured. No verdict attached. */
function describeHumidity(c: CurrentConditions, u: TempUnit): string {
  if (c.tempC == null || c.dewpointC == null) return '—';
  const rh = round(relativeHumidity(c.tempC, c.dewpointC));
  // The spread of the two figures the Temp / Dew row above prints, so the
  // line never disagrees with it: each rounded in the page's unit first.
  const spread = `${round(toTemp(c.tempC, u)) - round(toTemp(c.dewpointC, u))}°${u}`;
  // No "fog favorable" verdict: that fired at a 3 °C spread, the same number
  // behind the fog flag that was removed for having no published source. The
  // RH and the spread are measurements; they stand on their own, and a reader
  // who knows what a tight spread means does not need the app to decide where
  // "tight" begins.
  return `${rh}% RH · ${spread} spread`;
}
