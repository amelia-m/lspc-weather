import type { ComponentProps } from 'react';
import { LEVEL_LABEL } from '../domain/advisories';
import { agoText, overdueReportText } from '../domain/reportAge';
import { SITE } from '../config/site';
import { useNow } from '../hooks/useNow';
import { AdvisoryPanel } from './AdvisoryPanel';
import { whoDecides } from './flagWords';
import { fmtClock } from './format';

/**
 * The trial layout's flags, as one bar at the top of each page that opens
 * onto the full list (the maintainer, 2026-11-27: "Can we condense the flags
 * into a single expandable bar at the top of each version c page?").
 *
 * Closed, it is not a count. It names every flag that is firing, with its
 * level and its figure, because most readers never open a fold and a flag
 * behind a tap is a warning hidden: the rule the "Stats for nerds" folds
 * follow (CLAUDE.md), and the condition the maintainer was given with the
 * yes. What opens from it is the rule behind each flag, the report it was
 * read from and the source: the list itself, unchanged (`AdvisoryPanel`).
 *
 * Closed, it also keeps in view what the list cannot say by being short or
 * empty, each in a clause: that reports are overdue, that the flags fire at
 * figures edited in Settings, that the surface wind is flagged at no speed
 * on a profile with no limit, that the Pilots list leaves the jumper wind
 * limits out, and, with nothing firing, that an empty list is not clearance.
 * The full sentences are in the list.
 */
export function FlagBar({
  defaultOpen = false,
  ...list
}: ComponentProps<typeof AdvisoryPanel> & {
  /** Open on arrival: the Now page, where the flags are what the reader
   *  came for. */
  defaultOpen?: boolean;
}): JSX.Element {
  const { advisories, profile, student = false, hasWindLimit, editedLimits = [], forPilots = false, report = null } = list;
  // Ticks each minute, as the list's own age does.
  const tick = useNow(60_000);
  const now = list.now ?? tick;
  const overdue = report
    ? overdueReportText(report.station, report.observedAt, now, SITE.metarStation.reportIntervalMin)
    : null;
  const n = advisories.length;
  return (
    <details className="flag-bar" open={defaultOpen}>
      <summary>
        <span className="flag-bar-head">
          {n === 0 ? 'No flags from the available data' : `${n} ${n === 1 ? 'flag' : 'flags'}`}
        </span>
        {/* Everything below is what the bar says while it is closed; open,
            the list under it says each in full, so these are hidden then
            (app.css) and nothing is read twice. */}
        <span className="flag-bar-closed">
          {advisories.map((a) => (
            <span key={a.id} className="flag-bar-flag">
              <span className={`advisory-badge badge-${a.level}`}>{LEVEL_LABEL[a.level]}</span>{' '}
              <span className="flag-bar-metric">{a.metric}</span> <span className="flag-bar-value">{a.value}</span>
            </span>
          ))}
          {overdue && <span className="flag-bar-note flag-bar-overdue">{overdue}</span>}
          {editedLimits.length > 0 && (
            <span className="flag-bar-note">
              Flags fire at figures edited in Settings ({editedLimits.join(', ')}), not the published ones.
            </span>
          )}
          {forPilots ? (
            <span className="flag-bar-note">Jumper wind limits are not flagged here.</span>
          ) : (
            !hasWindLimit && (
              <span className="flag-bar-note">
                Surface wind is not flagged at any speed on the {profile} profile: read it on the Surface wind card.
              </span>
            )
          )}
          {n === 0 && (
            <span className="flag-bar-note">
              {forPilots ? 'This is not clearance to fly the load.' : `This is not clearance to jump. ${whoDecides(student)}`}
            </span>
          )}
          <span className="flag-bar-note muted">
            {report && !overdue && `Latest report ${fmtClock(report.observedAt)}, ${agoText(report.observedAt, now)}. `}
            {n === 0 ? 'Open for what the list covers.' : 'Open for the rule behind each and its source.'}
          </span>
        </span>
      </summary>
      <AdvisoryPanel {...list} />
    </details>
  );
}
