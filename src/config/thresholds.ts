import type { Citation, JumperClass } from '../domain/types';
import { mphToKt, type SpeedUnit } from '../domain/units';
import { repoDoc, SITE } from './site';
import { SIM_EDITION, SIM_LAST_READ } from './readingLog';

/**
 * Advisory thresholds and their citations.
 *
 * DESIGN RULE: this dashboard does NOT make go/no-go decisions. Every value
 * here exists only to FLAG a condition worth noting and to point the jumper at
 * the authoritative source so THEY (or the S&TA / instructor / PIC) decide.
 */

/** Note for a citation whose section text was read in the online SIM. It
 *  says what was done rather than "verified": the online SIM is not a printed
 *  edition, USPA revises it, and a reader deciding whether to trust a wind
 *  limit deserves the date and the source of the reading rather than a bare
 *  tick. Still not a substitute for an instructor: reading a rule is not the
 *  same as knowing how the DZ applies it. The date and edition come from the
 *  reading log (readingLog.ts), which holds every cited part to the text it
 *  was read in (scripts/simText.live.ts); every cited part was read again on
 *  that date. */
const SIM_READ_NOTE = `Section text read in the online SIM at uspa.org (the ${SIM_EDITION}) on ${SIM_LAST_READ} and matches this claim. USPA revises the SIM, so re-check against the current one and confirm with the S&TA before relying on it.`;

/** The same shape for the three CFR sections: 105.17 and 105.19 first read
 *  on 2026-09-23, 91.155 on 2026-11-03, and all three on 2026-11-03 (when
 *  91.155 was added). They were read through the
 *  eCFR API (api/versioner/v1/full/2026-10-30/title-14.xml: Title 14 as
 *  current on 2026-10-30), which serves the text the linked page renders;
 *  the page itself answers a script with a redirect to a bot check, so the API
 *  is what was actually read and the note says so. The URL stays on the page a
 *  person would open. */
const CFR_READ_NOTE =
  'Section text read through the eCFR (Title 14 current as of 2026-10-30) on 2026-11-03 and matches this claim. The CFR is amended: re-check the linked section, and confirm with the S&TA and the pilot in command before relying on it.';

/** AIM 7-1-7 as faa.gov served it on 2026-09-23: the HTML edition, Change 3,
 *  effective 2026-07-09. The FAA issues AIM changes on a schedule, so the
 *  change number is part of what was read, not decoration. */
const AIM_READ_NOTE =
  'Read in the AIM on faa.gov on 2026-09-23 (Change 3, effective 2026-07-09) and matches this claim. The FAA revises the AIM: re-check the linked section before relying on it.';

/** FAA-P-8740-2 as read on 2026-09-23 from the linked PDF: the 2008 AFS-8
 *  edition (cover "FAA–P–8740–2 • AFS–8 (2008) HQ-08561 Density Altitude",
 *  8 pages). The link is a copy in a FAASTeam event folder rather than a
 *  catalogue page: the shape most likely to rot, and no other FAA home for
 *  the pamphlet was found, so the note names the document so a reader can
 *  find it again if the link dies. */
const FAA_PAMPHLET_READ_NOTE =
  'Read on 2026-09-23 from the linked PDF (FAA-P-8740-2, AFS-8, 2008) and matches this claim. The link is a copy in a FAASTeam event folder, not a catalogue entry; if it stops resolving, the pamphlet is what to look for.';

/** The SIM's landing page: its contents, the edition's name, and where a
 *  citation whose section is unknown stays. */
export const SIM_INDEX_URL = 'https://www.uspa.org/sim';

/** SIM section URLs all take this shape, `simUrl('2-1', '1H')` → …/sim/2-1#1H.
 *  Written once so a citation cannot drift into a URL shape (PDF mirrors, a
 *  guessed anchor) that may not resolve. The anchor is the page's own: uspa.org
 *  marks each part with `<a class="anchoroffset" name="1H">` and offers the
 *  same fragment from its copy-link icon, so `#1H` lands the reader on "H.
 *  Winds" rather than at the top of a long section. Every anchor here was
 *  read from the served page on 2026-09-23; add one only after reading it
 *  there, and never from the part letter alone (the scheme is section digit
 *  plus part letter, and one page skips letters). */
export const simUrl = (section: string, anchor?: string): string =>
  `${SIM_INDEX_URL}/${section}${anchor ? `#${anchor}` : ''}`;

const SIM_PREFIX = simUrl('');

/** A link to a SIM section page (simUrl with a section), as opposed to the
 *  SIM's index, where a citation whose section is unknown stays. The
 *  reading log pins every citation this matches to a part. */
