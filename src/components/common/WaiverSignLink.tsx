/** The posted sign the waiver tiers were transcribed from, served with the
 *  site: a crop of docs/lspc-waivered-wind-limits.jpg (the photo as taken,
 *  kept there as the record) to the framed sign, 1,400 px wide. Undated,
 *  like the photo. */
export const WAIVER_SIGN_PHOTO = `${import.meta.env.BASE_URL}lspc-waiver-sign.jpg`;

/**
 * A link to the photo of the sign, where the tiers read off it are cited:
 * beside the Surface wind card's source for a tier's limit, and on
 * `#citations` beside the request to confirm the transcription (the
 * maintainer, 2026-11-30: "move it"; it sat under the tier buttons in the
 * header from 2026-10-09). The club citation itself links the typed
 * transcription in the repository; this is the thing it was typed from, so a
 * jumper can set one against the other without leaving the site for GitHub.
 * Not a citation: the photo is undated, and the link says so.
 */
export function WaiverSignLink(): JSX.Element {
  return (
    <a className="sign-photo" href={WAIVER_SIGN_PHOTO} target="_blank" rel="noopener noreferrer">
      photo of the posted sign (undated)
    </a>
  );
}
