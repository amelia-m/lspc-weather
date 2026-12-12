import type { Advisory, AdvisoryLevel, Citation, CurrentConditions, HourlyPoint, WeatherSnapshot } from './types';
import {
  CITATIONS,
  FLIGHT_CATEGORY_GUIDANCE,
  flightCategoryComparisonParts,
  hasWindLimit,
  isEdited,
  isOwnLimit,
  visibilityGuidance,
  visibilityRowsUnder,
  metarGustNote,
  windCautionReadingKt,
  type Thresholds,
} from '../config/thresholds';
import { fmtLimitSpeed, fmtSpeed, speedsInUnit, type SpeedUnit, fmtVisibilitySm } from './units';
import { observedFlightCategory, ceilingCategory, visibilityCategory, CATEGORY_LABEL, type FlightCategory } from './flightCategory';
import { CEILING_COVERS, ceilingState } from './normalize';
import { SITE } from '../config/site';
import { shortHour } from './localClock';

/**
 * Turn a weather snapshot into a list of ADVISORIES, conditions worth noting,
 * each tied to the authoritative source. This engine deliberately produces NO
 * overall go/no-go verdict. The human (jumper, S&TA, PIC) decides.
 *
 * Pure function: same input → same output, no I/O. Unit-tested.
 */

/** The IFR and LIFR flag's comparison, from the half of the report that put
 *  the category in those bands (the AIM's "and/or": either half, or both).
 *  The ceiling half needs a measured ceiling (`ceilingState` known): a
 *  `BKN///` is in no band. Its layer is the lowest ceiling-making layer at
 *  the ceiling's height; broken is said as such, since gaps are the caveat
 *  (`flightCategoryComparisonParts`). Null under MVFR, or when neither half
 *  is in the bands. */
function flightCategoryComparison(c: CurrentConditions): { inView: string; detail: string; cites: Citation[] } | null {
  const low = (cat: FlightCategory): boolean => cat === 'IFR' || cat === 'LIFR';
  const visibility = c.visibilitySm != null && low(visibilityCategory(c.visibilitySm)) ? c.visibilitySm : null;
  const ceiling =
    ceilingState(c) === 'known' && c.ceilingFtAgl != null && low(ceilingCategory(c.ceilingFtAgl)) ? c.ceilingFtAgl : null;
  if (visibility == null && ceiling == null) return null;
  const layer =
    ceiling == null ? null : c.skyLayers.find((l) => CEILING_COVERS.includes(l.cover) && l.baseFtAgl === ceiling);
  const parts = flightCategoryComparisonParts({
    visibility: visibility == null ? null : `Visibility ${fmtVisibilitySm(visibility)} SM`,
    ceiling: ceiling == null ? null : `The ceiling at ${ceiling.toLocaleString('en-US')} ft AGL`,
    broken: layer?.cover === 'BKN',
  });
  const cites = [CITATIONS.far10517, ...(ceiling == null ? [] : [CITATIONS.uspaOpeningAltitude])];
  return { ...parts, cites };
}

/** The flight-category flag's guidance and, under IFR and LIFR, its lead.
 *  Under MVFR there is no comparison: the guidance is the label's sentence
 *  and the pointer to 91.155, and the lead its first sentence, by default. */
function flightCategoryGuidance(comparison: { inView: string; detail: string } | null): Pick<Advisory, 'guidance' | 'lead'> {
  if (!comparison) return { guidance: FLIGHT_CATEGORY_GUIDANCE };
  const label = firstSentence(FLIGHT_CATEGORY_GUIDANCE);
  const lead = `${label} ${comparison.inView}`;
  const pointer = FLIGHT_CATEGORY_GUIDANCE.slice(label.length).trim();
  return { guidance: `${lead} ${pointer} ${comparison.detail}`.trim(), lead };
}

/** A flag's citations from a required first and any optional others: the
 *  waiver tiers' wind flags cite the club's sign and then the SIM's waiver
 *  rule (`windSecondaryCitation`), which the BSR profiles have no need of. */
const cited = (first: Citation, ...rest: (Citation | undefined)[]): [Citation, ...Citation[]] => [
  first,
  ...rest.filter((c): c is Citation => c != null),
];

/** The badge's word for each level, as the Flags list prints it and
 *  as `#citations` B2 quotes it. `info` is the neutral badge: no flag uses
 *  it today, which B2 asks about. */
export const LEVEL_LABEL: Record<AdvisoryLevel, string> = {
  caution: 'Caution',
  watch: 'Watch',
  forecast: 'Forecast',
  info: 'Note',
};

/** The flight-category flag's level per category, and the overcast flag's.
 *  These are the app's own: AIM 7-1-7 defines the categories and no source
 *  grades them, and 105.17 bars a jump through cloud at any height without
 *  grading an overcast. Both are put to the S&TA as B2 on `#citations`
 *  (`JUDGEMENTS`, src/config/citationsChecklist.ts), which derives its
 *  wording from these so the question cannot drift from the flags. Change
 *  neither before that answer (CLAUDE.md). */
