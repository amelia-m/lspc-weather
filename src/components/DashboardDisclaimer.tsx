import { useEffect, useRef, useState, type Ref } from 'react';
import { METAR_STATION_OFFSET, SITE } from '../config/site';
import { SIM_LAST_READ } from '../config/readingLog';
import { safeLocalGet, safeLocalSet } from '../api/safeStorage';
import { DISCLAIMER_ACK_LABEL, DISCLAIMER_RETURNS_AFTER_DAYS, disclaimerAck, disclaimerIsShort } from '../domain/disclaimerSeen';
import { SimTerm } from './common/SimTerm';

const SEEN_KEY = 'lspc:disclaimerSeen';

/** Where the observations are taken: a limit on every reading on the page,
 *  so the full note and the short line both carry it (the maintainer,
 *  2026-11-24: in plain view, not in a fold). "Not at the drop zone" since
 *  2026-12-04, her word, where it said "not from the field"; the distance
 *  stands without "of the drop zone", which would name it twice in one
 *  clause. The phrase is bold (her word the same day, over an underline:
 *  the note already has three underlined links, and an underlined phrase
 *  reads as a fourth). Bold is markup, outside the words a tap
 *  acknowledges, so it showed nobody the note again. */
function StationSentence(): JSX.Element {
  return (
    <>
      Observations are from {SITE.metarStation.id}, about {Math.round(METAR_STATION_OFFSET.distanceMi)} mi{' '}
      {METAR_STATION_OFFSET.compass}, <strong>not at the drop zone</strong>
    </>
  );
}

/**
 * The banner in full.
 *
 * What stays in view is what every reader needs before acting on anything
 * below it: nobody has endorsed this, it decides nothing, its cited limits
 * are readings rather than an instructor's or S&TA's sign-off, and who does
 * decide. "Instructor or S&TA" since 2026-11-30, at the maintainer's word:
 * the note said "licensed professional", and a licensed skydiver is not who
 * it meant.
 * The provenance behind that (when the citations were read, that the club
 * tiers come from a photo) is in a section closed by default. It is detail
 * for a reader checking a value, and printed in full it pushed the
 * advisories down a phone screen.
 *
 * `onGotIt` draws the button that shortens it; without one (a browser that
 * cannot be asked, a test) the note is simply in full.
 */
export function DisclaimerFull({
  onGotIt,
  buttonRef,
}: {
  onGotIt?: () => void;
  buttonRef?: Ref<HTMLButtonElement>;
}): JSX.Element {
  return (
    <div className="disclaimer">
      <p>
        <strong>
          In development: not endorsed or approved by USPA, LSPC, or any instructor or S&amp;TA.
        </strong>{' '}
        Advisory only. This dashboard flags conditions and cites guidance; it does not decide
        whether it is safe to jump. Its cited limits are readings of the sources, not an
        instructor&rsquo;s or S&amp;TA&rsquo;s sign-off: verify each against its source before relying on it (the{' '}
        <a href="#citations">citations page</a> lists them). Always confirm conditions with current
        official sources, the <SimTerm term="sta">S&amp;TA</SimTerm>, and the pilot in command.
      </p>
      {/* Out of the fold below (the maintainer, 2026-11-24): where the
          observations are taken is a limit on every reading on the page,
          not background on the sources. */}
      <p>
        <StationSentence />; forecasts and winds are gridded to the drop zone.
      </p>
      <details className="disclaimer-more">
        <summary>About the sources</summary>
        <p>
          The citations to the USPA SIM, the CFRs and the FAA began as AI recollections and were
          read at their sources on 2026-09-22 and 2026-09-23 (every cited SIM part again on {SIM_LAST_READ}); the club wind tiers are transcribed
          from an undated photo of the posted sign. The citations page records what each source
          says, what a reading could not settle, and when each source was last read.
        </p>
      </details>
      {onGotIt && (
        <p className="disclaimer-act">
          <button type="button" className="disclaimer-button" ref={buttonRef} onClick={onGotIt}>
            {DISCLAIMER_ACK_LABEL}
          </button>
          {/* "Dismiss" on the button is not the whole of it: one line
              stays, and the note is back when its words change. Said here,
              under the button, in the note's own type. */}
          <span className="disclaimer-act-note">
            This shortens the note to one line in this browser. The full note returns after{' '}
            {DISCLAIMER_RETURNS_AFTER_DAYS} days, or sooner if its words change.
          </span>
        </p>
      )}
    </div>
  );
}

/**
 * The banner after the button's tap: one sentence-length line (four lines of a
 * phone against the full note's dozen), in the full note's own type and
 * colours. It keeps the three things the page cannot be read without: the
 * club and USPA have not endorsed it, it does not decide, and the
 * observations are not taken at the drop zone. The rest (no instructor's or S&TA's
 * approval either, that the limits are readings to verify, who to confirm
 * with, the sources) is a tap away, and comes back unasked when the words
 * change or the period runs out (src/domain/disclaimerSeen.ts).
 */
export function DisclaimerLine({
  onReadFull,
  buttonRef,
}: {
  onReadFull: () => void;
  buttonRef?: Ref<HTMLButtonElement>;
}): JSX.Element {
  return (
    <div className="disclaimer disclaimer-short">
      <p>
        <strong>In development: not endorsed by USPA or LSPC.</strong> It does not decide whether it is safe
        to jump. <StationSentence />.{' '}
        <button type="button" className="disclaimer-link" ref={buttonRef} onClick={onReadFull}>
          Read in full
        </button>
      </p>
    </div>
  );
}

/**
 * The banner above the advisories on every tab, in both layouts: in full
 * until the reader taps its button, then one line (the maintainer,
 * 2026-11-30; the button read "Got it" until 2026-12-02). The tap is kept in this browser; when it stops holding is
 * src/domain/disclaimerSeen.ts. Storage that cannot be read is no tap, so a
 * private window sees the note in full on every load.
 */
export function DashboardDisclaimer(): JSX.Element {
  const [short, setShort] = useState(() => disclaimerIsShort(safeLocalGet(SEEN_KEY), Date.now()));
  // After a tap the tapped button is gone; put the keyboard on the one that
  // took its place, or a keyboard reader is dropped at the top of the page.
  // Not on first render: the page should not open with focus in the banner.
  const tapped = useRef(false);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (tapped.current) button.current?.focus();
  }, [short]);

  if (short) {
    return (
      <DisclaimerLine
        buttonRef={button}
        onReadFull={() => {
          tapped.current = true;
          setShort(false);
        }}
      />
    );
  }
  return (
    <DisclaimerFull
      buttonRef={button}
      onGotIt={() => {
        tapped.current = true;
        safeLocalSet(SEEN_KEY, disclaimerAck(Date.now()));
        setShort(true);
      }}
    />
  );
}
