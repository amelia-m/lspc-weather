import { sourcesFetched, type SourceKey, type SourceStatus } from '../domain/types';
import type { SourceProvenance } from '../domain/sourceProvenance';
import { USE_FIXTURES } from '../api/http';
import { DATA_SOURCES, type DataSource } from '../config/sources';
import { TAF_RELAY_SET } from '../config/tafRelay';
import { SITE } from '../config/site';
import { Panel } from './common/Panel';
import { fmtAgo, shortError } from './format';
import { ageWords, agoText, reportsOverdue } from '../domain/reportAge';
import { useNow } from '../hooks/useNow';
import { OPEN_METEO_FREE_LIMITS, USAGE_KEEP_DAYS, quotaWindowLabel, type UsageSummary } from '../domain/openMeteoUsage';

const LABELS: Record<SourceKey, string> = {
  // The station from the config, as every other card names it.
  metar: `METAR (${SITE.metarStation.id})`,
  nws: 'NWS forecast',
  windsAloft: 'Winds aloft',
  taf: 'TAF',
  daily: '10-day outlook',
  nbm: 'NBM cloud base',
  nbs: 'NBM three-day',
};

const SOURCE_LINKS: Record<SourceKey, DataSource> = {
  metar: DATA_SOURCES.iemObservation,
  nws: DATA_SOURCES.nwsForecast,
  windsAloft: DATA_SOURCES.openMeteo,
  taf: DATA_SOURCES.taf,
  daily: DATA_SOURCES.openMeteo,
  nbm: DATA_SOURCES.nbm,
  nbs: DATA_SOURCES.nbs,
};

/** The rows shown: the sources a refresh fetches (the NBM's only where the
 *  relay is set, or the fixtures stand in for it), since an idle row would
 *  read as a source that never answers. */
const ROWS = sourcesFetched(TAF_RELAY_SET || USE_FIXTURES);

/** Calls as Open-Meteo counts them, to one decimal where fractional (a
 *  winds request is 9.6), whole where not: a sum of 9.6s is rounded first,
 *  so 106.00000000000001 prints "106", not "106.0". */
/** Calls to a tenth, whole when whole, thousands separated: 9.6, 50,
 *  577.4, 10,000. The browser's count and the server's figures alike. */
const fmtCalls = (n: number): string => n.toLocaleString('en-US', { maximumFractionDigits: 1 });
/** A server reading as the card words it, on the server line and in the
 *  By-day column alike: "577.4 of 600 calls left this minute". */
const fmtQuota = (q: { remaining: number; limit: number; window: number }): string =>
  `${fmtCalls(q.remaining)} of ${fmtCalls(q.limit)} calls left ${quotaWindowLabel(q.window)}`;