export const FLIGHT_CATEGORY_LEVEL: Record<Exclude<FlightCategory, 'VFR'>, AdvisoryLevel> = {
  MVFR: 'watch',
  IFR: 'caution',
  LIFR: 'caution',
};
export const OVERCAST_LEVEL: AdvisoryLevel = 'watch';

/** Where a report's weather group puts a thunderstorm: at the station
 *  (`TS`, `+TSRA`), only in the vicinity (`VCTS`, 5 to 10 statute miles
 *  away; FMH-1 p. 8-4 and FAA-H-8083-28B p. 3-14, read 2026-12-09), or
 *  nowhere. Until
 *  2026-12-09 the flag said "reported at the station" for a `VCTS` too
 *  (the review of 2026-12-08, item 9): the trigger is unchanged, the words
 *  are the report's. */
export function thunderstormWhere(wx: string | null | undefined): 'station' | 'vicinity' | null {
  if (!wx) return null;
  // Present-weather groups only (`TS`, `+TSRA`, `VCTS`, `TSGR`), so a remark
  // such as `TSNO` (sensor not operating) never reads as a storm. IEM sends
  // its codes as one string (in the 11 of 229 stations reporting weather
  // when sampled 2026-12-09, one code each, so its separator for two was not
  // seen): commas split as spaces do.
  const groups = wx.trim().split(/[\s,]+/).filter((g) => /^[+-]?(VC)?TS[A-Z]*$/.test(g) && g !== 'TSNO');
  if (groups.length === 0) return null;
  return groups.some((g) => !g.includes('VC')) ? 'station' : 'vicinity';
}

