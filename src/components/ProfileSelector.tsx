import { LICENSES, tierShortLabel, WAIVER_TIERS, type License, type WindProfileId } from '../config/thresholds';

/**
 * The wind-limit profile, chosen the way the limits are organised: first
 * Student or Licensed, then for a student one row of five choices, the USPA
 * BSR limits first and the club waiver's four jump-count tiers to its right
 * (the maintainer, 2026-12-18: "make the BSR student button just one box to
 * the left of the lspc waiver # of jumps selector rather than a stacked
 * BSR/waiver then the waiver groups below"). Until then a second switch,
 * "USPA BSR | LSPC waiver", opened the tiers on a row of their own.
 *
 * The five are one group and one choice, so one is pressed at a time and
 * all five press alike. The tiers are the club's and the first button is
 * USPA's, and the row has to say so without the switch that used to: the
 * words "LSPC waiver, by jumps" stand before the tiers, and each tier's
 * button carries them in its accessible name ("LSPC waiver, 0–5 jumps"),
 * since a screen reader moving by button never meets the words between.
 *
 * The waiver sits under Student because it is a student policy: the posted
 * sign's table is headed "Students" and waives "the wind limits stated in
 * the BSRs", which BSR 2-1 H sets for solo students only. Offered as a third
 * option beside Student and Licensed it read as a jumper class of its own.
 *
 * `lastStudent` is the student choice last made (the BSR or a tier), kept
 * and stored by App beside the profile. Going to Licensed and back returns
 * to it, across a tab switch or a reload: otherwise a jumper on a waiver
 * tier would be put on different limits without being told. The waiver tier
 * last used was remembered too while a "LSPC waiver" button had to open on
 * one; with every tier in view nothing reads it, and it is gone.
 *
 * Under Licensed, the USPA license. It sets no wind limit (BSR 2-1 H sets
 * none for any license); it is here because the profile is where a jumper
 * says who they are, and the drift card's Deploy box opens on the 2-1 I
 * minimum for it (`openingMinimum`).
 */
export function ProfileSelector({
  profile,
  lastStudent,
  onChange,
  license,
  onLicenseChange,
}: {
  profile: WindProfileId;
  lastStudent: WindProfileId;
  onChange: (p: WindProfileId) => void;
  license: License;
  onLicenseChange: (l: License) => void;
}): JSX.Element {
  const licensed = profile === 'licensed';
  const choice = (label: string, on: boolean, choose: () => void) => (
    <button key={label} type="button" className={on ? 'active' : ''} aria-pressed={on} onClick={choose}>
      {label}
    </button>
  );
  const button = (label: string, on: boolean, to: WindProfileId) => choice(label, on, () => onChange(to));

  return (
    <>
      <div className="class-toggle" role="group" aria-label="Jumper class">
        {button('Student', !licensed, licensed ? lastStudent : profile)}
        {button('Licensed', licensed, 'licensed')}
      </div>
      {/* Named on screen as well as to a screen reader: four bare letters
          under Licensed would not say what they choose. */}
      {licensed && (
        <div className="license-row">
          <span className="license-label" id="license-label">USPA license</span>
          <div className="class-toggle class-toggle-sub" role="group" aria-labelledby="license-label">
            {LICENSES.map((l) => choice(l, l === license, () => onLicenseChange(l)))}
          </div>
        </div>
      )}
      {/* The photo of the sign these tiers were read off is on the Surface
          wind card, beside the source of the tier's limit, and on
          `#citations` (WaiverSignLink; the maintainer, 2026-11-30). */}
      {!licensed && (
        <div className="limits-toggle" role="group" aria-label="Student wind limits">
          <span className="class-toggle class-toggle-sub limits-bsr">{button('USPA BSR', profile === 'student', 'student')}</span>
          <span className="limits-waiver">
            {/* Hidden from a screen reader only because each tier's button
                says it: read here as well it would be said five times. */}
            <span className="limits-waiver-label" aria-hidden="true">
              LSPC waiver, by jumps
            </span>
            <span className="class-toggle class-toggle-sub tier-toggle">
              {WAIVER_TIERS.map((tier) => (
                <button
                  key={tier.id}
                  type="button"
                  className={tier.id === profile ? 'active' : ''}
                  aria-pressed={tier.id === profile}
                  aria-label={`LSPC waiver, ${tier.label}`}
                  onClick={() => onChange(tier.id)}
                >
                  {tierShortLabel(tier.label)}
                </button>
              ))}
            </span>
          </span>
        </div>
      )}
    </>
  );
}
