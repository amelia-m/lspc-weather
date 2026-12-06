/**
 * When the banner above the flags is the short line and when it is the full
 * note.
 *
 * The maintainer, 2026-11-30, choosing among four forms: the note in full
 * until the reader taps its button, then one line, on the standard page and
 * the trial alike. The full note took 229 px of a phone's first screen on
 * every one of the trial's short pages. A tap is asked for, not a second
 * visit, because a first load scrolled past is not a note read; the weather
 * stays in view under it throughout, since a screen to accept before any
 * wind figure reads as a liability waiver and gets tapped through unread.
 *
 * The tap is kept in this browser only and holds until one of two things:
 * - the words in view change (`DISCLAIMER_WORDING`): the reader
 *   acknowledged other words;
 * - `DISCLAIMER_RETURNS_AFTER_DAYS` pass: a shared tablet at the DZ, or a
 *   season away, should not hide the note for good. 90 days is the
 *   maintainer's word of 2026-11-30 ("go with 90"), over the 30 it shipped
 *   with: a regular reader shown the full note every month learns to tap
 *   it away unread. It limits nothing about the weather.
 *
 * Anything unreadable is "not tapped": a browser that refuses storage, a
 * record from another shape, a clock set back behind the tap. The failure
 * this guards is the note never showing, so every doubt shows it.
 *
 * Pure: the stored text and the time are passed in.
 */

/** The day the banner's in-view words were last changed. A test pins those
 *  words to this date by fingerprint, so a rewording fails until the date
 *  moves, and moving it shows every reader the note in full again. */
export const DISCLAIMER_WORDING = '2026-12-06';

/** Days a tap holds before the note is shown in full again. */
export const DISCLAIMER_RETURNS_AFTER_DAYS = 90;

/** The button's words. "Got it" until 2026-12-02, when the maintainer asked
 *  for a bigger button that says what the tap does; "Acknowledge and
 *  dismiss for 90 days" until 2026-12-06, when the note became a pop-up
 *  and she gave these ("got it, hide notice for 90 days"). The figure is
 *  the period above, so the two cannot part. Here and not in the component
 *  because the live-site check reads the button by these words
 *  (scripts/liveSite.ts). */
export const DISCLAIMER_ACK_LABEL = `Got it, hide notice for ${DISCLAIMER_RETURNS_AFTER_DAYS} days`;

const DAY_MS = 24 * 60 * 60 * 1000;

/** What a tap on the button stores: which words, and when. */
export function disclaimerAck(nowMs: number, wording: string = DISCLAIMER_WORDING): string {
  return JSON.stringify({ wording, at: nowMs });
}

/** Whether the banner is the short line: only on a readable record of a tap
 *  on these words, no older than the period and not from the future. */
export function disclaimerIsShort(
  stored: string | null,
  nowMs: number,
  wording: string = DISCLAIMER_WORDING,
): boolean {
  if (!stored) return false;
  let record: unknown;
  try {
    record = JSON.parse(stored);
  } catch {
    return false;
  }
  if (typeof record !== 'object' || record === null) return false;
  const { wording: seen, at } = record as { wording?: unknown; at?: unknown };
  if (seen !== wording || typeof at !== 'number' || !Number.isFinite(at)) return false;
  const age = nowMs - at;
  return age >= 0 && age < DISCLAIMER_RETURNS_AFTER_DAYS * DAY_MS;
}
