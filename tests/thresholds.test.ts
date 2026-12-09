import { describe, expect, it } from 'vitest';
import type { Citation } from '../src/domain/types';
import { fmtLimitSpeed } from '../src/domain/units';
import { VISIBILITY_ROW, VISIBILITY_ROWS,
  CITATIONS,
  DEFAULT_LICENSE,
  LICENSES,
  LOWEST_OPENING_ALTITUDE_FT_AGL,
  OPENING_ALTITUDES_FT_AGL,
  OPENING_WAIVER_FLOOR_FT_AGL,
  openingMinimum,
  toLicense,
  isSimSectionUrl,
  resolveThresholds,
  WAIVER_TIERS,
  type WindProfileId,
  STUDENT_ROUND_RESERVE_FACT,
} from '../src/config/thresholds';
import { CHECKLIST } from '../src/config/citationsChecklist';

describe('the opening-altitude table', () => {
  it('is one source for the floor, the label, A2 and the comparison', () => {
    // The floor is the waiver's, below every minimum in the table, and the
    // figure the comparison and the Deploy box take is derived from both.
    expect(OPENING_WAIVER_FLOOR_FT_AGL).toBeLessThan(Math.min(...Object.values(OPENING_ALTITUDES_FT_AGL)));
    expect(LOWEST_OPENING_ALTITUDE_FT_AGL).toBe(2000);
    expect(CITATIONS.uspaOpeningAltitude.ref).toContain('no lower than 2,000 ft');
    expect(CITATIONS.uspaOpeningAltitude.ref).toContain('tandem 5,000 ft');
    expect(CHECKLIST.find((e) => e.id === 'A2')?.claim).toContain('students & A-license 3,000 ft AGL, B-license 2,500 ft');
  });
});

describe('openingMinimum', () => {
  it('is the BSR 2-1 I minimum: 3,000 ft for students and A, 2,500 ft for B, C and D', () => {
    expect(openingMinimum(null)).toEqual({ ft: 3000, who: 'students' });
    expect(openingMinimum('A')).toEqual({ ft: 3000, who: 'A-license holders' });
    expect(openingMinimum('B')).toEqual({ ft: 2500, who: 'B-license holders' });
    expect(openingMinimum('C')).toEqual({ ft: 2500, who: 'C-license holders' });
    expect(openingMinimum('D')).toEqual({ ft: 2500, who: 'D-license holders' });
  });

  it('reads a stored license, and anything unknown as the default', () => {
    for (const l of LICENSES) expect(toLicense(l)).toBe(l);
    for (const raw of [null, '', 'a', 'E', 'licensed']) expect(toLicense(raw)).toBe(DEFAULT_LICENSE);
  });

  it('assumes, before a jumper picks, the license whose minimum no other license is above', () => {
    const highest = Math.max(...LICENSES.map((l) => openingMinimum(l).ft));
    expect(openingMinimum(DEFAULT_LICENSE).ft).toBe(highest);
  });
});

/* The citations are the product: the dashboard flags a condition and hands the
 * jumper the rule to check. These tests guard the three properties that make a
 * citation checkable: it has to point somewhere, it must not claim more
 * precision than the link delivers, and where no published rule sets the number
 * it must say so instead of borrowing someone else's authority. */

const entries = Object.entries(CITATIONS) as Array<[string, Citation]>;

/** The one citation that is not an outside document: the app's own thresholds,
 *  which link to the in-app page listing them for review. */

