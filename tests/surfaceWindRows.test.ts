import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { foldCount, folded, inView, moreFolded } from './support/fold';
import { SurfaceWindObserved } from '../src/components/SurfaceWindPanel';
import { WindsAloftPanel } from '../src/components/WindsAloftPanel';
import { spreadLabels } from '../src/components/format';
import { profileShortLabel, resolveThresholds, WIND_PROFILE_IDS, withOverrides, type Thresholds, type WindProfileId } from '../src/config/thresholds';
import { normalizeMetar } from '../src/domain/normalize';
import { METAR_FIXTURE } from '../src/api/fixtures/metar';
import { FORECAST_GUST_NOTE } from '../src/config/forecastGustNote';
import { METAR_STATION_OFFSET } from '../src/config/site';

/* The maintainer, 2026-10-10: on one bar it was not clear the yellow tick
 * was the gust, or what the red and purple marks were; then, with a row and
 * a bar per limit, that the card was busy. Now one bar with every mark
 * labelled by its figure, and one line per limit saying what it is held to
 * and how far the reading is from it. The waiver's 21+ tier: caution
 * 15.6 kt, gust ceiling 17.4 kt. */
const card = (
  wspd: number,
  wgst: number | null,
  profile: WindProfileId | Thresholds = 'waiver:21+',
  unit: 'kt' | 'mph' = 'kt',
) =>
  renderToStaticMarkup(
    createElement(SurfaceWindObserved, {
      current: normalizeMetar({ ...METAR_FIXTURE[0], wspd, wgst }),
      thresholds: typeof profile === 'string' ? resolveThresholds(profile) : profile,
      label: typeof profile === 'string' ? profileShortLabel(profile) : 'test',
      unit,
    }),
  );
/** The whole Wind card the observed half heads (since 2026-12-04), with no
 *  forecast table: what is in view and what is folded is the card's. */
const windCard = (wspd: number, wgst: number | null, profile: WindProfileId = 'waiver:21+') =>
  renderToStaticMarkup(
    createElement(WindsAloftPanel, {
      levels: [],
      source: null,
      unit: 'kt',
      onUnitChange: () => {},
      surface: createElement(SurfaceWindObserved, {
        current: normalizeMetar({ ...METAR_FIXTURE[0], wspd, wgst }),
        thresholds: resolveThresholds(profile),
        label: profileShortLabel(profile),
        unit: 'kt',
      }),
    }),
  );
/** Each limit line as "label · held to | status [over]". */
const checks = (html: string) =>
  [
    ...html.matchAll(
      /<span class="wind-check-label">(.*?) <span class="muted">· (.*?)<\/span><\/span><span class="wind-check-status( over)?">([^<]*)<\/span>/g,
    ),
  ].map((m) => `${m[1]} · ${m[2]} | ${m[4]}${m[3] ? ' [over]' : ''}`);
/** The figures printed on the bar, by class, with their positions. */
const barLabels = (html: string) =>
  [...html.matchAll(/class="wind-scale-label ([\w-]+)" style="left:([\d.]+)%">([^<]*)</g)].map((m) => ({
    cls: m[1],
    left: Number(m[2]),
    text: m[3],
  }));

