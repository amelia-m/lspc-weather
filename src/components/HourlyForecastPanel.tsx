import { useState } from 'react';
import type { HourlyPoint } from '../domain/types';
import type { SpeedUnit } from '../domain/units';
import type { Thresholds } from '../config/thresholds';
import { DATA_SOURCES } from '../config/sources';
import { Panel } from './common/Panel';
import { HourlyChart, HourlyLegend } from './common/HourlyChart';
import { HourlySkyChart, HourlySkyKey, type ExitCloudLine } from './common/HourlySkyChart';
import { horizonOptions } from './forecastReach';

/** Selectable forecast horizons. 18 h is the default working window; each
 *  longer option is offered once the data runs past the one before it, so
 *  it always shows something new, though not always its full length. The
 *  NWS gridpoint's wind for the drop zone ran 166 h ahead on 2026-10-09, so
 *  7 days is about the longest it can fill. */
const HORIZONS = [
  { hours: 18, label: '18h' },
  { hours: 36, label: '36h' },
  { hours: 72, label: '72h' },
  { hours: 120, label: '5d' },
  { hours: 168, label: '7d' },
] as const;

/** Richer hourly chart: surface wind + gust with precip probability bars, over
 *  a selectable horizon (default ~18 h), from the NWS gridpoint forecast. */
export function HourlyForecastPanel({
  hourly,
  unit,
  onUnitChange,
  limits,
  profile,
  exitLine = null,
}: {
  hourly: HourlyPoint[];
  /** The reader's exit altitude and 105.17's line from it, for the sky
   *  panel; null where the page has no exit altitude (no Drift card). */
  exitLine?: ExitCloudLine | null;
  unit: SpeedUnit;
  /** The jumper profile's limits and its name, for the chart's reference
   *  lines (HourlyChart). */
  limits?: Thresholds;
  profile?: string;
  /** Page-wide unit setter, handed to the header toggle. Required rather than
   *  optional, like the other wind cards: the chart and its gust legend are
   *  labelled in whichever unit is active, so the card should never be able to
   *  show speeds a reader cannot re-express.
   *
   *  It deliberately goes to the header and not next to the 18 h to 7 d control
   *  below, which changes how far out the chart looks rather than how it reads
   *: two pill groups side by side would invite one to be taken for the
   *  other. */
  onUnitChange: (u: SpeedUnit) => void;
}): JSX.Element {
  const [hours, setHours] = useState<number>(HORIZONS[0].hours);
  const now = Date.now();
  const future = hourly.filter((h) => h.time >= now - 3600_000);
  // Offer a longer horizon only when the data extends past the previous option
  // (otherwise the longer window would show nothing new). The default is always
  // available.
  const options = horizonOptions(HORIZONS, (o) => o.hours, future.length);
  const effectiveHours = options.some((o) => o.hours === hours) ? hours : HORIZONS[0].hours;
  const points = future.slice(0, effectiveHours);
  const hasWind = points.some((p) => p.windSpeedKt != null);

  return (
    <Panel
      title="Hourly wind and sky"
      subtitle={`next ~${points.length || effectiveHours} h`}
      sources={[DATA_SOURCES.nwsForecast]}
      unit={unit}
      onUnitChange={onUnitChange}
    >
      {!hasWind ? (
        <p className="muted">No hourly forecast available.</p>
      ) : (
        <>
          {options.length > 1 && (
            <div className="range-toggle" role="group" aria-label="Forecast horizon">
              {options.map((o) => (
                <button
                  key={o.hours}
                  type="button"
                  className={o.hours === effectiveHours ? 'active' : ''}
                  aria-pressed={o.hours === effectiveHours}
                  onClick={() => setHours(o.hours)}
                >
                  {o.label}
                </button>
              ))}
            </div>
          )}
          <HourlyChart points={points} unit={unit} limits={limits} precip={false} />
          <HourlyLegend unit={unit} limits={limits} profile={profile} precip={false} />
          {/* The sky under the wind, at the same hours (the maintainer,
              2026-12-11, option A): ceiling, NWS weather words, precip. */}
          <HourlySkyChart points={points} exitLine={exitLine} />
          <HourlySkyKey points={points} exitLine={exitLine} />
        </>
      )}
    </Panel>
  );
}
