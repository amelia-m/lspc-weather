import { useEffect, useRef, useState } from 'react';
import type { ViewSection } from '../config/sections';
import { ICON } from '../config/sectionIcons';
import { activeSection } from '../domain/sectionNav';

/** How far down the viewport a card's top has to come before its section is
 *  the current one. */
const LINE_PX = 120;

const cardEl = (card: string): HTMLElement | null => document.querySelector<HTMLElement>(`[data-card="${card}"]`);

/**
 * The section bar (option B of docs/mockups/layout-options-2026-11-25.html;
 * the maintainer, 2026-11-25): five labelled icons that jump to a section
 * of the page and mark the one in view. At the bottom of a phone's screen,
 * in reach of a thumb, and a rail down the left side on a wide one
 * (app.css `.section-bar`). The page itself is unchanged: the flags and the
 * surface wind are still first, and the bar only shortens the trip.
 *
 * Buttons, not links: the address's `#` is the tab (`#pilots`), so a
 * section cannot be one too. A section whose card is not on the page (a
 * card with nothing to show renders nothing) is disabled, not hidden, so
 * the bar's places do not move under the thumb.
 */
export function SectionBar({ sections }: { sections: readonly ViewSection[] }): JSX.Element | null {
  const [active, setActive] = useState<string | null>(sections[0]?.id ?? null);
  const [missing, setMissing] = useState<readonly string[]>([]);
  // The section last chosen from the bar: it settles which of two cards
  // standing level is current (activeSection).
  const chosen = useRef<string | null>(null);

  useEffect(() => {
    let frame = 0;
    const read = (): void => {
      frame = 0;
      const found = sections.flatMap((s) => {
        const el = cardEl(s.card);
        return el ? [{ id: s.id, top: el.getBoundingClientRect().top }] : [];
      });
      const doc = document.documentElement;
      const atEnd = window.innerHeight + window.scrollY >= doc.scrollHeight - 2;
      setActive(activeSection(found, LINE_PX, { atEnd, chosen: chosen.current }));
      const gone = sections.filter((s) => !found.some((f) => f.id === s.id)).map((s) => s.id);
      setMissing((prev) => (prev.join() === gone.join() ? prev : gone));
    };
    const onScroll = (): void => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    read();
    // Cards arrive with the data and change height as it loads, which moves
    // every card below them: read again on a slow tick as well as on scroll.
    const tick = window.setInterval(read, 1500);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.clearInterval(tick);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [sections]);

  if (sections.length === 0) return null;
  const go = (id: string, card: string): void => {
    chosen.current = id;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    cardEl(card)?.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  };
  return (
    <nav className="section-bar" aria-label="Jump to a section">
      {sections.map((s) => (
        <button
          key={s.id}
          type="button"
          aria-current={s.id === active ? 'true' : undefined}
          disabled={missing.includes(s.id)}
          onClick={() => go(s.id, s.card)}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={ICON[s.icon]} />
          </svg>
          {s.label}
        </button>
      ))}
    </nav>
  );
}
