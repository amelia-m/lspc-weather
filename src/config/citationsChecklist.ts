import type { AdvisoryLevel, Citation } from '../domain/types';
import { FLIGHT_CATEGORY_LEVEL, LEVEL_LABEL, OVERCAST_LEVEL, THUNDERSTORM_GUIDANCE } from '../domain/advisories';
import {
  CITATIONS,
  DEFAULT_THRESHOLDS,
  FAR_91155_ROWS,
  FLIGHT_CATEGORY_GUIDANCE,
  flightCategoryComparisonText,
  JUMP_RUN_AIRSPEED_FACT,
  OPENING_ALTITUDES_TEXT,
  STUDENT_ROUND_RESERVE_FACT,
  VISIBILITY_ROW,
  VISIBILITY_ROWS,
  visibilityGuidance,
  type VisibilityRow,
} from './thresholds';
import { SIM_EDITION, SIM_LAST_READ } from './readingLog';
import { METAR_STATION_OFFSET, SITE } from './site';

/** Where and when the SIM parts quoted below were read: every quote of the
 *  SIM on this page was checked against the online text on that date
 *  (readingLog.ts holds the fingerprints). scripts/simText.live.ts picks
 *  out the entries whose quotes it checks by this. */
export const SIM_READ = `the online SIM at uspa.org (the ${SIM_EDITION}), ${SIM_LAST_READ}`;

/**
 * The citations checklist: what the dashboard claims, what each cited source
 * says, and what a reader is asked to confirm. Rendered by CitationsPage and
 * formatted into a GitHub issue by domain/citationAnswers. Data, not
 * behaviour, which is why it lives beside thresholds.ts.
 *
 * Each entry is three things and nothing else: the claim as the dashboard
 * makes it today, what the cited source says (quoted, with where and when it
 * was read), and the questions a reader is asked to settle. Nothing here says
 * what the app used to claim or what changed; that reads as a changelog at
 * the DZ, and the reader has to work out which sentence is live. The commit
 * log and the pull requests carry the history.
 */

/** What a cited source says. `read` names where and when: "the SIM at
 *  uspa.org, 2026-09-22": because that is the whole claim being made: not
 *  "verified", but read there, then. Every source here is revised, so a
 *  reading without its date would overstate itself. `says` quotes or closely
 *  paraphrases the source and says nothing about the app. */
export interface Reading {
  read: string;
  says: string[];
}

export interface ChecklistEntry {
  id: string;
  title: string;
  /** The sentence the app attaches to this claim, quoted verbatim. */
  claim: string;
  value?: string;
  where: string;
  /** The citation(s) the dashboard attaches to the claim, rendered as the
   *  same links the cards show, so the reader lands on the section. */
  sources: Citation[];
  /** What the citation is cited for, when the link alone would mislead, an
   *  absence, or a sentence the source does not cover. */
  citesNote?: string;
  found?: Reading;
  /** What the reader is asked to confirm or decide, the things a document
   *  could not settle, because they are about how this DZ applies a rule. */
  asks: string[];
  /** A Part B entry: a call the app made with no source behind it, put to
   *  an instructor. It states what the app does, cites nothing, and takes
   *  no claim verdict (Correct, Wrong section, Wrong authority are rulings
   *  on a citation): only its questions are answered. */
  kind?: 'judgement';
  /** The key the reviewer's answers are stored under, when it is not `id`.
   *  An entry whose claim and questions follow a setting (A8, with
   *  `VISIBILITY_ROW`) has a key per wording, so a verdict given to one
   *  wording is not shown against another. */
  answerKey?: string;
  /** That entry's other wordings: answers given to one while it was in use
   *  are still the reviewer's ruling on it, so the page and the report keep
   *  them, under its figure, rather than drop them unseen. */
  otherWordings?: { answerKey: string; value: string }[];
}

/** A8's figure on a 105.17 row: the entry's `value`, and the label its
 *  answers to another row are reported under. On both rows the figure is the
 *  higher row's, and the flag's value says which rows the reading is under. */
const visibilityRowValue = (row: VisibilityRow): string =>
  row === 'both'
    ? `Flag fires below ${VISIBILITY_ROWS.both.sm} SM, and says which rows the reading is under`
    : `Flag fires below ${VISIBILITY_ROWS[row].sm} SM`;

