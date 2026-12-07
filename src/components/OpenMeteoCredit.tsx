import { DATA_SOURCES } from '../config/sources';
import { SourceLinks } from './common/SourceLinks';

/**
 * Open-Meteo's credit, its licence, and what this app changes in its data,
 * which CC BY 4.0 asks a reuser to say (open-meteo.com/en/licence, read
 * 2026-10-08). Each card showing the data links Open-Meteo and the licence
 * in its own "Data:" line; this is the fuller statement.
 *
 * `scope` is what the page it sits on shows. The dashboard's footer carries
 * the short form ('footer': the credit, the licence, and that the data are
 * reworked here) since 2026-11-25, when the maintainer had the footer cut
 * to a credit line and link names; the full statement moved to `#about`
 * ('dashboard'). The cards' own Data lines are what puts Open-Meteo's link
 * beside its data. The full statement names
 * what Open-Meteo feeds (Winds aloft, Drift, the 10-day outlook's day rows
 * and the second cloud-cover figure on Ceiling & sky) and says the cards
 * name the fallback that answered (the outlook's NWS gridpoint; the winds
 * cards have none), so it does not claim the NWS gridpoint as Open-Meteo's.
 * #parity shows the winds comparison, and its context notes quote other
 * Open-Meteo figures, so it says that. #wind-errors shows only Open-Meteo's
 * 10 m wind, reworked into differences from KPMV's reports, so it says that,
 * naming only the sections it has (`surface`: the archive's, the sample's).
 */
export function OpenMeteoCredit({
  scope,
  surface = { archive: true, sample: true },
}: {
  scope: 'dashboard' | 'footer' | 'winds' | 'surface';
  surface?: { archive: boolean; sample: boolean };
}): JSX.Element {
  const credit = (
    <SourceLinks sources={[{ ...DATA_SOURCES.openMeteo, label: 'Weather data by Open-Meteo.com' }]} />
  );
  if (scope === 'surface') {
    const archive = 'the 10\u00a0m wind in the archived forecasts\u2019 charts';
    const sample = 'the hourly, 15-minute, and current 10\u00a0m wind in the surface-wind sample\u2019s charts';
    const what = [surface.archive && archive, surface.sample && sample].filter(Boolean).join(' and ');
    return (
      <>
        {credit}: {what}. This page shows it reworked: each value less KPMV&rsquo;s reported wind
        {surface.archive && ' (the archived forecasts first rounded to whole knots)'}, binned to the knot or to
        ten degrees.
      </>
    );
  }
  if (scope === 'footer') {
    // The credit, the licence, and the fact of the change, in view on every
    // tab; what is changed, and how, is the 'dashboard' statement on #about.
    return (
      <>
        {credit}, reworked by this dashboard (<a href="#about">how</a>).
      </>
    );
  }
  if (scope === 'winds') {
    return (
      <>
        {credit}: this dashboard&rsquo;s winds aloft and any other Open-Meteo figure this page
        quotes. The dashboard interpolates its 10 to 180&nbsp;m and pressure-level winds to heights above the
        drop zone, Surface row included.
      </>
    );
  }
  return (
    <>
      {credit}: the winds aloft, the drift estimate, the 10-day outlook&rsquo;s day rows, and the
      second cloud-cover figure on the Ceiling &amp; sky card. When it is unreachable the outlook comes
      from the NWS forecast and says so, the winds aloft and the drift keep their last answer, marked stale,
      and the cloud-cover figure is left out. This dashboard reworks it: winds and
      temperatures interpolated from fixed heights and pressure levels to heights above the drop zone, a drift
      estimate worked from those winds, and the day rows&rsquo; weather codes grouped into its own
      labels; the cloud cover is shown as served.
    </>
  );
}