describe('Surface wind card', () => {
  it('labels every mark on one bar with its figure', () => {
    const labels = barLabels(card(15, 21, 'waiver:21+', 'mph'));
    expect(labels.map((l) => `${l.cls} ${l.text}`)).toEqual([
      'band-caution-text 18',
      'band-gust-text 20',
      'wind-label 17',
      'gust-label 24',
    ]);
    // One bar, not one per limit, and no key to read it by.
    expect(card(15, 21).match(/class="wind-bar"/g)).toHaveLength(1);
    expect(card(15, 21)).not.toContain('wind-key');
  });

  it('lists each limit with what it is held to, and how far the reading is from it', () => {
    // 12 kt gusting 16 on 21+: the caution is held to the steady wind and
    // the ceiling to the gust, the sign's two columns (2026-12-09).
    expect(checks(card(12, 16))).toEqual([
      'Caution ≥ 15.6 kt · wind | 3.6 kt under',
      'Gust ceiling 17.4 kt · gust | 1.4 kt under',
    ]);
    // On the BSR the caution is held to the higher of the two.
    expect(checks(card(10, 13, 'student'))[0]).toBe('Caution ≥ 12 kt · wind or gust | 1 kt over [over]');
    expect(checks(card(10, null))).toEqual([
      'Caution ≥ 15.6 kt · wind | 5.6 kt under',
      'Gust ceiling 17.4 kt · gust | no gust reported',
    ]);
  });

  /* The maintainer, 2026-12-09 ("y"): "no gust reported" beside the
   * waiver's 30-minute gust ceiling read as no gust. The report's own gust
   * rule is in view beside it, in the reader's unit, on a waiver tier only. */
  it('says beside a waiver gust ceiling what a report’s gust is, in view', () => {
    const plain = (html: string) => html.replace(/<!-- -->/g, '');
    expect(plain(card(10, null))).toContain('varies by 10 kt or more between peaks and lulls, so it can miss gusts a 30-minute ceiling counts.');
    expect(plain(card(10, null, 'waiver:21+', 'mph'))).toContain('varies by 11.5 mph or more');
    expect(card(10, null, 'student')).not.toContain('peaks and lulls');
  });

  // The maintainer, 2026-12-11 ("y"): a reader's own gust ceiling showed
  // "no gust reported" with nothing to say what a report's gust is.
  it('says the same beside a reader’s own gust ceiling, naming no window, and nothing beside an own wind limit alone', () => {
    const plain = (html: string) => html.replace(/<!-- -->/g, '');
    const own = (o: Partial<Thresholds>) => withOverrides(resolveThresholds('licensed'), o);
    const withCeiling = plain(card(10, null, own({ gustCautionKt: 20 })));
    expect(withCeiling).toContain('varies by 10 kt or more between peaks and lulls, so it can miss gusts.');
    expect(withCeiling).not.toContain('30-minute');
    expect(card(10, null, own({ windCautionKt: 15 }))).not.toContain('peaks and lulls');
    expect(card(10, null, 'licensed')).not.toContain('peaks and lulls');
  });

  it('says "at or above" on the limit, which the flag counts as reached', () => {
    // The student caution is a whole 12 kt (the BSR's 14 mph, rounded in
    // thresholds.ts), so a whole-knot reading can sit exactly on it.
    expect(checks(card(12, null, 'student'))[0]).toBe('Caution ≥ 12 kt · wind or gust | at or above [over]');
    expect(checks(card(11, null, 'student'))[0]).toBe('Caution ≥ 12 kt · wind or gust | 1 kt under');
    // In mph, 16 kt (18.4) is past the 21+ caution (15.6 kt, 18.0) but both
    // print as 18: the line says what the flag says, not "at the limit".
    expect(checks(card(16, null, 'waiver:21+', 'mph'))[0]).toBe('Caution ≥ 18 mph · wind | at or above [over]');
  });

  it('prints distances that add up with the reading and the limit as shown, in either unit', () => {
    // Every limit from 10 to 22 kt in tenths, against readings either side,
    // with and without a higher gust: the reading the caution is held to
    // (the gust when higher) ± distance is the limit as printed, or the
    // line says "just under" / "at or above" where the two round to the same
    // figure.
    for (const unit of ['kt', 'mph'] as const) {
      for (const [wspd, wgst] of [[10, null], [16, null], [20, null], [8, 13], [12, 19]] as const) {
        for (let tenths = 100; tenths <= 220; tenths++) {
          const html = card(wspd, wgst, withOverrides(resolveThresholds('licensed'), { windCautionKt: tenths / 10 }), unit);
          const limit = Number(/Your limit ≥ ([\d.]+)/.exec(html)![1]);
          const held = wgst != null ? 'gust-label' : 'wind-label';
          const shown = Number(barLabels(html).find((l) => l.cls === held)!.text);
          const status = checks(html)[0].split(' | ')[1];
          const m = /^([\d.]+) \w+ (over|under)/.exec(status);
          if (m) {
            const sum = m[2] === 'over' ? shown - Number(m[1]) : shown + Number(m[1]);
            expect(Number(sum.toFixed(1))).toBe(limit);
          } else expect(status).toMatch(/^(at or above \[over\]|just under)$/);
        }
      }
    }
  });

  it('keeps close figures apart: the waiver’s 18 and 20 mph, a wind just under its gust', () => {
    const labels = barLabels(card(15, 16, 'waiver:21+', 'mph'));
    const left = (cls: string) => labels.find((l) => l.cls === cls)!.left;
    expect(left('band-gust-text') - left('band-caution-text')).toBeGreaterThanOrEqual(14);
    expect(left('gust-label') - left('wind-label')).toBeGreaterThanOrEqual(14);
    for (const l of labels) {
      expect(l.left).toBeGreaterThanOrEqual(6);
      expect(l.left).toBeLessThanOrEqual(94);
    }
  });

  it('draws the gust tick inside the bar when the gust is the highest mark', () => {
    const lefts = [...card(12, 22).matchAll(/wind-gust-tick" style="left:([\d.]+)%/g)].map((m) => Number(m[1]));
    expect(lefts).toHaveLength(1);
    expect(lefts[0]).toBeLessThan(97);
  });

  it('on Licensed with no limit, draws no bar and lists nothing, with the reading as the figure above the line', () => {
    // 2026-12-04: a bar with no mark on it says nothing the line does not.
    const html = card(25, 35, 'licensed');
    expect(html).not.toContain('wind-checks');
    expect(html).not.toContain('wind-scale');
    expect(html.replace(/<!-- -->/g, '')).toContain('<span class="sr-only">Observed wind: S (190°) 25 kt, gusting 35 kt.</span>');
  });

  it('with a gust ceiling alone, still draws the steady wind and names the ceiling as the reader’s', () => {
    const html = card(35, null, withOverrides(resolveThresholds('licensed'), { gustCautionKt: 20 }));
    expect(html).not.toContain('band-caution');
    expect(html).toContain('wind-fill');
    expect(checks(html)).toEqual(['Your gust ceiling 20 kt · gust | no gust reported']);
  });

  it('calls an own wind limit the reader’s', () => {
    expect(checks(card(10, 14, withOverrides(resolveThresholds('licensed'), { windCautionKt: 18 })))[0]).toBe(
      'Your limit ≥ 18 kt · wind or gust | 4 kt under',
    );
  });

  it('subtitles a waiver tier in a few words', () => {
    expect(profileShortLabel('waiver:21+')).toBe('Student · LSPC waiver 21+');
    expect(profileShortLabel('student')).toBe('Student · USPA BSR');
    expect(profileShortLabel('licensed')).toBe('Licensed');
    expect(card(10, null)).toContain('Student · LSPC waiver 21+');
    expect(card(10, null)).not.toContain('flag bands');
  });
});

