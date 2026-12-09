import { VIEW_HASH, VIEW_LABEL } from '../config/views';

/**
 * One line at the foot of the Jumpers tab's cards saying where the Wing
 * loading card went (it was the last card there until 2026-11-25, when it
 * and the pointer to USPA's Canopy Risk Quotient got a tab of their own). A
 * first pass for the maintainer to confirm (2026-12-09).
 *
 * A sentence and a link, in the muted type of a note: no border, no level,
 * and no figure, so it cannot read as a flag or as a card. It sits outside
 * the grid, whose children must stay the cards (MasonryGrid sizes them, and
 * the section bar finds them by `data-card`).
 */
export function CanopyPointer(): JSX.Element {
  return (
    <p className="muted small canopy-pointer">
      Wing loading and USPA&rsquo;s Canopy Risk Quotient are on the{' '}
      <a href={VIEW_HASH.canopy}>{VIEW_LABEL.canopy} tab</a>.
    </p>
  );
}