export function evaluateAdvisories(
  snapshot: WeatherSnapshot,
  thresholds: Thresholds,
  now: number,
  unit: SpeedUnit = 'kt',
): Advisory[] {
  const out: Advisory[] = [];
  const { current, sun } = snapshot;

  // --- Surface wind ---
  if (current) {
    const { speedKt, gustKt } = current.wind;
    // Fires at the published CAUTION limit, or the reader's own, and nowhere
    // else. `hasWindLimit` is the gate: `windLimitCitation` holds the source
    // of a published number: the USPA student figure or the posted club
    // waiver: and is null where nobody published one. The
    // earlier "watch" band was this app's own arithmetic on those limits, and
    // for licensed jumpers (whose own guidance says no USPA limit binds them)
    // BOTH bands were invented, so that profile raises no surface-wind flag of
    // the app's: a trigger a reader cannot check is not a flag this app
    // raises. It flags only a limit the reader set as their own in Settings.
    // Silence here is not an all-clear, and two surfaces say so rather than
    // leaving it implied: SurfaceWindPanel prints the reading plus the
    // profile's guidance and its citation as a standing note, and AdvisoryPanel
    // names the gap: when this list comes back empty, or beside an own gust
    // ceiling, in its own-limits note.
    //
    // null speed/gust means the observation lacked a usable reading; that is
    // "no data", not calm. Level on the EFFECTIVE wind (max of sustained and
    // gust): a gust past the limit is still wind past the limit, and a gust
    // reading alone (sustained unreported) is enough to evaluate.
    //
    // The one exception to "published or nothing" is the reader's own limit,
    // set in Settings on Licensed (`isOwnLimit`): theirs to set and theirs to
    // check, and every sentence the flag carries says so.
    //
    // On a waiver tier the caution reads the steady wind alone and the gust
    // goes to the gust ceiling below (`windCautionSteadyOnly`).
    const effectiveKt = windCautionReadingKt(thresholds, speedKt, gustKt);
    if (hasWindLimit(thresholds) && effectiveKt != null) {
      const limitKt = thresholds.windCautionKt;
      if (effectiveKt >= limitKt) {
        // Gust-driven: the gust crossed the limit but the sustained speed did not.
        const gustDriven =
          !thresholds.windCautionSteadyOnly && gustKt != null && gustKt >= limitKt && (speedKt == null || speedKt < limitKt);
        out.push({
          id: 'surface-wind',
          basis: 'report',
          level: 'caution',
          metric: 'Surface wind',
          // The reading, then the comparison with its figure, as the
          // visibility flag's value does ("2 1/2 SM, under the 3 SM minimum
          // ..."): which of the two reached the band, and the band in the
          // reading's own unit. Until 2026-12-06 it read "13 mph (11 kt),
          // gusting 20 mph (gusts at or above the caution)": the other unit
          // on the wind and not the gust, and a bracket that named no figure
          // (the maintainer, of a screenshot: the reading's wording). The
          // other unit is in the guidance's first line, under it. "At or
          // above", and "caution", not "limit": the Student band is 14 mph
          // rounded down to whole knots, so a gust can reach it without
          // exceeding the BSR, and an edited band is the reader's own. A
          // one-word label asserts as much as a sentence.
          value:
            `${formatWind(speedKt, gustKt, unit)}: ${gustDriven ? 'gust' : 'wind'} at or above ` +
            (isOwnLimit(thresholds, 'windCautionKt')
              ? `your ${fmtLimitSpeed(limitKt, unit)} limit`
              : isEdited(thresholds, 'windCautionKt')
                ? `the edited ${fmtLimitSpeed(limitKt, unit)} caution`
                : `the ${fmtLimitSpeed(limitKt, unit)} caution`),
          // The source's figure first, then which figure the band and flag
          // use. With a limit edited in Settings, or the reader's own, the
          // other way round: the flag fired on that figure and no source
          // set it, and the list keeps a guidance's first sentence in view
          // (guidanceParts).
          guidance: (isOwnLimit(thresholds, 'windCautionKt') || isEdited(thresholds, 'windCautionKt')
            ? `${windBandSentence(thresholds, unit)} ${speedsInUnit(thresholds.windGuidance, unit)}`
            : `${speedsInUnit(thresholds.windGuidance, unit)} ${windBandSentence(thresholds, unit)}`
          ).trim(),
          // Waiver tiers: the guidance quotes the club's numbers and then the
          // BSR-excursion rule, which is the SIM's, not the club's.
          citations: cited(thresholds.windCitation, thresholds.windSecondaryCitation),
        });
      }
    }

    // --- Absolute gust ceiling (LSPC waiver profiles) ---
    if (thresholds.gustCautionKt != null && gustKt != null && gustKt >= thresholds.gustCautionKt) {
      out.push({
        id: 'gust-limit',
        basis: 'report',
        level: 'caution',
        metric: 'Gust limit',
        // Both figures in the selected unit. The waiver states its ceiling in
        // mph, but printing the source unit next to a kt gust invited exactly
        // the wrong reading: a 14 kt gust against a "16 mph" ceiling looks like
        // 2 units of headroom when 14 kt IS 16 mph, the advisory appeared to
        // contradict the caution it was raising. The citation below carries the
        // reader back to the waiver's own wording.
        //
        // The ceiling goes through fmtLimitSpeed so the tier's own posted
        // figure survives the conversion: the 10–20 and 21+ tiers post 19 and
        // 20 mph, which are the same number once rounded to whole knots. The
        // GUST is a reading and stays whole, the station reports knots.
        //
        // An edited ceiling is not the waiver's, so it is not called one: the
        // citation would vouch for a number the posted sign does not carry.
        value: isOwnLimit(thresholds, 'gustCautionKt')
          ? `gusting ${fmtSpeed(gustKt, unit)}, your ceiling ${fmtLimitSpeed(thresholds.gustCautionKt, unit)} (set in Settings)`
          : isEdited(thresholds, 'gustCautionKt')
            ? `gusting ${fmtSpeed(gustKt, unit)}, ceiling ${fmtLimitSpeed(thresholds.gustCautionKt, unit)} (edited in Settings)`
            : `gusting ${fmtSpeed(gustKt, unit)}, waiver ceiling ${fmtLimitSpeed(thresholds.gustCautionKt, unit)}`,
        guidance: isOwnLimit(thresholds, 'gustCautionKt')
          ? `Gusts are at or above the gust ceiling you set in Settings, which only you can check. ${speedsInUnit(thresholds.windGuidance, unit)}`
          : isEdited(thresholds, 'gustCautionKt') && thresholds.published?.gustCautionKt != null
            ? `Gusts are at or above the gust ceiling edited in Settings; the LSPC waiver's ceiling for this experience tier is ${fmtLimitSpeed(thresholds.published.gustCautionKt, unit)} (gusts measured over the last 30 min).`
            : `Gusts are at or above the LSPC waiver gust ceiling for this experience tier (gusts measured over the last 30 min). ${metarGustNote(unit)}`,
        // On an own ceiling the link backs the guidance's account of the
        // BSR (no ground-wind limit for licensed jumpers), not the figure.
        // The waiver's own ceiling also cites what a report's gust is.
        citations:
          isOwnLimit(thresholds, 'gustCautionKt') || isEdited(thresholds, 'gustCautionKt')
            ? [thresholds.windCitation]
            : [thresholds.windCitation, CITATIONS.faaMetarObs, CITATIONS.fmh1Obs],
      });
    }

    // --- Visibility (14 CFR 105.17) ---
    // The trigger is the section's rows (`VISIBILITY_ROW`,
    // src/config/thresholds.ts): 3 SM below 10,000 ft MSL and 5 SM at or
    // above it. The rows are MSL, so a full-altitude exit from this DZ is in
    // the 5 SM row and a hop-and-pop, well under 10,000 ft MSL here, in the
    // 3 SM row; since 2026-10-31 the flag holds the reading to both (the
    // maintainer's answer to A8): it fires below 5 SM, and its value says
    // which rows the reading is under, a comparison of figures and nothing
    // more. The reading is the METAR's surface visibility and the reg's
    // measure is flight visibility at altitude; the guidance says so, names
    // both rows, then the figure the flag fires at: the rows, or a figure
    // edited in Settings.
    if (current.visibilitySm != null && current.visibilitySm < thresholds.visibilityCautionSm) {
      const under = visibilityRowsUnder(thresholds, current.visibilitySm);
      out.push({
        id: 'visibility',
        basis: 'report',
        level: 'caution',
        metric: 'Visibility',
        // "at the surface" since 2026-12-06 (the maintainer's choice): the
        // reading is the station's surface visibility and the rule is
        // flight visibility at altitude, which was said only under Details.
        value: `${fmtVisibilitySm(current.visibilitySm)} SM at the surface${under ? `, ${under}` : ''}`,
        // Where the value says which minimum the reading is under, it is
        // the flag's one line and the whole guidance opens from the flag:
        // the rule's two figures, where the rows divide at this DZ, that
        // the reading is the surface's and not the flight visibility the
        // rule measures, and how the flag holds it (the maintainer,
        // 2026-12-04, of the card with the rule's sentence under a value
        // reading "under both rows": make the value clearer, and "can
        // probably fold the details"). On one row or an edited figure the
        // value is the reading alone, and the rule's sentence stays in view.
        guidance: visibilityGuidance(thresholds),
        ...(under ? { lead: '' } : {}),
        citations: [CITATIONS.far10517],
      });
    }

    // --- Flight category (FAA VFR/MVFR/IFR/LIFR from ceiling + visibility) ---
    const category = observedFlightCategory(current);
    if (category && category !== 'VFR') {
      const comparison = flightCategoryComparison(current);
      out.push({
        id: 'flight-category',
        basis: 'report',
        level: FLIGHT_CATEGORY_LEVEL[category],
        metric: 'Flight category',
        value: `${category} (${CATEGORY_LABEL[category]})`,
        // The AIM defines these categories and nothing else; it is not
        // regulatory and does not carry the pilot's VFR weather minimums. So
        // the one rule the guidance names by number, 91.155, is the second
        // link (read and logged like any other citation): a section named
        // under the AIM's link alone offered a source that could not support
        // it. The guidance names the parachute rule (105.17) by what it is,
        // not by number: under MVFR the flag carries only these two links,
        // and 105.17's is on the visibility flag and the Ceiling & sky card.
        // The operating decision is sent to the PIC, who holds it; the level
        // is the app's (see #citations A9).
        // Under IFR and LIFR the comparison is added, in the report's
        // figures, each section it names linked (the maintainer,
        // 2026-11-03; `flightCategoryComparisonParts` says what it
        // compares). Its two sentences come straight after the label's, and
        // the three are the flag's lead, in view (her "y", 2026-12-04, to
        // keeping the comparisons out of the fold); the pointer to 91.155
        // and what follows from the comparisons open from the flag.
        ...flightCategoryGuidance(comparison),
        citations: [CITATIONS.aimFlightCategory, CITATIONS.far91155, ...(comparison?.cites ?? [])],
      });
    }

    // --- Overcast layer reported ---
    // A plain observed fact, so it may flag; the sentence claims only what
    // 105.17 says. "Solid overcast" is usairnet's phrase (the FAA's is plain
    // "Overcast"), and 105.17 bars operations into or through cloud, not under
    // it. Whether any cloud is in the way depends on the exit altitude, which
    // the app does not know, so the flag states what was reported (the
    // overcast's base, and the lowest cloud when that is lower: 105.17 is
    // about any cloud, not the overcast alone) and 105.17's rows, with the
    // field elevation because the rows are MSL and the bases AGL. No
    // instruction to compare one number: it would point at the wrong layer.
    const ft = (n: number): string => `${n.toLocaleString('en-US')} ft`;
    const ovcBases = current.skyLayers.filter((l) => l.cover === 'OVC').map((l) => l.baseFtAgl);
    if (ovcBases.length > 0) {
      const known = ovcBases.filter((b): b is number => b != null);
      const base = known.length > 0 ? Math.min(...known) : null;
      const lowest = current.skyLayers
        .filter((l) => ['FEW', 'SCT', 'BKN', 'OVC', 'VV'].includes(l.cover) && l.baseFtAgl != null)
        .reduce<{ cover: string; baseFtAgl: number } | null>(
          (lo, l) => (lo == null || l.baseFtAgl! < lo.baseFtAgl ? { cover: l.cover, baseFtAgl: l.baseFtAgl! } : lo),
          null,
        );
      const lower = lowest != null && (base == null || lowest.baseFtAgl < base) ? lowest : null;
      // Cloud layers whose height was not measured, below the measured
      // overcast: in the text's order where the layers came from it (an
      // `OVC///` under `OVC040` among them), anywhere where they came from a
      // decode, whose order for such a layer is not established. Until
      // 2026-12-08 the lowest-layer sentence skipped them, and the closed
      // flag bar, which shows the value alone, read "Overcast at 4,000 ft
      // AGL" under a broken layer of unknown height.
      const firstMeasuredOvc = current.skyLayers.findIndex((l) => l.cover === 'OVC' && l.baseFtAgl != null);
      const below = current.skyFromText === true && firstMeasuredOvc >= 0 ? current.skyLayers.slice(0, firstMeasuredOvc) : current.skyLayers;
      const heightless = below.filter(
        (l) => ['FEW', 'SCT', 'BKN', 'VV', ...(base != null ? ['OVC'] : [])].includes(l.cover) && l.baseFtAgl == null,
      );
      const COVER_WORD: Record<string, string> = { FEW: 'few', SCT: 'scattered', BKN: 'broken', OVC: 'overcast', VV: 'obscured (VV)' };
      const fromText = current.skyFromText === true;
      const heightlessCeiling = heightless.find((l) => CEILING_COVERS.includes(l.cover));
      const words = [...new Set(heightless.map((l) => COVER_WORD[l.cover]))];
      // The rule first, in a sentence, then anything the flag's figure does
      // not show: a layer lower than the overcast. Those are the lead, one
      // sentence for any number of heightless layers, so it stays under the
      // 40 words a lead may run to. The clearances and the report's own
      // words open from the flag (the maintainer, 2026-12-04, of this card
      // at 45 words with nothing folded: "too big/wordy").
      const overcastRule = '14 CFR 105.17 bars parachute operations into or through a cloud.';
      const overcastLead =
        overcastRule +
        (lower != null
          ? ` The lowest ${heightless.length > 0 ? 'measured ' : ''}cloud reported is ${lower.cover} at ${ft(lower.baseFtAgl)}, under the overcast.`
          : '') +
        (words.length === 0
          ? ''
          : ` ${words.length === 1 ? 'A layer' : 'Layers'} of unknown height ${words.length === 1 ? 'is' : 'are'} ${fromText ? 'reported below it' : 'also reported'}: ${words.join(', ')}.`);
      const overcastGuidance =
        `${overcastLead} It requires staying at least 500 ft below cloud under 10,000 ft MSL, 1,000 ft at or above (the field is at ${ft(SITE.dz.elevationFt)} MSL). ` +
        (base != null
          ? `The overcast (OVC) layer was reported at ${ft(base)} above ${SITE.metarStation.id}.`
          : `The overcast (OVC) layer was reported at ${SITE.metarStation.id}, its base not measured.`);
      out.push({
        id: 'overcast',
        basis: 'report',
        level: OVERCAST_LEVEL,
        metric: 'Sky cover',
        value:
          (base != null ? `Overcast at ${ft(base)} AGL` : 'Overcast, base not reported') +
          (heightlessCeiling != null
            ? `, ${COVER_WORD[heightlessCeiling.cover]} layer ${fromText ? 'below it of unknown height' : 'of unknown height also reported'}`
            : ''),
        guidance: overcastGuidance,
        lead: overcastLead,
        citations: [CITATIONS.far10517],
      });
    }

    // --- Thunderstorm in present weather ---
    const thunder = thunderstormWhere(current.wxString);
    if (current.wxString && thunder != null) {
      out.push({
        id: 'thunderstorm',
        basis: 'report',
        level: 'caution',
        metric: 'Thunderstorm',
        value: current.wxString.trim(),
        // Cites SIM 4-5 (Weather), whose "Hazardous Weather" part covers
        // thunderstorms generating spontaneously and the turbulence that comes
        // with convection. The flag invents no number; it fires on TS in the
        // METAR: so the citation carries the practice, not a trigger.
        guidance: THUNDERSTORM_GUIDANCE[thunder],
        citations: thunder === 'station' ? [CITATIONS.uspaWeather] : [CITATIONS.uspaWeather, CITATIONS.fmh1Obs, CITATIONS.faaMetarObs],
      });
    }
  }

  // --- Forecast wind against the same limits (the NWS hourly forecast) ---
  // The flags above fire on the latest report, so on a calm morning before a
  // windy afternoon the list was empty while the hourly chart drew the
  // forecast well over the same limit lines (2026-10-10, the maintainer's
  // screenshot: KPMV at 10 kt, gusts forecast to 28 kt against a 17.4 kt
  // waiver ceiling). These fire on the same published limits, or the
  // reader's own, and on nothing else; they say they are a forecast, name
  // the hours, and rank below every observed flag.
  out.push(...forecastWindAdvisories(snapshot.hourly, thresholds, now, unit));

  // No density-altitude flag: the FAA-cited claim it carried (a loaded jump
  // plane climbs worse in high DA) is real at any DA, but the ft-above-field
  // bands that decided when to raise it were the app's own. The claim now
  // stands on the density-altitude card, which prints the figure for the reader
  // to judge: see DensityAltitudePanel.

  // --- Daylight (14 CFR 105.19) ---
  // Fires on an astronomical fact, not on a chosen number: the reg's trigger IS
  // sunset. The "last load" watch that used to precede it (45 min student /
  // 30 licensed) was the app's own: nobody publishes a minutes-before-sunset
  // figure, and the Sun card already shows the time remaining.
  //
  // Both ends of the night: `sun` is the local solar day's, which rolls over
  // at solar midnight (about 1:25 AM CDT here), so from then until dawn it
  // holds that morning's sunrise and the coming evening's sunset. Checking
  // only "after sunset" left the hours before sunrise unflagged, though the
  // reg runs from sunset to sunrise.
  if (sun) {
    const beforeSunrise = now < sun.sunrise;
    if (beforeSunrise || now >= sun.sunset) {
      out.push({
        id: 'daylight',
        basis: 'clock',
        level: 'caution',
        metric: 'Daylight',
        value: beforeSunrise ? 'Before sunrise' : 'After sunset',
        // Two claims from two authorities. The flag carries the FAA one, which
        // is the harder requirement and sets the trigger; the USPA one is
        // stated as the SIM states it, "should", not "requires": and names
        // its own section rather than riding on the reg's citation, which
        // says nothing about licences. The FAA sentence follows 105.19 (a)
        // and (b) as read on 2026-09-23: the light is the descending
        // jumper's, shown from open canopy to the surface, not a light on
        // the aircraft, which an earlier wording left open.
        guidance:
          'Between sunset and sunrise, 14 CFR 105.19 requires the jumper to display a light visible for at least 3 statute miles, from open canopy until landing. USPA counts any jump between official sunset and sunrise as a night jump, and says participants should meet USPA B-licence requirements, see SIM 5-3. Not a daytime operation.',
        citations: [CITATIONS.far10519, CITATIONS.uspaNightJumps],
      });
    }
  }

  return out.sort((a, b) => severityRank(b.level) - severityRank(a.level));
}

