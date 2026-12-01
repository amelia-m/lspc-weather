/**
 * The drop zone's own pages, drawn as "At the DZ" on `#about` and on the
 * trial layout's More page.
 *
 * The maintainer, 2026-11-30, first for a version of this app at another
 * drop zone and then for this one ("Idk why we don't have the burble
 * manifest on my lspc page"): a list of the DZ's pages a jumper wants beside
 * the weather. Links only. What is on those pages (hours, prices, a menu)
 * is the DZ's and changes without notice, so none of it is copied here: a
 * copy would go stale and would read as the club's own word on a page that
 * is not the club's.
 *
 * These four are as she gave them that day. None was opened from the
 * sandbox this was written in (its network allows none of the four hosts),
 * so each rests on her word, and no check here watches them: Facebook and
 * Instagram answer a script with a sign-in wall, which would fail a daily
 * check on days nothing was wrong. The club's Burble manifest is not among
 * them yet: its address has not been given, and is not guessed from the
 * storefront's.
 */
export interface DzLink {
  /** The link's own words. */
  label: string;
  url: string;
  /** What it is, where the label does not say. */
  about?: string;
}

export const DZ_LINKS: readonly DzLink[] = [
  { label: 'skydivelspc.com', url: 'https://skydivelspc.com/', about: 'the club’s website' },
  { label: 'Burble storefront', url: 'https://store.burblesoft.com/?dz_id=6743', about: 'the club’s store' },
  { label: 'Facebook', url: 'https://www.facebook.com/skydivelspc' },
  { label: 'Instagram', url: 'https://www.instagram.com/skydivelspc/' },
];
