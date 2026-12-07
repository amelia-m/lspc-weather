import { describe, expect, it } from 'vitest';
import { disclaimerWalkFaults, type DisclaimerWalk } from '../src/domain/liveSite';

const LABEL = 'Got it, hide notice for 90 days';
// The pop-up behaving, as the live-site check saw it on a fixture build
// (2026-12-07): four stops (two links, the fold, the button), walked twice
// forward and once back.
const GOOD: DisclaimerWalk = {
  opened: true,
  focusOnOpen: LABEL,
  bodyOverflowOpen: 'hidden',
  openAfterEscape: true,
  tabPresses: 12,
  tabsInside: 12,
  closedByButton: true,
  lineAfterButton: true,
  focusAfterButton: 'Read in full',
  bodyOverflowClosed: '',
  lineAfterReload: true,
  reopened: true,
};

describe('the live-site check reads a walk of the disclaimer pop-up', () => {
  it('finds no fault in a pop-up that behaved', () => {
    expect(disclaimerWalkFaults(GOOD, LABEL)).toEqual([]);
  });

  it('names each way a reader could be let past it or stuck in it', () => {
    const one = (change: Partial<DisclaimerWalk>) => disclaimerWalkFaults({ ...GOOD, ...change }, LABEL);
    expect(one({ opened: false })).toEqual(['no pop-up on a first visit']);
    expect(one({ focusOnOpen: '' })[0]).toMatch(/keyboard is not on the button/);
    expect(one({ bodyOverflowOpen: '' })).toEqual(['the page behind scrolls while it is open']);
    expect(one({ openAfterEscape: false })).toEqual(['Escape closed it']);
    expect(one({ tabsInside: 11 })).toEqual(['Tab left it (11 of 12 presses stayed inside)']);
    expect(one({ tabPresses: 0, tabsInside: 0 })[0]).toMatch(/Tab left it/);
    expect(one({ closedByButton: false })).toContain('the button did not close it');
    expect(one({ lineAfterButton: false })).toEqual(['no short line after the button']);
    expect(one({ focusAfterButton: '' })[0]).toMatch(/Read in full/);
    expect(one({ bodyOverflowClosed: 'hidden' })).toEqual(['the page still does not scroll after the button']);
    expect(one({ lineAfterReload: false })).toEqual(['the tap did not hold over a reload']);
    expect(one({ reopened: false })).toEqual(['"Read in full" did not open it again']);
    // The pinned-clock leg makes no reload, and that is not a fault.
    expect(one({ lineAfterReload: null })).toEqual([]);
  });
});