/** The thunderstorm flag's two sentences, one copy for the flag and for
 *  #citations A6, which puts the words the flag shows to an instructor (the
 *  review of 2026-12-09 found A6 quoting a sentence the flag had stopped
 *  showing). */
export const THUNDERSTORM_GUIDANCE = {
  station: 'Thunderstorm reported at the station: convective hazard for aircraft and canopies.',
  vicinity:
    'Thunderstorm reported in the vicinity (VC): 5 to 10 statute miles from the station, not at it. Convective hazard for aircraft and canopies.',
} as const;

/** Surface-wind headline, in the selected unit: "13 mph, gusting 20 mph". */
function formatWind(speedKt: number | null, gustKt: number | null, unit: SpeedUnit): string {
  const gust = gustKt != null ? `gusting ${fmtSpeed(gustKt, unit)}` : null;
  if (speedKt == null) return gust ?? 'unreported';
  return gust != null ? `${fmtSpeed(speedKt, unit)}, ${gust}` : fmtSpeed(speedKt, unit);
}

function severityRank(level: AdvisoryLevel): number {
  return level === 'caution' ? 3 : level === 'watch' ? 2 : level === 'forecast' ? 1 : 0;
}

/** How many hours ahead the forecast wind flags read: today's flying, as a
 *  jumper planning loads reads the hourly chart, not tomorrow's. */