describe('CITATIONS', () => {
  it.each(entries)('%s links somewhere with a source and a ref', (_key, citation) => {
    expect(citation.source.trim()).not.toBe('');
    expect(citation.ref.trim()).not.toBe('');
    // An external authority must be reachable over https; the house-heuristic
    // citation deliberately points inward, because there is no outside document
    // to point at: that is the whole claim it makes.
    expect(citation.url).toMatch(/^https:\/\//);
  });

  it.each(entries)('%s carries a note saying where and when it was read', (_key, citation) => {
    // Every figure here began as an AI recollection; the note is what keeps
    // the UI honest (SourceLink renders it as the ⓘ tooltip). It says where
    // the section was read and on what date, never "verified": so a
    // citation without one would read as checked when nothing has said so.
    expect(citation.note?.trim()).toBeTruthy();
    // The date is the minimum a provenance claim needs: every source here is
    // revised, so "read" without "when" overstates itself. The club-policy
    // note has no document to have read; it dates its transcription instead
    // and says so, which is the same contract stated honestly.
    expect(citation.note, `${_key} note names no date`).toMatch(/\d{4}-\d{2}-\d{2}/);
  });
});

describe('isSimSectionUrl', () => {
  it('takes a link to a SIM section, and not the index or a malformed one', () => {
    expect(isSimSectionUrl('https://www.uspa.org/sim/2-1#1H')).toBe(true);
    expect(isSimSectionUrl('https://www.uspa.org/sim/3-1')).toBe(true);
    for (const url of ['https://www.uspa.org/sim', 'https://www.uspa.org/sim/', 'https://www.uspa.org/sim/2-1x', 'https://uspa.org/sim/2-1']) {
      expect(isSimSectionUrl(url), url).toBe(false);
    }
  });
});

/** Every link on uspa.org, by its parsed host. Every USPA citation in this
 *  app is a SIM citation, so any link on the site (a PDF mirror, a mistyped
 *  path, another subdomain) is held to the SIM shapes below and fails there,
 *  rather than being guessed at by its path and passing unseen. */
const onUspa = (url: string): boolean => {
  try {
    return /(^|\.)uspa\.org\.*$/.test(new URL(url).hostname);
  } catch {
    return false;
  }
};

describe('onUspa', () => {
  it('takes every uspa.org link, whatever its path or host form, and nothing else', () => {
    for (const url of [
      'https://www.uspa.org/sim/2-1#1H',
      'https://www.uspa.org/Portals/0/files/SIM.pdf',
      'https://www.uspa.org/sim2-1',
      'https://www.uspa.org./sim/2-1',
      'https://uspa.org/sim/2-1',
      'https://WWW.USPA.ORG../sim/2-1',
      'https://x@m.uspa.org:443/en/sim/2-1',
    ]) {
      expect(onUspa(url), url).toBe(true);
    }
    for (const url of ['https://notuspa.org/sim/2-1', 'https://www.ecfr.gov/current/title-14', 'not a url']) {
      expect(onUspa(url), url).toBe(false);
    }
  });
});

const USPA_ARTICLES = new Set([
  'https://www.uspa.org/staying-warm-and-safe-on-the-winter-jumps',
  'https://www.uspa.org/safety-check-winter-jumping',
]);

describe('USPA SIM citations', () => {
  const sim = entries.filter(([, c]) => onUspa(c.url));

  it('covers the SIM citations actually in the map', () => {
    expect(sim.length).toBeGreaterThan(0);
  });

  it.each(sim)('%s uses the repo-wide SIM URL shape', (_key, citation) => {
    // The section index, /sim/<section>, or /sim/<section>#<anchor> where the
    // anchor is the page's own part marker (section digit + part letter, e.g.
    // 1H for 2-1 H): no PDF mirrors or other shapes, which rot or 404.
    // One other shape since 2026-12-01: a category page of the online ground
    // school, which uspa.org files under the SIM ("Skydiver's Information
    // Manual > Skydive School", its own page title) and which has no part
    // anchors. The Drift card cites Category F's table of separation times,
    // and the daily SIM check holds that table's rows, which is the guard
    // against rot a part's fingerprint gives a section link.
    // And two Parachutist articles on jumping in the cold, named here one by
    // one (2026-12-09): a standing note under the Winds aloft temperatures
    // cites them, and the daily link check (scripts/pilotLinks.live.ts)
    // holds each to its own words, as it does the Canopy Risk Quotient page.
    if (USPA_ARTICLES.has(citation.url)) return;
    expect(citation.url).toMatch(
      /^https:\/\/www\.uspa\.org\/(sim(\/\d+-\d+(#\d+[A-Z][A-Za-z0-9]*)?)?|skydiveschool\/[a-h])$/,
    );
  });

  it.each(sim)('%s: a section link lands on the part it cites', (_key, citation) => {
    // Every section citation names a part in its ref ("BSR 2-1 H", "SIM 4-7 C"),
    // and the anchor must be that part: the digit is the section's own number
    // within its chapter and the letter the part. A link to the top of a long
    // section is what the anchors exist to avoid; a link to the wrong part is
    // worse than none.
    const m = /\/sim\/(\d+)-(\d+)#(\d+)([A-Z])/.exec(citation.url);
    if (!m) return;
    const [, , section, anchorSection, part] = m;
    expect(anchorSection).toBe(section);
    expect(citation.ref).toMatch(new RegExp(`\\b${m[1]}-${section} ${part}\\b`));
  });

  it.each(sim)('%s: the source string agrees with the URL it points at', (_key, citation) => {
    // The inconsistency this audit was for: a source reading "Section 2-1"
    // while the link drops the reader on the SIM contents page. Either the
    // source names the section the URL opens, or it names no section at all.
    const named = /Section (\d+-\d+)/.exec(citation.source)?.[1] ?? null;
    const linked = /\/sim\/(\d+-\d+)(?:#[^/]*)?$/.exec(citation.url)?.[1] ?? null;
    expect(named).toBe(linked);
  });

  it('says so in the note when it can only offer the SIM contents page', () => {
    // A generic link is allowed, guessing a section number for a claim nobody
    // has checked would send a jumper to the wrong rule while looking
    // authoritative: but it has to be visibly deliberate, not an oversight.
    for (const [key, citation] of sim) {
      // A ground-school page is a page of its own, not the contents page.
      if (isSimSectionUrl(citation.url) || /\/skydiveschool\/[a-h]$/.test(citation.url) || USPA_ARTICLES.has(citation.url)) continue;
      expect(citation.note, `${key} links to the SIM index without saying why`).toMatch(
        /not been identified/,
      );
    }
  });
});

describe('citations all point outside this app', () => {
  it('offers no in-app escape hatch for an unsourced number', () => {
    // There used to be an `appHeuristic` citation so a flag firing on a number
    // the app invented could still show a "Source:" line. That let an
    // untraceable threshold stay on the dashboard wearing an honest-looking
    // label. The flags that needed it were removed instead, and nothing here
    // may link inside the app again.
    for (const [key, c] of Object.entries(CITATIONS)) {
      expect(c.url, `${key} links inside the app`).toMatch(/^https:\/\//);
    }
  });
});

describe('wind-limit profiles', () => {
  const profiles: WindProfileId[] = ['student', 'licensed', ...WAIVER_TIERS.map((t) => t.id)];

  it.each(profiles)('%s cites a source from the CITATIONS map', (id) => {
    // Every profile's wind flag must be traceable; an inline one-off citation
    // would escape the consistency checks above.
    expect(Object.values(CITATIONS)).toContain(resolveThresholds(id).windCitation);
  });

  it('cites the club waiver, not the BSR, for the waivered tiers', () => {
    // The tier numbers come from the sign at the DZ, not from USPA, citing the
    // BSR there would credit USPA with limits it never set.
    for (const tier of WAIVER_TIERS) {
      expect(resolveThresholds(tier.id).windCitation).toBe(CITATIONS.lspcWaiver);
    }
  });

  it.each(profiles)('%s either cites a real source for its bands or shows none', (id) => {
    const cite = resolveThresholds(id).windLimitCitation;
    if (cite === null) return; // no published limit: the card draws no band
    expect(Object.values(CITATIONS)).toContain(cite);
  });

  it('shows no limit band for licensed, because nobody published one', () => {
    // 17/25 kt are the app's own numbers and the licensed guidance says USPA
    // sets no limit, so there is nothing to draw and nothing to cite. null is
    // the honest value; the card renders the observation alone, and
    // evaluateAdvisories reads the same null to withhold the flag.
    expect(resolveThresholds('licensed').windLimitCitation).toBeNull();
  });

  it('carries no threshold that no published source sets', () => {
    // These fields drove flags on numbers the app invented: an early "watch"
    // band under every wind limit, density altitude so many feet above the
    // field, so many minutes before sunset. The flags went, so the config
    // went with them: a tunable left behind for a flag that no longer exists
    // reads as a live control.
    const RETIRED = [
      'windWatchKt',
      'densityAltExcessWatchFt',
      'densityAltExcessCautionFt',
      'lastLoadWatchMin',
    ];
    for (const id of profiles) {
      const keys = Object.keys(resolveThresholds(id));
      for (const gone of RETIRED) {
        expect(keys, `${id} still carries ${gone}`).not.toContain(gone);
      }
    }
  });

  it('still carries the thresholds a published source does set', () => {
    // The counterpart to the test above: this sweep removes unsourced numbers,
    // not every number. The USPA student figure, the posted waiver wind and
    // gust limits and the 14 CFR 105.17 visibility floor all stay.
    expect(resolveThresholds('student').windCautionKt).toBe(12);
    // One of the two rows 14 CFR 105.17 publishes, whichever is in use.
    expect(resolveThresholds('student').visibilityCautionSm).toBe(VISIBILITY_ROWS[VISIBILITY_ROW].sm);
    expect([3, 5]).toContain(VISIBILITY_ROWS[VISIBILITY_ROW].sm);
    for (const tier of WAIVER_TIERS) {
      const t = resolveThresholds(tier.id);
      expect(t.windCautionKt).toBeCloseTo(tier.windMph * 0.868976, 5);
      expect(t.gustCautionKt).toBeCloseTo(tier.gustMph * 0.868976, 5);
    }
  });

  it('keeps the published sources for the bands that have one', () => {
    expect(resolveThresholds('student').windLimitCitation).toBe(CITATIONS.uspaStudentWinds);
    for (const tier of WAIVER_TIERS) {
      expect(resolveThresholds(tier.id).windLimitCitation).toBe(CITATIONS.lspcWaiver);
    }
  });

  it('carries no unsourced pilot-takeoff folklore in any profile guidance', () => {
    // A "~30–35 mph" figure for when pilots will not take off sat under a USPA
    // citation with no source at all; takeoff limits belong to the PIC and the
    // aircraft's operating limitations, not to USPA.
    for (const id of profiles) {
      const guidance = resolveThresholds(id).windGuidance;
      expect(guidance).not.toMatch(/30\s*[–-]\s*35/);
      expect(guidance).not.toMatch(/will not take off/i);
    }
  });

  it('gives the licensed profile guidance a reader can act on with no flag to carry it', () => {
    // The sweep that removed the invented 25 kt trigger must not have taken the
    // sourced CLAIM with it. Nothing flags surface wind for a licensed jumper,
    // so this sentence is the only thing the app has to say about their wind;
    // it has to name no threshold (nothing published one) and still refer the
    // reader somewhere real. SurfaceWindPanel prints it beside windCitation.
    const t = resolveThresholds('licensed');
    expect(t.windLimitCitation).toBeNull();
    expect(t.windGuidance).toMatch(/pilot in command|PIC/);
    expect(t.windGuidance).toMatch(/ask the pilot\./);
    // No number dressed up as a limit: the referral is the whole point.
    expect(t.windGuidance).not.toMatch(/\d+\s*(kt|mph)/);
    expect(t.windCitation).toBe(CITATIONS.uspaLicensedWinds);
  });

  it('keeps the two top waiver tiers distinguishable in both display units', () => {
    // The posted sign reads "gusts less than 19 mph" at 10–20 jumps and "less
    // than 20 mph" at 21+. Stored in knots those are 16.51 and 17.38, which
    // both print "17 kt" at whole knots: so selecting the tier you earned
    // changed nothing on screen and the card misquoted the sign it cites.
    const a = resolveThresholds('waiver:10-20');
    const b = resolveThresholds('waiver:21+');
    expect(a.gustCautionKt).not.toBe(b.gustCautionKt);
    for (const unit of ['kt', 'mph'] as const) {
      expect(fmtLimitSpeed(a.gustCautionKt!, unit)).not.toBe(fmtLimitSpeed(b.gustCautionKt!, unit));
    }
    // In mph the display lands back on the sign's own whole numbers.
    expect(fmtLimitSpeed(a.gustCautionKt!, 'mph')).toBe('19 mph');
    expect(fmtLimitSpeed(b.gustCautionKt!, 'mph')).toBe('20 mph');
  });

  it('does not cite the student wind limit at licensed jumpers', () => {
    // The licensed guidance says no USPA wind limit binds them; pointing at a
    // citation labelled "student ground-wind limits" contradicted the text.
    expect(resolveThresholds('licensed').windCitation).toBe(CITATIONS.uspaLicensedWinds);
    expect(resolveThresholds('student').windCitation).toBe(CITATIONS.uspaStudentWinds);
  });
});

/* Every citation in the map should be reachable from the app. `uspaWaivers` was
 * added with a doc comment saying it was cited for the authority the club
 * exercises, and then not wired to anything, a citation nobody can reach is
 * research, not a source line. The flag half of this is in advisories.test.ts. */
describe('no citation is defined and then left unreachable', () => {
  it('cites the SIM waiver rule alongside club policy on the waiver tiers', () => {
    const t = resolveThresholds('waiver:0-5');
    expect(t.windCitation).toBe(CITATIONS.lspcWaiver);
    expect(t.windSecondaryCitation).toBe(CITATIONS.uspaWaivers);
    // The guidance sentence that second citation exists for.
    expect(t.windGuidance).toMatch(/excursion above the BSR wind limits/);
  });

  /* SIM 2-2 (read 2026-10-08): only an S&TA or Examiner (or the board) files a
   * waiver to an [S] BSR (B), in writing on USPA's form (C). The club rule is
   * an instructor's on-site approval, with the S&TA recommended. */
  it('keeps the club’s rule and SIM 2-2’s apart, and says a BSR waiver is written', () => {
    const tier = resolveThresholds('waiver:21+').windGuidance;
    expect(tier).toContain('Club policy: an excursion above the BSR wind limits is to be approved on site by at least a USPA instructor, with the S&TA consulted if available.');
    expect(tier).toContain('Under SIM 2-2, a waiver of the student ground-wind BSR (marked [S]) is filed by an S&TA or Examiner, in writing.');
    expect(tier).not.toMatch(/requires on-site approval|consult the S&TA\./);
    const student = resolveThresholds('student').windGuidance;
    expect(student).toContain('An S&TA or Examiner may waive the requirement, by a written waiver.');
    expect(student).not.toContain('on site');
  });

  it('leaves no citation in the map that nothing references', () => {
    // Scans the source for `CITATIONS.<key>`. The definitions themselves use a
    // bare key (`uspaWaivers: {`), so only real uses match, including the
    // profile fields in this file, which is how most citations reach a card. A
    // citation is only worth having if something renders it; one that nothing
    // reads is a claim the reader cannot reach, and its doc comment will
    // describe a source line that does not exist.
    const modules = import.meta.glob('../src/**/*.{ts,tsx}', {
      query: '?raw',
      import: 'default',
      eager: true,
    }) as Record<string, string>;
    // Comments are stripped first: a mention inside a doc comment is exactly
    // what a dead citation has, `uspaWaivers` was described as cited while
    // nothing rendered it: so matching prose would make this test agree with
    // the very claim it exists to check.
    const source = Object.values(modules)
      .join('\n')
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/^\s*\/\/.*$/gm, '');
    const unreferenced = Object.keys(CITATIONS).filter(
      (key) => !source.includes(`CITATIONS.${key}`),
    );
    expect(unreferenced, 'citations nothing in src/ renders').toEqual([]);
  });
});

/**
 * Two claims that must stay checkable at the source the app links to. Both
 * were flagged in review: a guidance sentence may not assert something the
 * linked section does not contain, and may not name a published limit this
 * app cannot act on without saying so.
 */
describe('guidance says only what its own citation carries', () => {
  it('does not print a jump count the linked night-jump section never states', () => {
    // SIM 5-3 B says "should meet all the requirements for a USPA B or higher
    // license". The 50-jump figure is in 3-1. The flag links to 5-3, so a
    // reader following it could not check the number.
    expect(CITATIONS.uspaNightJumps.url).toBe('https://www.uspa.org/sim/5-3#3A');
    expect(CITATIONS.uspaNightJumps.ref).not.toMatch(/50 jumps/);
  });

  /* BSR 2-1 H states 14 mph for ram-air canopies and 10 mph for round
   * reserves. The Student profile has one band and no canopy-type model, so it
   * acts on the first only. Naming the second without saying that left the
   * card advertising a limit nothing checks. */
  it('names the round-reserve limit and says the flag does not use it', () => {
    const t = resolveThresholds('student');
    expect(t.windGuidance).toMatch(/On round reserves the maximum is 10 mph\./);
    // Which figure the band uses is built from these, by the card and the
    // flag (windBandSentence), so an edited caution can be named as such.
    expect(t.windBandCaveat?.appliesTo).toBe('solo students on round reserves');
    expect(t.windBandCaveat?.bandIs).toEqual({ kt: 'the ram-air figure rounded down to whole knots', mph: 'the ram-air figure' });
    // And the band really is the ram-air figure, not the lower one.
    expect(resolveThresholds('student').windCautionKt).toBe(12);
  });

  /* Not the citation's: the club's own fact, said beside the BSR's figure
   * with its source and date, and pointing at the page that asks an
   * instructor to confirm it. One constant feeds the card and #citations. */
  it('carries the drop zone’s round-reserve fact, attributed and dated, from the one constant the asks use', () => {
    const t = resolveThresholds('student');
    expect(t.windBandCaveat?.notHere).toBe(STUDENT_ROUND_RESERVE_FACT.sentence);
    expect(STUDENT_ROUND_RESERVE_FACT.sentence).toContain(`(${STUDENT_ROUND_RESERVE_FACT.source}, ${STUDENT_ROUND_RESERVE_FACT.date}; confirmation asked on the citations page)`);
    expect(STUDENT_ROUND_RESERVE_FACT.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
