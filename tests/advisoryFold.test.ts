import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { AdvisoryPanel } from '../src/components/AdvisoryPanel';
import { evaluateAdvisories, firstSentences, guidanceParts } from '../src/domain/advisories';
import {
  FLIGHT_CATEGORY_GUIDANCE,
  LOWEST_OPENING_ALTITUDE_FT_AGL,
  OPENING_ALTITUDES_FT_AGL,
  VISIBILITY_ROWS,
  resolveThresholds,
  visibilityGuidance,
  withOverrides,
  type Thresholds,
  type VisibilityRow,
} from '../src/config/thresholds';
import { normalizeMetar } from '../src/domain/normalize';
import { METAR_FIXTURE } from '../src/api/fixtures/metar';
import type { Advisory, HourlyPoint, WeatherSnapshot } from '../src/domain/types';
import { GLOSSARY_KEYS, citesTerm, splitGlossaryTermsAcross } from '../src/config/simGlossary';

/* The flags' guidance in two parts (the maintainer, 2026-12-04, of four
 * flags at 60 to 110 words each: "keep the top line info with expandable
 * sections or links for details"). What a reader gets without a tap is the
 * flag, its figure, the report it was read from, the rule in a sentence and
 * every source; the rest of the guidance opens from the flag. */
const now = Date.parse('2025-06-27T13:30:00Z');
const hour = (hoursAhead: number, over: Partial<HourlyPoint>): HourlyPoint => ({
  time: now + hoursAhead * 3600_000,
  skyCoverPct: null,
  ceilingFtAgl: null,
  ceilingForecast: true,
  visibilityForecast: true,
  visibilitySm: null,
  windSpeedKt: null,
  windGustKt: null,
  windDirectionDeg: null,
  precipProbPct: null,
  thunderProbPct: null,
  precipAmountIn: null,
  tempC: null,
  ...over,
});
/** A report and forecast that trip every flag there is: wind and gusts
 *  over each limit, 2 1/2 SM, a thunderstorm, an overcast at 400 ft with a
 *  lower layer under it, after sunset, and a windy forecast. */
const current = normalizeMetar({
  ...METAR_FIXTURE[0],
  wspd: 14,
  wgst: 24,
  visib: 2.5,
  wxString: '+TSRA',
  clouds: [
    { cover: 'FEW', base: 200 },
    { cover: 'OVC', base: 400 },
  ],
  rawOb: 'KPMV 271320Z AUTO 19014G24KT 2 1/2SM +TSRA FEW002 OVC004 28/19 A2996',
});
const snapshot = {
  current,
  hourly: [hour(2, { windSpeedKt: 20, windGustKt: 28 }), hour(3, { windSpeedKt: 21, windGustKt: 30 })],
  daily: [],
  windsAloft: [],
  sun: { sunrise: now - 10 * 3600_000, sunset: now - 3600_000 },
  densityAltitude: null,
  taf: null,
} as unknown as WeatherSnapshot;
const flags = (t: Thresholds): Advisory[] => evaluateAdvisories(snapshot, t, now, 'kt');
const flag = (t: Thresholds, id: string): Advisory => {
  const a = flags(t).find((x) => x.id === id);
  if (!a) throw new Error(`no ${id} flag`);
  return a;
};
const STUDENT = resolveThresholds('student');
const WAIVER = resolveThresholds('waiver:21+');
const OWN = withOverrides(resolveThresholds('licensed'), { windCautionKt: 13, gustCautionKt: 20 });
const EDITED = withOverrides(WAIVER, { windCautionKt: 14, gustCautionKt: 20 });
const ALL_IDS = ['surface-wind', 'gust-limit', 'visibility', 'flight-category', 'overcast', 'thunderstorm', 'forecast-wind', 'forecast-gust', 'daylight'];