describe('the observed line', () => {
  it('says first that the reading is KPMV’s latest report, with its time and distance, not a forecast', () => {
    const html = card(10, null);
    const i = html.indexOf('<p class="wind-observed">');
    expect(i).toBeGreaterThan(-1);
    expect(i).toBeLessThan(html.indexOf('wind-report-limit'));
    const line = html.slice(i, html.indexOf('</p>', i));
    expect(line).toContain(
      `<strong>Observed</strong> at KPMV (${Math.round(METAR_STATION_OFFSET.distanceMi)} mi ${METAR_STATION_OFFSET.compass} of the DZ)`,
    );
    expect(Math.round(METAR_STATION_OFFSET.distanceMi)).toBe(11);
    expect(line).toMatch(/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun) \d{1,2}:\d{2} (AM|PM)\b/);
    expect(line).toContain('The latest report, not a forecast');
  });

  // The maintainer, 2026-12-06, of two mock-ups: "A: figure first". The
  // card's big figure had gone on 2026-12-04, when the reading moved into
  // the sentence.
  it('carries the reading as a large figure, first under the heading, with its direction, in the card’s unit', () => {
    // What a screen reader is given, then what the eye is.
    const figure = (html: string) => /<p class="wind-figure"><span class="sr-only">Observed wind: ([^<]*)\.<\/span>([\s\S]*?)<\/p>/.exec(html.replace(/<!-- -->/g, ''));
    const shown = (html: string) => (figure(html)?.[2] ?? '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const html = card(12, 22);
    // The fixture's wind is from 190 degrees.
    expect(figure(html)?.[1]).toBe('S (190°) 12 kt, gusting 22 kt');
    expect(shown(html)).toBe('S 190° 12 kt gusting 22 kt');
    // Under the heading and above the sentence that says where and when.
    expect(html.indexOf('wind-figure')).toBeGreaterThan(html.indexOf('wind-half-title'));
    expect(html.indexOf('wind-figure')).toBeLessThan(html.indexOf('<p class="wind-observed">'));
    // The speed is the large piece; the direction and the gust are beside it.
    expect(html.replace(/<!-- -->/g, '')).toContain('<span class="wind-figure-speed" aria-hidden="true">12 <small>kt</small></span>');
    expect(shown(card(12, 22, 'waiver:21+', 'mph'))).toBe('S 190° 14 mph gusting 25 mph');
    expect(shown(card(10, null))).toBe('S 190° 10 kt');
    expect(shown(card(0, null))).toBe('Calm');
    // The sentence no longer repeats it.
    const line = html.slice(html.indexOf('<p class="wind-observed">'), html.indexOf('</p>', html.indexOf('<p class="wind-observed">')));
    expect(line).not.toContain('12 kt');
  });
});

