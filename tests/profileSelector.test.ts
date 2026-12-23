import { describe, expect, it } from 'vitest';
import { createElement, isValidElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ProfileSelector } from '../src/components/ProfileSelector';
import { LICENSES, profileLabel, resolveThresholds, tierShortLabel, WAIVER_TIERS, type License, type WindProfileId } from '../src/config/thresholds';
import { fmtLimitSpeed } from '../src/domain/units';

/* Student or Licensed first; under Student, one row of five: the USPA BSR,
 * then the club waiver's four jump-count tiers (the maintainer, 2026-12-18).
 * The waiver is a student policy (the sign's table is headed "Students"), so
 * it is not offered beside Licensed. */
const render = (profile: WindProfileId, lastStudent: WindProfileId = 'student', license: License = 'A') =>
  renderToStaticMarkup(
    createElement(ProfileSelector, {
      profile,
      lastStudent,
      onChange: () => {},
      license,
      onLicenseChange: () => {},
    }),
  );
/** Every button in page order: the words on it, its accessible name where
 *  that is more than the words, and whether it is pressed. */
const buttons = (html: string) =>
  [...html.matchAll(/<button type="button" class="(active)?" aria-pressed="(true|false)"(?: aria-label="([^"]+)")?>([^<]+)<\/button>/g)].map((m) => ({
    text: m[4],
    name: m[3] ?? m[4],
    pressed: m[2] === 'true',
    styled: m[1] === 'active',
  }));
const active = (html: string) => buttons(html).filter((b) => b.pressed).map((b) => b.text);
/** The five student choices as the row words them. */
const BSR = 'USPA BSR';
const TIER_WORDS = WAIVER_TIERS.map((t) => tierShortLabel(t.label));
const FIVE: [string, WindProfileId][] = [[BSR, 'student'], ...WAIVER_TIERS.map((t, i): [string, WindProfileId] => [TIER_WORDS[i], t.id])];
/** Each group's accessible name, from its aria-label or from the element its
 *  aria-labelledby points at. */
const groups = (html: string) =>
  [...html.matchAll(/role="group" aria-label(ledby)?="([^"]+)"/g)].map((m) =>
    m[1] ? (html.match(new RegExp(`id="${m[2]}">([^<]+)<`))?.[1] ?? `#${m[2]} not found`) : m[2],
  );

/** What clicking a button labelled `label` asks for. The component holds no
 *  state, so calling it and walking the element tree reaches its handlers
 *  without a DOM. */
const press = (
  profile: WindProfileId,
  lastStudent: WindProfileId,
  label: string,
): { profile?: WindProfileId; license?: License } => {
  const got: { profile?: WindProfileId; license?: License } = {};
  let found = false;
  const walk = (n: ReactNode): void => {
    if (Array.isArray(n)) return n.forEach(walk);
    if (!isValidElement(n)) return;
    const p = n.props as { children?: ReactNode; onClick?: () => void };
    if (n.type === 'button' && p.children === label) {
      found = true;
      p.onClick!();
    }
    walk(p.children);
  };
  walk(
    ProfileSelector({
      profile,
      lastStudent,
      onChange: (p) => (got.profile = p),
      license: 'A',
      onLicenseChange: (l) => (got.license = l),
    }),
  );
  if (!found) throw new Error(`no button "${label}"`);
  return got;
};
const click = (...args: Parameters<typeof press>): WindProfileId => {
  const got = press(...args);
  if (got.profile === undefined) throw new Error(`"${args[2]}" chose no profile`);
  return got.profile;
};

describe('the wind-limit profile selector', () => {
  it('offers Student and Licensed at the top, and no waiver beside them', () => {
    const html = render('licensed');
    expect(groups(html)).toEqual(['Jumper class', 'USPA license']);
    expect(active(html)).toEqual(['Licensed', 'A']);
    expect(html).not.toContain('LSPC waiver');
    expect(html).toContain('aria-pressed="false">Student<');
    expect(html).toContain('<button type="button"');
  });

  it('under Student, offers the BSR and the four waiver tiers as one group of five, on every student profile', () => {
    for (const [, id] of FIVE) {
      const html = render(id, id);
      expect(groups(html), id).toEqual(['Jumper class', 'Student wind limits']);
      const row = html.slice(html.indexOf('aria-label="Student wind limits"'));
      // The BSR first, then the tiers in the sign's order: the keyboard's
      // order is the page's. Exactly these five, so no switch between the
      // BSR and the waiver.
      expect(buttons(row).map((b) => b.text), id).toEqual([BSR, ...TIER_WORDS]);
    }
  });

  it('presses exactly one of the five, the profile, and styles only that one as chosen', () => {
    for (const [words, id] of FIVE) {
      const html = render(id, id);
      expect(active(html), id).toEqual(['Student', words]);
      for (const b of buttons(html)) expect(b.styled, `${id}: ${b.text}`).toBe(b.pressed);
    }
  });

  it('says whose the tiers are: in words before them, and in each tier button’s own name', () => {
    const html = render('student');
    // On screen once, before the tiers and after the BSR's button.
    const label = html.indexOf('LSPC waiver, by jumps<');
    expect(label).toBeGreaterThan(html.indexOf(`>${BSR}</button>`));
    expect(label).toBeLessThan(html.indexOf(`>${TIER_WORDS[0]}</button>`));
    // To a screen reader on each tier, since it may never meet those words;
    // the name holds the words on the button, so speech can find it.
    const named = buttons(html).filter((b) => TIER_WORDS.includes(b.text));
    expect(named.map((b) => b.name)).toEqual(WAIVER_TIERS.map((t) => `LSPC waiver, ${t.label}`));
    for (const b of named) expect(b.name).toContain(b.text);
    expect(buttons(html).find((b) => b.text === BSR)?.name).toBe(BSR);
  });

  it('shows none of the five under Licensed', () => {
    const texts = buttons(render('licensed', WAIVER_TIERS[3].id)).map((b) => b.text);
    for (const [words] of FIVE) expect(texts).not.toContain(words);
    expect(render('licensed')).not.toContain('LSPC waiver');
  });
});