export const isSimSectionUrl = (url: string): boolean =>
  url.startsWith(SIM_PREFIX) && /^\d+-\d+(#|$)/.test(url.slice(SIM_PREFIX.length));

/**
 * Citations: the product, not decoration.
 *
 * This dashboard gives no go/no-go verdict; its whole job is to flag a
 * condition and hand the jumper the rule so they (or the S&TA / instructor /
 * PIC) can check it. So a citation has to land on the SECTION that governs the
 * claim: a reader sent to a document index to hunt for a wind limit will not
 * hunt, and an uncheckable flag is just an opinion.
 *
 * Two rules keep that honest, both enforced by tests/thresholds.test.ts:
 *
 *  1. `source` and `url` must agree. A source naming "Section 2-1" links to
 *     /sim/2-1 (with the part's own anchor, see simUrl); a source naming no
 *     section links to the SIM index. Naming a section while linking to the
 *     index claims a precision the link does not deliver.
 *  2. Where the governing section is NOT known, the citation stays on the SIM
 *     index (https://www.uspa.org/sim) and says so in its note. A confidently
 *     wrong section number is worse than an honest general link; it sends a
 *     jumper to the wrong rule while looking authoritative. Pin such a citation
 *     to a section only after someone has read it in a current SIM.
 *
 *     No citation needs the index today: the two that did: general weather and
 *     exit separation: were pinned to 4-5 and 4-7 once those sections were
 *     read. The rule stands for the next claim that arrives without a section,
 *     and tests/thresholds.test.ts still enforces it.
 *  3. Where NO published rule sets the number at all, the app does not raise a
 *     flag on it. There is deliberately no house-heuristic citation to fall back
 *     on: a threshold nobody published cannot be checked, and a dashboard whose
 *     premise is that every flag is traceable has no honest way to show one.
 *     Such numbers are listed on the in-app #citations page for review instead.
 */
/** 14 CFR 91.155's table for aircraft other than helicopters, and its (c),
 *  in one string, so the Ceiling & sky card's note, the citation's ref, and
 *  #citations A9 print the same rows (read through the eCFR 2026-11-03).
 *  Every row is here, day and night and both altitude bands, because the
 *  app reads neither the airspace class over the DZ nor which band the
 *  climb is in, and the night rows differ from the day's: a reader after
 *  sunset (which the app does detect) must find their row, not be shown
 *  the day's as if it were the only one. */
export const FAR_91155_ROWS =
  'Class E below 10,000 ft MSL: 3 SM and 500 ft below / 1,000 ft above / 2,000 ft horizontal; Class E at or above 10,000 ft MSL: 5 SM and 1,000 ft below / 1,000 ft above / 1 SM horizontal. Class G at or below 1,200 ft AGL: by day 1 SM, clear of clouds; by night 3 SM and 500 / 1,000 / 2,000 ft. Class G above 1,200 ft AGL and below 10,000 ft MSL: by day 1 SM, by night 3 SM, with 500 / 1,000 / 2,000 ft; Class G at or above 10,000 ft MSL: 5 SM and 1,000 / 1,000 ft / 1 SM. And (c): no VFR beneath a ceiling under 1,000 ft within the lateral boundaries of controlled airspace designated to the surface for an airport.';

/** The flight-category flag's guidance, also #citations A9's claim: one
 *  string so the page reviews the words the flag shows. It names 91.155 by
 *  number, which is the flag's second link, and the parachute rule by what
 *  it is: under MVFR these two are the flag's only links, and 105.17's is
 *  on the visibility flag and the Ceiling & sky card. Under IFR and LIFR
 *  the comparison (`flightCategoryComparisonParts`) is added, naming
 *  105.17 and BSR 2-1 I by number with their links (the flag's
 *  `citations`): its two sentences straight after this text's first, in
 *  view, and what follows from them after its second, under the flag's
 *  Details (advisories.ts, `flightCategoryGuidance`). */
export const FLIGHT_CATEGORY_GUIDANCE =
  'A label for the weather, not a jump rule. The category is the FAA’s (AIM 7-1-7), from ceiling and visibility. Below VFR, check the pilot’s basic VFR weather minimums, 14 CFR 91.155 (by airspace class and altitude), and the flight-visibility and cloud-clearance rule for parachute operations on the Ceiling & sky card; the call is the pilot in command’s.';

/** SIM 4-7 C's ground separation between groups leaving on one pass, read
 *  at uspa.org on 2026-11-24 ("Provide at least 1,000 feet of ground
 *  separation between individuals jumping solo. Provide at least 1,500 feet
 *  of ground separation between small groups, adding more as the size of
 *  the groups increase."); the part's text still matched the fingerprint
 *  taken on its last full reading (readingLog.ts). The SIM gives no figure
 *  for larger groups, so there is no third row: the Drift card works these
 *  two into seconds (src/domain/exitSeparation.ts) and quotes the rest.
 *  #citations A7 carries the same quotes, which the daily SIM check holds
 *  to the part's text. */
export const EXIT_SEPARATION_FT = [
  { ft: 1000, between: 'Solo jumpers' },
  { ft: 1500, between: 'Small groups' },
] as const;

/** USPA's own working of those two distances into seconds: the table in the
 *  Category F ground school under "Exit Separation" ("Many drop zones post
 *  in the aircraft a chart of calculated separation times based on the
 *  aircraft's ground speed"), read at uspa.org on 2026-12-01, every row.
 *  The Drift card cites it beside SIM 4-7 C (the maintainer, 2026-11-30)
 *  and does not print from it: the card's ground speed is rarely on a 5 kt
 *  step. The card rounds up; USPA's figure is the same in 22 of these 28
 *  cells and a second shorter in six (115 kt at 1,000 ft, and five of the
 *  1,500 ft cells), which the card's note says and a test holds. The daily
 *  SIM check reads the page's table against this one
 *  (scripts/simText.live.ts). */
export const USPA_SEPARATION_SECONDS = [
  { groundSpeedKt: 115, solo: 5, groups: 8 },
  { groundSpeedKt: 110, solo: 6, groups: 8 },
  { groundSpeedKt: 105, solo: 6, groups: 8 },
  { groundSpeedKt: 100, solo: 6, groups: 9 },
  { groundSpeedKt: 95, solo: 7, groups: 9 },
  { groundSpeedKt: 90, solo: 7, groups: 10 },
  { groundSpeedKt: 85, solo: 7, groups: 11 },
  { groundSpeedKt: 80, solo: 8, groups: 11 },
  { groundSpeedKt: 75, solo: 8, groups: 12 },
  { groundSpeedKt: 70, solo: 9, groups: 13 },
  { groundSpeedKt: 65, solo: 10, groups: 14 },
  { groundSpeedKt: 60, solo: 10, groups: 15 },
  { groundSpeedKt: 55, solo: 11, groups: 16 },
  { groundSpeedKt: 50, solo: 12, groups: 18 },
] as const;

/** BSR 2-1 I's minimum container opening altitudes, ft AGL, as read at
 *  uspa.org on 2026-10-08 ("Tandem jumps: 5,000 feet AGL; All students and
 *  A-license holders: 3,000 feet AGL; B-license holders: 2,500 feet AGL;
 *  C- and D-license holders: 2,500 feet AGL [S] (waiverable to no lower
 *  than 2,000 feet AGL)"). One table, so the citation's label, the drift
 *  card's note and Deploy default (`openingMinimum`), its lowest Deploy
 *  option, #citations A2, and the IFR/LIFR flag's comparison are all its
 *  figures: the 2,000 ft floor was once written in four places, and a
 *  correction to one would have left the others. The daily SIM check
 *  catches a change to 2-1 I's text; this is the one place to carry it. */
export const OPENING_ALTITUDES_FT_AGL = {
  tandem: 5_000,
  students: 3_000,
  A: 3_000,
  B: 2_500,
  C: 2_500,
  D: 2_500,
} as const;

/** The floor an S&TA may waive the C- and D-licence minimum to. Not a
 *  minimum of its own: 2-2 C describes the waiver as "from 2,500 feet down
 *  to 2,000 feet". */
export const OPENING_WAIVER_FLOOR_FT_AGL = 2_000;

/** The lowest altitude 2-1 I lets anyone open at, derived: the IFR and LIFR
 *  flag's comparison holds a ceiling to it (under a ceiling below this,
 *  every canopy opens above the layer), and the drift card's Deploy box
 *  goes no lower. */
export const LOWEST_OPENING_ALTITUDE_FT_AGL = Math.min(...Object.values(OPENING_ALTITUDES_FT_AGL), OPENING_WAIVER_FLOOR_FT_AGL);

const ftAgl = (n: number): string => n.toLocaleString('en-US');

/** The table in a sentence, in the pieces the drift card sets apart (the
 *  students' figure in bold, "S&TA" linked to the glossary), so the card,
 *  the citation's label, and A2's claim are one wording: `lead`, then
 *  `rest`, then `sta`, then `tail`. */
export const OPENING_ALTITUDES_WORDING = {
  lead: `students & A-license ${ftAgl(OPENING_ALTITUDES_FT_AGL.students)} ft AGL`,
  rest: `, B-license ${ftAgl(OPENING_ALTITUDES_FT_AGL.B)} ft, C/D ${ftAgl(OPENING_ALTITUDES_FT_AGL.C)} ft (waiverable by an `,
  sta: 'S&TA',
  tail: ` to no lower than ${ftAgl(OPENING_WAIVER_FLOOR_FT_AGL)} ft), tandem ${ftAgl(OPENING_ALTITUDES_FT_AGL.tandem)} ft`,
} as const;

/** The sentence whole, for the citation's label and A2's claim. */
export const OPENING_ALTITUDES_TEXT = Object.values(OPENING_ALTITUDES_WORDING).join('');

export const CITATIONS = {
  /** BSR maximum ground winds for solo students. Section 2-1 is the Basic
   *  Safety Requirements themselves; the LSPC waiver (docs/) treats this limit
   *  as a BSR that needs on-site instructor approval to exceed, which is why
   *  the waiver tiers below cite the club policy rather than this. */
  uspaStudentWinds: {
    source: 'USPA SIM, Section 2-1 (BSR)',
    ref: 'BSR 2-1 H, Winds: maximum ground winds for all solo students: 14 mph for ram-air canopies, 10 mph for round reserves',
    url: simUrl('2-1', '1H'),
    note: SIM_READ_NOTE,
  },
  /** Same BSR section, different claim: the ground-wind limit is written for
   *  solo students, so for a licensed jumper the section is cited for the
   *  ABSENCE of a limit. Split from uspaStudentWinds because sharing that
   *  citation attached a ref about student limits to a flag explicitly telling
   *  licensed jumpers no such limit binds them. */
  uspaLicensedWinds: {
    source: 'USPA SIM, Section 2-1 (BSR)',
    ref: 'BSR 2-1 H, Winds: maximum ground winds “for licensed skydivers are unlimited”',
    url: simUrl('2-1', '1H'),
    note: SIM_READ_NOTE,
  },
  /** 105.17 bars parachute ops into or through cloud outright, then sets
   *  flight visibility and distance from cloud by altitude. Two of its rows
   *  matter at this DZ: below 10,000 ft MSL, 3 SM and 500 ft below / 1,000 ft
   *  above / 2,000 ft horizontal; at or above 10,000 ft MSL, 5 SM and 1,000 /
   *  1,000 ft / 1 mile. Brown's is at 1,182 ft MSL, so a 10,000 ft AGL exit is
   *  in the 5 SM row and the freefall drops into the 3 SM row on the way down.
   *
   *  The visibility flag holds the reading to the rows `VISIBILITY_ROW`
   *  picks (both, since the maintainer's answer of 2026-10-31 to A8 on
   *  #citations, which still asks an instructor to confirm it), unless the
   *  reader edits the figure in Settings, and says which. The METAR
   *  reports surface visibility and the reg's measure is flight visibility
   *  at altitude; both rows are printed so the reader can check the exit
   *  against the right one. */
  far10517: {
    source: '14 CFR § 105.17',
    ref: 'Flight visibility and clearance from cloud: never into or through cloud; below 10,000 ft MSL 3 SM and 500 ft below / 1,000 ft above / 2,000 ft horizontal; at or above 10,000 ft MSL 5 SM and 1,000 / 1,000 ft / 1 mile',
    url: 'https://www.ecfr.gov/current/title-14/chapter-I/subchapter-F/part-105/subpart-B/section-105.17',
    note: CFR_READ_NOTE,
  },
  /** 105.19 (a) sets the trigger: "between sunset and sunrise": and the
   *  light; (b) says whose it is and when: displayed by the person or object
   *  descending, from a properly functioning open parachute until the surface.
   *  It is the jumper's light, not the aircraft's, and the section says nothing
   *  about licences: the USPA half of the night (sunset to sunrise) flag
   *  cites 5-3. */
  far10519: {
    source: '14 CFR § 105.19',
    ref: 'Parachute operations between sunset and sunrise: the jumper must display a light visible for at least 3 statute miles, from open canopy until reaching the surface',
    url: 'https://www.ecfr.gov/current/title-14/chapter-I/subchapter-F/part-105/subpart-B/section-105.19',
    note: CFR_READ_NOTE,
  },
  /** The four bands in src/domain/flightCategory.ts were checked against this
   *  section on 2026-09-23 and match at every boundary, inclusive ends
   *  included (a 3,000 ft ceiling or exactly 5 SM is MVFR; 1,000 ft or 3 SM is
   *  MVFR, not IFR). The AIM calls these terms a description of "reported or
   *  forecast general ceiling and visibility conditions": a classification,
   *  which is how the flag presents it. */
  aimFlightCategory: {
    source: 'FAA AIM 7-1-7',
    ref: 'Categorical ceiling and visibility conditions: LIFR / IFR / MVFR / VFR',
    url: 'https://www.faa.gov/air_traffic/publications/atpubs/aim_html/chap7_section_1.html',
    note: AIM_READ_NOTE,
  },
  /** The pilot's basic VFR weather minimums, by airspace class and altitude.
   *  Cited beside the AIM on the flight-category flag and on the Ceiling &
   *  sky card's note, because the flag's guidance names the pilot's VFR
   *  minimums as a rule to check below VFR: a rule named needs its own link
   *  (the AIM defines the categories and carries no minimums). 105.17 is
   *  the parachute operation's own rule and has no airspace column, so the
   *  looser Class G day figures here do not loosen the jump; which airspace
   *  is over the DZ the app does not read (the sectional, on the Pilots
   *  tab, shows it), so the card prints every row (FAR_91155_ROWS) and
   *  #citations A9 asks the pilot which apply. Not a flag's trigger. */
  far91155: {
    source: '14 CFR § 91.155',
    ref: `Basic VFR weather minimums, by airspace class and altitude, for aircraft other than helicopters: ${FAR_91155_ROWS}`,
    url: 'https://www.ecfr.gov/current/title-14/chapter-I/subchapter-F/part-91/subpart-B/subject-group-ECFR4d5279ba676bedc/section-91.155',
    note: CFR_READ_NOTE,
  },
  /** METAR sky-cover amounts in eighths. Backs the 5/8 cut the Ceiling & sky
   *  card's comparison note uses (the least a broken layer, and so a ceiling
   *  layer, covers), which is a measure for comparing two forecasts with the
   *  reports, not a flag. */
  faaSkyCover: {
    source: 'FAA AC 00-45H',
    ref: 'Table 3-3, METAR/SPECI Contractions for Sky Cover: FEW 1/8–2/8, SCT 3/8–4/8, BKN 5/8–7/8, OVC 8/8',
    url: 'https://www.faa.gov/documentLibrary/media/Advisory_Circular/AC_00-45H_Chg_2.pdf',
    note: 'Read on 2026-10-10 in the linked PDF (AC 00-45H Change 2, 3/6/19), page 3-15. Table 3-3 also says any layer amount under 1/8 is reported as FEW, and that CLR at an automated station means no layers at or below 12,000 ft.',
  },
  /** The groups a joint-use (joint civilian/military) airport's TAF adds:
   *  the lowest altimeter setting (QNH) and the maximum and minimum
   *  temperatures with their times. Backs the TAF card's decode of Offutt's
   *  (src/domain/taf.ts, `QNH`, `TEMP_GROUP`), a reading of the forecast's
   *  own words, not a flag. */
  faaJointUseTaf: {
    source: 'FAA-H-8083-28B, Aviation Weather Handbook',
    ref: '27.4.2.10.4, TAFs for Joint-Use (Joint Civilian/Military) Airports: QNH lowest altimeter setting in inches of mercury; TX/TN maximum and minimum temperature in whole °C with their times',
    url: 'https://www.faa.gov/sites/faa.gov/files/FAA-H-8083-28B.pdf',
    note: 'Read on 2026-10-21 in the linked PDF (FAA-H-8083-28B, signed April 2, 2026), pages 27-17 and 27-18. The handbook says its guidance is not legally binding in its own right. Its examples are all above 0 °C, so the decode’s reading of an M before a temperature as minus is not from it.',
  },
  /** Density altitude and its effect on climb performance. Backs the standing
   *  note on the density-altitude card, not a flag: the claim (a loaded jump
   *  plane climbs worse in high DA) is FAA-sourced and true at any DA, but the
   *  ft-above-field bands that used to raise a watch/caution were the app's
   *  own. The card prints the DA figure; the reader judges it.
   *
   *  Also cited for the headline figure's definition, "pressure altitude
   *  corrected for nonstandard temperature variations", which leaves
   *  humidity out (the pamphlet treats it as an engine-power effect, with
   *  its own advice). The arithmetic is `nwsDensityAltitude`'s. */
  faaDensityAltitude: {
    source: 'FAA-P-8740-2',
    ref: 'Density Altitude (FAA Safety pamphlet, AFS-8, 2008): high density altitude means "reduced rate of climb" and "increased takeoff distance"',
    url: 'https://www.faasafety.gov/files/events/NM/NM07/2023/NM07120280/FAA-P-8740-02-DensityAltitude.pdf',
    note: FAA_PAMPHLET_READ_NOTE,
  },
  /** The National Weather Service's Density Altitude calculator, whose
   *  formulas the card computes both figures with (src/domain/
   *  densityAltitude.ts): the headline with the thermometer reading, the
   *  humidity row with the calculator's virtual temperature, which folds
   *  the dew point in. The station pressure and pressure altitude come from
   *  the same office's Station Pressure and Pressure Altitude calculators,
   *  named in the note and quoted on #citations (A13). */
  nwsDensityAltitude: {
    source: 'NWS Density Altitude calculator',
    ref: 'National Weather Service, WFO El Paso, wxcalc: density altitude from station pressure, temperature, and dew point (virtual temperature)',
    url: 'https://www.weather.gov/epz/wxcalc_densityaltitude',
    note: 'Read on 2026-10-09: the calculator page’s script and the formula sheet it links (weather.gov/media/epz/wxcalc/densityAltitude.pdf), and the same office’s Station Pressure and Pressure Altitude calculators (wxcalc_stationpressure, wxcalc_pressurealtitude) with their sheets, for the station pressure and pressure altitude rows.',
  },
  /**
   * General weather awareness: the thunderstorm flag's claim.
   *
   * This used to link to the SIM contents page because the governing section
   * had not been identified. It has been now: 4-5 is "Weather", and its part B
   * ("Hazardous Weather") covers gust fronts, turbulence in gusty winds,
   * spontaneously generating thunderstorms, and dust devils, while part A
   * ("Determining Winds") covers checking winds before and during the jump.
   * That is the section a reader wants behind "thunderstorms reported at the
   * station", so the citation now names it.
   *
   * It is still NOT a home for a number the app invented, see rule 3 above.
   * The flags that used to lean on it that way (ceiling, fog spread,
   * precipitation, and forecast-storm chance) have been removed rather than
   * relabelled, and pinning this citation to a real section does not license
   * bringing any of them back.
   */
  /** What a METAR says of a gust, a thunderstorm in the vicinity, and a
   *  clear sky, in the federal standard and the FAA's current handbook: read
   *  for the thunderstorm flag's "in the vicinity", the waiver's gust note,
   *  and "none at or below 12,000 ft" for an automated sky (2026-12-09). The
   *  two say the same on each point; the handbook is the current FAA text,
   *  FMH-1 the standard a station observes by. They replaced the ASOS
   *  User's Guide of 1998, cited for a day. */
  faaMetarObs: {
    source: 'FAA-H-8083-28B, Aviation Weather Handbook',
    ref: '24.4.3.5.1, Wind Gust: the last 10 minutes, a variation of 10 kt or more between peaks and lulls; CLR, no layers detected at or below 12,000 ft at an automated station; VCTS, thunderstorms within 5–10 SM',
    url: 'https://www.faa.gov/sites/faa.gov/files/FAA-H-8083-28B.pdf',
    note: 'Read on 2026-12-09 in the linked PDF (signed April 2, 2026), pages 3-14, 24-10, and 24-16. The handbook says its guidance is not legally binding in its own right.',
  },
  fmh1Obs: {
    source: 'Federal Meteorological Handbook No. 1, Surface Weather Observations and Reports (FCM-H1-2019)',
    ref: '5.4.4, Wind Gust and Squall; 8.5 (p. 8-4), “in the vicinity of the station” when between 5 and 10 statute miles; 12.6.9 c, SKC (manual) and CLR (automated, none at or below 12,000 feet)',
    url: 'https://www.icams-portal.gov/resources/ofcm/fmh/FMH1/fmh1_2019.pdf',
    note: 'Read on 2026-12-09 in the linked PDF (July 2019), pages 5-1, 8-4, and 12-6.',
  },
  uspaWeather: {
    source: 'USPA SIM, Section 4-5 (Weather)',
    ref: 'SIM 4-5 B, Hazardous Weather: gust fronts, turbulence, thunderstorms, dust devils',
    url: simUrl('4-5', '5B'),
    note: SIM_READ_NOTE,
  },
  /**
   * Exit separation and spotting in strong upper winds, the winds-aloft card's
   * standing note.
   *
   * Split out of `uspaWeather`, which the note used to share with the
   * thunderstorm flag while both pointed at the SIM index. They are different
   * claims governed by different sections, and 4-7 C ("Exit Separation on Jump
   * Run") is the one that carries this: "On days with strong upper headwinds,
   * allow more time between groups on the same pass to get sufficient
   * horizontal separation over the ground."
   *
   * The card states the guidance at any wind speed. The trigger that used to
   * gate it (upper winds above 20 kt) was the app's own and is gone; 4-7 sets
   * separation distances, not a wind speed at which to start caring.
   *
   * Since 2026-11-24 the Drift card also works those distances into seconds
   * between exits (`EXIT_SEPARATION_FT`, src/domain/exitSeparation.ts).
   */
  uspaSpotting: {
    source: 'USPA SIM, Section 4-7 (Spotting)',
    ref: 'SIM 4-7 C, Exit Separation on Jump Run: allow more time between groups in strong upper headwinds',
    url: simUrl('4-7', '7C'),
    note: SIM_READ_NOTE,
  },
  /**
   * USPA's two Parachutist articles on jumping in the cold, for a standing
   * note under the Winds aloft temperatures (the maintainer, 2026-12-09:
   * "y"). Advice, not a rule: neither sets a temperature, and the note
   * prints none, so the page draws no line between a warm day and a cold
   * one. Shown on every day for that reason.
   */
  uspaWinterWarm: {
    source: 'USPA, Parachutist, December 2018',
    ref: 'Staying Warm and Safe on the Winter Jumps',
    url: 'https://www.uspa.org/staying-warm-and-safe-on-the-winter-jumps',
    note: 'Read on 2026-12-09 at uspa.org, the article as served (published 2018-12-01): gloves warm yet thin enough to work risers, handles, and the visor; practising emergency procedures fully geared; a full-face helmet’s fogging. It sets no temperature.',
  },
  uspaWinterSafetyCheck: {
    source: 'USPA, Parachutist, November 2019',
    ref: 'Safety Check: Winter Jumping',
    url: 'https://www.uspa.org/safety-check-winter-jumping',
    note: 'Read on 2026-12-09 at uspa.org, the article as served (published 2019-11-01): a face shield that fogs in the plane ices over in freefall; gloves and outerwear must leave every handle usable. It sets no temperature.',
  },
  /**
   * USPA's table of seconds between exits by the aircraft's ground speed
   * (`USPA_SEPARATION_SECONDS`), on the Category F page of its online
   * ground school, which uspa.org files under the Skydiver's Information
   * Manual ("Skydiver's Information Manual > Skydive School > CAT F", the
   * page's own title). Cited on the Drift card beside 4-7 C, whose two
   * distances the table works out. The page has no part anchors and names
   * no edition, so the link is to the page, and the daily check holds the
   * table's rows where a SIM part has a fingerprint.
   */
  uspaCategoryF: {
    source: 'USPA Skydive School, Category F',
    ref: 'Category F, Exit Separation: separation times by the aircraft’s ground speed',
    url: 'https://www.uspa.org/skydiveschool/f',
    note: 'Read on 2026-12-01 at uspa.org, the page as served: the table of seconds between exits by ground speed, 115 down to 50 knots.',
  },
  /**
   * Who chooses the spot, for the drift card's caveat. The card said "the
   * spot is the jumpmaster/pilot's call", which is not the SIM's framing:
   * 4-7 A calls choosing the exit point and guiding the pilot to it
   * "spotting", which "helps fulfill each skydiver's responsibility to land
   * in an appropriate clear area", and those doing it "spotters"; and
   * the SIM uses "jumpmaster" only in the night-jump section and a briefing
   * checklist. 4-7 B adds that the pilot gives the final OK for exit; the
   * card claims only what A says, so it links A. Read on 2026-10-08, later
   * than the other SIM sections, hence its own note.
   */
  uspaSpottingWho: {
    source: 'USPA SIM, Section 4-7 (Spotting)',
    ref: 'SIM 4-7 A, Why Spotting is Important: choosing the exit point and guiding the pilot to it (spotting) helps fulfill each skydiver’s responsibility to land clear',
    url: simUrl('4-7', '7A'),
    note: SIM_READ_NOTE,
  },
  /**
   * Night jumps, USPA's half of the night (sunset to sunrise) flag.
   *
   * The flag used to make two claims, the FAA light requirement and a USPA
   * licence requirement: and offer one source, 14 CFR 105.19. 5-3 is the
   * section behind the second. The CFR was read on 2026-09-23 and confirms
   * the split: 105.19 is about the light the descending jumper displays and
   * says nothing about licences. 5-3 also settles when the flag should fire:
   * "Any jumps made between official sunset and official sunrise are
   * considered night jumps", which is the same trigger the reg uses, so the
   * flag firing at sunset matches both authorities.
   *
   * Note the modal verb. 5-3 B says participants "should meet all the
   * requirements for a USPA B or higher license": a recommendation: while
   * 3-1 lists performing night jumps among the B licence's privileges. The
   * guidance text says "should" for that reason; it read "requires" before.
   *
   * It also no longer prints "(50 jumps)". That figure is real but it is in
   * 3-1, not here, so a reader following this link could not check it, the
   * same defect as citing a section a claim does not appear in. The number is
   * not printed anywhere in the app; the #citations entry for this claim (A3)
   * names 3-1 as where the B licence's privileges are listed.
   */
  uspaNightJumps: {
    source: 'USPA SIM, Section 5-3 (Night Jumps)',
    ref: 'SIM 5-3 A, Introduction and Definition: any jump between official sunset and sunrise is a night jump; 5-3 B, Qualifications: participants should meet USPA B-licence requirements',
    url: simUrl('5-3', '3A'),
    note: SIM_READ_NOTE,
  },
  /**
   * Which BSRs an S&TA may waive, and how.
   *
   * 2-2 B: a BSR marked [S] is waiverable by an S&TA or Examiner (one marked
   * [E] only by the Executive Committee, one unmarked only by the full board),
   * and the student ground-wind BSR (2-1 H) is marked [S]. 2-2 C: such a
   * waiver is filed in writing on USPA's form, with copies to the Regional
   * Director and HQ. The club's own rule, an instructor's on-site approval, is
   * not a 2-2 mechanism; the waiver tiers quote it from the club document and
   * cite this beside it (`windSecondaryCitation`) for what a 2-2 waiver is.
   * Re-read on 2026-10-08 for part C.
   */
  uspaWaivers: {
    source: 'USPA SIM, Section 2-2 (Waivers to the BSRs)',
    ref: 'SIM 2-2 B: a BSR marked [S] may be waived by an S&TA or Examiner; the student ground-wind BSR (2-1 H) is so marked. 2-2 C: such a waiver is filed in writing',
    url: simUrl('2-2', '2B'),
    note: SIM_READ_NOTE,
  },
  /** BSR minimum container-opening altitudes: same Section 2-1 as the wind
   *  limits; the figures are `OPENING_ALTITUDES_FT_AGL`, re-read on
   *  2026-10-08. Printed on the drift card, whose Deploy box opens on the
   *  profile's (`openingMinimum`; not a floor: the dropdown goes lower),
   *  and held against the ceiling by the IFR/LIFR flag's comparison. This
   *  app previously printed a flat 2,000 ft for C/D, which is the waiver
   *  floor rather than the BSR minimum, 2-2 C confirms the direction,
   *  describing an S&TA waiving the deployment altitude "from 2,500 feet
   *  down to 2,000 feet". */
  uspaOpeningAltitude: {
    source: 'USPA SIM, Section 2-1 (BSR)',
    ref: `BSR 2-1 I: minimum container opening altitudes: ${OPENING_ALTITUDES_TEXT}`,
    url: simUrl('2-1', '1I'),
    note: SIM_READ_NOTE,
  },
  /**
   * Performance Designs' maximum exit weights for the Navigator,
   * the canopy the maintainer believes the club's student rigs carry. Cited
   * by the exit weight and wing loading card for the figures it compares an
   * exit weight against. Not read here: performancedesigns.com was not
   * reachable from this environment on 2026-10-08, so the figures are the
   * maintainer's transcription of the chart (src/config/canopies.ts) and the
   * note says so.
   */
  pdNavigator: {
    source: 'Performance Designs, Navigator Wing Loading Chart (TABLE-0122 Rev.A)',
    ref: 'Maximum exit weight by canopy size and skill set',
    url: 'https://www.performancedesigns.com/navigator',
    note: 'The chart is on the linked Navigator page, behind its “Navigator Wing Loading Chart” button. Figures transcribed by the maintainer on 2026-10-08; the chart did not open under an automated check from here, so they have not been checked against PD’s copy: check the chart before relying on them, and confirm with an instructor.',
  },
  /** PD's two-page guide to reading its sizing charts, read 2026-10-08: what
   *  the categories mean, that the figures are maximums, that the Student
   *  figures are "mainly to help instructors make those decisions", and that
   *  VLC means "varies with landing conditions". */
  pdWingLoadingGuide: {
    source: 'Performance Designs, Wing Loading Chart Interpretation (CN-0089 Rev. 0)',
    ref: 'The chart figures are maximum exit weights per category; Student figures are mainly for instructors choosing a canopy',
    url: 'https://www.performancedesigns.com/_files/ugd/cc1125_7de40c4be8d1491889bcdb4f1da2af21.pdf',
    note: 'Read on 2026-10-08 from the linked PDF, as performancedesigns.com served it.',
  },
  lspcWaiver: {
    source: 'LSPC Waivered Wind Limits',
    ref: 'Club wind-limit policy (posted at the DZ)',
    url: repoDoc('docs/lspc-waivered-wind-limits.md'),
    // The one citation with no document to "read": its provenance is a photo
    // of the sign, undated, transcribed into docs/. The date here is the
    // earliest the repository can vouch for, when the transcription and the
    // photo arrived: so the note carries a date like every other, without
    // pretending the photo itself is dated.
    note: 'Transcribed from a photo of the LSPC posted policy sign (the photo is undated; in this repository since 2026-07-04): verify against the current posted sign.',
  },
} satisfies Record<string, Citation>;

export interface Thresholds {
  /**
   * Surface-wind caution band, knots: the ONLY level the wind flag fires at.
   *
   * There is deliberately no earlier "watch" band. The one that used to sit a
   * couple of knots under this (and 3 mph under the posted waiver limits) was
   * the app's own invention: no BSR, club waiver, or reg defines an early-warning
   * speed, so a reader had nothing to check it against.
   *
   * Meaningful where `hasWindLimit` holds: a published source puts a number
   * here (`windLimitCitation`), or the reader set their own on Licensed
   * (`own`). Otherwise (licensed jumpers with none set) no flag fires and the
   * card draws no band; the value then survives only as the upper bound the
   * Wind card scales its bar against, where it draws one.
   */
  windCautionKt: number;
  /** Absolute gust ceiling, knots (LSPC waiver). undefined = no absolute rule. */
  gustCautionKt?: number;
  /**
   * Whether the wind caution is held to the steady wind alone. A waiver tier
   * posts two columns, "max sustained wind" and "gusts less than", so its
   * gust is held to the gust ceiling and its steady wind to the sustained
   * figure (the maintainer, 2026-12-09: "y", to holding each to its own
   * column). Until that day a 17 kt gust on 21+ raised a caution at the
   * 18 mph sustained figure though it was under the 20 mph ceiling.
   * Everywhere else (the BSR's maximum ground winds, a reader's own limit)
   * the caution reads the higher of wind and gust.
   */
  windCautionSteadyOnly?: boolean;
  /**
   * Guidance sentence and its citation for the profile's surface wind.
   *
   * Two places read them, because a profile with no published limit raises no
   * flag and a flag is not the only way a sourced claim should reach a reader:
   * the surface-wind flag carries them when it fires, and SurfaceWindPanel
   * prints them as a standing note where `windLimitCitation` is null, the case
   * where the sentence is the profile's account of the ABSENCE of a limit and
   * would otherwise never be seen at any speed.
   */
  windGuidance: string;
  windCitation: Citation;
  /** A second authority for `windGuidance`, where the sentence makes a claim
   *  the first does not carry. The waiver tiers are the case: their numbers are
   *  the club's, but the sentence also says what a SIM 2-2 waiver is (filed by
   *  an S&TA or Examiner, in writing), and a reader following one link should
   *  not have to take the other on trust. */
  windSecondaryCitation?: Citation;
  /**
   * Source of the CAUTION band as a NUMBER, which is a different claim from
   * `windCitation` (that one sources the guidance SENTENCE). The card draws the
   * band at a specific speed and needs the source of THAT speed: the USPA
   * figure for students, the posted club policy for waiver tiers.
   *
   * null means no published rule sets a limit for this profile. With no
   * sourced number there is no trigger a reader could check, so
   * `evaluateAdvisories` raises no surface-wind flag and the card draws no
   * band, unless the reader set their own limit (`hasWindLimit`), which every
   * surface then calls theirs.
   */
  windLimitCitation: Citation | null;
  /** A lower published ground-wind maximum this profile's band does not
   *  check, for the Wind card to name at any speed (and the surface
   *  wind flag when it fires, and the About page since 2026-12-12, when
   *  it left the hourly chart's legend) so silence below the band is not read as covering it. Each builds
   *  its sentence from these and the profile's live
   *  `windCautionKt`, which Settings can move: unedited they name the
   *  published figure the band is (`bandIs`), edited they say so, and
   *  once the caution is low enough that the band checks the lower limit too
   *  the card says nothing. */
  windBandCaveat?: {
    limitKt: number;
    appliesTo: string;
    /** What the unedited band figure is, after "The band and flag use
     *  12 kt, ", in each unit's own words: the rounding to whole knots
     *  shows only in knots (12 kt is 13.8 mph, which prints as 14), and a
     *  flag names one unit. */
    bandIs: Readonly<Record<SpeedUnit, string>>;
    citation: Citation;
    /** A fact about this drop zone that makes the lower limit bind nobody
     *  here, as a sentence with its source and date. The Surface wind
     *  card, the flag, and the About page each add it after
     *  saying what they leave unchecked (`withNotHere`), so it is absent
     *  when the band is low enough to check the lower limit and nothing is
     *  left unchecked; `windGuidance` quotes both of the source's figures
     *  either way. The figure stays: it is the source's, and the link
     *  vouches for it; the fact is the club's, and says so. */
    notHere?: string;
  };
  /** Visibility, statute miles: the figure the flag fires below, from the
   *  105.17 row in use (`VISIBILITY_ROW`; on `'both'`, the higher row's). */
  visibilityCautionSm: number;
  /** Which of 105.17's rows the published figure is, so the wording that
   *  says how the flag holds the surface reading (`visibilityFigure`) can
   *  tell the 5 SM row alone from both rows, which fire at the same figure. */
  visibilityRow: VisibilityRow;
  /** The profile's own value of each limit Settings can edit, recorded by
   *  `withOverrides` so everything that cites a limit can tell a figure the
   *  reader edited from the source's (`isEdited`). An edited number shown
   *  under a BSR or club-policy link would be a number nobody published
   *  wearing a citation that does not set it. Absent on a profile straight
   *  from `resolveThresholds`, where nothing is edited. */
  published?: Pick<Thresholds, EditableLimit>;
  /**
   * Whether Settings takes the reader's own limits on this profile: true on
   * Licensed only. A student's limits are the BSR's, or the LSPC waiver's
   * posted tier that the profile selector already picks, so Settings is
   * closed to every student profile (raised by the maintainer, 2026-10-10).
   */
  takesOwnLimits?: boolean;
  /**
   * The limits on this profile that are the reader's own, set in Settings
   * where no published source sets one: the wind limit and gust ceiling on
   * Licensed. Set by `withOverrides`. An own limit draws a band and a chart
   * line and raises a flag like a published one, and every one of them says
   * it is the reader's, never a source's: the BSR sets no ground-wind limit
   * for licensed jumpers, so the figure is checkable only against the person
   * who set it.
   */
  own?: Partial<Record<OwnLimit, true>>;
}

/** The limits a reader can set as their own where no source publishes one. */
export type OwnLimit = 'windCautionKt' | 'gustCautionKt';

/** The range an own limit may take, knots. Not a threshold of this app's:
 *  bounds on what the field accepts. Below 1 kt a limit would flag a calm;
 *  above 100 kt it would only stretch the charts, whose scale grows to keep
 *  every limit line in view. */
export const OWN_LIMIT_RANGE_KT = { min: 1, max: 100 } as const;

/** The values Settings accepts for a limit on a profile, one rule for the
 *  field and for what is read back from storage: an own limit's range, else
 *  the limit's EDITABLE_LIMITS minimum and no maximum. */
export function editableRange(base: Thresholds, key: EditableLimit): { min: number; max: number } {
  if (isOwnLimitKey(base, key)) return { ...OWN_LIMIT_RANGE_KT };
  const entry = EDITABLE_LIMITS[key];
  return { min: 'min' in entry ? entry.min : 0, max: Infinity };
}

/** Whether `key` is a limit this profile takes as the reader's own: Settings
 *  is open (`takesOwnLimits`) and no published figure sits there to edit. */
export function isOwnLimitKey(base: Thresholds, key: EditableLimit): boolean {
  if (!base.takesOwnLimits) return false;
  if (key === 'windCautionKt') return base.windLimitCitation === null;
  if (key === 'gustCautionKt') return base.gustCautionKt == null;
  return false;
}

/** Whether the reader has set `key` as their own limit. */
export function isOwnLimit(t: Thresholds, key: EditableLimit): boolean {
  return (key === 'windCautionKt' || key === 'gustCautionKt') && t.own?.[key] === true;
}

/** The reader's own limits that are set, in the panel's order. */
export function ownLimits(t: Thresholds): OwnLimit[] {
  return (['windCautionKt', 'gustCautionKt'] as const).filter((k) => isOwnLimit(t, k));
}

/** Whether the profile has a wind limit to draw and flag: a published one
 *  (`windLimitCitation`) or the reader's own. */
export function hasWindLimit(t: Thresholds): boolean {
  return t.windLimitCitation !== null || isOwnLimit(t, 'windCautionKt');
}

/** The limits the Settings panel can edit, the ones an advisory fires on,
 *  with the name and unit its row shows. The one list: the Settings rows, the
 *  overrides App will load back, and `published` are all built from it. */
export const EDITABLE_LIMITS = {
  windCautionKt: { label: 'Wind: caution', ownLabel: 'Your wind limit', unit: 'kt' },
  gustCautionKt: { label: 'Gust ceiling', ownLabel: 'Your gust ceiling', unit: 'kt' },
  // At 0 the caution would never flag. 0.5 rather than anything lower: the
  // field steps in half miles and shows one decimal, so a smaller figure
  // could be stored that it cannot show or step back to.
  visibilityCautionSm: { label: 'Visibility: caution', unit: 'SM', step: 0.5, min: 0.5 },
} as const satisfies Partial<
  Record<keyof Thresholds, { label: string; ownLabel?: string; unit: string; step?: number; min?: number }>
>;
export type EditableLimit = keyof typeof EDITABLE_LIMITS;
export const EDITABLE_LIMIT_KEYS = Object.keys(EDITABLE_LIMITS) as EditableLimit[];

/** A profile with the reader's Settings edits applied, carrying the profile's
 *  own values in `published`. */
export function withOverrides(base: Thresholds, override?: Partial<Thresholds>): Thresholds {
  const published = Object.fromEntries(EDITABLE_LIMIT_KEYS.map((k) => [k, base[k]]));
  // An own limit is one the reader set where the profile publishes none.
  // Its presence in the override is what sets it, not a difference from the
  // base: Licensed's windCautionKt is only a bar scale (25 kt), and a
  // reader whose own limit is 25 kt has still set one.
  const own: Partial<Record<OwnLimit, true>> = {};
  for (const k of ['windCautionKt', 'gustCautionKt'] as const) {
    if (isOwnLimitKey(base, k) && typeof override?.[k] === 'number') own[k] = true;
  }
  return {
    ...base,
    ...override,
    published: published as Pick<Thresholds, EditableLimit>,
    ...(Object.keys(own).length > 0 ? { own } : {}),
  };
}

/** Whether Settings offers this limit on this profile: a limit the profile
 *  takes as the reader's own (`isOwnLimitKey`), or one the profile has a
 *  number for that drives something. `windCautionKt` with no published
 *  limit fails the second test: no source sets a band there, and the value
 *  only scales the card's bar. One rule for the rows, for what App loads
 *  back from storage, and for what counts as edited, so a value with no row
 *  to see it can neither be kept nor reported. */
export function isEditable(t: Thresholds, key: EditableLimit): boolean {
  if (isOwnLimitKey(t, key)) return true;
  if (typeof t[key] !== 'number') return false;
  if (key === 'windCautionKt') return t.windLimitCitation !== null;
  return true;
}

/** Whether the reader edited this limit in Settings away from the profile's
 *  own value. Exact, not at the precision a card prints: a figure that
 *  differs from the published one is the reader's, and showing it under the
 *  source's link unmarked is the failure this exists to stop, even where two
 *  figures would flag the same whole-knot readings. */
export function isEdited(t: Thresholds, key: EditableLimit): boolean {
  // An own limit is not an edit of a published figure: there was none.
  if (isOwnLimit(t, key) || isOwnLimitKey(t, key)) return false;
  return t.published != null && isEditable(t, key) && t[key] !== t.published[key];
}

/** The limits the reader has edited in Settings, in the panel's order. */
export function editedLimits(t: Thresholds): EditableLimit[] {
  return EDITABLE_LIMIT_KEYS.filter((k) => isEdited(t, k));
}

/** The reference lines a chart draws for a profile: its wind limit where a
 *  published source sets one or the reader set their own (`hasWindLimit`,
 *  the same switch the Wind card's band and the wind flag use), and
 *  its gust ceiling where it has one, each marked when the figure was edited
 *  in Settings or is the reader's own. */
export function limitLines(
  t: Thresholds | undefined,
): { kind: 'wind' | 'gust'; kt: number; edited: boolean; own: boolean }[] {
  if (!t) return [];
  return [
    ...(hasWindLimit(t)
      ? [{ kind: 'wind' as const, kt: t.windCautionKt, edited: isEdited(t, 'windCautionKt'), own: isOwnLimit(t, 'windCautionKt') }]
      : []),
    ...(t.gustCautionKt != null
      ? [{ kind: 'gust' as const, kt: t.gustCautionKt, edited: isEdited(t, 'gustCautionKt'), own: isOwnLimit(t, 'gustCautionKt') }]
      : []),
  ];
}

/**
 * Which 14 CFR 105.17 row the visibility flag holds the METAR's surface
 * visibility to. The section sets flight visibility by altitude: 3 SM below
 * 10,000 ft MSL, 5 SM at or above it (read through the eCFR 2026-09-23).
 * Brown's is at 1,182 ft MSL, so an exit at or above 10,000 ft MSL
 * (`EXIT_ROW_FROM_FT_AGL` above the ground), a 10,000 ft AGL exit among
 * them, is in the 5 SM row, and the freefall drops into the 3 SM row.
 *
 * Which row a surface reading should be held to is not this code's call: the
 * reading is at the ground and the rule's measure is flight visibility at
 * altitude. It is open for the S&TA and the pilot in command (#citations,
 * A8; docs/open-questions.md, item 1). Both rows are written out here, so
 * the answer is this one constant: the flag's figure, the sentence saying
 * which row it uses, and the #citations entry all follow it.
 */
export type VisibilityRow = 'below-10000-msl' | 'at-or-above-10000-msl' | 'both';

/** A fact about this drop zone that a published figure's use here rests
 *  on, with its source and date: said beside the source's figure, never in
 *  place of it, and asked of an instructor on `#citations`. One shape for
 *  every such fact, so the attribution reads the same everywhere and
 *  changes once. `sentence` is for a card or flag; `sentenceOnCitations`
 *  for the page that asks the confirmation, which would otherwise send the
 *  reader to itself. Not an instructor's sign-off. */
export function dzFact(f: { source: string; date: string; claim: string; consequence: string }) {
  const Claim = f.claim.charAt(0).toUpperCase() + f.claim.slice(1);
  return {
    ...f,
    get sentence(): string {
      return `${Claim} (${f.source}, ${f.date}; confirmation asked on the citations page), ${f.consequence}.`;
    },
    get sentenceOnCitations(): string {
      return `${Claim} (${f.source}, ${f.date}; this page asks for confirmation), ${f.consequence}.`;
    },
  };
}

/** The one fact about this drop zone the `'both'` row rests on, as
 *  `STUDENT_ROUND_RESERVE_FACT` is for the wind figures: a hop-and-pop here
 *  exits well below 10,000 ft MSL, so it is in the 3 SM row from exit to
 *  opening, while a full-altitude exit is in the 5 SM row. The flag, the
 *  Ceiling & sky note and the `#citations` ask all say the same thing from
 *  here and move together. */
export const HOP_AND_POP_FACT = dzFact({
  source: 'the maintainer',
  date: '2026-10-31',
  claim: 'hop-and-pop exits at LSPC are well below 10,000 ft MSL',
  consequence: 'so a hop-and-pop is in the 3 SM row throughout',
});

/** The section's two figures, statute miles, written once: below 10,000 ft
 *  MSL, and at or above it (eCFR, 2026-09-23). */
const LOW_ROW_SM = 3;
const HIGH_ROW_SM = 5;

/** Where 105.17's 5 SM row starts above a field, ft AGL. The row is "More
 *  than 1,200 feet above the surface and at or above 10,000 feet MSL" (read
 *  at the eCFR's API on 2026-12-06, title 14 current as of 2026-12-03), so
 *  it starts at 10,000 ft MSL less the field's elevation, and never at or
 *  below 1,200 ft above the ground. The second part matters only at a
 *  field of 8,800 ft MSL or higher; this DZ's 8,818 ft is the first's. It
 *  was the first part alone until that day (the correction came from the
 *  maintainer's other session, working on a copy of this dashboard for
 *  other fields, and was taken at her word once the rule had been read). */
export function fiveSmRowFromFtAgl(fieldFtMsl: number): number {
  return Math.max(10_000 - fieldFtMsl, 1_201);
}

/** Where an exit from this DZ enters the 5 SM row, ft AGL, derived rather
 *  than written down. */
const EXIT_ROW_FROM_FT_AGL = ftAgl(fiveSmRowFromFtAgl(SITE.dz.elevationFt));

/** What 105.17 says, the same whichever row the flag uses; the flag then
 *  says which (`visibilityGuidance`). */
export const VISIBILITY_RULE = `14 CFR 105.17 requires at least 3 SM flight visibility below 10,000 ft MSL, and 5 SM at or above it. From this DZ an exit at or above ${EXIT_ROW_FROM_FT_AGL} ft AGL is in the 5 SM row. This reading is the METAR’s surface visibility; the rule is flight visibility at altitude.`;

/** What the flight-category flag adds under IFR and LIFR, in the report's
 *  figures: the maintainer's call of 2026-11-03 ("make the flag print the
 *  comparison"), after asking whether the two categories are incompatible
 *  with 105.17 by the figures alone (docs/open-questions.md, "Settled: the
 *  flight categories against 105.17 and BSR 2-1 I"). It compares published
 *  figures with reported ones, as the visibility flag's "under both rows"
 *  does, and gives no verdict: a visibility in the IFR or LIFR band is
 *  under 3 SM, the lowest flight visibility in any row of 105.17's table;
 *  a ceiling in those bands (under 1,000 ft AGL) is under the lowest
 *  opening altitude in BSR 2-1 I, so every canopy opens above it, where
 *  105.17 (a) bars a parachute operation into or through a cloud and (b),
 *  in its rows below 10,000 ft MSL (where such a ceiling is, at this DZ),
 *  requires 500 ft below any cloud. A broken ceiling has gaps, 105.17's
 *  horizontal distance holds in them and the METAR does not report their
 *  size, so the flag says so when the ceiling layer is broken rather than
 *  overcast or an obscuration. The labels are the caller's (the flag's
 *  figures; #citations A9's bands), so the page shows the flag's words.
 *  The flag links 105.17 and 2-1 I beside its guidance's sources. */
export function flightCategoryComparisonText(p: {
  visibility: string | null;
  ceiling: string | null;
  broken: boolean;
}): string {
  const { inView, detail } = flightCategoryComparisonParts(p);
  return `${inView} ${detail}`.trim();
}

/**
 * The comparison in the two parts the list draws (guidanceParts,
 * advisories.ts; the maintainer, 2026-12-04, after the flags' details were
 * folded: "y" to keeping the two comparisons in view and the rest under
 * Details, "but student opening minimum is higher").
 *
 * `inView` is each reported figure against the published one, a sentence
 * apiece. The ceiling's names the lowest altitude 2-1 I lets anyone open
 * at and, beside it, the students' and A-license holders' own, which is
 * higher: a student reading "the lowest" alone would take 2,000 ft for
 * theirs. `detail` is what follows from them: that 105.17's table has no
 * airspace column, that every canopy opens above such a ceiling, 105.17's
 * cloud rules, and a broken layer's gaps.
 */
export function flightCategoryComparisonParts(p: {
  visibility: string | null;
  ceiling: string | null;
  broken: boolean;
}): { inView: string; detail: string } {
  const inView: string[] = [];
  const detail: string[] = [];
  // In view, the figures alone, a short sentence each: a warning read is
  // worth more than a complete one skipped (the maintainer, 2026-12-04, of
  // these cards at 52 and 60 words: "a warning that gets ignored because
  // it's a wall of text is nearly pointless"). Whose figures they are is
  // the first thing under Details, with the links.
  if (p.visibility) {
    inView.push(`${p.visibility} is under ${LOW_ROW_SM} SM.`);
    detail.push(`${LOW_ROW_SM} SM is the lowest row of 14 CFR 105.17’s table, which has no airspace column.`);
  }
  if (p.ceiling) {
    inView.push(
      `${p.ceiling} is under ${ftAgl(LOWEST_OPENING_ALTITUDE_FT_AGL)} ft, the lowest opening altitude (students and A license: ${ftAgl(OPENING_ALTITUDES_FT_AGL.students)} ft).`,
    );
    detail.push(
      `${ftAgl(LOWEST_OPENING_ALTITUDE_FT_AGL)} ft AGL is the lowest minimum container opening altitude in BSR 2-1 I, and ${ftAgl(OPENING_ALTITUDES_FT_AGL.students)} ft its minimum for students and A-license holders. Every canopy opens above a ceiling under the lowest; 14 CFR 105.17 bars a parachute operation into or through a cloud and, in its rows below 10,000 ft MSL, requires 500 ft below any cloud.` +
        (p.broken
          ? ' A broken ceiling has gaps; 105.17’s 2,000 ft horizontal distance holds in them, and the report does not give their size.'
          : ''),
    );
  }
  return { inView: inView.join(' '), detail: detail.join(' ') };
}

/** Each row's figure, and A8's questions on #citations while the flag uses
 *  it. `answerKey` is where A8's answers are stored on that row
 *  (`ChecklistEntry.answerKey`): the questions ask different things, so an
 *  answer to one must not show against another. A key names stored data,
 *  so it is written out rather than derived from the figure: it must not
 *  move if the figure were edited. The 3 SM row keeps A8's own id, which
 *  the answers given before there were two rows are under. `'both'` fires
 *  at the higher row's figure and the flag's value says which rows the
 *  reading is under (`visibilityRowsUnder`). */
export const VISIBILITY_ROWS: Record<VisibilityRow, { sm: number; asks: string[]; answerKey: string }> = {
  'below-10000-msl': {
    sm: LOW_ROW_SM,
    asks: [
      'The flag fires at 3 SM on the METAR’s surface visibility. The reg’s measure is flight visibility at altitude, and at exit the row is 5 SM. Should the flag fire at 5 SM instead? That is a judgement for the S&TA and the pilot in command.',
    ],
    answerKey: 'A8',
  },
  'at-or-above-10000-msl': {
    sm: HIGH_ROW_SM,
    asks: [
      'The flag fires at 5 SM on the METAR’s surface visibility, the row an exit from this DZ is in. The reg’s measure is flight visibility at altitude, not at the surface. Is holding a surface reading to the exit’s row right? That is a judgement for the S&TA and the pilot in command.',
    ],
    answerKey: 'A8@5sm',
  },
  both: {
    sm: HIGH_ROW_SM,
    asks: [
      `The flag fires below 5 SM on the METAR’s surface visibility, the row a full-altitude exit from this DZ is in, and says when the reading is also under the 3 SM row, the row a hop-and-pop is in (${HOP_AND_POP_FACT.source}’s call, ${HOP_AND_POP_FACT.date}). The reg’s measure is flight visibility at altitude, not at the surface. Is holding the surface reading to both rows the S&TA’s and the pilot in command’s reading too?`,
      `The 3 SM row is tied to hop-and-pops on ${HOP_AND_POP_FACT.source}’s word of ${HOP_AND_POP_FACT.date} that ${HOP_AND_POP_FACT.claim}. Is that so for every low exit flown here?`,
    ],
    answerKey: 'A8@both',
  },
};

/** The row in use: both, the maintainer's answer of 2026-10-31 to the
 *  question A8 asked (docs/open-questions.md, "Settled: the visibility flag
 *  holds the reading to both 105.17 rows"): the rows are MSL, so a
 *  full-altitude exit from this DZ is above 10,000 ft MSL and in the 5 SM
 *  row, while a hop-and-pop is well under it and in the 3 SM row. Until
 *  2026-10-31 it was 'below-10000-msl', the row a surface reading could be
 *  held to without claiming more than the reading says. */
export const VISIBILITY_ROW: VisibilityRow = 'both';

/** The thresholds the visibility wording is read from: the profile's
 *  published figure, or one edited in Settings on Licensed (`published`
 *  is recorded by `withOverrides`; absent, nothing is edited). */
export type VisibilityThresholds = Pick<Thresholds, 'visibilityCautionSm' | 'published'> & { visibilityRow?: VisibilityRow };

/** The figure the flag fires at, the figure the profile publishes, and
 *  whether the flag holds the reading to both rows unedited: one reading
 *  of the thresholds for the flag's value and its wording, so the two
 *  cannot disagree about whether the figure is edited. */
export function visibilityFigures(t: VisibilityThresholds): { firesSm: number; publishedSm: number; both: boolean } {
  const firesSm = t.visibilityCautionSm;
  const publishedSm = t.published?.visibilityCautionSm ?? firesSm;
  const both = t.visibilityRow === 'both' && publishedSm === VISIBILITY_ROWS.both.sm;
  return { firesSm, publishedSm, both };
}

/** Which of 105.17's minimums a surface reading is under, for the flag's
 *  value, when the flag holds it to both rows and the figure is unedited: a
 *  plain comparison of the reading with the section's two figures, nothing
 *  more. Each is named by its figure and the exits it is for, where it
 *  read "under both rows" and "under the 5 SM row, at or above the 3 SM
 *  row" until 2026-12-04 (the maintainer: "improve the 'under both rows'
 *  language to be clearer"): a reader who has not seen the section's table
 *  has no rows. Under 3 SM is under the minimum whatever the exit; from 3
 *  to under 5 SM it is under the one for exits in the 5 SM row, which at
 *  this DZ start at `EXIT_ROW_FROM_FT_AGL`. Null when the flag uses one
 *  row, or an edited figure, whose wording names the one figure it fires
 *  at. */
export function visibilityRowsUnder(t: VisibilityThresholds, readingSm: number): string | null {
  const { firesSm, publishedSm, both } = visibilityFigures(t);
  if (!both || firesSm !== publishedSm) return null;
  if (readingSm < LOW_ROW_SM) return `under the ${LOW_ROW_SM} SM minimum for any exit altitude`;
  if (readingSm < HIGH_ROW_SM) return `under the ${HIGH_ROW_SM} SM minimum for exits at or above ${EXIT_ROW_FROM_FT_AGL} ft AGL`;
  return null;
}

/** Which figure the visibility flag fires at, as a predicate for "the flag"
 *  or "this flag", read from the thresholds the flag uses: the profile's
 *  published figure, or one edited in Settings on Licensed. The edited
 *  figure prints as typed: rounded, an edit of 3.04 would read "below 3 SM"
 *  while a 3 SM report raised the flag. A published figure is called a row
 *  only if it is one of the section's; the 5 SM figure is both rows only
 *  when the profile says so (`visibilityRow`), since the 5 SM row alone
 *  fires at the same figure. `onCitationsPage` words the DZ fact's
 *  attribution for the page that asks its confirmation. */
export function visibilityFigure(t: VisibilityThresholds, opts: { onCitationsPage?: boolean } = {}): string {
  const { firesSm, publishedSm, both } = visibilityFigures(t);
  const isRow = Object.values(VISIBILITY_ROWS).some((r) => r.sm === publishedSm);
  if (firesSm !== publishedSm) {
    const inPlaceOf = both
      ? `both rows it otherwise holds the reading to (${HIGH_ROW_SM} SM and ${LOW_ROW_SM} SM)`
      : `${isRow ? `the ${publishedSm} SM row` : `${publishedSm} SM`} it otherwise uses`;
    return `fires below ${firesSm} SM, as edited in Settings, in place of ${inPlaceOf}.`;
  }
  if (both) {
    const fact = opts.onCitationsPage ? HOP_AND_POP_FACT.sentenceOnCitations : HOP_AND_POP_FACT.sentence;
    return (
      `holds the surface reading to both rows, ${HIGH_ROW_SM} SM (a full-altitude exit) and ${LOW_ROW_SM} SM (a hop-and-pop), ` +
      `and says which it is under. ${fact}`
    );
  }
  return isRow ? `holds the surface reading to the ${publishedSm} SM row.` : `fires below ${publishedSm} SM.`;
}

/** The flag's guidance: the rule, then the figure it fires at. */
export function visibilityGuidance(t: VisibilityThresholds, opts: { onCitationsPage?: boolean } = {}): string {
  return `${VISIBILITY_RULE} This flag ${visibilityFigure(t, opts)}`;
}

const STUDENT_WIND_KT = 12; // BSR 2-1 H: 14 mph, rounded to whole knots

/** Licensed profile: nobody publishes a surface-wind limit for licensed
 *  jumpers, so no band is drawn and no flag fires. This number is NOT a limit:
 *  it is only the upper bound the Wind card scales its bar against where the
 *  reader has set a gust ceiling of their own and no wind limit (with no
 *  limit at all the card draws no bar, since 2026-12-04; with a wind limit
 *  of their own the bar scales to that). It was previously this dashboard's
 *  own 25 kt caution band, which fired a flag nobody could check. */
const LICENSED_BAR_SCALE_KT = 25;

/** The indicated airspeed LSPC's planes fly on jump run, kt: the
 *  maintainer's figure of 2026-11-24 ("I believe it's typically 75-80kt",
 *  for the club's Cessna 182s). Not held to a published figure: no pilot's
 *  operating handbook for a 182 is on a host this project can read, and
 *  USPA's flight operations handbook needs a login (tried 2026-11-24). The
 *  Drift card's exit-separation box opens on the low end, since a slower
 *  plane covers the SIM's distance in more seconds, and #citations A7 asks
 *  an instructor to confirm it and whether the indicator reads knots. */
export const JUMP_RUN_AIRSPEED_KT = { low: 75, high: 80 } as const;
export const JUMP_RUN_AIRSPEED_FACT = dzFact({
  source: 'the maintainer',
  date: '2026-11-24',
  claim: `LSPC’s Cessna 182s typically fly jump run at about ${JUMP_RUN_AIRSPEED_KT.low} to ${JUMP_RUN_AIRSPEED_KT.high} kt indicated`,
  consequence: `so the airspeed box opens on ${JUMP_RUN_AIRSPEED_KT.low} kt`,
});

/** The one fact about this drop zone the Student profile's wind figures
 *  rest on, with its source and date, so the card, the flag, and the
 *  `#citations` asks all say the same thing and move together when an
 *  instructor confirms it (A1). Not an instructor's sign-off. */
// Whose word it is: LSPC's rigger coordinator's, which the maintainer
// confirmed with them on 2026-10-26; she does not speak for LSPC (her word,
// 2026-12-08, naming the role on the page: "sure").
export const STUDENT_ROUND_RESERVE_FACT = dzFact({
  source: 'LSPC’s rigger coordinator, as confirmed by the maintainer',
  date: '2026-10-26',
  claim: 'no student rig at LSPC carries a round reserve',
  consequence: 'so it binds no student here',
});

const STUDENT: Thresholds = {
  windCautionKt: STUDENT_WIND_KT,
  // "Maximum", not "recommends": BSR 2-1 H states a maximum, and the [S]
  // marking makes it waiverable by an S&TA rather than advisory. The old
  // wording read as guidance a jumper could weigh, which is what the club
  // waiver document contradicted: it treats the figure as a limit needing
  // on-site approval to exceed. The canopy qualifier is the BSR's own: the
  // 14 mph figure is paired with ram-air canopies, 10 mph with round reserves.
  // The BSR states two figures and this profile can only act on one. Naming
  // the 10 mph round-reserve limit without saying the flag does not use it
  // left the card advertising a published limit nothing here checks, the same
  // "silence reads as an all-clear" failure the Licensed profile has a whole
  // standing note about. The app models no canopy type, so the honest move is
  // to keep both sourced figures and say which one the band and flag use.
  // That sentence is not written here: the About page builds it from
  // `windBandCaveat` (the card and the flag did until 2026-12-12, when the
  // maintainer moved the second figure to About alone), because it is about
  // the app's band, which Settings can move, and this one is about the BSR,
  // which it cannot. Whether to model canopy type waited on whether any student
  // rig here has a round reserve; the rigger coordinator's word on 2026-10-26 is
  // that none does (STUDENT_ROUND_RESERVE_FACT; docs/open-questions.md,
  // "Settled: the Student profile models no canopy type, and needs none"),
  // so the figure is named with that fact beside it and no canopy model is
  // built. An instructor's confirmation is still asked for on #citations
  // (A1).
  // The BSR's second figure, 10 mph on round reserves, was this text's
  // second sentence until 2026-12-12: at the maintainer's word ("y" to the
  // About page alone) no card or flag names it, and `windBandCaveat` below
  // keeps it for #about.
  windGuidance:
    'USPA BSR maximum ground winds for solo students: 14 mph (~12 kt) on ram-air canopies. An S&TA or Examiner may waive the requirement, by a written waiver.',
  windCitation: CITATIONS.uspaStudentWinds,
  // The guidance's last clause: that an S&TA or Examiner may waive it, is
  // 2-2's rule, not 2-1's. 2-1 carries the [S] marker; 2-2 B is what says the
  // marker means S&TA or Examiner, and 2-2 C that such a waiver is filed in
  // writing on USPA's form, with copies to the Regional Director and HQ, and
  // stands until rescinded. It read "may waive it on site", which made it
  // sound like a call on the day; 2-2 C's one exception to the written form
  // is the C/D deployment-altitude waiver, not this one. The waiver tiers cite it for the same
  // sentence, and this profile makes the same claim.
  windSecondaryCitation: CITATIONS.uspaWaivers,
  windLimitCitation: CITATIONS.uspaStudentWinds,
  windBandCaveat: {
    limitKt: mphToKt(10),
    appliesTo: 'solo students on round reserves',
    bandIs: { kt: 'the ram-air figure rounded down to whole knots', mph: 'the ram-air figure' },
    citation: CITATIONS.uspaStudentWinds,
    notHere: STUDENT_ROUND_RESERVE_FACT.sentence,
  },
  visibilityCautionSm: VISIBILITY_ROWS[VISIBILITY_ROW].sm,
  visibilityRow: VISIBILITY_ROW,
};

/**
 * Licensed jumpers. Both bands this profile used to flag on (17 kt watch,
 * 25 kt caution) were the dashboard's own, and its own guidance says no USPA
 * limit binds a licensed jumper, so the flag had no published trigger at any
 * level and no longer fires.
 *
 * The guidance sentence below is this profile's account of that absence, and
 * removing the flag must not remove it too: it names no number, so it is
 * checkable exactly as written (the BSR in `windCitation` is cited for the
 * absence, and the takeoff question is referred to the PIC, who holds it). It
 * therefore stands on the Wind card's observed half at any speed rather than waiting
 * for a trigger this profile no longer has, the treatment the winds-aloft and
 * density-altitude guidance got when their invented triggers were removed. A
 * licensed jumper in 60 kt of wind reads it there; nothing in this app flags
 * that wind for them unless they set their own limit in Settings.
 */
const LICENSED: Thresholds = {
  windCautionKt: LICENSED_BAR_SCALE_KT,
  windGuidance:
    'No USPA ground-wind limit for licensed jumpers: the BSR sets maximum ground winds for solo students and says for licensed skydivers they "are unlimited". Judge it on your canopy, currency, and the conditions, with the S&TA. ' +
    'Whether the load flies is the pilot in command’s call under the aircraft’s operating limitations, not USPA’s: ask the pilot.',
  // Cites the BSR for the absence of a limit, not the student limit: a reader
  // who follows the link should land on the section that shows the wind rule is
  // written for students.
  windCitation: CITATIONS.uspaLicensedWinds,
  // No published limit exists for licensed jumpers, so the card shows no band
  // and evaluateAdvisories raises no surface-wind flag for this profile,
  // unless the reader sets their own in Settings (`takesOwnLimits`).
  windLimitCitation: null,
  takesOwnLimits: true,
  visibilityCautionSm: VISIBILITY_ROWS[VISIBILITY_ROW].sm,
  visibilityRow: VISIBILITY_ROW,
};

/** Kept for tests / back-compat. */
export const DEFAULT_THRESHOLDS: Record<JumperClass, Thresholds> = {
  student: STUDENT,
  licensed: LICENSED,
};

/* ---- LSPC waivered wind limits (posted policy; all values in mph) ---- */

export type WaiverTierId = 'waiver:0-5' | 'waiver:6-10' | 'waiver:10-20' | 'waiver:21+';
export type WindProfileId = 'student' | 'licensed' | WaiverTierId;

export interface WaiverTier {
  id: WaiverTierId;
  label: string;
  windMph: number;
  gustMph: number;
}

export const WAIVER_TIERS: WaiverTier[] = [
  { id: 'waiver:0-5', label: '0–5 jumps', windMph: 15, gustMph: 16 },
  { id: 'waiver:6-10', label: '6–10 jumps', windMph: 16, gustMph: 18 },
  { id: 'waiver:10-20', label: '10–20 jumps', windMph: 18, gustMph: 19 },
  { id: 'waiver:21+', label: '21+ jumps', windMph: 18, gustMph: 20 },
];

/** What a METAR's gust is, beside a ceiling set on gusts over a longer
 *  window (the maintainer, 2026-12-09, "y", to a line in view beside the
 *  gust ceiling; the review of 2026-12-08, item 8). From FMH-1 5.4.4 and
 *  FAA-H-8083-28B 24.4.3.5.1 (`CITATIONS.fmh1Obs`, `faaMetarObs`), read that
 *  day: the last 10 minutes are examined, and a gust is reported only for a
 *  variation of 10 kt or more between peaks and lulls. A figure about the
 *  report, not a limit: it moves no flag. In the reader's unit, as every
 *  wind flag is. */
// The source's 10 kt printed to a tenth in mph (11.5): whole miles per hour
// would say 12, more than the rule asks.
const KT_TO_MPH = 1.150779;
export function metarGustNote(unit: SpeedUnit, ceilingWindowMin: number | null = 30): string {
  // The posted waiver counts gusts over 30 minutes; a reader's own ceiling
  // names no window, so beside it the note says only that a report can
  // miss gusts (the maintainer, 2026-12-11, "y": the note is about the
  // report, so it belongs beside any gust ceiling read against one).
  const tail = ceilingWindowMin != null ? `so it can miss gusts a ${ceilingWindowMin}-minute ceiling counts.` : 'so it can miss gusts.';
  return `A report gives a gust only when the wind over the last 10 minutes varies by ${unit === 'kt' ? '10 kt' : `${(10 * KT_TO_MPH).toFixed(1)} mph`} or more between peaks and lulls, ${tail}`;
}

/** The reading a profile's wind caution is held to: the higher of wind and
 *  gust, or the steady wind alone on a waiver tier (`windCautionSteadyOnly`).
 *  Null when the reading it needs is missing. */
export function windCautionReadingKt(t: Thresholds, speedKt: number | null, gustKt: number | null): number | null {
  if (t.windCautionSteadyOnly) return speedKt;
  if (speedKt == null && gustKt == null) return null;
  return Math.max(speedKt ?? -Infinity, gustKt ?? -Infinity);
}

/** A tier's label without its unit: "0–5" of "0–5 jumps". The header's
 *  row of tiers gives the unit once, in the words before them
 *  (ProfileSelector), and the cards' short profile label drops it. */
export const tierShortLabel = (label: string): string => label.replace(/ jumps$/, '');

function waiverThresholds(tier: WaiverTier): Thresholds {
  return {
    ...STUDENT,
    windCautionSteadyOnly: true,
    // The posted policy states one wind figure and one gust ceiling per tier;
    // both are transcribed as-is. The earlier "watch" band this used to derive
    // (posted limit − 3 mph) appears nowhere on the sign, so it is gone.
    //
    // Stored in knots, which is how they are compared against a METAR, but the
    // tiers are only one mph apart at the top of the table, so anything that
    // DISPLAYS these uses fmtLimitSpeed, or the 19 and 20 mph ceilings collide
    // at whole knots and the sign is misquoted. See domain/units.ts.
    windCautionKt: mphToKt(tier.windMph),
    gustCautionKt: mphToKt(tier.gustMph),
    // Not inherited from STUDENT. The posted policy waives "the wind limits
    // stated in the BSRs" without naming canopy type, and whether that
    // reaches the 10 mph round-reserve figure is the club's call, asked in
    // A5 on the citations page and moot while no student rig here carries
    // a round reserve (STUDENT_ROUND_RESERVE_FACT); the tier cards say
    // nothing about it.
    windBandCaveat: undefined,
    windGuidance:
      `LSPC waivered limit (students, ${tier.label}): max wind ${tier.windMph} mph, gusts under ${tier.gustMph} mph. ` +
      'Club policy: an excursion above the BSR wind limits is to be approved on site by at least a USPA instructor, with the S&TA consulted if available. Under SIM 2-2, a waiver of the student ground-wind BSR (marked [S]) is filed by an S&TA or Examiner, in writing.',
    windCitation: CITATIONS.lspcWaiver,
    // The tier's numbers are the club's, so the club document is the primary
    // citation. The guidance quotes the club's rule (an instructor approves on
    // site; the S&TA is recommended, not required) and then says what SIM 2-2
    // makes a waiver: filed by an S&TA or Examiner, in writing. It used to fold
    // the two together as "requires on-site approval by a USPA instructor;
    // consult the S&TA", which cited 2-2 for a mechanism 2-2 does not set and
    // turned the club's recommendation into an order.
    windSecondaryCitation: CITATIONS.uspaWaivers,
    windLimitCitation: CITATIONS.lspcWaiver,
  };
}

export function resolveThresholds(id: WindProfileId): Thresholds {
  if (id === 'student') return STUDENT;
  if (id === 'licensed') return LICENSED;
  const tier = WAIVER_TIERS.find((t) => t.id === id);
  return tier ? waiverThresholds(tier) : STUDENT;
}

/** A USPA license, asked for under the Licensed profile. Nothing that sets
 *  a flag reads it: BSR 2-1 H sets no ground-wind limit for any license, so
 *  the wind limits are the profile's alone. It moves one default, the drift
 *  card's Deploy box (`openingMinimum`), because 2-1 I sets a different
 *  minimum for A than for B, C, and D. */
export type License = 'A' | 'B' | 'C' | 'D';
export const LICENSES: readonly License[] = ['A', 'B', 'C', 'D'];

/** The license the Licensed profile assumes until a jumper picks one: A,
 *  whose 3,000 ft minimum is the higher, so a jumper who never picks is
 *  never opened below their own minimum. */
export const DEFAULT_LICENSE: License = 'A';

/** Validate a stored license; anything unknown is DEFAULT_LICENSE. */
export function toLicense(raw: string | null): License {
  return LICENSES.includes(raw as License) ? (raw as License) : DEFAULT_LICENSE;
}

/** The BSR 2-1 I minimum container-opening altitude (ft AGL) for a student
 *  (`null`) or a license holder, and whom it binds, worded for the drift
 *  card. 2-1 I reads "All students and A-license holders: 3,000 feet AGL",
 *  "B-license holders: 2,500 feet AGL", "C- and D-license holders: 2,500
 *  feet AGL [S] (waiverable to no lower than 2,000 feet AGL)". The card's
 *  Deploy box opens on this figure; the dropdown goes lower, and the card
 *  says these are minimums, not targets. Tandem's 5,000 ft is not here: no
 *  profile is a tandem. */
export function openingMinimum(license: License | null): { ft: number; who: string } {
  if (license === null) return { ft: OPENING_ALTITUDES_FT_AGL.students, who: 'students' };
  return { ft: OPENING_ALTITUDES_FT_AGL[license], who: `${license}-license holders` };
}

/** Human label for a profile id, used in the UI. */
export function profileLabel(id: WindProfileId): string {
  // Named as the header selector names them: a waiver tier is a student
  // profile, and plain "Student" would not say whose limits are in force.
  if (id === 'student') return 'Student · USPA BSR';
  if (id === 'licensed') return 'Licensed';
  const tier = WAIVER_TIERS.find((t) => t.id === id);
  return tier ? `Student · LSPC waiver · ${tier.label}` : 'Student · USPA BSR';
}

/** The profile in as few words as name it, for the Wind card's
 *  subtitle beside the unit toggle: "Student · LSPC waiver 21+". "LSPC"
 *  stays: a bare "waiver" beside a student profile reads as a SIM 2-2
 *  waiver of the BSR, which the club's posted one may or may not be (open
 *  on #citations). */
export function profileShortLabel(id: WindProfileId): string {
  const tier = WAIVER_TIERS.find((t) => t.id === id);
  return tier ? `Student · LSPC waiver ${tierShortLabel(tier.label)}` : profileLabel(id);
}

/** Every profile id, for validating one read back from storage. */
export const WIND_PROFILE_IDS: readonly WindProfileId[] = ['student', 'licensed', ...WAIVER_TIERS.map((t) => t.id)];

/** The reader's Settings values, per profile, as App keeps and stores them. */
export type Overrides = Partial<Record<WindProfileId, Partial<Thresholds>>>;

/** Sanitize persisted threshold overrides. localStorage is user-writable, so a
 *  corrupt or tampered value (a string where a number belongs, an unknown
 *  profile key) would silently break threshold comparisons. Keep only entries
 *  under valid profile ids whose values are finite numbers for the limits
 *  Settings offers on that profile (`isEditable`), on a profile Settings is
 *  open on (`takesOwnLimits`); drop everything else. A stored value for any
 *  other field would change what a flag fires on with no row to see it and
 *  no "(edited)" mark anywhere. */
export function sanitizeOverrides(raw: unknown): Overrides {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {};
  const out: Overrides = {};
  for (const [id, entry] of Object.entries(raw)) {
    if (!WIND_PROFILE_IDS.includes(id as WindProfileId)) continue;
    if (typeof entry !== 'object' || entry === null || Array.isArray(entry)) continue;
    const base = resolveThresholds(id as WindProfileId);
    // Settings is closed to every student profile, so a value stored for one
    // before that (or by hand) is dropped rather than left to move a flag.
    if (!base.takesOwnLimits) continue;
    const clean: Partial<Thresholds> = {};
    for (const [key, value] of Object.entries(entry as Record<string, unknown>)) {
      if (!(EDITABLE_LIMIT_KEYS as string[]).includes(key)) continue;
      if (!isEditable(base, key as EditableLimit)) continue;
      const ownKey = isOwnLimitKey(base, key as EditableLimit);
      // An own limit has no published value to share a type with, and is
      // held to the range the field accepts.
      const baseValue = ownKey ? 0 : (base as unknown as Record<string, unknown>)[key];
      if (typeof baseValue !== 'number' || typeof value !== 'number' || !Number.isFinite(value)) continue;
      // What the field accepts (`editableRange`), so neither rewrites a
      // value the other kept.
      const range = editableRange(base, key as EditableLimit);
      if (value < range.min || value > range.max) continue;
      (clean as Record<string, number>)[key] = value;
    }
    if (Object.keys(clean).length > 0) out[id as WindProfileId] = clean;
  }
  return out;
}
