import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { CitationsPage } from '../src/components/CitationsPage';
import { ProfileSelector } from '../src/components/ProfileSelector';
import { SurfaceWindObserved } from '../src/components/SurfaceWindPanel';
import { METAR_FIXTURE } from '../src/api/fixtures/metar';
import {
  profileShortLabel,
  resolveThresholds,
  WAIVER_TIERS,
  withOverrides,
  type Thresholds,
  type WindProfileId,
} from '../src/config/thresholds';
import { normalizeMetar } from '../src/domain/normalize';

/* The photo of the posted sign the waiver tiers were typed from. The
 * maintainer, 2026-11-30 ("move it"): off the header, where it sat under the
 * tier buttons, and onto the two places the tiers are cited, so a jumper can
 * set the typing against the photo where the figure is used. The photo is
 * served with the site (public/), so it opens without GitHub. */
const LINK =
  '<a class="sign-photo" href="/lspc-waiver-sign.jpg" target="_blank" rel="noopener noreferrer">photo of the posted sign (undated)</a>';

const card = (profile: WindProfileId | Thresholds) =>
  renderToStaticMarkup(
    createElement(SurfaceWindObserved, {
      current: normalizeMetar({ ...METAR_FIXTURE[0], wspd: 10, wgst: null }),
      thresholds: typeof profile === 'string' ? resolveThresholds(profile) : profile,
      label: typeof profile === 'string' ? profileShortLabel(profile) : 'test',
      unit: 'kt',
    }),
  );

describe('the photo of the waiver sign', () => {
  it('is on the Surface wind card beside the source of a waiver tier’s limit, on every tier', () => {
    for (const tier of WAIVER_TIERS) {
      // The typed transcription's link, then the photo, on the one line.
      expect(card(tier.id), tier.id).toMatch(
        new RegExp(`LSPC Waivered Wind Limits</a>.*?</span> \\(${LINK.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\)</p>`),
      );
    }
  });

  it('stays beside the source when the tier’s figure has been edited in Settings', () => {
    const edited = withOverrides(resolveThresholds(WAIVER_TIERS[0].id), { windCautionKt: 12 });
    expect(card(edited)).toContain('Edited in Settings.');
    expect(card(edited)).toContain(LINK);
  });

  it('is not on the card for a profile whose limit is not the club’s', () => {
    // The student limit is BSR 2-1 H's and a licensed jumper has none: the
    // sign is the source of neither.
    expect(card('student')).not.toContain('sign-photo');
    expect(card('licensed')).not.toContain('sign-photo');
  });

  it('is on the citations page beside the request to confirm the transcription', () => {
    const html = renderToStaticMarkup(createElement(CitationsPage));
    expect(html).toContain(`please confirm the transcription matches the current posted sign. It was made from this ${LINK}.`);
  });

  it('is no longer under the tier buttons in the header, on a waiver tier or any other profile', () => {
    const header = (profile: WindProfileId) =>
      renderToStaticMarkup(
        createElement(ProfileSelector, {
          profile,
          lastStudent: 'student',
          onChange: () => {},
          license: 'A',
          onLicenseChange: () => {},
        }),
      );
    for (const profile of [WAIVER_TIERS[0].id, WAIVER_TIERS[3].id, 'student', 'licensed'] as WindProfileId[]) {
      expect(header(profile), profile).not.toMatch(/posted sign|lspc-waiver-sign/i);
    }
    // The tiers themselves are still there on every student profile.
    expect(header(WAIVER_TIERS[0].id)).toContain(`aria-label="LSPC waiver, ${WAIVER_TIERS[0].label}"`);
    expect(header('student')).toContain(`aria-label="LSPC waiver, ${WAIVER_TIERS[0].label}"`);
  });

  it('points at a photo the site actually serves, sized for the web', async () => {
    const fs = (await import(/* @vite-ignore */ 'node:' + 'fs')) as {
      readFileSync: (p: string) => Uint8Array;
    };
    const jpg = fs.readFileSync(decodeURIComponent(new URL('../public/lspc-waiver-sign.jpg', import.meta.url).pathname));
    // A JPEG (FF D8 FF), and a crop for the web rather than the 3 MB original.
    expect([...jpg.slice(0, 3)]).toEqual([0xff, 0xd8, 0xff]);
    expect(jpg.length).toBeLessThan(400_000);
  });
});