describe('a flag’s guidance in two parts', () => {
  it('covers every flag there is, and loses and repeats nothing: the lead and the rest are the guidance', () => {
    const seen = new Set<string>();
    for (const t of [STUDENT, WAIVER, OWN, EDITED]) {
      for (const a of flags(t)) {
        seen.add(a.id);
        const { lead, rest } = guidanceParts(a);
        expect([lead, rest].filter((part) => part !== '').join(' '), a.id).toBe(a.guidance);
        // The lead is whole sentences, never a cut one; the visibility
        // flag's is empty, its figure line saying the comparison.
        if (a.id === 'visibility') {
          expect(lead, a.id).toBe('');
          continue;
        }
        expect(lead.endsWith('.'), `${a.id}: ${lead}`).toBe(true);
        expect(lead.length, a.id).toBeGreaterThan(20);
      }
    }
    expect([...seen].sort()).toEqual([...ALL_IDS].sort());
  });

  // The maintainer, 2026-12-06, of a screenshot of the flag: the round
  // reserves line goes under Details, as it went into a fold on the Wind
  // card and the hourly chart the day before. By her dated fact it binds
  // no student here; the figure and that nothing checks it are still said.
  it('names no round-reserve figure on the student wind flag, in view or under Details', () => {
    // The maintainer, 2026-12-12: the About page alone says it (it was
    // under Details from 2026-12-06).
    const parts = guidanceParts(flag(STUDENT, 'surface-wind'));
    expect(parts.lead).not.toMatch(/round reserve/i);
    expect(parts.rest).not.toMatch(/round reserve/i);
    expect(parts.rest).not.toContain('nothing on this page flags');
    // What the fold still holds: which figure the band is, and the waiver rule.
    expect(parts.rest).toContain('The band and flag use');
    expect(parts.rest).toContain('An S&TA or Examiner may waive');
  });

  it('keeps in view whose limit the wind flag rests on, and on an edited or own limit the figure it fired at', () => {
    expect(guidanceParts(flag(STUDENT, 'surface-wind')).lead).toBe('USPA BSR maximum ground winds for solo students: 12.2 kt on ram-air canopies.');
    // A waiver tier's caution reads the steady wind alone (2026-12-09), and
    // this report's 14 kt is under 21+'s 15.6, so the steady wind is raised.
    const steadier = { ...snapshot, current: { ...current, wind: { ...current.wind, speedKt: 16 } } } as WeatherSnapshot;
    const waiverWind = evaluateAdvisories(steadier, WAIVER, now, 'kt').find((x) => x.id === 'surface-wind')!;
    expect(guidanceParts(waiverWind).lead).toBe('LSPC waivered limit (students, 21+ jumps): max wind 15.6 kt, gusts under 17.4 kt.');
    // No source set these figures, so the sentence saying which figure the
    // flag used comes first: the source's own would read as its cause.
    expect(guidanceParts(flag(EDITED, 'surface-wind')).lead).toBe('The band and flag use 14 kt, as edited in Settings, not a published figure.');
    expect(guidanceParts(flag(OWN, 'surface-wind')).lead).toBe('The band and flag use 13 kt, your own limit from Settings; no published source sets one for this profile.');
    // The source's account is still there, under Details.
    expect(guidanceParts(flag(OWN, 'surface-wind')).rest).toContain('No USPA ground-wind limit for licensed jumpers');
    expect(guidanceParts(flag(EDITED, 'surface-wind')).rest).toContain('LSPC waivered limit (students, 21+ jumps)');
    expect(guidanceParts(flag(OWN, 'gust-limit')).lead).toBe('Gusts are at or above the gust ceiling you set in Settings, which only you can check.');
  });

  it('says the visibility comparison in the flag’s figure line and folds all of its guidance; on one row or an edited figure the rule’s sentence stays', () => {
    // The maintainer, 2026-12-04, of the card with "under both rows" over
    // the rule's sentence: make the value clearer, and "can probably fold
    // the details".
    const both = flag(STUDENT, 'visibility');
    expect(both.value).toBe('2 1/2 SM at the surface, under the 3 SM minimum for any exit altitude');
    expect(guidanceParts(both).lead).toBe('');
    // All of it is a tap away: the rule, where the rows divide here, that
    // the reading is the surface's, and how the flag holds it.
    expect(guidanceParts(both).rest).toMatch(
      /^14 CFR 105\.17 requires at least 3 SM flight visibility below 10,000 ft MSL, and 5 SM at or above it\. From this DZ an exit at or above 8,818 ft AGL is in the 5 SM row\. This reading is the METAR’s surface visibility; the rule is flight visibility at altitude\. This flag holds the surface reading to both rows/,
    );
    expect(guidanceParts(both).rest).toContain('Hop-and-pop exits at LSPC');
    // A flag on one row, or on a figure edited in Settings, has the reading
    // alone as its value, so the rule's sentence is still in view.
    for (const t of [
      { ...STUDENT, visibilityRow: 'below-10000-msl' as VisibilityRow, visibilityCautionSm: VISIBILITY_ROWS['below-10000-msl'].sm },
      withOverrides(resolveThresholds('licensed'), { visibilityCautionSm: 4 }),
    ]) {
      const a = evaluateAdvisories(snapshot, t, now, 'kt').find((x) => x.id === 'visibility')!;
      expect(a.value).toBe('2 1/2 SM at the surface');
      expect(guidanceParts(a).lead).toBe('14 CFR 105.17 requires at least 3 SM flight visibility below 10,000 ft MSL, and 5 SM at or above it.');
    }
    // The wording of every row setting still opens with that sentence.
    for (const row of Object.keys(VISIBILITY_ROWS) as VisibilityRow[]) {
      const t = { ...STUDENT, visibilityRow: row, visibilityCautionSm: VISIBILITY_ROWS[row].sm };
      expect(visibilityGuidance(t), row).toMatch(/^14 CFR 105\.17 requires at least 3 SM flight visibility below 10,000 ft MSL, and 5 SM at or above it\. /);
    }
  });

  it('keeps in view, under IFR and LIFR, that the category is no jump rule and the two comparisons as figures, the students’ opening altitude beside the lowest', () => {
    // The maintainer, 2026-12-04: "y" to the two comparisons in view, "but
    // student opening minimum is higher"; then, of the card at 60 words,
    // "too big/wordy". The figures stay; whose they are opens from the flag.
    const { lead, rest } = guidanceParts(flag(STUDENT, 'flight-category'));
    expect(lead).toBe(
      'A label for the weather, not a jump rule. ' +
        'Visibility 2 1/2 SM is under 3 SM. ' +
        'The ceiling at 400 ft AGL is under 2,000 ft, the lowest opening altitude (students and A license: 3,000 ft).',
    );
    // The figures are the table's, not typed here twice.
    expect(OPENING_ALTITUDES_FT_AGL.students).toBe(3000);
    expect(OPENING_ALTITUDES_FT_AGL.A).toBe(OPENING_ALTITUDES_FT_AGL.students);
    expect(LOWEST_OPENING_ALTITUDE_FT_AGL).toBe(2000);
    // Under Details: what the category is, the pointer to 91.155, whose
    // figures the two are, and what follows from them.
    expect(rest).toMatch(/^The category is the FAA’s \(AIM 7-1-7\), from ceiling and visibility\. Below VFR, check the pilot’s basic VFR weather minimums, 14 CFR 91\.155/);
    expect(rest).toContain('3 SM is the lowest row of 14 CFR 105.17’s table, which has no airspace column.');
    expect(rest).toContain('2,000 ft AGL is the lowest minimum container opening altitude in BSR 2-1 I, and 3,000 ft its minimum for students and A-license holders.');
    expect(rest).toContain('14 CFR 105.17 bars a parachute operation into or through a cloud');
    // A broken ceiling's gaps qualify "every canopy opens above", and sit with it.
    const broken = normalizeMetar({ ...METAR_FIXTURE[0], rawOb: METAR_FIXTURE[0].rawOb.replace('BKN045', 'BKN008'), clouds: [{ cover: 'BKN', base: 800 }] });
    const ifr = evaluateAdvisories({ ...snapshot, current: broken, hourly: [] } as WeatherSnapshot, STUDENT, now, 'kt').find((a) => a.id === 'flight-category')!;
    expect(guidanceParts(ifr).lead).toBe(
      'A label for the weather, not a jump rule. The ceiling at 800 ft AGL is under 2,000 ft, the lowest opening altitude (students and A license: 3,000 ft).',
    );
    expect(guidanceParts(ifr).rest).toContain('A broken ceiling has gaps');
    // Under MVFR there is no comparison: the label's sentence alone.
    const mvfr = normalizeMetar({ ...METAR_FIXTURE[0], rawOb: METAR_FIXTURE[0].rawOb.replace('BKN045', 'BKN020'), clouds: [{ cover: 'BKN', base: 2000 }] });
    const m = evaluateAdvisories({ ...snapshot, current: mvfr, hourly: [] } as WeatherSnapshot, STUDENT, now, 'kt').find((a) => a.id === 'flight-category')!;
    expect(guidanceParts(m)).toEqual({ lead: 'A label for the weather, not a jump rule.', rest: FLIGHT_CATEGORY_GUIDANCE.slice(FLIGHT_CATEGORY_GUIDANCE.indexOf('The category is')) });
  });

  it('keeps in view that a forecast flag is the forecast, and the night rule', () => {
    expect(guidanceParts(flag(STUDENT, 'forecast-wind')).lead).toBe('The NWS hourly forecast for the drop zone, gusts included, is at or above 12 kt, the surface-wind caution, in these hours of the next 12.');
    expect(guidanceParts(flag(WAIVER, 'forecast-gust')).lead).toMatch(/^The NWS hourly forecast for the drop zone has gusts at or above 17\.4 kt, the LSPC waiver gust ceiling/);
    expect(guidanceParts(flag(STUDENT, 'daylight')).lead).toBe('Between sunset and sunrise, 14 CFR 105.19 requires the jumper to display a light visible for at least 3 statute miles, from open canopy until landing.');
  });

  it('keeps in view the cloud rule and a layer lower than the overcast, and folds nothing of a one-sentence flag', () => {
    const overcast = guidanceParts(flag(STUDENT, 'overcast'));
    // The rule in a sentence, then what the flag's figure does not show.
    expect(overcast.lead).toBe('14 CFR 105.17 bars parachute operations into or through a cloud. The lowest cloud reported is FEW at 200 ft, under the overcast.');
    expect(overcast.rest).toBe(
      'It requires staying at least 500 ft below cloud under 10,000 ft MSL, 1,000 ft at or above (the field is at 1,182 ft MSL). The overcast (OVC) layer was reported at 400 ft above KPMV.',
    );
    // With no lower layer, the rule alone.
    const alone = normalizeMetar({ ...METAR_FIXTURE[0], rawOb: 'KPMV 271320Z AUTO 19012G22KT 10SM OVC030 28/19 A2996', clouds: [{ cover: 'OVC', base: 3000 }] });
    const a = evaluateAdvisories({ ...snapshot, current: alone, hourly: [] } as WeatherSnapshot, STUDENT, now, 'kt').find((x) => x.id === 'overcast')!;
    expect(guidanceParts(a).lead).toBe('14 CFR 105.17 bars parachute operations into or through a cloud.');
    expect(guidanceParts(flag(STUDENT, 'thunderstorm')).rest).toBe('');
    // The waiver's gust flag folds one sentence: what a report's gust is
    // (2026-12-09), detail beside a figure the flag already shows.
    expect(guidanceParts(flag(WAIVER, 'gust-limit')).rest).toBe(
      'A report gives a gust only when the wind over the last 10 minutes varies by 10 kt or more between peaks and lulls, so it can miss gusts a 30-minute ceiling counts.',
    );
  });

  it('takes a stated lead only where the guidance starts with it, and the first sentence otherwise', () => {
    expect(guidanceParts({ guidance: 'One. Two. Three.', lead: 'One. Two.' })).toEqual({ lead: 'One. Two.', rest: 'Three.' });
    expect(guidanceParts({ guidance: 'One. Two. Three.' })).toEqual({ lead: 'One.', rest: 'Two. Three.' });
    // A lead that has drifted from its text prints no sentence twice.
    expect(guidanceParts({ guidance: 'One. Two. Three.', lead: 'Uno. Two.' })).toEqual({ lead: 'One.', rest: 'Two. Three.' });
    expect(firstSentences('At 12.5 kt (a figure). Two. Three.', 2)).toBe('At 12.5 kt (a figure). Two.');
    expect(firstSentences('One. Two.', 5)).toBe('One. Two.');
  });
});

