import type { ReactNode } from 'react';

/**
 * A fold for a note the maintainer has said need not be in view, named for
 * what it holds ("More on this limit"). Not "Stats for nerds" (NerdStats:
 * how sources compare, how a figure is worked out) and not "How to read
 * this" (ReadingKey: a table's key).
 *
 * Its first use, and the reason it exists (the maintainer, 2026-12-05, of
 * the round-reserve note under the student's wind limit: "This does not
 * need to be visible on main page, can it can go in a more info section?"):
 * BSR 2-1 H's second, lower ground-wind maximum for solo students on round
 * reserves, which no band or line here checks, with her dated word that no
 * student rig at LSPC carries one. The card's rule is that a caveat stays
 * in view; this one is folded on her word, because by that fact it binds
 * no student here. It is not a licence to fold another caveat: ask her.
 * That note left the cards for the About page on 2026-12-12, at her word.
 * What this holds now, each at her word: most of the Licensed note on the
 * Wind card (2026-12-06) and USPA's advice on jumping in the cold under the
 * temperature key (2026-12-12).
 *
 * Native `<details>`, closed by default: the text stays in the page, for
 * find-in-page and the tests.
 */
export function MoreInfo({ label, children }: { label: string; children: ReactNode }): JSX.Element {
  return (
    <details className="more-info">
      <summary className="small">{label}</summary>
      {children}
    </details>
  );
}
