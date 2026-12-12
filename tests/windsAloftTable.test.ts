import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { WindsAloftPanel } from '../src/components/WindsAloftPanel';
import { normalizeMetar } from '../src/domain/normalize';
import { METAR_FIXTURE } from '../src/api/fixtures/metar';
import { tempColour } from '../src/domain/tempScale';
import { inView, keyFolded } from './support/fold';

/* The Winds aloft table's rows since 2026-12-03 (the maintainer, of
 * funjumpr's table): each temperature in the colour of a fixed scale, the
 * scale's key under the table, and the drift arrow in the Wind cell beside
 * the direction's words, where it had a fifth column. */
const LEVELS = [
  { altitudeFtAgl: 0, altitudeFtMsl: 1182, directionDeg: 200, speedKt: 9, tempC: 25 },
  { altitudeFtAgl: 3000, altitudeFtMsl: 4182, directionDeg: 230, speedKt: 20, tempC: 10 },
  // No temperature at this level: an hour whose sample came back without one.
  { altitudeFtAgl: 5000, altitudeFtMsl: 6182, directionDeg: 250, speedKt: 28, tempC: null },
  { altitudeFtAgl: 10000, altitudeFtMsl: 11182, directionDeg: 280, speedKt: 35, tempC: -20 },
];
const card = (extra: Record<string, unknown> = {}) =>
  renderToStaticMarkup(
    createElement(WindsAloftPanel, {
      levels: LEVELS,
      source: 'open-meteo',
      validity: { validMs: Date.parse('2026-10-31T03:00:00Z') },
      unit: 'kt',
      onUnitChange: () => {},
      ...extra,
    } as never),
  );
const forecastRows = (html: string): string[] => {
  const body = html.slice(html.indexOf('<tbody>'), html.indexOf('</tbody>'));
  return body.split('<tr>').slice(1);
};

describe('the Winds aloft table’s rows', () => {
  it('has six columns, the wind’s two under one heading and the fifth the speeds’ bars, and draws each row’s drift arrow before the compass point', () => {
    const html = card();
    // The altitude's unit is in its heading (the maintainer, 2026-12-04),
    // on a line of its own under the word and kept whole: on one line the
    // heading was the widest thing in its column. The bars' column has no
    // heading and is hidden from a screen reader, the figure beside it
    // saying the same.
    expect(html).toContain('<thead><tr><th>Alt<br/>ft\u00a0AGL</th><th colSpan="2">Wind</th><th>Speed</th><th class="aloft-bar-cell" aria-hidden="true"></th><th>Temp</th></tr></thead>');
    const rows = forecastRows(html);
    expect(rows).toHaveLength(4);
    for (const row of rows) expect(row.match(/<td/g), row).toHaveLength(6);
    // The top row is the highest level: from 280, so pushed toward 100. The
    // compass point in one cell and the degrees in the next, no brackets
    // (the maintainer, 2026-12-04: "make the degrees a separate column so
    // they line up and consider dropping the parentheses").
    expect(rows[0]).toContain('<td class="aloft-dir"><span class="aloft-wind"><span class="aloft-arrow" style="transform:rotate(100deg) scale(1.17);opacity:0.86" aria-hidden="true">↑</span><span>W</span></span></td><td class="aloft-deg">280°</td>');
    // The surface, from 200: pushed toward 20.
    expect(rows[3]).toContain('style="transform:rotate(20deg) scale(0.86);opacity:0.63" aria-hidden="true">↑</span><span>SSW</span></span></td><td class="aloft-deg">200°</td>');
    // Every row's degrees are in that cell and nowhere else, unbracketed.
    for (const row of rows) expect(row.match(/<td class="aloft-deg">\d{1,3}°<\/td>/g), row).toHaveLength(1);
    expect(html.slice(html.indexOf('<tbody>'), html.indexOf('</tbody>'))).not.toMatch(/\(\d+°\)/);
    // One arrow a row, and none left in a cell of its own.
    for (const row of rows) expect(row.match(/aloft-arrow/g)).toHaveLength(1);
    expect(html).not.toContain('aria-label="drift"');
  });

  it('colours each temperature by the fixed scale, from the figure’s own degrees, in either unit', () => {
    const rows = forecastRows(card());
    expect(rows[0]).toContain(`<td class="aloft-temp" style="color:${tempColour(-20)}">-4°F</td>`);
    expect(rows[2]).toContain(`<td class="aloft-temp" style="color:${tempColour(10)}">50°F</td>`);
    expect(rows[3]).toContain(`<td class="aloft-temp" style="color:${tempColour(25)}">77°F</td>`);
    // The colour is the temperature's, not the unit's: the same in °C.
    expect(forecastRows(card({ tempUnit: 'C' }))[0]).toContain(`<td class="aloft-temp" style="color:${tempColour(-20)}">-20°C</td>`);
    // Three different temperatures, three different colours.
    expect(new Set([tempColour(-20), tempColour(10), tempColour(25)]).size).toBe(3);
  });

  it('gives a level with no temperature no colour', () => {
    expect(forecastRows(card())[1]).toMatch(/<td class="aloft-temp">\u2014<\/td>/);
  });

  it('colours the observed row’s temperature on the same scale', () => {
    const report = normalizeMetar({ ...METAR_FIXTURE[0], wdir: 190, wspd: 12, wgst: null, temp: 2.2 });
    const html = card({ observed: report });
    const observed = html.slice(html.indexOf('<tbody class="aloft-observed">'));
    expect(observed).toContain(`<td class="aloft-temp" style="color:${tempColour(report!.tempC!)}">36°F</td>`);
    // And a report with no temperature says so, uncoloured.
    const none = card({ observed: { ...report!, tempC: null } });
    expect(none.slice(none.indexOf('<tbody class="aloft-observed">'))).toContain('<td class="aloft-temp">Not reported</td>');
  });
});