/** Ordered by what a jumper could act on. */
export const CHECKLIST: ChecklistEntry[] = [
  {
    id: 'A1',
    title: 'Student ground-wind limit',
    claim:
      'USPA BSR maximum ground winds for solo students: 14 mph (~12 kt) on ram-air canopies. On round reserves the maximum is 10 mph. An S&TA or Examiner may waive the requirement, by a written waiver.',
    value: '14 mph, stored as 12 kt, the caution band',
    where: 'Wind card, and the Surface wind flag, with Student selected',
    sources: [CITATIONS.uspaStudentWinds, CITATIONS.uspaWaivers],
    citesNote: 'SIM 2-1 H for the figures; SIM 2-2 for who may waive them and that the waiver is written',
    found: {
      read: SIM_READ,
      says: [
        'Section 2-1 is the Basic Safety Requirements. 2-1 H, “Winds”: “Maximum ground winds — For all solo students [S] — 14 mph for ram-air canopies, 10 mph for round reserves.”',
        'The [S] marking means the requirement may be waived by an S&TA or Examiner (2-2 B).',
        '2-2 C: “Any waiver filed by an S&TA or Examiner except for the deployment altitude exception in 2-1 I.4. will be in writing on the waiver form”, with a copy to the USPA Regional Director and USPA Headquarters.',
      ],
    },
    asks: [
      'The flag fires at 12 kt, which is 14 mph rounded down to whole knots. Is rounding down the right direction for a limit a jumper reads off this card?',
      `The app has one Student profile and its band and flag use the 14 mph figure only; the About page names the 10 mph round-reserve figure, which no card or flag checks, and says, on ${STUDENT_ROUND_RESERVE_FACT.source}’s word of ${STUDENT_ROUND_RESERVE_FACT.date}, that ${STUDENT_ROUND_RESERVE_FACT.claim}. Is that so for every student rig?`,
    ],
  },
  {
    id: 'A2',
    title: 'Minimum opening altitudes',
    claim: `USPA BSR minimum container-opening altitudes: ${OPENING_ALTITUDES_TEXT}.`,
    where: 'Freefall drift / spot card. Also sets the Deploy dropdown default.',
    sources: [CITATIONS.uspaOpeningAltitude],
    found: {
      read: SIM_READ,
      says: [
        'BSR 2-1 I: “Tandem jumps: 5,000 feet AGL [E]; All students and A-license holders: 3,000 feet AGL [E]; B-license holders: 2,500 feet AGL [E]; C- and D-license holders: 2,500 feet AGL [S] (waiverable to no lower than 2,000 feet AGL).” [E] is waiverable by the Executive Committee, [S] by an S&TA or Examiner (2-2 B).',
        '2-2 C describes an S&TA waiving the deployment altitude “from 2,500 feet down to 2,000 feet”, and notes it is the one S&TA waiver that needs no written filing.',
      ],
    },
    asks: [
      'The Deploy box opens on the minimum itself: 3,000 ft for a student, and under Licensed the minimum for the license chosen in the header (A, so 3,000 ft, until one is picked). The card says to deploy above the minimum, not at it. Is the minimum the right default, or should it open higher?',
      'Is the tandem figure set by the SIM, by the manufacturer, or both? It is printed as a BSR minimum.',
    ],
  },
  {
    id: 'A3',
    title: 'Night jumps',
    claim:
      'Between sunset and sunrise, 14 CFR 105.19 requires the jumper to display a light visible for at least 3 statute miles, from open canopy until landing. USPA counts any jump between official sunset and sunrise as a night jump, and says participants should meet USPA B-licence requirements, see SIM 5-3.',
    where: 'Flags, between sunset and sunrise',
    sources: [CITATIONS.far10519, CITATIONS.uspaNightJumps],
    citesNote: '105.19 for the light; SIM 5-3 for the USPA sentence',
    found: {
      read: `${SIM_READ}; the eCFR (Title 14 current as of 2026-10-30), 2026-11-03`,
      says: [
        '14 CFR 105.19, in full: “(a) No person may conduct a parachute operation, and no pilot in command of an aircraft may allow a person to conduct a parachute operation from an aircraft between sunset and sunrise, unless the person or object descending from the aircraft displays a light that is visible for at least 3 statute miles. (b) The light required by paragraph (a) of this section must be displayed from the time that the person or object is under a properly functioning open parachute until that person or object reaches the surface.” It says nothing about licences.',
        'SIM 5-3 A: “Any jumps made between official sunset and official sunrise are considered night jumps.”',
        'SIM 5-3 B: participants “should meet all the requirements for a USPA B or higher license”. SIM 3-1 lists performing night jumps among the B licence’s privileges.',
        'BSR 2-1 G: “All student jumps must take place between official sunrise and sunset, except tandem jumps with students may take place between the start of official civil twilight in the morning until the end of official civil twilight in the evening.”',
      ],
    },
    asks: [
      'The reg says “sunset”; USPA says “official sunset”. The flag fires on the sunset the app computes for the DZ’s coordinates, the Sun card’s figure. Is that what the DZ treats as official sunset?',
    ],
  },
  {
    id: 'A4',
    title: 'No USPA wind limit for licensed jumpers',
    claim: DEFAULT_THRESHOLDS.licensed.windGuidance,
    where:
      'Wind card with Licensed selected: a standing note under the reading, at any wind speed. No surface-wind flag fires on this profile at any speed unless the jumper sets their own limit in Settings, which every surface calls theirs.',
    sources: [CITATIONS.uspaLicensedWinds],
    citesNote: 'cited for the absence of a limit',
    found: {
      read: SIM_READ,
      says: [
        'BSR 2-1 H states maximum ground winds “For all solo students”, then: “For licensed skydivers are unlimited.”',
      ],
    },
    asks: [
      'The second half, that takeoff limits belong to the aircraft and the pilot in command rather than to USPA, is cited to the same BSR section, which does not address it. Should it cite nothing and simply point at the pilot in command?',
      '“Unlimited” in the BSRs is not the same as “fine”. The card leaves the judgement to the jumper and the S&TA. Does that read correctly to an instructor?',
    ],
  },
  {
    id: 'A5',
    title: 'The BSR-excursion rule behind the club waiver',
    claim:
      'Club policy: an excursion above the BSR wind limits is to be approved on site by at least a USPA instructor, with the S&TA consulted if available. Under SIM 2-2, a waiver of the student ground-wind BSR (marked [S]) is filed by an S&TA or Examiner, in writing.',
    where:
      'Surface wind flag, with any LSPC waiver tier selected. The card carries the club-policy link behind that tier’s limit; this sentence reaches the reader only when the flag fires.',
    sources: [CITATIONS.lspcWaiver, CITATIONS.uspaWaivers],
    citesNote: 'the club policy for the sentence; SIM 2-2 for the waiver rule behind it',
    found: {
      read: `${SIM_READ}; and the club document as transcribed in docs/lspc-waivered-wind-limits.md, an undated photo of the posted sign, in this repository since 2026-07-04`,
      says: [
        'The club document: “All excursion from the wind limits stated in the BSRs shall be approved on site by at least a USPA instructor before sending a student up in wind conditions higher than stated in the BSR. It is recommended that the S&TA be consulted if available.”',
        'SIM 2-2, “Waivers to the Basic Safety Requirements”: each BSR is waiverable only by the full board “except for those BSRs designated as being waiverable by: S&TA or Examiner only [S]”. The student ground-wind BSR (2-1 H) carries [S].',
        'SIM 2-2 C: an S&TA waiver must be filed in writing on the USPA waiver form, with copies to the Regional Director and USPA Headquarters, and stands until rescinded or the drop zone changes ownership or location.',
      ],
    },
    asks: [
      'The club’s posted tiers are a standing waiver in the 2-2 sense. Has it been filed as one, and is the posted sign the current version?',
      `Does the waiver reach the BSR’s 10 mph round-reserve figure, or does that still bind a waivered student on a round reserve? Moot while ${STUDENT_ROUND_RESERVE_FACT.claim} (${STUDENT_ROUND_RESERVE_FACT.source}, ${STUDENT_ROUND_RESERVE_FACT.date}; A1 asks for confirmation); the waiver-tier cards say nothing about it.`,
    ],
  },
  {
    id: 'A6',
    title: 'General weather guidance',
    claim: `${THUNDERSTORM_GUIDANCE.station} For a report of a thunderstorm in the vicinity (VCTS): ${THUNDERSTORM_GUIDANCE.vicinity}`,
    where: 'Thunderstorm flag (observed) in Flags: the first sentence for a TS at the station, the second for a VCTS',
    // A new key since the claim took the vicinity sentence and two sources
    // (2026-12-11): a verdict on the at-station sentence alone is kept
    // under its wording, not shown against this one.
    answerKey: 'A6@2026-12-11',
    otherWordings: [{ answerKey: 'A6', value: 'Thunderstorms reported at the station: convective hazard for aircraft and canopies. (SIM 4-5 only)' }],
    sources: [CITATIONS.uspaWeather, CITATIONS.fmh1Obs, CITATIONS.faaMetarObs],
    citesNote: 'SIM 4-5 for the hazard; FMH-1 and FAA-H-8083-28B for what VC means in a report',
    found: {
      read: `${SIM_READ}; FMH-1 (FCM-H1-2019) and FAA-H-8083-28B in their linked PDFs, 2026-12-09`,
      says: [
        'FMH-1 8.5 (p. 8-4) reports a phenomenon in the vicinity of the station between 5 and 10 statute miles from the station; FAA-H-8083-28B 24.4.3.5.1 gives VCTS as thunderstorms within 5 to 10 SM.',
        'SIM 4-5 is “Weather”. Part B, “Hazardous Weather”, covers gust fronts, turbulence from gusty winds and thermals, thunderstorms generating spontaneously on calm hot humid days, and dust devils.',
        'Part A, “Determining Winds”, notes that winds-aloft reports are forecasts and can change at any time. Part C covers density altitude, including its effect on the aircraft, “slower and flatter rate of climb”, longer takeoff distances.',
      ],
    },
    asks: [
      'Should the density-altitude card cite SIM 4-5 C alongside FAA-P-8740-2 (A10)?',
      `A thunderstorm 5 to 10 statute miles from ${SITE.metarStation.id} can be over the drop zone, ${Math.round(METAR_STATION_OFFSET.distanceMi)} miles off, or farther from it than from the station. Does the vicinity sentence say enough about that, or should it name the distance to the DZ?`,
    ],
  },
  {
    id: 'A7',
    title: 'Exit separation and spotting in strong upper winds',
    claim:
      'Strong upper winds increase freefall drift and lengthen the spot: plan jump run and exit separation accordingly.',
    where:
      'Wind card (Winds aloft on the Pilots tab), standing note under the table, at any wind speed. Since 2026-11-24 the Freefall drift / spot card also works the section’s two distances into seconds between exits, from a jump-run bearing and an indicated airspeed the reader can change and the forecast wind at exit altitude',
    sources: [CITATIONS.uspaSpotting, CITATIONS.uspaCategoryF],
    citesNote: 'SIM 4-7 C for the distances; USPA’s Category F page for its table of them as seconds',
    found: {
      read: SIM_READ,
      says: [
        'SIM 4-7 C, “Exit Separation on Jump Run”: “On days with strong upper headwinds, allow more time between groups on the same pass to get sufficient horizontal separation over the ground.”',
        'It gives distances: “Provide at least 1,000 feet of ground separation between individuals jumping solo.” and “Provide at least 1,500 feet of ground separation between small groups, adding more as the size of the groups increase.” It gives no figure for larger groups.',
        'It also says that slower-falling groups, having longer exposure to upper headwinds, exit before faster-falling groups when jump run is into the wind.',
        'USPA’s Category F page (its online ground school, read 2026-12-01), under “Exit Separation”: “Many drop zones post in the aircraft a chart of calculated separation times based on the aircraft’s ground speed.” Its table gives seconds for 1,000 ft between individuals and 1,500 ft between groups at ground speeds from 115 down to 50 knots: 8 and 12 seconds at 75 knots.',
      ],
    },
    asks: [
      'The drift card turns the 1,000 ft and 1,500 ft figures into seconds between exits (distance over the plane’s ground speed, rounded up, so a second longer than USPA’s Category F table in some of its cells). Is that how separation is counted at LSPC, and is anything the club teaches about it missing or contradicted?',
      `${JUMP_RUN_AIRSPEED_FACT.sentenceOnCitations} Is that so for each of the club’s planes, and does the airspeed indicator read knots or mph?`,
    ],
  },
  {
    id: 'A11',
    title: 'Who chooses the spot',
    claim:
      'Rough estimate only: the winds are a model forecast, and choosing the exit point is the spotter’s job, not this card’s.',
    where: 'Freefall drift / spot card, the note under the estimate',
    sources: [CITATIONS.uspaSpottingWho],
    found: {
      read: SIM_READ,
      says: [
        'SIM 4-7 A, “Why Spotting is Important”: “Choosing the correct exit point and guiding the pilot to it (spotting) helps fulfill each skydiver’s responsibility to land in an appropriate clear area. Jumpers must demonstrate basic spotting abilities prior to obtaining the USPA A license.” It calls those doing it “spotters”.',
        'SIM 4-7 B: “According to FAR 105.5, the jumper and the pilot are jointly responsible for making sure plane traffic is clear before jumping.” And: “The pilot communicates the final OK for exit either with a light system or verbally.”',
        'SIM 5-3, on night jumps: “One senior member should be designated as jumpmaster for each pass and be responsible for accounting for all members of that pass once everyone has landed.”',
      ],
    },
    asks: [
      'Who spots at this DZ: each group for itself, one spotter for the pass, an instructor for students? SIM 4-7 A covers both a jumper or group and a whole pass. Should the card name the role?',
    ],
  },
  {
    id: 'A12',
    title: 'Student canopy exit weights',
    claim:
      'Performance Designs’ maximum exit weight for each Navigator size and category, compared with an exit weight of body weight plus gear (about 32 lb for a student rig); PD gives its Student figures mainly to help instructors choose a student’s canopy.',
    where: 'Exit weight & wing loading card, Jumpers tab',
    sources: [CITATIONS.pdNavigator, CITATIONS.pdWingLoadingGuide],
    citesNote: 'the chart for the figures (the maintainer’s transcription; it did not open under an automated check from here); CN-0089 for what they mean',
    found: {
      read: 'the maintainer’s transcription of PD’s chart (text and a screenshot that agree), 2026-10-08; and CN-0089 Rev. 0 as performancedesigns.com served it, 2026-10-08',
      says: [
        'Navigator Wing Loading Chart, TABLE-0122 Rev.A: for each size (200 to 300 sq ft), a figure in pounds and kilograms for Student, Novice, Intermediate, Advanced, Expert, and Max. Footnote: “Numbers are the Recommended Maximum Exit Weight in pounds / (KG) for that skillset”.',
        'Student column, lb: 200 → 140, 220 → 176, 240 → 216, 260 → 255, 280 → 270, 300 → 290.',
        'CN-0089: “The weights listed in the sizing charts are the maximum exit weights for each category, not the recommended weights.” On Student: “These jumpers rely on their instructors to choose the appropriate canopy for them, so the sizing information we provide for this category is mainly to help instructors make those decisions.” Max is the “never exceed” limit, and “VLC” means “varies with landing conditions”.',
      ],
    },
    asks: [
      'Are the club’s student canopies all Navigators, and in which sizes (the card offers 200, 220, 260, and 280)?',
      'Is 32 lb, one Navigator 260 rig weighed, close enough for every student rig until a table of rig weights replaces it?',
      'Does the club hold students to PD’s Student column, or to a figure of its own?',
    ],
  },
  {
    id: 'A8',
    title: 'Flight visibility and clearance from cloud',
    // The flag's own wording and figure, for the row in use (VISIBILITY_ROW);
    // the DZ fact's attribution worded for this page, which is where the
    // confirmation is asked, rather than sending the reader here from here.
    claim: visibilityGuidance(
      { visibilityCautionSm: VISIBILITY_ROWS[VISIBILITY_ROW].sm, visibilityRow: VISIBILITY_ROW },
      { onCitationsPage: true },
    ),
    value: visibilityRowValue(VISIBILITY_ROW),
    where:
      'Visibility flag in Flags; the overcast flag, which gives the reported bases and the 105.17 rows below cloud; and the note under the flight category on the Ceiling & sky card, which prints both altitude rows.',
    sources: [CITATIONS.far10517],
    found: {
      read: 'the eCFR (Title 14 current as of 2026-10-30), 2026-11-03',
      says: [
        '“No person may conduct a parachute operation, and no pilot in command of an aircraft may allow a parachute operation to be conducted from that aircraft — (a) Into or through a cloud, or (b) When the flight visibility or the distance from any cloud is less than that prescribed in the following table.”',
        'The table, in full. 1,200 ft or less above the surface regardless of the MSL altitude: 3 SM; 500 ft below, 1,000 ft above, 2,000 ft horizontal. More than 1,200 ft above the surface but less than 10,000 ft MSL: 3 SM; 500 ft below, 1,000 ft above, 2,000 ft horizontal. More than 1,200 ft above the surface and at or above 10,000 ft MSL: 5 SM; 1,000 ft below, 1,000 ft above, 1 mile horizontal.',
        'Brown’s Airport is at 1,182 ft MSL, so a 10,000 ft AGL exit is above 10,000 ft MSL, in the 5 SM / 1 mile row; the freefall passes into the 3 SM row on the way down.',
      ],
    },
    asks: VISIBILITY_ROWS[VISIBILITY_ROW].asks,
    answerKey: VISIBILITY_ROWS[VISIBILITY_ROW].answerKey,
    otherWordings: (Object.keys(VISIBILITY_ROWS) as VisibilityRow[])
      .filter((row) => row !== VISIBILITY_ROW)
      .map((row) => ({ answerKey: VISIBILITY_ROWS[row].answerKey, value: visibilityRowValue(row) })),
  },
  {
    id: 'A9',
    title: 'Flight category',
    // The flag's words: its guidance, then under IFR or LIFR the comparison
    // it prints in the report's figures, with this page's band labels in
    // their place (the maintainer, 2026-11-03: make the flag print it). The
    // broken-layer sentence is in the flag only when the ceiling layer is
    // broken; here it is shown.
    claim: `${FLIGHT_CATEGORY_GUIDANCE} Under IFR or LIFR the flag adds, in the report’s figures: ${flightCategoryComparisonText(
      { visibility: 'A visibility in the IFR or LIFR band', ceiling: 'A ceiling in the IFR or LIFR band', broken: true },
    )} (The last sentence only when the ceiling layer is broken.)`,
    value: 'MVFR is a watch; IFR and LIFR a caution',
    where:
      'Flight-category flag in Flags, the category pill on the Ceiling & sky card, and that card’s note below VFR, which prints 105.17’s rows and every row of 91.155’s table.',
    sources: [CITATIONS.aimFlightCategory, CITATIONS.far91155, CITATIONS.far10517],
    citesNote:
      'the AIM for the categories, 91.155 for the pilot’s minimums the second sentence names, 105.17 for the comparison’s rows. The opening altitude the comparison holds the ceiling to is A2’s figure (BSR 2-1 I), which the flag links beside these; the level (watch or caution) cites nothing, since no source grades the categories.',
    found: {
      read: 'the AIM on faa.gov (Change 3, effective 2026-07-09), 2026-09-23; the eCFR (Title 14 current as of 2026-10-30), 2026-11-03',
      says: [
        'AIM 7-1-7, Categorical Ceiling and Visibility Conditions: “LIFR (Low IFR). Ceiling less than 500 feet and/or visibility less than 1 mile. IFR. Ceiling 500 to less than 1,000 feet and/or visibility 1 to less than 3 miles. MVFR (Marginal VFR). Ceiling 1,000 to 3,000 feet and/or visibility 3 to 5 miles inclusive. VFR. Ceiling greater than 3,000 feet and visibility greater than 5 miles; includes sky clear.”',
        'The AIM says the terms describe “either reported or forecast general ceiling and visibility conditions”.',
        `14 CFR 91.155 (a): “no person may operate an aircraft under VFR when the flight visibility is less, or at a distance from clouds that is less, than that prescribed for the corresponding altitude and class of airspace in the following table”. Its rows for aircraft other than helicopters, as the card prints them: ${FAR_91155_ROWS}`,
      ],
    },
    asks: [
      'The app’s bands: a 3,000 ft ceiling or exactly 5 SM is MVFR; 1,000 ft or 3 SM is MVFR rather than IFR; the overall category is the worse of the two. Do those match the definitions above?',
      'A report with no sky group, or a broken layer with no measured height (BKN///), gets no VFR label: visibility alone can make it MVFR, IFR, or LIFR, but VFR needs a ceiling. Does that read correctly to a pilot?',
      'The comparison the flag prints under IFR or LIFR is the app’s reading of the figures in A8 and A2, not a source’s: a visibility in those bands against the lowest row of 105.17’s table, a ceiling in them against the lowest opening altitude in BSR 2-1 I and 105.17’s cloud rules, with a broken layer’s gaps as the caveat. Is that reading right, and is the broken-layer sentence the right caveat? Read together, do the two leave any jump open under an IFR or LIFR reading?',
      'Which rows of 91.155 apply to the climb and the jump run depends on the airspace over the DZ, which the app does not read; the sectional on the Pilots tab shows it. Which class is the jump plane in from the surface to exit altitude, and does any surface area of controlled airspace (91.155 (c) and (d)) reach the DZ?',
    ],
  },
  {
    id: 'A10',
    title: 'Density altitude and climb performance',
    claim:
      'High density altitude reduces a loaded jump plane’s climb performance: expect longer climbs to altitude.',
    where: 'Density altitude card, as a standing note under the figures, with the pamphlet’s definition (the headline) and its humidity advice. No flag fires on density altitude.',
    sources: [CITATIONS.faaDensityAltitude],
    found: {
      read: 'the linked PDF (FAA-P-8740-2, AFS-8, 2008 edition), 2026-09-23',
      says: [
        'An 8-page PDF whose cover reads “FAA–P–8740–2 • AFS–8 (2008) HQ-08561 Density Altitude”, in a FAASTeam event folder; the pamphlet says copies “may be downloaded or printed at http://FAASafety.gov”.',
        '“From the pilot’s point of view, therefore, an increase in density altitude results in the following: Increased takeoff distance. Reduced rate of climb. Increased TAS (but same IAS) on approach and landing. Increased landing roll distance.” And: “high density altitude has particular implications for takeoff/climb performance and landing distance”.',
        'It defines density altitude as “pressure altitude corrected for nonstandard temperature variations” and gives a rule-of-thumb chart rather than a coefficient; the chart’s rows work out to roughly 100–115 ft per °C.',
        'On humidity: “Humidity is not generally considered a major factor in density altitude computations because the effect of humidity is related to engine power rather than aerodynamic efficiency”; when it is high, “add 10 percent to your computed takeoff distance and anticipate a reduced climb rate”.',
      ],
    },
    asks: [
      'The headline is the dry figure, by the pamphlet’s definition, worked with the NWS Density Altitude calculator’s formulas; the figure with the dew point folded in is a row under it. Is the headline the figure the pilot in command would compare their own against?',
      'The note quotes the pamphlet’s advice for high humidity (add 10 percent to takeoff distance) at any humidity, since the pamphlet sets no level for “high”. Is that the right way to carry it?',
    ],
  },
  {
    id: 'A13',
    title: 'Density altitude arithmetic',
    claim:
      'Both density-altitude figures are worked with the National Weather Service calculators’ formulas: the altimeter setting reduced to the station pressure at the field, the pressure altitude from that station pressure, then the density altitude from the station pressure and the temperature (the headline) or the virtual temperature (the With humidity row).',
    where: 'Density altitude card: the headline and its Pressure altitude, Station pressure, and With humidity rows.',
    sources: [CITATIONS.nwsDensityAltitude],
    found: {
      read: 'the NWS Density Altitude, Station Pressure, and Pressure Altitude calculator pages (weather.gov/epz/wxcalc_densityaltitude, wxcalc_stationpressure, wxcalc_pressurealtitude) and the formula sheets they link, 2026-10-09',
      says: [
        'The Density Altitude page asks for an air temperature, a station pressure, and a dew point, and computes the vapour pressure as e = 6.11 × 10^(7.5 × Td / (237.3 + Td)), the virtual temperature as Tv = T / (1 − (e / P_mb) × (1 − 0.622)), and the density altitude as 145366 × (1 − (17.326 × P_inHg / Tv)^0.235), with Tv in degrees Rankine.',
        'It has no input for leaving the dew point out.',
        'The Station Pressure page computes the station pressure from an altimeter setting and a station elevation h in metres as altimeter × ((288 − 0.0065 × h) / 288)^5.2561.',
        'The Pressure Altitude page computes (1 − (P_mb / 1013.25)^0.190284) × 145366.45 feet from a station pressure.',
      ],
    },
    asks: [
      'The pressure altitude is the standard atmosphere’s altitude for the station pressure, the reading of an altimeter set to 29.92, not the 1,000 ft per inch rule, which drifts from it away from 29.92 (at this field 54 ft at 30.50, 105 ft at 31.00). Is that the figure the pilot in command would start from?',
      // The distance as the cards print it, worked from the two points: it
      // was typed here as 12 miles while the cards said 11 (found 2026-12-02).
      `KPMV’s altimeter setting is reduced to the drop zone’s 1,182 ft, not KPMV’s own 1,204 ft. Is that right for a field ${Math.round(METAR_STATION_OFFSET.distanceMi)} miles from the station?`,
    ],
  },
];

