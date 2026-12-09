import { fmtLimitSpeed, type SpeedUnit } from '../domain/units';
import { hasWindLimit, isEdited, isOwnLimit, type Thresholds } from '../config/thresholds';

/** A wind limit of the profile, as a card names and marks it. */
export interface WindLimitMark {
  /** Which limit: the wind limit (held to the higher of wind and gust, as
   *  its flag is, or the steady wind alone on a waiver tier) or the gust
   *  ceiling (held to the gust). */
  kind: 'wind' | 'gust';
  /** "Caution ≥ 15.6 kt", "Your gust ceiling 20 kt (edited)". */
  label: string;
  /** The mark's colour class, shared by every card that draws the limit. */
  markClass: 'band-caution' | 'band-gust';
  limitKt: number;
}

/**
 * The profile's wind limits, in the order the cards draw them: the wind
 * limit where a published source sets one or the reader set their own
 * (`hasWindLimit`), then the gust ceiling where there is one.
 *
 * One list for the Wind card's bar and the Winds aloft card's
 * ticks (the maintainer, 2026-12-04), so the two name a limit in the same
 * words: the reader's own is always called theirs, and an edited figure
 * says so. A profile with no limit (Licensed, none set) gives none.
 */
export function windLimitMarks(t: Thresholds, unit: SpeedUnit): WindLimitMark[] {
  const marks: WindLimitMark[] = [];
  if (hasWindLimit(t)) {
    marks.push({
      kind: 'wind',
      label: `${isOwnLimit(t, 'windCautionKt') ? 'Your limit' : 'Caution'} ≥ ${fmtLimitSpeed(t.windCautionKt, unit)}${isEdited(t, 'windCautionKt') ? ' (edited)' : ''}`,
      markClass: 'band-caution',
      limitKt: t.windCautionKt,
    });
  }
  if (t.gustCautionKt != null) {
    marks.push({
      kind: 'gust',
      label: `${isOwnLimit(t, 'gustCautionKt') ? 'Your gust ceiling' : 'Gust ceiling'} ${fmtLimitSpeed(t.gustCautionKt, unit)}${isEdited(t, 'gustCautionKt') ? ' (edited)' : ''}`,
      markClass: 'band-gust',
      limitKt: t.gustCautionKt,
    });
  }
  return marks;
}