describe('the forecast-gust note', () => {
  const docs = import.meta.glob('../docs/nws-gust-archive.md', { query: '?raw', import: 'default', eager: true });
  const doc = Object.values(docs)[0] as string;

  it('is on the card for every profile, with its counts and no warning colour', () => {
    for (const profile of WIND_PROFILE_IDS) {
      const html = windCard(10, null, profile);
      const note = html.match(/<p class="muted small forecast-gust-note">([\s\S]*?)<\/p>/);
      expect(note, profile).not.toBeNull();
      expect(note![1]).toContain(`${FORECAST_GUST_NOTE.gustingHours.toLocaleString('en-US')} gusting hours`);
      expect(note![1]).toContain(`half the differences were ${FORECAST_GUST_NOTE.medianMissKt} kt or less`);
      expect(note![1]).toContain('not a correction');
      expect(note![1]).toContain(`href="${FORECAST_GUST_NOTE.url}"`);
      expect(note![1]).not.toMatch(/class="[^"]*(warn|caution|band-)/);
    }
  });

  it('is behind the card’s one fold, closed, with every warning and limit still in view', () => {
    // The maintainer, 2026-11-25: "important warnings stay out. details on
    // data-source comparisons get hidden". Student, so the caution and its
    // source are on the card.
    const html = windCard(10, null, 'student');
    expect(foldCount(html)).toBe(1);
    expect(folded(html)).toMatch(/^<details class="nerd-stats"><summary class="small">Stats for nerds<\/summary>/);
    expect(folded(html)).toContain('forecast-gust-note');
    // Text only: the glossary links split a sentence's markup.
    const seen = inView(html).replace(/<[^>]+>/g, '');
    expect(seen).not.toContain('gusting hours');
    expect(seen).toContain('The latest report, not a forecast');
    expect(seen).toContain('not the wind now, and not the wind at the DZ.');
    expect(seen).toContain('Caution ≥ 12 kt');
    expect(seen).toContain('Caution: USPA SIM, Section 2-1 (BSR)');
  });

  it('folds the round-reserve note under the limit, closed, on the maintainer’s word, and nothing else with it', () => {
    // The maintainer, 2026-12-05, of that note: "This does not need to be
    // visible on main page, can it can go in a more info section?" By her
    // dated fact no student rig here carries a round reserve.
    const html = windCard(10, null, 'student');
    const more = moreFolded(html);
    expect(more).toMatch(/^<details class="more-info"><summary class="small">More on this limit<\/summary>/);
    const said = more.replace(/<[^>]+>/g, '');
    expect(said).toContain('A lower limit, 8.7 kt, is published for solo students on round reserves.');
    expect(said).toContain('No student rig at LSPC carries a round reserve (LSPC’s rigger coordinator, as confirmed by the maintainer, 2026-10-26; confirmation asked on the citations page), so it binds no student here.');
    // Its source is with it.
    expect(more).toContain('USPA SIM, Section 2-1 (BSR)');
    const seen = inView(html).replace(/<[^>]+>/g, '');
    expect(seen).not.toContain('round reserves');
    expect(seen).not.toContain('A lower limit');
    // The fold holds that note alone: one paragraph.
    expect(more.match(/<p /g)).toHaveLength(1);
    // A profile with no such note has no such fold.
    expect(windCard(10, null, 'waiver:21+')).not.toContain('more-info');
  });

  // The maintainer, 2026-12-06, of the Licensed card: "way too long for a
  // default view. Much of that should be collapsed".
  it('keeps one line of the Licensed note in view and folds the rest, closed, with its source', () => {
    const html = windCard(10, null, 'licensed');
    const more = moreFolded(html);
    expect(more).toMatch(/^<details class="more-info"><summary class="small">Why no limit, and what USPA says<\/summary>/);
    const seen = inView(html).replace(/<[^>]+>/g, '');
    // What keeps this profile's silence from reading as an all-clear.
    expect(seen).toContain('No published limit for this profile: no surface-wind flag appears under “Flags” at any speed.');
    for (const folded of ['Judging the reading is yours', 'No USPA ground-wind limit for licensed jumpers', 'ask the pilot']) {
      expect(seen, folded).not.toContain(folded);
      expect(more.replace(/<[^>]+>/g, ''), folded).toContain(folded);
    }
    expect(more).toContain('USPA SIM, Section 2-1 (BSR)');
  });

  it('quotes the figures the comparison doc holds, cell for cell from the latest-issuance column', () => {
    const n = FORECAST_GUST_NOTE;
    // The reading's own section (an earlier reading's table has the same
    // rows with other figures), and each row up to and including its first
    // (latest issuance) column, so another column's figures or a longer
    // decimal would not pass.
    const heading = `## Read again ${n.readOn}, to ${n.to}`;
    expect(doc).toContain(heading);
    expect(doc).toContain(`issuances from ${n.from} `);
    const doc2 = doc.slice(doc.indexOf(heading));
    expect(doc2).toContain(`| hours KPMV reported a gust | ${n.gustingHours} |`);
    expect(doc2).toContain(`| forecast gust above / same / below the reported gust | ${n.above} / ${n.same} / ${n.below} |`);
    expect(doc2).toContain(`| the same as shares | ${n.share(n.above)} / ${n.share(n.same)} / ${n.share(n.below)} |`);
    expect(doc2).toContain(`| mean, forecast minus reported | +${n.meanKt} kt |`);
    expect(doc2).toContain(`| median / p90 / largest miss | ${n.medianMissKt} / ${n.p90MissKt} / `);
    expect(doc2).toContain(`${n.strongGustKt} kt or more ${n.strongMeanKt < 0 ? '−' : '+'}${Math.abs(n.strongMeanKt)}`);
    expect(doc2).toContain(`| no gust reported: forecast gust over the steady wind, mean | +${n.noGustMeanKt.toFixed(2)} kt (${n.noGustHours.toLocaleString('en-US')} h) |`);
    expect(n.above + n.same + n.below).toBe(n.gustingHours);
    // The wording's verdict follows the sign of the figure it prints.
    expect(n.sentence).toContain(n.strongMeanKt < 0 ? 'a little low (−' : 'a little high (+');
    expect(n.url).toBe(`https://github.com/amelia-m/lspc-weather/blob/main/${n.doc}`);
  });
});

describe('spreadLabels', () => {
  it('pushes close positions apart, keeps their order and stays inside the ends', () => {
    expect(spreadLabels([50, 52], 14, 6, 94)).toEqual([50, 64]);
    expect(spreadLabels([52, 50], 14, 6, 94)).toEqual([64, 50]);
    expect(spreadLabels([90, 92], 14, 6, 94)).toEqual([80, 94]);
    expect(spreadLabels([1], 14, 6, 94)).toEqual([6]);
    expect(spreadLabels([20, 70], 14, 6, 94)).toEqual([20, 70]);
    // Pushed back from the end, a label moves only as far as its neighbour
    // needs; ones with room stay where they were.
    expect(spreadLabels([10, 90, 92], 14, 6, 94)).toEqual([10, 80, 94]);
    expect(spreadLabels([5, 20, 90, 92], 14, 6, 94)).toEqual([6, 20, 80, 94]);
  });
});