/** The badge's word with its article, as B2 quotes it: "a Watch". */
const badge = (level: AdvisoryLevel): string => `a ${LEVEL_LABEL[level]}`;
/** The flight-category flag's levels under IFR and LIFR, worded once when
 *  they are the same level. */
const ifrLifr =
  FLIGHT_CATEGORY_LEVEL.IFR === FLIGHT_CATEGORY_LEVEL.LIFR
    ? `${badge(FLIGHT_CATEGORY_LEVEL.IFR)} under IFR or LIFR`
    : `${badge(FLIGHT_CATEGORY_LEVEL.IFR)} under IFR and ${badge(FLIGHT_CATEGORY_LEVEL.LIFR)} under LIFR`;

/** Part B of `#citations`: the app's own calls, for an instructor's
 *  judgement rather than a lookup. B1 is the one invented number still on
 *  screen (the bar scale, a table on the page). B2 is the two flag levels
 *  the app grades itself: no source grades the flight categories or an
 *  overcast, so the Watch and Caution on those flags are this app's word
 *  and colour, and the maintainer's review of 2026-11-03 left whether they
 *  sit with the no-verdict rule to the S&TA (docs/open-questions.md). Its
 *  level words are the flags' own constants, so the question cannot say
 *  one thing while the badges show another. */