export const FORECAST_FLAG_HOURS = 12;

const MS_H = 3_600_000;
/** "10am", at the drop zone: the hourly chart's own label (`shortHour`). */
const hourLabel = (ms: number): string => shortHour(ms, SITE.timeZone);

/** The hours as runs of consecutive hours, "10am–7pm, 9pm–10pm". Each
 *  forecast point stands for the hour that starts at its time, so a run ends
 *  an hour after its last point. */
export function hourRuns(times: readonly number[]): string {
  const runs: [number, number][] = [];
  for (const t of [...times].sort((a, b) => a - b)) {
    const last = runs[runs.length - 1];
    if (last && t - last[1] <= MS_H) last[1] = t;
    else runs.push([t, t]);
  }
  return runs.map(([a, b]) => `${hourLabel(a)}–${hourLabel(b + MS_H)}`).join(', ');
}

/** The forecast hours in the coming FORECAST_FLAG_HOURS, the one in progress
 *  included, with wind and gust in whole knots. The gridpoint serves km/h,
 *  so a gust converts to 17.44 kt; a METAR reports whole knots, and held
 *  unrounded such a gust raised a flag against the 17.4 kt ceiling and then
 *  printed its peak as "17 kt", under the figure the flag said it reached. */
function comingHours(hourly: readonly HourlyPoint[], now: number): { time: number; wind: number | null; gust: number | null }[] {
  return hourly
    .filter((h) => h.time + MS_H > now && h.time < now + FORECAST_FLAG_HOURS * MS_H)
    .map((h) => ({
      time: h.time,
      wind: h.windSpeedKt == null ? null : Math.round(h.windSpeedKt),
      gust: h.windGustKt == null ? null : Math.round(h.windGustKt),
    }));
}