/* Under Licensed, the USPA license, which moves the drift card's Deploy
 * default (BSR 2-1 I) and no wind limit. A student has none to choose. */
describe('the license choice under Licensed', () => {
  it('offers A to D under Licensed, with the chosen one pressed', () => {
    const html = render('licensed', 'student', 'C');
    for (const l of LICENSES) expect(html).toContain(`>${l}</button>`);
    expect(active(html)).toEqual(['Licensed', 'C']);
  });

  it('is not offered on any student profile', () => {
    for (const p of ['student', WAIVER_TIERS[0].id] as WindProfileId[]) {
      expect(groups(render(p, p))).not.toContain('USPA license');
    }
  });

  it('chooses a license and leaves the profile alone', () => {
    expect(press('licensed', 'student', 'C')).toEqual({ license: 'C' });
  });

  it('names the choice with the words on screen', () => {
    // groups() above resolves the group's name through aria-labelledby.
    expect(render('licensed')).toContain('<span class="license-label" id="license-label">USPA license</span>');
  });
});

describe('what the selector’s buttons choose', () => {
  const t21 = WAIVER_TIERS[3].id;

  it('returns from Licensed to the student choice last made, a waiver tier included', () => {
    expect(click('licensed', t21, 'Student')).toBe(t21);
    expect(click('licensed', 'student', 'Student')).toBe('student');
    expect(click(t21, t21, 'Licensed')).toBe('licensed');
  });

  it('chooses each of the five in one press, from any of the five', () => {
    for (const [, from] of FIVE) {
      for (const [words, to] of FIVE) expect(click(from, from, words), `${from} to ${to}`).toBe(to);
    }
  });

  /* The limits each of the five sets, as the BSR and the posted sign give
   * them, written out here and not read from the config: 14 mph for the
   * BSR, and the sign's wind and gust columns per tier. In both units, as
   * the cards print a limit (knots to a tenth). */
  it('sets the published limits for each of the five, in both units', () => {
    const published: Record<string, { mph: [string, string | null]; kt: [string, string | null] }> = {
      // The BSR's 14 mph is held as whole knots, rounded down (12.17 kt).
      student: { mph: ['14 mph', null], kt: ['12 kt', null] },
      'waiver:0-5': { mph: ['15 mph', '16 mph'], kt: ['13 kt', '13.9 kt'] },
      'waiver:6-10': { mph: ['16 mph', '18 mph'], kt: ['13.9 kt', '15.6 kt'] },
      'waiver:10-20': { mph: ['18 mph', '19 mph'], kt: ['15.6 kt', '16.5 kt'] },
      'waiver:21+': { mph: ['18 mph', '20 mph'], kt: ['15.6 kt', '17.4 kt'] },
    };
    expect(FIVE.map(([, id]) => id)).toEqual(Object.keys(published));
    for (const [words] of FIVE) {
      const chosen = click('student', 'student', words);
      const t = resolveThresholds(chosen);
      for (const unit of ['mph', 'kt'] as const) {
        const [wind, gust] = published[chosen][unit];
        expect(fmtLimitSpeed(t.windCautionKt, unit), `${chosen} wind ${unit}`).toBe(wind);
        expect(t.gustCautionKt == null ? null : fmtLimitSpeed(t.gustCautionKt, unit), `${chosen} gust ${unit}`).toBe(gust);
      }
    }
  });

  it('labels each student profile the way the selector names it', () => {
    expect(profileLabel('student')).toBe('Student · USPA BSR');
    expect(profileLabel(t21)).toBe(`Student · LSPC waiver · ${WAIVER_TIERS[3].label}`);
    expect(profileLabel('licensed')).toBe('Licensed');
  });
});