describe('the Flags list, with each flag’s details and sources folded', () => {
  const report = { station: 'KPMV', observedAt: now - 8 * 60_000 };
  const list = (t: Thresholds): string =>
    renderToStaticMarkup(createElement(AdvisoryPanel, { advisories: flags(t), profile: 'Student', hasWindLimit: true, report, now }));
  const items = (html: string): string[] => html.split('<li ').slice(1).map((s) => s.slice(0, s.indexOf('</li>')));
  const FOLD = /<details class="advisory-more">[\s\S]*?<\/details>/g;
  const text = (html: string): string => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"');

  it('keeps in view on every flag its level, name, figure, report and rule sentence, and nothing else', () => {
    const all = flags(STUDENT);
    const drawn = items(list(STUDENT));
    expect(drawn).toHaveLength(all.length);
    all.forEach((a, i) => {
      const inView = drawn[i]!.replace(FOLD, '');
      const shown = text(inView);
      expect(inView, a.id).toContain(`advisory-badge badge-${a.level}`);
      expect(shown, a.id).toContain(a.metric);
      expect(shown, a.id).toContain(a.value);
      expect(shown, a.id).toContain(guidanceParts(a).lead);
      if (a.basis === 'report') expect(shown, a.id).toMatch(/From the \w{3} \d{1,2}:\d{2} (AM|PM) report, 8 min ago\./);
      // The fuller account and the links are a tap away, not here.
      expect(inView, a.id).not.toContain('advisory-cite');
      if (guidanceParts(a).rest !== '') expect(shown, a.id).not.toContain(guidanceParts(a).rest);
    });
  });

  it('gives every flag one fold, closed, that says it holds the sources, with the rest of the guidance and every source link in it', () => {
    // The links were in view for a day; the maintainer, 2026-12-04:
    // "consider moving source links into the hidden sections?"
    const all = flags(STUDENT);
    const drawn = items(list(STUDENT));
    all.forEach((a, i) => {
      const { lead, rest } = guidanceParts(a);
      const folds = drawn[i]!.match(FOLD) ?? [];
      expect(folds, a.id).toHaveLength(1);
      const fold = folds[0]!;
      // Named for what is in it, and for its flag to a screen reader.
      const label = a.citations.length > 1 ? 'Details and sources' : 'Details and source';
      expect(fold.startsWith(`<details class="advisory-more"><summary class="small">${label}<span class="sr-only">: ${a.metric}</span></summary>`), a.id).toBe(true);
      expect(fold, a.id).not.toMatch(/<details[^>]* open/);
      for (const c of a.citations) expect(fold, `${a.id}: ${c.url}`).toContain(`href="${c.url.replace(/&/g, '&amp;')}"`);
      expect(fold.match(/class="advisory-cite"/g), a.id).toHaveLength(1);
      // The rest of the guidance, where there is any, and never the lead again.
      if (rest !== '') expect(text(fold), a.id).toContain(rest);
      else expect(fold, a.id).not.toContain('advisory-guidance');
      if (lead !== '') expect(text(fold), a.id).not.toContain(lead);
      // A flag with no lead has no sentence outside its fold.
      else expect(drawn[i]!.replace(FOLD, ''), a.id).not.toContain('advisory-guidance');
    });
    // The list's foot says where the sources are.
    expect(text(list(STUDENT))).toContain('Each flag’s sources open from it, under “Details and sources”.');
  });

  it('cuts what a reader meets without a tap: no flag’s in-view guidance runs past 40 words', () => {
    for (const t of [STUDENT, WAIVER, OWN, EDITED]) {
      for (const a of flags(t)) expect(guidanceParts(a).lead.split(/\s+/).length, `${a.id}: ${guidanceParts(a).lead}`).toBeLessThanOrEqual(40);
    }
    // The four flags of the maintainer's first screenshot, 106, 135, 55, and
    // 45 words in view then: none (the figure line says it), 37, 26, and 23 now.
    const words = (id: string): number => guidanceParts(flag(STUDENT, id)).lead.split(/\s+/).filter((w) => w !== '').length;
    expect([words('visibility'), words('flight-category'), words('daylight'), words('overcast')]).toEqual([0, 37, 26, 23]);
    expect(flag(STUDENT, 'flight-category').guidance.split(/\s+/).length).toBeGreaterThan(130);
  });

  it('links the same glossary terms as the unfolded list did, each once, at its first use down the list', () => {
    // The lead and the rest go through the linker one after the other, so
    // splitting a guidance in two must not link a term twice or lose one.
    for (const t of [STUDENT, WAIVER, OWN]) {
      const all = flags(t);
      const whole = splitGlossaryTermsAcross(
        all.map((a) => ({ text: a.guidance, skip: GLOSSARY_KEYS.filter((k) => citesTerm(k, a.citations)) })),
        GLOSSARY_KEYS,
      );
      const expected = whole.flatMap((segs) => segs.filter((x) => x.term != null).map((x) => x.text));
      const linked = [...list(t).matchAll(/<a[^>]*class="sim-term"[^>]*>(.*?)<\/a>/g)].map((m) => text(m[1]!));
      expect(linked).toEqual(expected);
      expect(new Set(linked).size).toBe(linked.length);
    }
    // And the check has something to check: the student list links terms.
    expect([...list(STUDENT).matchAll(/class="sim-term"/g)].length).toBeGreaterThan(0);
  });
});
