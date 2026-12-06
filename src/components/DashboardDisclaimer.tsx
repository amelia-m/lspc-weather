import { useEffect, useRef, useState, type KeyboardEvent, type Ref } from 'react';
import { METAR_STATION_OFFSET, SITE } from '../config/site';
import { SIM_LAST_READ } from '../config/readingLog';
import { safeLocalGet, safeLocalSet } from '../api/safeStorage';
import { DISCLAIMER_ACK_LABEL, disclaimerAck, disclaimerIsShort } from '../domain/disclaimerSeen';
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
 * Shorter since 2026-12-06 (the maintainer, of a copy of this dashboard:
 * "reduce redundancy", and she dropped "check each limit against its
 * source"): it says once that nobody has endorsed it and no instructor has
 * signed off its rules, that it decides nothing, and who does decide.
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
        <strong>Not endorsed by USPA, LSPC, or by any instructor or S&amp;TA</strong>, and no instructor has
        signed off its cited rules (the <a href="#citations">citations page</a> lists them). It flags
        conditions; it does not decide whether it is safe to jump. Confirm with the drop zone&rsquo;s
        staff, the <SimTerm term="sta">S&amp;TA</SimTerm>, and the pilot in command.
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
          The citations to the USPA SIM, the CFRs, and the FAA began as AI recollections and were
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
        <strong>Not endorsed by USPA, LSPC, or by any instructor or S&amp;TA.</strong> It does not decide
        whether it is safe to jump. <StationSentence />.{' '}
        <button type="button" className="disclaimer-link" ref={buttonRef} onClick={onReadFull}>
          Read in full
        </button>
      </p>
    </div>
  );
}

/**
 * The note on every tab, in both layouts: in full, as a pop-up over the
 * page, until the reader taps its button, then one line where the banner
 * sat (the maintainer, 2026-12-06). On 2026-11-30 she chose a banner in the
 * page over a screen to accept before any weather, which reads as a waiver
 * and gets tapped through; her word now, of a copy of this dashboard:
 * "Tapped through is fine but it needs to be noticed as a separate piece
 * from the rest of the page so the popup does a better job of that I
 * think". The tap is kept in this browser; when it stops holding is
 * src/domain/disclaimerSeen.ts. Storage that cannot be read is no tap, so a
 * private window meets the pop-up on every load.
 */
export function DashboardDisclaimer(): JSX.Element {
  const [short, setShort] = useState(() => disclaimerIsShort(safeLocalGet(SEEN_KEY), Date.now()));
  // After a tap the tapped button is gone; put the keyboard on the one that
  // took its place, or a keyboard reader is dropped at the top of the page.
  // Not on first render: the page should not open with focus in the banner.
  const tapped = useRef(false);
  const button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    // Open, the pop-up takes the keyboard and the page behind it does not
    // scroll; closed, focus goes to the line's "Read in full" after a tap.
    if (!short) {
      // preventScroll: the pop-up is drawn where the banner would sit, and
      // focusing its button would scroll the page behind it.
      button.current?.focus({ preventScroll: true });
      const before = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = before;
      };
    }
    if (tapped.current) button.current?.focus();
    return undefined;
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
  // In full it is a pop-up over the page, drawn where the banner sat so the
  // page's order is the same without the stylesheet. Only the button closes
  // it: the tap is what lets it shorten, so Escape and a tap on the dimmed
  // page do nothing.
  return (
    <div className="disclaimer-modal" role="dialog" aria-modal="true" aria-label="About this page" onKeyDown={keepTabInside}>
      <DisclaimerFull
        buttonRef={button}
        onGotIt={() => {
          tapped.current = true;
          safeLocalSet(SEEN_KEY, disclaimerAck(Date.now()));
          setShort(true);
        }}
      />
    </div>
  );
}

/** Tab stays among the pop-up's own links and button while it is open: the
 *  page behind is dimmed and cannot be scrolled, so a keyboard walking off
 *  into it would be working controls it cannot see. */
function keepTabInside(e: KeyboardEvent<HTMLDivElement>): void {
  if (e.key !== 'Tab') return;
  const stops = [...e.currentTarget.querySelectorAll<HTMLElement>('a[href], button, summary')];
  const first = stops[0];
  const last = stops[stops.length - 1];
  if (!first || !last) return;
  const at = document.activeElement;
  if (e.shiftKey && at === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && at === last) {
    e.preventDefault();
    first.focus();
  }
}