export function DataFreshness({
  status,
  provenance,
  lastUpdated,
  onRefresh,
  openMeteoUsage,
  reportAt = null,
  now: nowProp,
}: {
  status: Record<SourceKey, SourceStatus>;
  provenance?: Partial<Record<SourceKey, SourceProvenance>>;
  lastUpdated: number | null;
  onRefresh: () => void;
  /** This browser's requests to Open-Meteo against the free limits
   *  (src/domain/openMeteoUsage.ts); absent when none has been made. */
  openMeteoUsage?: UsageSummary | null;
  /** When the report on the cards was taken. The METAR row prints its age
   *  beside the fetch's: "fetched a minute ago" alone read as fresh for a
   *  report hours old (2026-11-24). */
  reportAt?: number | null;
  /** The time ages are counted to; the minute's tick when left out. */
  now?: number;
}): JSX.Element {
  const tick = useNow(60_000);
  const now = nowProp ?? tick;
  // Overdue by the station's own cadence (reportAge.ts): the row turns
  // stale, as it does when the app's own fetch is old, since either way
  // the cards are behind the station.
  const reportOverdue = reportAt != null && reportsOverdue(reportAt, now, SITE.metarStation.reportIntervalMin);
  const metarMeta = (fetched: string): string =>
    reportAt == null
      ? fetched
      : reportOverdue
        ? `no report for ${ageWords(reportAt, now)} · fetched ${fetched}`
        : `report ${agoText(reportAt, now)} · fetched ${fetched}`;
  // Over the rows shown: a source never fetched is never pending, but a
  // status it carries must not hold the button either.
  const refreshing = ROWS.some((k) => status[k]?.pending);
  return (
    <Panel
      className="freshness"
      title="Data health"
      action={
        <button className="refresh-btn" onClick={onRefresh} disabled={refreshing}>
          {refreshing ? '↻ Refreshing…' : '↻ Refresh'}
        </button>
      }
    >
      <>
        {USE_FIXTURES && (
          <p className="fixtures-banner">
            Showing <strong>sample data</strong> (offline / dev mode), not live weather.
          </p>
        )}
        <ul className="source-list">
          {ROWS.map((k) => {
            const prov = provenance?.[k];
            return (
              <li
                key={k}
                className={k === 'metar' && reportOverdue && status[k].ok && !status[k].pending && !status[k].error ? 'source stale' : statusClass(status[k])}
                data-flags={prov?.flags?.join(' ') || undefined}
              >
                <span className="source-dot" aria-hidden />
                <span className="source-info">
                  <span className="source-name">
                    <a href={(prov?.source ?? SOURCE_LINKS[k]).url} target="_blank" rel="noopener noreferrer">
                      {LABELS[k]}
                    </a>
                  </span>
                  {prov && (
                    <span className="source-detail">
                      <span className={`source-chip ${prov.fallback ? 'fallback' : 'primary'}`}>
                        {prov.fallback ? 'fallback' : 'primary'}
                      </span>
                      {prov.detail}
                    </span>
                  )}
                </span>
                <span className="source-meta" title={status[k].error ?? undefined}>
                  {status[k].pending
                    ? 'fetching…'
                    : status[k].error
                      ? `error: ${shortError(status[k].error)}`
                      : status[k].stale
                        ? 'stale'
                        : k === 'metar'
                          ? metarMeta(fmtAgo(status[k].fetchedAt))
                          : fmtAgo(status[k].fetchedAt)}
                </span>
              </li>
            );
          })}
        </ul>
        <p className="muted small">Updated {fmtAgo(lastUpdated)}.</p>
        {openMeteoUsage && openMeteoUsage.days.length > 0 && (
          // What this browser has asked Open-Meteo, in the units its free
          // limits are set in: a request of many variables counts as
          // several calls (the winds request as 9.6), and the limits are per
          // address, which other browsers on the same network share unseen.
          // A count, not a verdict: the figures and the limits, side by side.
          <div className="om-usage">
            <p className="muted small">
              <strong>This browser’s requests to Open-Meteo</strong> (which counts a request of many
              variables as several calls; the winds request is {fmtCalls(9.6)}): today{' '}
              {openMeteoUsage.day.requests}, about {fmtCalls(openMeteoUsage.day.calls)} calls of its{' '}
              {OPEN_METEO_FREE_LIMITS.day.toLocaleString('en-US')} a day for one address; this hour{' '}
              {openMeteoUsage.hour.requests}, about {fmtCalls(openMeteoUsage.hour.calls)} of{' '}
              {OPEN_METEO_FREE_LIMITS.hour.toLocaleString('en-US')}. Other browsers on the same address
              share those limits and are not counted here. UTC days.
            </p>
            {openMeteoUsage.server && (
              // The server's own figures for this address, every browser on
              // it included, off its newest answer's X-RateLimit headers:
              // the window with the least left (the minute's on a quiet
              // address; the day's once it is the one about to bind), what
              // is left of it, and what that request cost. Figures as the
              // server gave them, with their age; no judgement of them.
              <p className="muted small">
                <strong>Open-Meteo’s own count for this address</strong>, from its answer{' '}
                {fmtAgo(openMeteoUsage.server.at)}: {fmtQuota(openMeteoUsage.server)}, every browser on the address
                included
                {openMeteoUsage.server.cost != null && `; that request cost ${fmtCalls(openMeteoUsage.server.cost)}`}. The server
                names whichever of its minute, hour, and day windows has the least left.
              </p>
            )}
            <details className="om-usage-days">
              <summary className="muted small">By UTC day, the last {USAGE_KEEP_DAYS} days</summary>
              {/* The last column is the server's tightest reading that day
                  for this browser: the fewest calls it reported remaining,
                  in the window it named, so the address's nearest approach
                  to a limit is on record without a backend. */}
              <table className="om-usage-table">
                <thead>
                  <tr>
                    <th scope="col">UTC day</th>
                    <th scope="col">Requests</th>
                    <th scope="col">Calls</th>
                    <th scope="col">Server’s tightest</th>
                  </tr>
                </thead>
                <tbody>
                  {openMeteoUsage.days.map((d) => (
                    <tr key={d.day}>
                      <td>{d.day}</td>
                      <td>{d.requests}</td>
                      <td>{fmtCalls(d.calls)}</td>
                      <td>{d.tightest ? fmtQuota(d.tightest) : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="muted small">
                Server’s tightest: the fewest calls Open-Meteo reported left for this address that day, in the
                window it named, every browser on the address included; — before 2026-11-04 or with no answer.
              </p>
            </details>
          </div>
        )}
      </>
    </Panel>
  );
}

function statusClass(s: SourceStatus): string {
  if (s.pending) return 'source pending';
  if (s.error) return 'source error';
  if (s.stale) return 'source stale';
  if (s.ok) return 'source ok';
  return 'source idle';
}
