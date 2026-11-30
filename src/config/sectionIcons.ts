import type { SectionIcon } from './sections';

/** One line-drawn glyph per section, 24 px square; the word under it is the
 *  label, so these are decoration and hidden from a screen reader. The
 *  trial layout's bar (PlaceBar) draws from the same set. */
export const ICON: Record<SectionIcon, string> = {
  wind: 'M3 8h10a3 3 0 1 0-3-3M3 12h15a3 3 0 1 1-3 3M3 16h7',
  aloft: 'M12 3v18M6 9l6-6 6 6M5 15h4M15 15h4M5 20h4M15 20h4',
  sky: 'M7 18h10a4 4 0 0 0 .5-8A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z',
  outlook: 'M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zM4 10h16M9 3v4M15 3v4',
  radar: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM12 12l6-6',
  now: 'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0zM12 7v5l3 2',
  chart: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14',
  taf: 'M5 4h14v16H5zM8 9h8M8 13h8M8 17h5',
  more: 'M5 6h14M5 12h14M5 18h14',
};