describe('the Winds aloft table’s altitudes and speed bars', () => {
  it('prints an altitude in thousands with no unit and the surface as "Sfc", each spoken in full', () => {
    // The maintainer, 2026-12-04: "change 10,000 ft to 10k and move ft to
    // the header", to make the bars room.
    const rows = forecastRows(card());
    expect(rows[0]).toMatch(/^<td><span aria-hidden="true">10k<\/span><span class="sr-only">10,000 ft<\/span><\/td>/);
    expect(rows[1]).toMatch(/^<td><span aria-hidden="true">5k<\/span><span class="sr-only">5,000 ft<\/span><\/td>/);
    // The maintainer, 2026-12-04: "Surface" was the column's widest word.
    expect(rows[3]!.startsWith('<td><span aria-hidden="true" title="Surface">Sfc</span><span class="sr-only">Surface</span></td>')).toBe(true);
    // The short form is in the table only: the notes under it say "Surface".
    expect(card()).toContain('The Surface row is the model’s 10\u00a0m wind');
    expect(card().match(/>Sfc</g)).toHaveLength(1);
    const low = forecastRows(card({ levels: [{ altitudeFtAgl: 500, altitudeFtMsl: 1682, directionDeg: 200, speedKt: 9, tempC: 25 }] }));
    expect(low[0]).toMatch(/^<td><span aria-hidden="true">500<\/span><span class="sr-only">500 ft<\/span><\/td>/);
  });

  // Each row's bar: its width, with ">" after it where the card marks the
  // wind as past the bar's end.
  const bars = (html: string): string[] =>
    forecastRows(html).map((row) => {
      const m = /<td class="aloft-speed">[^<]*<\/td><td class="aloft-bar-cell" aria-hidden="true"><span class="speed-bar"><span style="width:([\d.]+)%"><\/span>(<b class="speed-over">&gt;<\/b>)?<\/span><\/td>/.exec(row);
      return m ? `${m[1]}${m[2] ? ' >' : ''}` : 'none';
    });

  it('draws each speed as a bar after its figure, its length the speed over 50 kt, the same in either unit', () => {
    // 35, 28, 20, and 9 kt, top row first.
    expect(bars(card())).toEqual(['70.0', '56.0', '40.0', '18.0']);
    expect(bars(card({ unit: 'mph' }))).toEqual(['70.0', '56.0', '40.0', '18.0']);
  });

  it('marks a wind past the bar’s end with ">" on a full bar, and no wind at or under it', () => {
    // The maintainer, 2026-12-04: "have it max out at 50 but with a visual
    // indicator if winds go over. maybe an ! symbol and different color
    // bar (or an >)". The ">" is the one built.
    expect(bars(card({ levels: [{ ...LEVELS[3]!, speedKt: 95 }] }))).toEqual(['100.0 >']);
    expect(bars(card({ levels: [{ ...LEVELS[3]!, speedKt: 51 }] }))).toEqual(['100.0 >']);
    // Exactly the bar's end fills it and is not past it.
    expect(bars(card({ levels: [{ ...LEVELS[3]!, speedKt: 50 }] }))).toEqual(['100.0']);
    expect(card()).not.toContain('speed-over');
    // The mark is the text's own, with no colour of its own and no "!": a
    // warning's look at a figure the drawing chose would be the app's
    // threshold.
    const over = card({ levels: [{ ...LEVELS[3]!, speedKt: 95 }] });
    expect(over).toContain('<b class="speed-over">&gt;</b>');
    expect(over.slice(over.indexOf('<table'), over.indexOf('</table>'))).not.toContain('!');
    // The same in either unit: 95 kt is past 50 kt however it is printed.
    expect(bars(card({ levels: [{ ...LEVELS[3]!, speedKt: 95 }], unit: 'mph' }))).toEqual(['100.0 >']);
  });

  it('gives a bar a length and nothing else: no colour set by the speed, on a calm row or a fast one', () => {
    // A colour by value is how a threshold gets in (funjumpr's speeds run
    // orange to red). The only style on a bar is its width.
    const html = card({ levels: [{ ...LEVELS[0]!, speedKt: 2 }, { ...LEVELS[3]!, speedKt: 45 }] });
    const styles = [...html.matchAll(/<span class="speed-bar"><span style="([^"]*)">/g)].map((m) => m[1]);
    expect(styles).toEqual(['width:90.0%', 'width:4.0%']);
    // And the speeds' figures stay the text's own colour.
    for (const row of forecastRows(html)) expect(row).toMatch(/<td class="aloft-speed">\d+ kt<\/td>/);
  });

  it('says under the table, in the closed “How to read this” fold, what a bar is, where it ends in the card’s unit, and that it marks no limit', () => {
    const line = (html: string): string => /<p class="muted small aloft-bar-key">(.*?)<\/p>/.exec(html)?.[1]?.replace(/<!-- -->/g, '') ?? '';
    const html = card();
    expect(line(html)).toBe('The bars are wind speed on one fixed scale: a full bar is 50 kt, and &gt; on its end is a wind over that. Their length marks no limit.');
    expect(line(card({ unit: 'mph' }))).toBe('The bars are wind speed on one fixed scale: a full bar is 58 mph, and &gt; on its end is a wind over that. Their length marks no limit.');
    // After the table, in the keys' fold (the maintainer, 2026-12-12:
    // "Both", the keys as well as the cold note), not in view.
    const at = html.indexOf('aloft-bar-key');
    expect(at).toBeGreaterThan(html.indexOf('</table>'));
    expect(keyFolded(html)).toContain('aloft-bar-key');
    expect(keyFolded(html)).toMatch(/^<details class="reading-key"><summary class="small">How to read this<\/summary>/);
    expect(inView(html)).not.toContain('Their length marks no limit.');
    // With no temperature the fold holds the bars' lines alone, and is
    // marked to go with them on a card too narrow for bars.
    expect(card({ levels: LEVELS.map((l) => ({ ...l, tempC: null })) })).toContain('<details class="reading-key aloft-keys-bars-only">');
    expect(html).not.toContain('aloft-keys-bars-only');
    // With no temperature to colour there is still a key to the bars.
    expect(line(card({ levels: LEVELS.map((l) => ({ ...l, tempC: null })) }))).toContain('a full bar is 50 kt, and');
    // And none with no table.
    expect(card({ levels: [] })).not.toContain('aloft-bar-key');
  });
});