/** The forecast's surface wind against the profile's caution and the
 *  waiver's gust ceiling, the same limits and the same tests as the flags on
 *  the latest report. Pure. */
export function forecastWindAdvisories(
  hourly: readonly HourlyPoint[],
  t: Thresholds,
  now: number,
  unit: SpeedUnit,
): Advisory[] {
  const out: Advisory[] = [];
  const hours = comingHours(hourly, now);
  // Which flag on the report this one stands ahead of, by its metric.
  const asForecast = (metric: string): string =>
    `A forecast, not a reading: the ${metric} flag fires if ${SITE.metarStation.id} reports it.`;

  if (hasWindLimit(t)) {
    const read = (h: { wind: number | null; gust: number | null }): number => windCautionReadingKt(t, h.wind, h.gust) ?? -Infinity;
    const over = hours.filter((h) => read(h) >= t.windCautionKt);
    if (over.length > 0) {
      const peak = Math.max(...over.map(read));
      const which = isOwnLimit(t, 'windCautionKt')
        ? 'your own limit, set in Settings'
        : isEdited(t, 'windCautionKt')
          ? 'the caution as edited in Settings'
          : 'the surface-wind caution';
      out.push({
        id: 'forecast-wind',
        basis: 'forecast',
        level: 'forecast',
        metric: 'Forecast wind',
        value: `${hourRuns(over.map((h) => h.time))}, to ${fmtSpeed(peak, unit)}`,
        // The limit's own sentence from the profile (the figures and their
        // source), then a pointer to the Wind card, which carries the
        // rest: the waiver mechanics, which of the BSR's two figures the band
        // uses and the round-reserve fact. Until 2026-11-22 the flag repeated
        // all of it directly under the observed flag that already said it
        // (docs/card-wording-review-2026-11-21.md, F2). The pointer names
        // the band's figure, so the flag still stands alone on a calm morning
        // when no observed flag is listed. The secondary citation (the
        // waiver rule) went with the waiver sentence.
        guidance:
          `The NWS hourly forecast${t.windCautionSteadyOnly ? '’s steady wind for the drop zone' : ' for the drop zone, gusts included,'} is at or above ${fmtLimitSpeed(t.windCautionKt, unit)}, ` +
          `${which}, in these hours of the next ${FORECAST_FLAG_HOURS}. ${asForecast('Surface wind')} ${firstSentence(speedsInUnit(t.windGuidance, unit))} ` +
          `The same ${fmtLimitSpeed(t.windCautionKt, unit)} band as the Wind card` +
          (lowerLimitUnchecked(t) && t.windBandCaveat ? ', which says what it leaves unchecked.' : '.'),
        citations: cited(t.windCitation),
      });
    }
  }

  if (t.gustCautionKt != null) {
    const ceiling = t.gustCautionKt;
    const over = hours.filter((h) => h.gust != null && h.gust >= ceiling);
    if (over.length > 0) {
      const peak = Math.max(...over.map((h) => h.gust as number));
      // As the Gust limit flag on the report words each case: an own ceiling
      // quotes the profile's guidance the BSR link backs; an edited one names
      // the waiver's own figure, so the link does not vouch for the edit;
      // the waiver's states what it is measured on, which a forecast is not.
      const which = isOwnLimit(t, 'gustCautionKt')
        ? 'the gust ceiling you set in Settings, which only you can check'
        : isEdited(t, 'gustCautionKt')
          ? 'the gust ceiling as edited in Settings'
          : 'the LSPC waiver gust ceiling for this experience tier';
      const after = isOwnLimit(t, 'gustCautionKt')
        ? ` ${speedsInUnit(t.windGuidance, unit)}`
        : isEdited(t, 'gustCautionKt') && t.published?.gustCautionKt != null
          ? ` The LSPC waiver's ceiling for this experience tier is ${fmtLimitSpeed(t.published.gustCautionKt, unit)} (gusts measured over the last 30 min).`
          : ' The waiver sets that ceiling on gusts measured over the last 30 min.';
      out.push({
        id: 'forecast-gust',
        basis: 'forecast',
        level: 'forecast',
        metric: 'Forecast gusts',
        value: `${hourRuns(over.map((h) => h.time))}, to ${fmtSpeed(peak, unit)}`,
        guidance:
          `The NWS hourly forecast for the drop zone has gusts at or above ${fmtLimitSpeed(ceiling, unit)}, ${which}, ` +
          `in these hours of the next ${FORECAST_FLAG_HOURS}. ${asForecast('Gust limit')}${after}`.trim(),
        citations: [t.windCitation],
      });
    }
  }
  return out;
}

