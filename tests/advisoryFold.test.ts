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
        expect(rest === '' ? lead : `${lead} ${rest}`, a.id).toBe(a.guidance);
        // The lead is whole sentences, never a cut one.
        expect(lead.endsWith('.'), `${a.id}: ${lead}`).toBe(true);
        expect(lead.length, a.id).toBeGreaterThan(20);
      }
    }
    expect([...seen].sort()).toEqual([...ALL_IDS].sort());
  });

  it('keeps in view whose limit the wind flag rests on, and on an edited or own limit the figure it fired at', () => {
    expect(guidanceParts(flag(STUDENT, 'surface-wind')).lead).toBe('USPA BSR maximum ground winds for solo students: 14 mph (~12 kt) on ram-air canopies, 10 mph on round reserves.');
    expect(guidanceParts(flag(WAIVER, 'surface-wind')).lead).toBe('LSPC waivered limit (students, 21+ jumps): max wind 18 mph, gusts under 20 mph.');
    // No source set these figures, so the sentence saying which figure the
    // flag used comes first: the source's own would read as its cause.
    expect(guidanceParts(flag(EDITED, 'surface-wind')).lead).toBe('The band and flag use 14 kt, as edited in Settings, not a published figure.');
    expect(guidanceParts(flag(OWN, 'surface-wind')).lead).toBe('The band and flag use 13 kt, your own limit from Settings; no published source sets one for this profile.');
    // The source's account is still there, under Details.
    expect(guidanceParts(flag(OWN, 'surface-wind')).rest).toContain('No USPA ground-wind limit for licensed jumpers');
    expect(guidanceParts(flag(EDITED, 'surface-wind')).rest).toContain('LSPC waivered limit (students, 21+ jumps)');
    expect(guidanceParts(flag(OWN, 'gust-limit')).lead).toBe('Gusts are at or above the gust ceiling you set in Settings, which only you can check.');
  });

  it('keeps in view, with the visibility rule, that the reading is the surface’s and the rule is flight visibility, on every row setting', () => {
    // A caveat on how the figure is read: it does not go behind a tap.
    for (const row of Object.keys(VISIBILITY_ROWS) as VisibilityRow[]) {
      const t = { ...STUDENT, visibilityRow: row, visibilityCautionSm: VISIBILITY_ROWS[row].sm };
      const { lead, rest } = guidanceParts({ guidance: visibilityGuidance(t), lead: firstSentences(visibilityGuidance(t), 2) });
      expect(lead, row).toMatch(/^14 CFR 105\.17 requires at least 3 SM flight visibility below 10,000 ft MSL, and 5 SM at or above it; .* This reading is the METAR’s surface visibility; the rule is flight visibility at altitude\.$/);
      expect(rest, row).toMatch(/^This flag holds the surface reading to /);
    }
    const { lead, rest } = guidanceParts(flag(STUDENT, 'visibility'));
    expect(lead).toContain('the rule is flight visibility at altitude.');
    expect(rest).toContain('Hop-and-pop exits at LSPC');
  });

  it('keeps in view, under IFR and LIFR, the flight category’s label and its two comparisons, the students’ opening altitude beside the lowest', () => {
    // The maintainer, 2026-12-04, of the comparison she asked for on
    // 2026-11-03 and found under Details: "y" to the two comparisons in
    // view and the rest folded, "but student opening minimum is higher".
    const { lead, rest } = guidanceParts(flag(STUDENT, 'flight-category'));
    expect(lead).toBe(
      'FAA flight category (AIM 7-1-7) from ceiling and visibility: a label for the weather, not a jump rule. ' +
        'Visibility 2 1/2 SM is under 3 SM, the lowest row of 14 CFR 105.17’s table. ' +
        'The ceiling at 400 ft AGL is under 2,000 ft AGL, the lowest minimum opening altitude in BSR 2-1 I (students and A-license holders: 3,000 ft).',
    );
    // The figures are the table's, not typed here twice.
    expect(OPENING_ALTITUDES_FT_AGL.students).toBe(3000);
    expect(OPENING_ALTITUDES_FT_AGL.A).toBe(OPENING_ALTITUDES_FT_AGL.students);
    expect(LOWEST_OPENING_ALTITUDE_FT_AGL).toBe(2000);
    // What follows from them opens from the flag: the pointer to 91.155
    // first, then the cloud rule.
    expect(rest).toMatch(/^Below VFR, check the pilot’s basic VFR weather minimums, 14 CFR 91\.155/);
    expect(rest).toContain('105.17’s table has no airspace column.');
    expect(rest).toContain('Every canopy opens above a ceiling under the lowest opening altitude; 14 CFR 105.17 bars a parachute operation into or through a cloud');
    // A broken ceiling's gaps qualify that sentence, and sit with it.
    const broken = normalizeMetar({ ...METAR_FIXTURE[0], rawOb: METAR_FIXTURE[0].rawOb.replace('BKN045', 'BKN008'), clouds: [{ cover: 'BKN', base: 800 }] });
    const ifr = evaluateAdvisories({ ...snapshot, current: broken, hourly: [] } as WeatherSnapshot, STUDENT, now, 'kt').find((a) => a.id === 'flight-category')!;
    expect(guidanceParts(ifr).lead).toBe(
      'FAA flight category (AIM 7-1-7) from ceiling and visibility: a label for the weather, not a jump rule. ' +
        'The ceiling at 800 ft AGL is under 2,000 ft AGL, the lowest minimum opening altitude in BSR 2-1 I (students and A-license holders: 3,000 ft).',
    );
    expect(guidanceParts(ifr).rest).toContain('A broken ceiling has gaps');
    // Under MVFR there is no comparison: the label's sentence alone.
    const mvfr = normalizeMetar({ ...METAR_FIXTURE[0], rawOb: METAR_FIXTURE[0].rawOb.replace('BKN045', 'BKN020'), clouds: [{ cover: 'BKN', base: 2000 }] });
    const m = evaluateAdvisories({ ...snapshot, current: mvfr, hourly: [] } as WeatherSnapshot, STUDENT, now, 'kt').find((a) => a.id === 'flight-category')!;
    expect(guidanceParts(m)).toEqual({ lead: 'FAA flight category (AIM 7-1-7) from ceiling and visibility: a label for the weather, not a jump rule.', rest: FLIGHT_CATEGORY_GUIDANCE.slice(FLIGHT_CATEGORY_GUIDANCE.indexOf('Below VFR')) });
  });

  it('keeps in view that a forecast flag is the forecast, and the night rule', () => {
    expect(guidanceParts(flag(STUDENT, 'forecast-wind')).lead).toBe('The NWS hourly forecast for the drop zone, gusts included, is at or above 12 kt, the surface-wind caution, in these hours of the next 12.');
    expect(guidanceParts(flag(WAIVER, 'forecast-gust')).lead).toMatch(/^The NWS hourly forecast for the drop zone has gusts at or above 17\.4 kt, the LSPC waiver gust ceiling/);
    expect(guidanceParts(flag(STUDENT, 'daylight')).lead).toBe('Between sunset and sunrise, 14 CFR 105.19 requires the jumper to display a light visible for at least 3 statute miles, from open canopy until landing.');
  });

  it('folds nothing of the overcast flag, whose first sentence is the report and its second the rule, nor of a one-sentence flag', () => {
    const overcast = guidanceParts(flag(STUDENT, 'overcast'));
    expect(overcast.rest).toBe('');
    // The layer under the overcast and the cloud rule, both in view.
    expect(overcast.lead).toContain('the lowest cloud reported is FEW at 200 ft.');
    expect(overcast.lead).toContain('14 CFR 105.17 bars parachute operations into or through a cloud');
    expect(guidanceParts(flag(STUDENT, 'thunderstorm')).rest).toBe('');
    expect(guidanceParts(flag(WAIVER, 'gust-limit')).rest).toBe('');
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

describe('the Conditions to note list, with each flag’s details folded', () => {
  const report = { station: 'KPMV', observedAt: now - 8 * 60_000 };
  const list = (t: Thresholds): string =>
    renderToStaticMarkup(createElement(AdvisoryPanel, { advisories: flags(t), profile: 'Student', hasWindLimit: true, report, now }));
  const items = (html: string): string[] => html.split('<li ').slice(1).map((s) => s.slice(0, s.indexOf('</li>')));
  const FOLD = /<details class="advisory-more">[\s\S]*?<\/details>/g;
  const text = (html: string): string => html.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&#x27;/g, "'").replace(/&quot;/g, '"');

  it('keeps in view on every flag its level, name, figure, report, rule sentence and every source link', () => {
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
      // Sources are links for the details, and are not themselves folded.
      for (const c of a.citations) expect(inView, `${a.id}: ${c.url}`).toContain(`href="${c.url.replace(/&/g, '&amp;')}"`);
    });
  });

  it('puts the rest of the guidance under "Details", once, and draws no fold on a flag with nothing more to say', () => {
    const all = flags(STUDENT);
    const drawn = items(list(STUDENT));
    all.forEach((a, i) => {
      const { lead, rest } = guidanceParts(a);
      const folds = drawn[i]!.match(FOLD) ?? [];
      if (rest === '') {
        expect(folds, a.id).toHaveLength(0);
        return;
      }
      expect(folds, a.id).toHaveLength(1);
      // One "Details" per flag to the eye; named by its flag to a screen reader.
      expect(folds[0]!.startsWith(`<details class="advisory-more"><summary class="small">Details<span class="sr-only">: ${a.metric}</span></summary>`), a.id).toBe(true);
      expect(text(folds[0]!), a.id).toContain(rest);
      // Closed until the reader opens it, and the lead is not said again.
      expect(folds[0], a.id).not.toMatch(/<details[^>]* open/);
      expect(text(folds[0]!), a.id).not.toContain(lead);
      expect(text(drawn[i]!.replace(FOLD, '')), a.id).not.toContain(rest);
    });
    // The four flags of the maintainer's screenshot: three now fold.
    const folded = all.filter((a) => guidanceParts(a).rest !== '').map((a) => a.id);
    expect(folded).toEqual(expect.arrayContaining(['visibility', 'flight-category', 'daylight']));
    expect(folded).not.toContain('overcast');
  });

  it('cuts what a reader meets without a tap: no flag’s in-view guidance runs past 60 words', () => {
    for (const t of [STUDENT, WAIVER, OWN, EDITED]) {
      for (const a of flags(t)) expect(guidanceParts(a).lead.split(/\s+/).length, a.id).toBeLessThanOrEqual(60);
    }
    // And the longest flag of the screenshot is under half of what it was,
    // its comparisons still in view.
    const fc = flag(STUDENT, 'flight-category');
    expect(fc.guidance.split(/\s+/).length).toBeGreaterThan(130);
    expect(guidanceParts(fc).lead.split(/\s+/).length).toBeLessThanOrEqual(60);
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