export const JUDGEMENTS: ChecklistEntry[] = [
  {
    id: 'B2',
    kind: 'judgement',
    title: 'Flag levels',
    claim: `The Flight-category flag is ${badge(FLIGHT_CATEGORY_LEVEL.MVFR)} under MVFR and ${ifrLifr}. The Sky cover flag, on a reported overcast layer, is ${badge(OVERCAST_LEVEL)} at any height. Every other flag that fires on the latest report is a Caution, and a flag on the hourly forecast is a Forecast.`,
    value: `${LEVEL_LABEL[FLIGHT_CATEGORY_LEVEL.MVFR]} and ${LEVEL_LABEL[FLIGHT_CATEGORY_LEVEL.IFR]}: two words and two badge colours, the app’s own`,
    where:
      'Flags, on the Jumpers tab: the badge at the head of each flag and its colour. The flight-category flag is A9; the overcast flag cites 105.17 (A8) and fires on the layer alone.',
    sources: [],
    asks: [
      `No source grades the categories: AIM 7-1-7 defines them and attaches no severity, and 105.17 sets rows, not grades. The split, MVFR ${badge(FLIGHT_CATEGORY_LEVEL.MVFR)} and IFR or LIFR ${badge(FLIGHT_CATEGORY_LEVEL.IFR)}, is the app’s own reading that the IFR bands are the worse case. Should the flag carry one level at every category instead, and leave the weight to the figures it prints?`,
      `If one level: the neutral ${LEVEL_LABEL.info} badge, which no flag uses today, rather than ${LEVEL_LABEL.caution}? (If another, say which in the note.)`,
      `The Sky cover flag is ${badge(OVERCAST_LEVEL)} for an overcast at any height, since 105.17 bars a jump into or through cloud at any height. So an overcast at 800 ft shows one sky under two badges in two colours: ${LEVEL_LABEL[OVERCAST_LEVEL]} on the overcast, ${LEVEL_LABEL[FLIGHT_CATEGORY_LEVEL.IFR]} on the IFR category. Should the overcast flag take the flight-category flag’s level at the same ceiling?`,
      `The words are this app’s: ${LEVEL_LABEL.watch} and ${LEVEL_LABEL.caution} are not NWS products (an NWS watch is a forecast product with a definition of its own) and not SIM terms. Do they read as the weight of a reported condition, and not as a verdict on jumping? If other words would serve, say which in the note.`,
    ],
  },
];

/** Every entry the page takes answers on, Part A then Part B, in the order
 *  the report prints them. */
export const REVIEW_ENTRIES: readonly ChecklistEntry[] = [...CHECKLIST, ...JUDGEMENTS];