/**
 * Which figure the surface-wind band and flag use, in the words both the card
 * and the flag print. Built here rather than written into the profile's
 * guidance because it is about this app's band, which Settings can move, and
 * the guidance is about the source, which it cannot. Empty where an unedited
 * profile names only one figure, so there is nothing to tell apart.
 */
export function windBandUse(t: Thresholds, unit: SpeedUnit): string {
  const figure = fmtLimitSpeed(t.windCautionKt, unit);
  if (isOwnLimit(t, 'windCautionKt')) {
    return `The band and flag use ${figure}, your own limit from Settings; no published source sets one for this profile`;
  }
  if (isEdited(t, 'windCautionKt')) {
    return `The band and flag use ${figure}, as edited in Settings, not a published figure`;
  }
  return t.windBandCaveat ? `The band and flag use ${figure}, ${t.windBandCaveat.bandIs[unit]}` : '';
}

/** Whether the profile's lower published limit (`windBandCaveat`) goes
 *  unchecked below the band. Readings are whole knots (a METAR's, or NWS's
 *  rounded), so once the caution is at or below the first whole knot over
 *  the lower limit, every reading over that limit flags and it is checked. */
export function lowerLimitUnchecked(t: Thresholds): boolean {
  return t.windBandCaveat != null && t.windCautionKt > Math.ceil(t.windBandCaveat.limitKt);
}

