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
 * These four are as she gave them that day. Read on 2026-12-01, once she
 * had allowed the hosts: skydivelspc.com is the club's site by its own
 * title, the storefront's page is headed "Lincoln Sport Parachute Club",
 * and the club's site itself links the storefront and both social pages at
 * these addresses. Facebook and Instagram were not opened (they answer a
 * script with a sign-in wall), which is also why no daily check watches
 * the list: it would fail on days nothing was wrong.
 *
 * The Burble sign-in is the address she gave on 2026-11-30 after asking why
 * the club's Burble manifest was not on the page. It was not opened: the
 * sandbox's network does not allow the host, and it is a sign-in page, so
 * what is behind it is hers to say, and the line beside it says only that
 * it is for jumpers with an account.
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
  { label: 'Burble sign-in', url: 'https://burblesoft.com/login/me', about: 'the club’s manifest, for jumpers with a Burble account' },
  { label: 'Burble storefront', url: 'https://store.burblesoft.com/?dz_id=6743', about: 'the club’s store' },
  { label: 'Facebook', url: 'https://www.facebook.com/skydivelspc' },
  { label: 'Instagram', url: 'https://www.instagram.com/skydivelspc/' },
];
