import { PLACES } from '../config/places';
import { trialHash, type PlaceId } from '../domain/trialNav';
import { ICON } from '../config/sectionIcons';

/**
 * The trial layout's bar (option C): five places, each a short page with an
 * address of its own. Links, not buttons, where the section bar's are
 * buttons: here a place is a page, so the back button, a reload, and a
 * shared link all land on it. `#` for Now, since an empty href would be the
 * page's own address with whatever `#` it has.
 *
 * It takes the section bar's look and position (app.css `.section-bar`):
 * the bottom of a phone, a rail down the left side of a wide screen.
 */
export function PlaceBar({ current }: { current: PlaceId }): JSX.Element {
  return (
    <nav className="section-bar place-bar" aria-label="Pages">
      {PLACES.map((p) => (
        <a key={p.id} href={trialHash(p.id) || '#'} aria-current={p.id === current ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d={ICON[p.icon]} />
          </svg>
          {p.label}
        </a>
      ))}
    </nav>
  );
}