/** The lower published figure itself, in a sentence: the Wind card
 *  and the About page each say it, and each then says what does not check
 *  it (the hourly chart's legend did too, until 2026-12-12). Empty where the profile has none. */
export function lowerLimitPublished(t: Thresholds, unit: SpeedUnit): string {
  const c = t.windBandCaveat;
  return c ? `A lower limit, ${fmtLimitSpeed(c.limitKt, unit)}, is published for ${c.appliesTo}.` : '';
}

/** A sentence about the lower limit, followed by the drop zone's fact that
 *  it binds nobody here (`windBandCaveat.notHere`) where the profile has
 *  one. The card, the flag, and the About page each end their sentence
 *  with it, so the three cannot say the fact differently. */
export function withNotHere(sentence: string, t: Thresholds): string {
  const fact = t.windBandCaveat?.notHere;
  return fact ? `${sentence} ${fact}` : sentence;
}

/** A guidance text's first sentence: up to the first full stop followed by
 *  a space (the profiles' guidance has no abbreviation before one). */
export function firstSentence(text: string): string {
  const m = /^.*?\.(?=\s|$)/.exec(text);
  return m ? m[0] : text;
}

/** A guidance text's first `n` sentences, as it writes them (the single
 *  spaces between them kept), or all of it where it has fewer. */
export function firstSentences(text: string, n: number): string {
  let end = 0;
  for (let i = 0; i < n && end < text.length; i++) {
    const next = firstSentence(text.slice(end).trimStart());
    end = text.indexOf(next, end) + next.length;
  }
  return text.slice(0, end);
}

/**
 * A flag's guidance in two parts: what the list keeps in view under the
 * flag's figure, and the rest, which opens from the flag with its source
 * links (the maintainer, 2026-12-04, three times in a day: of four flags
 * at 45 to 135 words, "super wordy, let's keep the top line info with
 * expandable sections or links for details"; of the first cut, still 52
 * and 60 words on two of them, "too big/wordy ... a warning that gets
 * ignored because it's a wall of text is nearly pointless"; and "consider
 * moving source links into the hidden sections?").
 *
 * In view is the rule the flag rests on, in a sentence: whose limit and
 * what it is (the wind and visibility flags), that the flag is a forecast,
 * that a flight category is "a label for the weather, not a jump rule",
 * that 105.17 bars jumping through cloud. A flag keeps more than its first
 * sentence only for a figure the reader would otherwise not see, and says
 * where its lead ends (`lead`): the flight-category flag's two comparisons
 * under IFR and LIFR, the overcast flag's layer under the overcast. The
 * flag itself, its figure, and the report it was read from stay in view
 * whatever is folded: the warning is not behind a tap, the fuller account
 * of its rule and the links are. No lead runs past 40 words (a test).
 *
 * `lead` is used only where the guidance starts with it, so a lead that
 * drifts from its text cannot print a sentence twice or drop one. An empty
 * lead is a flag whose figure line carries the comparison itself (the
 * visibility flag: "2 1/2 SM, under the 3 SM minimum for any exit
 * altitude"): nothing more is in view, and all of its guidance opens.
 */
export function guidanceParts(a: Pick<Advisory, 'guidance' | 'lead'>): { lead: string; rest: string } {
  const lead = a.lead != null && a.guidance.startsWith(a.lead) ? a.lead : firstSentence(a.guidance);
  return { lead, rest: a.guidance.slice(lead.length).trim() };
}

/** The flag's sentence: which figure it uses and, below it, what it leaves
 *  unchecked. */
export function windBandSentence(t: Thresholds, unit: SpeedUnit): string {
  const use = windBandUse(t, unit);
  if (!use) return '';
  if (!lowerLimitUnchecked(t) || !t.windBandCaveat) return `${use}.`;
  return withNotHere(`${use}; nothing on this page flags the lower limit for ${t.windBandCaveat.appliesTo}.`, t);
}