describe('the temperature scale’s key', () => {
  const key = (html: string): string => {
    const i = html.indexOf('<div class="temp-scale">');
    return i < 0 ? '' : html.slice(i, html.indexOf('</p>', i));
  };

  it('is under the table, in the “How to read this” fold, with the scale as a bar and a line saying the colour is temperature only', () => {
    const html = card();
    expect(html.indexOf('<div class="temp-scale">')).toBeGreaterThan(html.indexOf('</table>'));
    // In the keys' fold since 2026-12-12, her word; in view until then.
    expect(keyFolded(html)).toContain('<div class="temp-scale">');
    expect(inView(html)).not.toContain('temp-scale');
    const k = key(html);
    expect(k).toContain('class="temp-scale-bar" style="background:linear-gradient(90deg, rgb(186, 130, 255) 0.0%');
    expect(k.replace(/<[^>]+>/g, ' ')).toContain('The temperatures’ colour is temperature only, on one fixed scale. It marks no limit.');
  });

  it('puts a face at each end of the key and an ice cube at freezing, above the bar, in neither unit’s labels', () => {
    // The maintainer, 2026-12-09. Above the bar, not on the labels' row, which
    // ran out of room at 320 px; and only in the key, never in the table.
    for (const unit of ['F', 'C'] as const) {
      const html = card({ tempUnit: unit });
      const row = /<div class="temp-scale-marks temp-scale-emoji"[^>]*>([\s\S]*?)<\/div>/.exec(html)?.[1] ?? '';
      expect([...row.matchAll(/style="left:([\d.]+)%">([^<]+)</g)].map((m) => `${m[2]} at ${m[1]}`)).toEqual(['🥶 at 0.0', '🧊 at 44.1', '🥵 at 100.0']);
      expect(html.indexOf('temp-scale-emoji')).toBeLessThan(html.indexOf('temp-scale-bar'));
      const table = html.slice(html.indexOf('<table'), html.indexOf('</table>'));
      expect(table).not.toMatch(/🥶|🧊|🥵/u);
    }
  });

  it('carries USPA’s advice on jumping in the cold in a closed fold under the key, citing both articles and printing no temperature of its own', () => {
    // The maintainer, 2026-12-09: "y". Neither article sets a temperature,
    // so the note is there on every day and draws no line between warm and
    // cold. Folded 2026-12-12 (her word: "this can probably get folded"),
    // under a name that says what it holds, in a fold of its own and not
    // inside the keys' ("How to read this").
    expect(inView(card())).not.toContain('In the cold');
    expect(keyFolded(card())).not.toContain('In the cold');
    const html = card();
    expect(html).toMatch(/<details class="more-info"><summary class="small">USPA on jumping in the cold<\/summary>\s*<p class="muted small winter-note">/);
    const i = html.indexOf('winter-note');
    expect(i).toBeGreaterThan(html.indexOf('<div class="temp-scale">'));
    const note = html.slice(i, html.indexOf('</p>', i));
    expect(note.replace(/<[^>]+>/g, '')).toContain('In the cold, USPA advises gloves thin enough to work handles, risers, and the visor');
    expect(note).toContain('href="https://www.uspa.org/staying-warm-and-safe-on-the-winter-jumps"');
    expect(note).toContain('href="https://www.uspa.org/safety-check-winter-jumping"');
    expect(note.replace(/<[^>]+>/g, '')).not.toMatch(/°|\d+\s*(F|C)\b/);
  });

  it('labels the bar in the card’s unit, the ends inside the card', () => {
    const marks = (html: string): string[] => [...key(html).slice(key(html).indexOf('temp-scale-bar')).matchAll(/<span(?: class="(temp-scale-first|temp-scale-last)")? style="left:([\d.]+)%">([^<]+)<\/span>/g)].map((m) => `${m[3]} at ${m[2]}${m[1] ? ` (${m[1]})` : ''}`);
    expect(marks(card())).toEqual(['-22°F at 0.0 (temp-scale-first)', '5°F at 22.1', '32°F at 44.1', '68°F at 73.5', '100°F at 100.0 (temp-scale-last)']);
    expect(marks(card({ tempUnit: 'C' }))).toEqual(['-30°C at 0.0 (temp-scale-first)', '-15°C at 22.1', '0°C at 44.1', '20°C at 73.5', '38°C at 100.0 (temp-scale-last)']);
  });

  it('is not drawn where the table has no temperature to colour', () => {
    const bare = card({ levels: LEVELS.map((l) => ({ ...l, tempC: null })) });
    expect(bare).not.toContain('temp-scale');
    expect(card({ levels: [] })).not.toContain('temp-scale');
  });
});
