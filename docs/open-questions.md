# Open questions and follow-ups

> Open-Meteo figures in this document are weather data by
> [Open-Meteo.com](https://open-meteo.com/), under
> [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), reworked as
> the document describes (set against other sources, counted,
> differenced or interpolated). See [open-meteo-terms.md](open-meteo-terms.md).

Live backlog. A closed item is kept for a while under a "Done" or "Settled"
heading, then deleted; the repository history is the record.

## The Student limits as one row, 2026-12-18: built, pull request open, hers to see before it merges

Her word that day, of a desktop screenshot of the header on a waiver tier: "I think we can make the BSR student button just one box to the left of the lspc waiver # of jumps selector rather than a stacked BSR/waiver then the waiver groups below". Built by a session dispatched under a contract: the "USPA BSR | LSPC waiver" switch is gone, and on Student one row holds the BSR's button and the four tiers (`ProfileSelector`; CLAUDE.md, "Below 900 px the dashboard's header is a grid", has the figures). No limit, flag, or card wording changed; Licensed and Pilots measure as before. Seen in Chromium on a fixture build at 1280, 1120, 1000, 900, 899, 768, 600, 480, 390, 389, 360, and 320 px in Inter and DejaVu Sans, on the standard page and the trial layout: no sideways scroll, no button past the screen or clipped. The live-site script passed on the fixture build at the 11:45 PM clock (39 page loads, Open-Meteo not asked). Pull request #403, not merged: she has not seen it. One read-only review of the diff: six findings, none a functional bug, each answered in the pull request's body.

Hers to answer, each as put to her:

1. **The labels.** Built (A): the words "LSPC waiver, by jumps" before the tiers, which read "0–5", "6–10", "10–20", and "21+". Shown beside it as mock-ups: (B) "LSPC waiver" and the tiers as they were worded, "0–5 jumps" to "21+ jumps", which runs 62 px past a 390 px screen and 49 px past a 320 px one unless the tiers wrap to a third line; (C) no words between, one joined bar, "Waiver 0–5" on the first tier and "21+ jumps" on the last, which leaves "6–10" and "10–20" saying neither whose they are nor what they count. Which does she want, or other words?
2. **On a phone the header on the BSR is one line taller than it was** (97 to 128 px at 320, 99 to 130 at 360, 101 to 132 at 390, in Inter), because the tiers are now in view there too; on a waiver tier it is 3 px taller in Inter (the tiers are the BSR button's height, 25 px, where they were 22) and 54 to 56 px shorter in DejaVu Sans. Her screenshot was a desktop one, where every state is now 94 px (a waiver tier was 122). Is the taller BSR header on a phone acceptable? The alternative not built: below 900 px keep the tiers behind a "LSPC waiver" button, as before.
3. **A pressed tier is now the blue of every other pressed button**; it was the Watch flag's yellow. Decided for her to confirm: five buttons of one choice press alike, and a flag's colour on a control read as a level. Undo: one rule in src/styles/app.css.
4. **The waiver tier last used is no longer remembered** (`lspc:lastWaiverTier`): it was read only by the "LSPC waiver" button, to open on the tier last chosen, and that button is gone. Licensed and back still returns to the student choice last made. A browser that used the site before keeps the old key; nothing reads or deletes it. Decided for her to confirm.
5. **From 900 px the subtitle wraps to two lines before the controls drop under the title** (new rule, the dashboard's header only): without it the longer row put the controls under the title at 900 to about 1,200 px, and at 1,280 px in DejaVu Sans (155 px of header). Decided for her to confirm.

Not checked, said so: the row was not tried with a screen reader (the group's name, each button's name, and its pressed state are in the markup and held by tests/profileSelector.test.ts) or on a real phone; keyboard order is the markup's order, which is the order on screen, read from the screenshots and not tabbed through in a browser. No test holds that App no longer writes `lspc:lastWaiverTier`: App is not rendered by a test, and the selector no longer takes the value. The phone layout is held by `scripts/headerMeasure.mjs`, run by hand, and by the live-site check's page-width rule, not by `npm test`.

## The talk's wording pass, 2026-12-17: merged at her word, three questions left

At her word that day ("review and update the slide deck. in particular, reduce ai slop speak and cliche vibe codey jargon or writing style") a session reworded six slide titles, a few slide sentences, and most of the speaker notes; each change, with the old wording, is in docs/talks/lincoln-ai-meetup/review-2026-12-17.md. No claim changed; C38 was added. Both renders were re-made by `scripts/renderTalk.sh` and measured in Chromium at 1280 and 390 px (26 slides, none over its frame). Pull request #398.

1. **Settled 2026-12-18:** her word, "keep Trust, but verify and merge 398". Any row of the review file can still be reverted on its own.
2. **Settled 2026-12-18: the title stays "Trust, but verify"** (her word, as above). The candidate not taken was "How LSPC Weather was built".
3. **Where the disclosure of this pass goes.** It is one clause on the AI disclosure slide ("and revised the deck's wording on 17 December 2026", C38). She may want it elsewhere, worded differently, or naming the model: the slide's models bullet lists the five to 11 November and not this pass's, which the commit trailers name. The date is the UTC date; the first commit was made at 11:04 PM on 16 December in Lincoln, so she may want the 16th. The front matter still says "November 2026".
4. **Should the deck's facts be brought up to date?** They are as of 2026-11-11 and 2026-11-23 and were not touched (the contract ruled out changing claims). Seen while reading, not searched for in full: the slide notes quote the flag list's subtitle as "Flags only, not a go/no-go call. You decide." where the site now says "Not a go/no-go call. You decide."; "the Surface wind card" is now half of the Wind card; the counts (626 commits, 276 pull requests, 1,368 tests, the models' commit counts) are the 11 November figures and say so only in the appendix. Assumed, not checked: that every other claim still matches the site today; a fresh pass of claims.md against `main` would settle it.
5. **A notes line with no claim behind it:** "The first version had its own thresholds, like any weather app." (The no-verdict rule). "Like any weather app" is a generalisation; left because cutting it changes what is said.

## Check in with her, 2026-12-09 (she asked: "I'm tired and I'm not sure, go with your recommendation and log a check in with me tomorrow")

**Given to her 2026-12-09 at 10:00 Central; her only answers since were to the CLAUDE.md cut ("refresh", then "sure", 2026-12-11). Still owed, each as put below: confirm or undo the timeout note and its all-loads limit; confirm or undo no retry after the app's timeout; the 45 s quick refresh, leave it (recommended) or have it ask again only for the sources that failed; and the ten-minute refresh, which the answer to her "maybe 7" was to keep.**

Two things built on 2026-12-09 at her word, for her to look at again rested:

Both landed as #385 (d2069c5) that day; the deploy and both legs of the live-site check passed (run 48231330056, Open-Meteo answering all 24 requests, no timeout met). A reminder is set for 2026-12-09 at 10:00 Central in this session. **First timed-out run, read 2026-12-09 16:00Z:** run 48251153948 (07:20Z, after #386, another session's merge) passed with the note on two of the twelve weather loads, both on Pilots ("Winds aloft: error: Request timed out after 20 s"), and sent 24 Open-Meteo requests, so no second tries; the other ten loads were answered. Both rules behaved as written; before #385 that run would have failed. The check-in was given to her that morning; her answers are still owed.

1. **The live-site check's timeout note, with a limit.** One load timing out on Open-Meteo is a note; the run fails when every load that shows weather timed out (`openMeteoNeverAnswered`, src/domain/liveSite.ts). What she weighs: a green run still does not say Open-Meteo answered every page, only at least one. Undo: the rule, or the note itself.
2. **No second try after the app's own timeout** (her "y" and "go"): Open-Meteo is asked once more after a network failure or a 5xx, not after the 20 s timeout; three attempts until then (`OPEN_METEO_OPTS`, src/api/openMeteo.ts). What she weighs, found while building: the 20 s and the extra tries were put in for phones on a weak signal at the drop zone, and on such a phone the winds card will now more often say stale or missing until the ten-minute refresh or a tap on Refresh. Undo: one line.

**Corrected 2026-12-09, after she asked for the three-minute retry to be built: it was not built, because the app already does more.** A refresh in which any source failed is followed once by a whole refresh 45 seconds after it settles (`QUICK_RETRY_MS`, src/hooks/useWeatherData.ts: one per run of failures, then the ten-minute refresh). So after a winds timeout the reader waits about 45 seconds for a second ask, not ten minutes: what this session told her on that point, twice, was wrong (it had not read the hook). With #385 the sequence on a slow Open-Meteo is one ask, 20 s, then one more ask 45 s later, and then the ten-minute refresh. That quick refresh asks every source again, not only the one that failed: when only the winds failed it also asks NWS, IEM, the relay, and the outlook (one more Open-Meteo call). Put to her: leave it, or have the quick refresh ask again only for the sources that failed. Her question of the ten-minute refresh as seven stands answered as before: each reader's timer starts when they open the page, and seven would cost 43% more Open-Meteo calls a tab.

## Decided for her to confirm, 2026-12-09

**Landed 2026-12-09 as #383 (35a81c0):** the deploy and both legs of the live-site check passed on a runner (run 48212203959), the new no-weather rule included; the live leg sent Open-Meteo 34 requests, about 180 calls, where a run was 24 and about 127: the app's second tries on a slow Open-Meteo, ten failed attempts that run (docs/live-checks-tally.md, "Why a live-site run sometimes sends Open-Meteo more"). The deployed script (`index-COrN5Bin.js`), fetched that day, holds the Canopy pointer's sentence, the new GPS caption, and "on a true bearing of"; the page was not looked at in a browser after the deploy. The timeout note has not yet met a timed-out run.

Her word that day: "for outstanding items that are questions, if there is a strong recommendation or an easy revert, log those decisions and dispatch agents to do a first pass and I'll confirm later". Each line is the decision, why, and how to take it back. Agents built the code items on local branches under a contract she was shown; the results are under "Done 2026-12-09" once merged.

1. **Issue #375 closed** with a line naming #376 (confirmed, her "y", 2026-12-09). Why: nothing left to fix, and an open `live-site` issue collects later, unrelated failures. Undo: reopen it.
2. **A timeout of the winds request to Open-Meteo is a note of the live-site check, as its 429 is.** Why: 8 of the month's 15 failed runs were that one request timing out from the runner, the rest of each run passing, none the site's (docs/live-checks-tally.md). Undo: one rule in src/domain/liveSite.ts. She asked its cost (2026-12-09), answered: a passing run no longer says Open-Meteo answered, so an outage every reader meets, or a change of ours that makes the request too slow, passes as a note nobody reads; offered, not built: keep the note for a load or two and fail the run when every load that shows weather timed out.
3. **`.gitattributes` added** (her global rule asks every repository to carry one; confirmed, her "fine", 2026-12-09). Undo: delete the file; no other file changed.
4. **The project profile notes the one force-push she approved**; the rule itself is unchanged.
5. **The jump run's bearing box says "true"**: the forecast winds it is worked against are in degrees true, and a magnetic bearing here differs by 2°, under the box's 10° steps. Undo: the label's word.
6. **The GPS point's caption names the instructor's agreement** (her word of 2026-11-27: "Plus sign looks right and an instructor also agrees it looks right"), still "not confirmed against a pilot's GPS". Undo: the caption's sentence. She asked "by name?" (2026-12-09): no, it says "an instructor"; naming the person or a role is hers to say.
7. **A one-line pointer to the Canopy tab at the foot of the Jumpers tab**, where the Wing loading card was until 2026-11-25. Undo: remove the line.
8. **A standing check that a page without weather asks no weather host anything**, in the live-site check. No decision of hers needed; listed since it changes what the check fails on.
9. **A shorter CLAUDE.md is proposed, not applied:** docs/claude-md-cut-proposal-2026-12-09.md (an agent's, under a contract) holds the proposed text, 8,483 words against 12,767, and a list of what it drops. **Refreshed 2026-12-11 (her "refresh"):** eight later CLAUDE.md changes carried in, now 9,013 words against 13,582 at 0180b43; the counts that follow are the 2026-12-09 check and were not redone. **Applied 2026-12-11 at her "sure":** CLAUDE.md is the proposed text, 9,013 words where it was 13,582; 458 of the old file's 484 backticked names are in it (by script; the rest are in dropped anecdotes or were split by the old hard wrapping). The old text is in the history at 0180b43. Hers to say if a dropped passage should come back. Landed as #391 (4fb3dc1); `main`'s CLAUDE.md read back at 9,013 words; the deploy and both legs of the live-site check passed (run 48722847914), the live leg with the timeout note on two of twelve weather loads and 24 Open-Meteo requests, the second run to meet a timeout under the new rules. Checked by the agent: 54 of 54 rule sentences, 28 of 28 of her dated quotations, and 454 of 467 named symbols are in it (the 13 missing are in dropped anecdotes). Most worth her eye: its largest cut is descriptions of what a card shows today, each said to be held by a named file or test; and four illustrations it dropped that are recorded nowhere else (listed in its part 2). It was written from CLAUDE.md as of 251d1c0, so the three entries changed since (the timeout note, the no-weather check, the Canopy pointer and caption) would need carrying over. Hers to accept, edit, or refuse. A side-by-side page of the two was sent to her on 2026-12-09 (`_scratch/claude-md-cut-diff.html`, not kept in the repository).

Not decided, no strong case either way, still hers: the Pilots card's name, speed bars on a 320 px phone, the ">" mark, the slate band, the card-wording proposal's remaining cards, a print layout for the Share page. In the copy of this dashboard (another session's to build): what a "yes" to the round-reserve question prints (recommended: the drop zone's own dated sentence, in view, beside the 10 mph figure) and the plain sentence for a "no" off this site (recommended: keep it).

## Done 2026-12-09: two rules of the live-site check (decisions 2 and 8 above; on a local branch, not pushed)

- **Open-Meteo timing out is a note** (`isOpenMeteoTimeout`, src/domain/liveSite.ts). Asked of the Winds aloft and 10-day outlook rows only, and only on evidence: the row's text names the timeout and api.open-meteo.com, or the row reads "Failed to fetch" and every Open-Meteo request the load saw fail was `net::ERR_TIMED_OUT`. "Failed to fetch" alone, a CORS-style `net::ERR_FAILED`, a timeout mixed with another failure, and any HTTP error stay faults. Not seen on a runner: no timed-out run has happened since, so the rule rests on the tally's wording of the failures and on tests.
- **A page that shows no weather and asks a weather host fails** (`weatherRequestFault`, `WEATHER_HOSTS`), on Canopy, Citations, Parity, Wind errors, Winds method, About, and Share; Ceiling errors and the Talk are not asked (not the app's routes). Counted over the whole load, Canopy's reload included.
- **Checked:** tests/liveSiteOpenMeteo.test.ts, each rule broken in turn and its test seen to fail. In a browser, Open-Meteo answered from the test data throughout: the fixture build passed all 13 pages at three widths; a live-data build passed the seven no-weather pages with no weather request counted; the same build with `routeShowsWeather` forced true failed Canopy and About at every width, naming four hosts (About: api.open-meteo.com 2 requests, api.weather.gov 5, the relay 6, IEM 1).

## Done 2026-12-12: the round-reserve note leaves the hourly chart

Her word of the chart's "More on the limit line" fold: "this does not need to be in the wind forecast card and can movve to about page/docs". Removed from the chart's legend; `#about` has a card, "The student wind limit the dashboard does not check", in the Wind card's own sentence with the BSR's link. Later the same day, her "y" to About only: the Wind card's "More on this limit" fold is gone, the flag's details no longer name the figure or the fact, and the Student guidance lost its round-reserve sentence (`windBandCaveat` keeps the figure for `#about`; `#citations` still quotes the BSR and asks A1). Ten tests now assert its absence where it was shown; each seen to fail with the old code put back. Landed as #393 (ac1e628) and #394 (4e4b373). The live-site run after #394 passed both legs (48943795624: Open-Meteo answered all 24 requests, no note), and the deployed script (`index-BnVptu9U.js`, fetched 2026-12-12) holds the cold note's fold name and the About card's title and neither "More on this limit" nor "More on the limit line" ("On round reserves the maximum" is in it once, the citations page's quoted claim); the deployed page was not opened in a browser. The run after #393 (48943074860) was cancelled before it started: the workflow keeps one waiting run per trigger, and #394's replaced it while an earlier run was still going (it had no jobs).

**The cold note under the temperature key is folded, the same day** (her word, of a screenshot of the key and the note: "this can probably get folded"): under "USPA on jumping in the cold", closed, both article links inside. Asked whether she meant the keys above it too, her answer the same day: "Both". So the bars' key, the ticks' key, and the temperature key (bar, emoji, and "It marks no limit") are in one closed "How to read this" fold under the table, and the cold note keeps a fold of its own beneath it. Seen in Chromium on a fixture build at 390, 360, and 320 px: closed by default, all three keys on a tap at 390 and 360, the temperature key alone at 320 (no bars there), no sideways scroll. Two tests seen to fail on the old component. Landed as #395 (c44bed6): the deploy and both legs of the live-site check passed (run 48946342741, Open-Meteo answering all 24 requests), and the deployed script (`index-DNxNsA4V.js`) holds the fold's class; the deployed page was not opened in a browser.

## For the next session (written 2026-12-11, when this one was asked to log what it knew)

- **Landing a pull request:** `scripts/landPr.sh <number> <head sha> <title> <squash message file>`, run in the background: it waits for CI, squash-merges at that sha, then waits for the deploy and the live-site check. It was a scratchpad file until that day. `gh api` works here for REST; GraphQL (`gh pr`, `gh issue`) is refused.
- **`_scratch/` and the session scratchpad are the container's, not the repository's.** A `_scratch/` path named in these docs (the em-dash and comma sweep scripts, `weather-fetch.mts`, the header's `measure.mjs`, the first-pass screenshots, the CLAUDE.md diff page) is gone with the container that made it; what each found is in the entry that names it.
- **The copy of this dashboard** is built by another session on a branch of its own. This session has no way to message it: she relays. This session's branches there are all on that repository's remote (tips compared with `git ls-remote`, 2026-12-11).
- **The working branch** `claude/fervent-feynman-zm42xw` is reused across pull requests; after a merge, `main` is merged back into it. Other sessions land on `main` too, so fetch before reading it.
- **Two things let go, 2026-12-11.** The script that asked USGS for the elevations is not in either scratch folder (searched that day). Her word was to keep it if the copy of this dashboard could use it; the copy's setup lookup already asks USGS for each pin's elevation, so nothing is owed. A request to GitHub Support drafted 2026-12-01 was never sent and is dropped (her word that day: "it's not a security issue sufficient to escalate to gh support").
- **The slide deck is another session's since 2026-12-17** (her word: "dispatch a new session to review and update the slide deck. in particular, reduce ai slop speak and cliche vibe codey jargon or writing style"). Dispatched that day under a contract in its opening message: wording only, every claim still held to `claims.md`, a per-slide review file, a pull request it does not merge without her. Its result is not checked by this session; whoever takes it up reads its diff before believing its report.
- **This session was closed out on 2026-12-17** by the steps of her `end-session` skill (not installed here; she pasted it). Both repositories' branches matched their remotes by `git ls-remote`, no stash, nothing uncommitted, no task running, no reminder or pull-request watch of this session's. Left to go with the container, on purpose: `_scratch/`, the scratchpad, and one agent worktree's local branch of 33 commits from before the 2026-12-01 history rewrite, which must not be pushed. Its tip is an agent's draft of the Share page; the page landed revised as #336 (the two differ in 13 files, so the draft itself is not on `main`, and nothing was found that needs it).
- **Two scratch scripts kept, 2026-12-17** (her word: "commit the two scripts and land them"): `scripts/jumpRunGestures.mjs` and `scripts/headerMeasure.mjs`, each with its use in its header. Run that day on a fixture build of `main`: the gestures script passed its 33 checks at 390, 320, and 1280 px (after two changes: it taps the disclaimer's button first, and its "offset moved no figure" check, which compared a value with itself, now compares the seconds before and after the drags); the header script printed 32 lines, the heights CLAUDE.md gives (97 and 125 px at 320, 99 and 127 at 360). Neither runs in CI or the live-site check.
- **The header's profile control is another session's since 2026-12-18** (her word, of a screenshot of the Student header on a waiver tier: "I think we can make the BSR student button just one box to the left of the lspc waiver # of jumps selector rather than a stacked BSR/waiver then the waiver groups below"). Dispatched that day under a contract in its opening message: one row of five choices on Student, nothing the choice drives changed, the labels shown to her as options, measured with `scripts/headerMeasure.mjs`, and a pull request it does not merge without her. Its result is not checked by this session.
- **The Daylight card is another session's since 2026-12-18** (her word, of a screenshot of the card at night: "this card repeats the 'how far through the day or night' text, so let's fix that. let's also mock up an alternative card that shows a full circle representing 24 hr and the sun/moon moves around it, wth a clear indication of where sunrise/sunset sit (night at the bottom, midday at the top)"). Dispatched that day on Opus, at her word, under a contract in its opening message: the repeated line said once with the not-a-position-in-the-sky caveat kept, the dial as a mock-up under `docs/mockups/` and not a change to the site, and a pull request it does not merge without her. Its result is not checked by this session.
- **A reminder that fired in this session** (the 2026-12-09 check-in) was a one-off; none is scheduled now.
- **Logged again 2026-12-14** at her word, by the steps of her `log-session` skill: the session reread from its summary and its last three days, the scratch folder swept for notes holding open items (none found beyond what this list has), and items 20 to 22 added below. Everything of 2026-12-12 is on `main` (#393, #394, #395).

## Open now (2026-12-07, updated 12-14)

Waiting on the maintainer unless it says otherwise. Each is the question as it was put.

1. **The copy of this dashboard.** The session working on it brought this dashboard's #360 to #372 over and named the commit to build on (its messages of 2026-12-07; not her word here). Built there by this session that day, on a branch of its own and pushed: the round-reserve fact as a setup question (the question printed by the setup report, the answer held in the drop zone's config, the 10 mph note folded only on a dated "no" and in view otherwise; this dashboard's pages unchanged by it). Taken in the same day: the copy's main branch holds this session's commit (checked with git from here). Waiting: three questions for her in that repository's open list (what a "yes" should print, the other drop zone's answer, the sentence's wording off this site). Her answer to one, 2026-12-07: the other drop zone's answer is not known ("no"), so its page keeps the note in view; for her to relay there.
2. **(Decided 2026-12-09, above.)** ~~The project profile and the force-push.~~
3. **(Decided 2026-12-09, above.)** ~~`.gitattributes`.~~
4. **(Decided 2026-12-09, above.)** ~~A timeout of the winds request.~~
5. **Em dashes: swept from prose, 2026-12-07** (her word: "em dashes are okay for a missing figure (eg in a table) but I generally do not want them in prose"). 417 replaced by a colon, a comma, or a semicolon, by a script reading each one's sentence (`_scratch/emdash-apply.py`), the reader-facing ones then read and 18 put right by hand. Kept: the 149 that stand for a missing figure (and the Data health key that explains one), 15 inside quotations of a source or of the site's earlier words, and the test text and saved pages that are other sites' own. The punctuation in old comments and docs was chosen by rule and not read line by line: some colons there would read better as commas. The page titles now read "LSPC Weather: Skydiving conditions for NE69" and "Ceiling forecast errors: LSPC Weather"; the Settings labels "Wind: caution" and "Visibility: caution". Merged as #377 (3e8a22b); the deploy and the live-site check passed, and the deployed page's title and script (`index-DUZWKveq.js`), fetched that day, hold the new words and none of the old.
6. **The station's distance, made one figure, 2026-12-08** (her word: "make them correct and consistent"). The two points in `src/config/site.ts` are 11.38 mi apart on 061° (`METAR_STATION_OFFSET`), which the cards print as "11 mi ENE". The README's "~12 mi" and "11.5 mi", two comments, a test's title, and 11 places in six docs now say "about 11 mi"; 11.5 was the distance from the drop zone's point before it moved to the landing area on 2026-10-08. Left: a test of the distance formula on the airport's own point, and this file's and CLAUDE.md's dated records of the earlier figures.
7. **The Oxford-comma sweep of comments and docs stays** (her word, 2026-12-08: "keep"; it went past her "B" of 2026-12-06, reader-facing text only). 349 commas, commit a0917e5 in #374. Not swept: this file's and CLAUDE.md's older entries, the talk, and lists with a comma or full stop inside an item.
8. **The Share page:** the code scans from a phone (her word, 2026-12-07: "the qr on the lspc page works"). Still unseen: whether GoatCounter lists the referrer `qr` and the page `#share` after a scan. Choices made without her and not answered: error correction M, the sentence "counting sets no cookies", the page's place in the footer list. Not built: a print layout for a paper sign, the link on the two static pages.
9. **The jump run:** the gestures (dial, two-finger turn, dragged offset) were run in Chromium with touches sent through its debugging interface, not on a real phone, and no standing check holds them. Two choices hers to reverse: only the handle takes a one-finger drag, and the offset's boxes sit under the image. The bearing's "true" and the GPS point's caption naming the instructor's agreement of 2026-11-27 are first passes for her to confirm ("Done 2026-12-09"; declination here 2.1° east, WMM-2025, read 2026-11-25, under the box's 10° steps). Which point the club's "GPS point" means (the listings' 40.8675, -96.11, where the cross is, or the FAA's 40.868652528, -96.108794444, 537 ft away) is the thing to ask a pilot.
10. **The 182's 75 kt on jump run** is her figure, not held to a published one (no handbook in reach; #citations A7 asks). Not built on that card: the reader's own distance for larger groups.
11. **The Canopy tab:** a one-line pointer to it on the Jumpers tab (built 2026-12-09 as a first pass for her to confirm, "Done 2026-12-09"), and whether it replaces the landing-page idea below ("not sure yet").
12. **The Pilots tab's card is still "Winds aloft":** say if it should take the name "Wind" too.
13. **A 320 px phone draws no speed bars** since the degrees got a column (2026-12-04). Hers to say if it should keep them by some other trade.
14. **Calls of an agent's she has not ruled on:** the ">" on a wind past the bar's end (she offered "!" or another colour too); a licensed reader's own limits ticked on the surface rows though she said "student mode"; the observed row's band is slate and not the gust ceiling's purple.
15. **The card-wording proposal of 2026-11-21** (docs/card-wording-review-2026-11-21.md) still waits for her yes on the cards not since reworked.
16. **When the NWS feed alone is serving** (24 to 33 minutes behind the station), the "reports overdue" line will show at times though KPMV is reporting: true of what the page has, worth her knowing.
17. **Eight pull-request descriptions keep their earlier text in GitHub's edit history** (#315, #316, #319, #336, #339, #340, #341, #343) until she deletes the revisions in the browser; she chose to leave them (2026-12-06). `9de8355` on `main` carries #346's body under #347's title; left, by her word the same day.
18. **The cloud environment's setup script failed again when this container was built, 2026-12-07:** line 363 could not write `~/.claude/rules/clanker-constitution.md` ("No such file or directory") though line 362 now makes that folder with a forward slash; the folder was absent afterwards and `~/.claude/CLAUDE.md` was dated 11-22. Cause not found (a guess: something replaced `~/.claude` while the script ran). The script is agent-config's to change. First failure, 2026-12-01: a backslash on line 362, which she fixed that day.
19. **Left open by the heightless-ceiling change, 2026-12-08** (docs/plans/2026-12-08-heightless-ceiling.md; nothing waits on the maintainer here, each is a check for a later session):
    - Assumed, not checked: that IEM's `skyc`/`skyl`, aviationweather.gov's `clouds`, and api.weather.gov's `cloudLayers` keep the report's order for a layer with no height. The decode path withholds the ceiling on any heightless BKN, OVC, or VV for that reason; a decode of a saved report with `BKN///` under a measured layer would settle it.
    - Assumed, not checked: how api.weather.gov serves a `VV` group in `cloudLayers` (as `VV` or another amount). No KPMV report with one was looked at.
    - Not handled: a staffed station's ceiling above 12,000 ft is read as reported; KPMV is an ASOS and reports none.
    - None of 4,166 archived KPMV reports to 2026-11-29 had a heightless layer, so no live page has shown the change; `VITE_FIXTURE_SCENARIO=heightless` shows it.
20. **The citations page still quotes the Student guidance with its round-reserve sentence** ("On round reserves the maximum is 10 mph.", the claim an instructor is asked to check there, src/config/citationsChecklist.ts) though no card or flag prints it since 2026-12-12. Left as it is and put to her that day: trim it to match the cards, or keep it for the reviewer? No answer yet.
21. **The three changes of 2026-12-12 were not opened on the deployed site in a browser or on a phone** (the round-reserve figure on About alone, the cold note's fold, the keys' fold): each was seen on a fixture build at phone widths, the live-site check passed after each, and the deployed script was read for each. A look on her phone would settle it.
22. **For agent-config, hers to carry there (noted 2026-12-14):** the `log-session` skill is not installed in this cloud session (the harness answered that no such command exists; she pasted its text and it was followed by hand), and neither is `end-session` or `agent-config-handoff`, which it names. Assumed, not checked: that the same holds for every cloud session on this environment; a look at the environment's setup script, which still fails (item 18), would say whether it is meant to install them.

No standing check holds these, each measured once in a browser: the header's heights below 900 px and its sizing under 390 px (`_scratch/header-fluid-2026-12-06/measure.mjs`), that a page without weather fetches none (held by the live-site check since 2026-12-09), and that the Pilots tab's table draws bars and no tick. The disclaimer pop-up's behaviour is held since 2026-12-07 (below).

## Done 2026-12-09: three first passes for her to confirm (the bearing's "true", the GPS point's caption, a pointer to the Canopy tab)

Decisions 5 to 7 above, built by an agent on a local branch under the contract she was shown; none is her word yet.

- **The bearing says "true".** The list's label ("Jump run toward (° true)") and the dial's spoken label ("Jump run toward, degrees true") have said so since #321 and #348: the open list's "does not say true or magnetic" was wrong. New: the image's spoken label, "on a true bearing of 230° SW", which had no such word. No magnetic conversion, and no clause on the 2° difference (it did not fit the note without a sentence). Take back: the word "true" in `JumpRunMap`'s `aria-label`.
- **The GPS point's caption:** "Blue cross: the drop zone's GPS point, as the maintainer and an instructor believe it (2026-11-27; not confirmed against a pilot's GPS)." Take back: the sentence in `JumpRunMap`'s caption and its line in tests/jumpRunMap.test.ts.
- **The pointer:** "Wing loading and USPA's Canopy Risk Quotient are on the Canopy tab.", the last two words a link to `#canopy`, muted and centred after the Jumpers tab's cards and before Data health (`CanopyPointer`; outside the grid, so the section bar and the live-site check read the same cards). Not on Pilots, Canopy, or the trial layout. Take back: the line in src/App.tsx, src/components/CanopyPointer.tsx, its rule at the end of src/styles/app.css, and tests/canopyPointer.test.ts.

Seen on a fixture build in Chromium at 1280, 390, and 320 px (screenshots under `_scratch/first-pass/`, not committed); not seen on the deployed site or on a phone.

## Done 2026-12-07: the tally again, a check for the pop-up, the comma sweep, a search for misprints (her "go" to five items)

- **The live-checks tally, a month on** (docs/live-checks-tally.md): sky parity 30 runs, 2 failed, both uspa.org's; the live-site check 156 runs, 15 failed, all the winds request to Open-Meteo from the runner (8 timeouts, 6 refusals, one 503), none the site's. It corrected CLAUDE.md: a runner was first refused on 2026-11-20, not 12-06.
- **The disclaimer pop-up is held by the live-site check** (`walkDisclaimer`, scripts/liveSite.ts; `disclaimerWalkFaults`, src/domain/liveSite.ts): on Canopy, which asks no weather host anything, at each width on both legs: focus on the button, the page behind not scrolling, Escape and twelve presses of Tab not leaving it, the button closing it, the tap holding over a reload, "Read in full" opening it again. Passed on a fixture build; with the Tab handler, the stored tap, and the scroll lock taken out it failed at every width and named all three.
- **Oxford commas in comments and docs:** item 7 above.
- **A search, not a full read, for things that disagree:** items 5 and 6 above; and two stale comments in scripts/liveSite.ts corrected (a run's cost, the browser's path).
- **These two notes files cut, less than the 2026-11-20 cut reached:** this one from 36,400 words to about 22,000 (the entries since 2026-11-24 condensed; those before were cut on 11-20 and left), CLAUDE.md from 13,600 to about 12,400 (its seven longest entries rewritten, no rule dropped; `_scratch/CLAUDE.before-cut.md` is the copy before). A deeper cut of CLAUDE.md means choosing which rules' histories go, which is hers to see first.

**After the merge (#374, 4825fc1), 2026-12-07:** the deploy passed and the live leg of the live-site check passed, the pop-up walk included, with Open-Meteo refusing the runner all 24 requests as a note ("Daily API request limit exceeded. Please try again tomorrow.": the first refusal whose answer the script printed, and the seventh run refused). The fixture leg failed (run 47861634951): Canopy at 1280 and 390 px, "the tap did not hold over a reload". The check's fault, not the site's: likely the runner's Playwright sets the pinned clock back on a reload, so the stored tap reads as made in the future (an inference; the sandbox's browser passed the same leg before and after). The pinned leg now makes no reload; the live leg does. Merged as #376 (5845ffa): the deploy passed and both legs of the live-site check passed on a runner (run 47865405698; Canopy at all three widths on each leg, Open-Meteo answering the live leg's 24 requests). The failed run opened issue #375, still open on 2026-12-08 with nothing left to fix: the five runs since passed, the scheduled one of 04:23Z among them. Closing it is tidying only, and it is hers to close or to say this session may; while it stays open a later live-site failure would be filed under it. The distance fix of 2026-12-08 (2f047a0, notes and comments only) waits on the branch for the next change to land with, at her word ("agree").

## Done 2026-12-02 to 12-06, in one place

What each change is, and her words for it, are in CLAUDE.md under the card's or the rule's own entry; the pull request holds the measurements. Kept here: what a later reader could not get from either.

- **Merged and seen deployed:** #344 to #348 (2026-12-02: the observed report as a marked row on the Winds aloft card, kt under kt, "(report, not forecast)", "no gust reported", `--fg` defined, the jump run's dial and gestures, the phone header as a grid); #349 (12-03: temperatures on one colour scale, the arrow in the Wind column); #350 to #356 (12-04: speed bars with the limits ticked, "Sfc" and "10k", the degrees' column, each flag's "Details and sources" fold, the bar's end at 50 kt with ">", the visibility flag's figure saying the comparison, a low-weather fixture); #357 to #360 (12-04 and 12-05: "Flags", who decides, the plain borders, the Wind card, "not at the drop zone" in bold); #361 (12-05: the round-reserve note folded); #362 and #363 (12-06: the Ceiling & sky note and key, the About sentence, the disclaimer as a pop-up); #365 to #373 (12-06: Oxford commas in the site's text, the observed row back under the Jumpers table, the fluid phone header, no Open-Meteo from the sandbox, pages without weather fetch none, one unit in a wind flag, the Licensed note folded, "observed nearby", a 429 as a note, the large wind figure, four small faults, the bolder arrows, "at the surface", the 5 SM row's start, the project profile finalised).
- **Not seen from the sandbox on Open-Meteo's live answer:** the deployed winds table after 12-06 (the sandbox's looks are stubbed since that day; the runner's check loads it live and does not look for the observed row). The visibility flag's "at the surface" was read in the deployed script and on a low-weather fixture, not on the deployed page, which shows it only under 5 SM.
- **USGS's elevations around the drop zone, read 2026-12-06** (Elevation Point Query Service, 1 m data): the landing-area pin 1,165 ft, Mark Schulze's point 1,156, the FAA's airport point 1,171, the runway ends 1,182 (runway 11, the FAA's 1,182), 1,161 (29; 1,159), 1,165 (17; 1,163), and 1,140 (35; 1,139); 25 points 150 m apart around the pin run from 1,105 ft in the south-east to 1,190 in the north-west. So 1,182 ft is the airport's highest runway end, about 1,000 ft west of the pin. Her choice: keep 1,182, the published figure (src/config/site.ts says what it is). The 32 points are kept as data/parity/usgs-dz-elevations-2026-12-06.json since 2026-12-11; the script that asked for them was not kept.
- **KPMV's position is held twice on purpose:** `src/config/site.ts` (40.9502, -95.9179) is the NWS station record's point to within 100 ft; the weekly data job and `scripts/cloudCoverStations.ts` (40.9484, -95.9174) hold the FAA's airport reference point (nfdc.faa.gov, data effective 2026-11-26). Where the sensor stands was not found.
- **Refusals of a GitHub runner by Open-Meteo, 2026-12-06** (21:02Z, 22:59Z, 23:10Z; runs 47700883069, 47713053036, 47714375466): which limit it was is not known; the script prints Open-Meteo's answer since. The same hour IEM reset every connection from the sandbox, so a page loaded here showed KPMV's report 48 to 63 minutes old from the NWS copy: the sandbox's, not the site's.
- **The working branch was reset to `main` by a force-push she approved, 2026-12-06** (it held 116 commits not on `main`; its files did not change). Issues #297 and #283 were closed with a line each.
- **`main`'s last 43 commits were rewritten and force-pushed at her word, 2026-12-01** (ids from `ee10c85` on changed, the tip `98592fa` to `b8420ba`; an older clone needs a fresh clone; the 29 commits GitHub had signed there no longer carry its signature). GitHub still serves the old commits by id through its pull-request refs; she chose not to ask its support ("skip it's not that big a deal"). The session's proxy refuses GitHub's Actions-settings path (403), so whether Actions is on cannot be read from a session.
- **CI did not start for #347** when it was opened nor on its next push (2026-12-02); it ran when dispatched by hand. Why was not found.

## Done 2026-11-24: the jump run's image, exit separation, and how old the data is

CLAUDE.md has each ("The Drift card works exit separation into seconds", "Every report says how old it is"). Kept here:

- **The field's points, read 2026-11-27.** The cross (`SITE.gpsPin`, 40.8675, -96.11) is Mark Schulze's point and the one two listings give ("Browns Airport (KEPG / EPG)"); her word that day: "Plus sign looks right and an instructor also agrees it looks right". The FAA's record (NE69, private use, owned by the club; SkyVector and nfdc.faa.gov, effective 2026-11-26) gives 40.868652528, -96.108794444, 537 ft from the cross on 038°. EPG and KEPG are not the FAA's (NASR's 2026-11-26 files and six editions of Order JO 7350.8/7350.9 list NE69 alone); EPG is OurAirports' IATA code for the field, KEPG a K before it. The listings' point is a whole second of arc and most likely the FAA's before 2021-11-02 (an inference). Nothing in the app names EPG.
- **The imagery** is USGS's National Map orthoimagery (`USGSImageryOnly`, "Data refreshed June, 2024", levels 12 to 16 answering at the drop zone, read 2026-11-24).
- **Not seen live when built:** a flag read from a report, and the "overdue" line (reports were on time).

## Needs a human with a document

The maintainer's word, 2026-10-27: the instructor's review of `#citations`
(every ask on the page, A1's round-reserve confirmation among them) is
held until Saturday 2026-10-31 at the earliest; do not raise it before.

These cannot be settled from the code.

1. **Which 105.17 visibility row the flag should use: answered.** The
   maintainer, 2026-10-31: both, because the rows are MSL, so a 10,000 ft
   AGL exit is above 10,000 ft MSL while hop-and-pops are well under.
   Done the same day ("Settled: the visibility flag holds the reading to
   both 105.17 rows", below). Left for the instructor, A8's two asks on
   `#citations`: whether holding the surface reading to both rows is the
   S&TA's and the pilot's reading too, and whether every low exit flown
   here is well below 10,000 ft MSL (`HOP_AND_POP_FACT`).

2. **The claims still need an instructor, not another reading.** Every
   USPA, CFR and FAA citation has been read at its source (the SIM at
   uspa.org on 2026-09-22; 14 CFR 105.17 and 105.19, AIM 7-1-7 and
   FAA-P-8740-2 on 2026-09-23) and corrected against it, so the section
   numbers are no longer guesses. The club's posted tiers are a
   transcription of an undated photo of the sign, which no reading can
   improve on. What a reading could not settle is each entry's "Please
   confirm" list on `#citations`: among them whether rounding the 14 mph
   student limit *down* to 12 kt is the right direction for a limit read
   off a card (A1), and whether the posted waiver tiers were filed as a
   SIM 2-2 waiver (A5). The page takes the answers in place (a verdict
   per claim, yes / no / not sure and a note per question, kept in the
   browser) and sends them as a prefilled GitHub issue or copied text.
   Next: an instructor or S&TA working through it, not before 2026-10-31.

3. **The app's own thresholds, for an instructor's judgement rather than
   a lookup.** Part B of the citations page: B1, the 25 kt licensed bar
   scale, which triggers nothing and only sets how long a bar is drawn;
   and since 2026-11-05 B2, the flag levels (`JUDGEMENTS`,
   `src/config/citationsChecklist.ts`): the flight-category flag's Watch
   under MVFR and Caution under IFR or LIFR, and the overcast flag's
   Watch, none graded by any source. B2 states what the app does and asks
   four questions (one level at every category; the neutral Note badge,
   which no flag uses, or Caution; the overcast flag taking the
   category's level at the same ceiling, so one sky shows one colour;
   whether Watch and Caution read as a weight and not a verdict). It
   cites nothing, so it offers no claim verdict (`kind: 'judgement'`);
   only its questions are answered, counted and reported. Waiting on the
   S&TA with Part A.

## Done 2026-11-18: day and night on the Ceiling & sky card (the maintainer, 2026-11-16)

The hourly wind chart has shaded its night hours since 2026-10-03; the
Ceiling & sky card's strip and day blocks had no such mark, and the
maintainer asked for the same. Built 2026-11-18: `spanIsNight`
(src/domain/sun.ts, pure, beside `nightIntervals`) calls a column or slot
night when the middle of its span falls between the drop zone's sunset
and sunrise, so a span that straddles one goes by its greater part and
none is both. The shade is the hourly chart's (`--hc-night`), each night
column's title ends "· night", the card's note says what the dark columns
are, and no figure or flag changed. Tests pin the rule at the straddles
and the columns to `nightIntervals`; the fixture build was checked at
20:00Z and 05:30Z at 1280, 390 and 320 px
(docs/img/ceiling-sky-night-2026-11-18.png). Since the same day's rebuild
the card is day tables and the shading is on their cells and the band's
slots by the same rule.

## Settled: the visibility flag holds the reading to both 105.17 rows

Asked since 2026-09-23 (item 1 above, A8): the section's rows are MSL and
Brown's is at 1,182 ft MSL, so a 10,000 ft AGL exit is in the 5 SM row,
while the flag fired on the 3 SM row, the one a surface reading could be
held to without claiming more. The maintainer, 2026-10-31: **both**,
since a 10,000 ft AGL jump is above 10,000 ft MSL but hop-and-pops are
well under.

Done the same day. `VISIBILITY_ROW` is `'both'` (`src/config/thresholds.ts`):
the flag fires below 5 SM and its value says which rows the reading is
under, a comparison of figures and nothing more ("4 SM, under the 5 SM
row, at or above the 3 SM row"; "2 SM, under both rows";
`visibilityRowsUnder`). The guidance names each row's jump and carries the
DZ fact the 3 SM row rests on, dated and attributed as the round-reserve
fact is (`HOP_AND_POP_FACT`: hop-and-pop exits at LSPC are well below
10,000 ft MSL, the maintainer, 2026-10-31; confirmation asked on
`#citations`). The Ceiling & sky note and Settings say the same. A8 stores
its answers under a new key (`A8@both`) and asks two things, the reading
and the fact; verdicts given to the 3 SM wording stay reported under that
figure. An edited figure names no row. The two single-row settings remain
in `VISIBILITY_ROWS` with their own wording, and every test passes with
any of the three (checked by flipping it). No threshold is the app's.

## Page counts: back on the amelia-m site (2026-11-03)

Counting went in on 2026-10-31 (docs/page-counts.md, #245) to the
`amelia-m` GoatCounter site, which also counts the maintainer's personal
site. On 2026-11-02 she asked for the two to be told apart, and the
endpoint moved to `lspc-weather.goatcounter.com` (#257); the site did not
exist on the account (her browser showed "error 400: no site at this
domain" on 2026-11-03), so about a day of views was counted nowhere.
Moved back the same day. The two sites are told apart on the one
dashboard by path (the dashboard's views all start `/lspc-weather/`, the
personal site's `/`; "Filter paths" shows either alone); a dashboard of
its own needs a site made on the account first, then one line to change.
Not made.

The lesson: a change of endpoint to a host the sandbox cannot reach
(gc.zgo.at and goatcounter.com are not allowlisted) should ship only
after the site exists, or the doc should say the first view is the check.
Seen in the dashboard on 2026-11-03: the week to 2026-11-02 listed
`/lspc-weather` with 4 visits and `/lspc-weather/#pilots` with 2, so the
path from a reader's browser to the dashboard is proven. Nothing waits
here.

## Done: the Lincoln AI meetup deck, a page of the site (2026-11-11)

Drafted at the maintainer's word of 2026-11-10 under
`docs/talks/lincoln-ai-meetup/` (the contract, `talk.qmd`, a draft render
with claim references, the claims table and a reviewer agent's report,
whose four wrong figures and one unreproducible count were fixed the same
day). Merged and deployed the next day at her word:
`scripts/renderTalk.sh` renders `public/talk/index.html`, one
self-contained file (pandoc's reveal.js writer, since Quarto cannot be
installed in the sandbox); the footer links it ("How this was built");
the live-site check loads it and counts its slides; `tests/talkPage.test.ts`
holds the link, the file and the contract's identifier rules. Added
after the review at her word: a mock-up of a generic weather app (a
prop, labelled as one) and her text thread with her instructor (C30,
C31), then seven more slides (C32 to C37), the mock redrawn partly cloudy
to sit beside the thread's "low" clouds, the thread's three screens as
fragments, and the title "Trust, but verify" (her word, after "Built to
be checked"). The deployed deck was loaded in the sandbox's browser that
night (26 slides, the fragments, the club's link, every image decoding,
no console error). The club's link, skydivelspc.com, came from an Omaha
Magazine article and the club's email domain; the maintainer gave the
same address. A fresh review of C30 to C37 on 2026-11-12 (review.md,
"Fresh review of C30 to C37") found three slips, fixed that day: the old
point's ground is 1,145 ft, not 1,132; the mock's Sunday high was 70°
under "highs in the sixties"; the comparison runs nine times a day, not
eight.

Still hers: Mark Schulze's page as a screenshot file for the slide "One
of them, as it looks"; and two things under the contract's "Not shown"
line, that chat-3 shows metar-taf.com, a hostname the live site does not
name, and chat-2's NOAA link carries coordinates that are not the DZ's,
both in the screenshots as her instructor sent them.

## Reach the NBM's three-day bulletin for the Ceiling & sky card? (2026-11-12)

The maintainer asked why usairnet's ceiling forecast runs further out
than the card's. Answered in docs/usairnet-parity.md, "Why usairnet's
ceiling runs further out": usairnet's table is the NBM's three-hourly NBS
bulletin, 6 to 72 hours; the card's ceiling was the NWS gridpoint's,
about a day and a half, and its base row the NBM's hourly NBH, 25 hours.
The NBS file is on the bucket the relay already reads
(`blend.YYYYMMDD/HH/text/blend_nbstx.tHHz`, 29.6 MB), with a KPMV block
of the same layout (`data/parity/nbm-kpmv-nbs-2026-11-12-01z.txt`).

**Built the same day at her word** ("add it but let's try out a couple
layouts"): the relay's `/nbm/KPMV/nbs` path, the app's `nbs` source, and
four trial layouts (`days`, `horizon`, `continue`, `strip`;
docs/nbm-lowest-cloud-base.md, "The three-hourly bulletin, three days
out", a phone screenshot of each under docs/img).

**2026-11-18, her word: "I think we need to do more work on the
layouts."** The four were screenshotted at three widths and two clocks
and read three ways: docs/ceiling-sky-layout-review.md (the problems in
order of weight, the heaviest that the band filled from the ground to the
base so a 26,000 ft base drew the darkest column; three mock-ups under
docs/design/ceiling-sky/), docs/data-viz-notes.md (twelve principles with
sources, applied to the card) and docs/cloud-forecast-layouts-elsewhere.md
(usairnet, NWS, aviationweather.gov, MDL and Mark Schulze's pages, loaded
at 390 and 1280 px; docs/img/survey-*). Where the three agree: one block
per local day with the same hour in the same column; a figure in every
height slot with a word for none; night behind the data; the band drawn
the right way up; larger figures (the strip's were about 9 px); the
source named on each row; no chip, colour, icon or sky word that grades
an hour. **Built the same day at her word** ("merge it and build your
recommendation"): the day table (A) with the cloud profile (B) as its
heights row and the hourly strip folded in; C's one-line day summary left
out for want of a wording held to figures. The four layouts, the strip,
its toggle and `VITE_THREE_DAY` went; `src/domain/skyDays.ts` and
`CeilingSkyDays.tsx` replace them; docs/nbm-lowest-cloud-base.md has the
shape.

**Read again the same day** (docs/ceiling-sky-rebuild-review.md): of the
eleven earlier problems, seven fixed and four partly; seven new, each
verified and fixed the same day (same doc and
docs/nbm-lowest-cloud-base.md, "Read again the same day"): one bulletin
per band column and base cell, a top-edge strip for a ceiling at or above
12,000 ft, "12a" under 360 px, rows only where a day has figures, one
"ends" line for the whole card read over the whole list (an end at local
midnight was unnamed), today as its hours alone from 6 PM, the NWS line
across the column and the base bar narrower.

Open, hers: the card's height (about 1,950 px at 390 px with today's
hourly open; the key under the tables is 650 px of it, the card's largest
single piece); the one-screen answer per day (C), which the tables still
do not give without scrolling where only the NWS forecasts a ceiling; and
what figure-only wording a day summary would carry ("lowest base 2,400 ft
at 3 AM; no ceiling" is figures; "clear" is not).

## Issue #297: the live-site check's failures on Open-Meteo (closed 2026-12-07)

Fifteen runs from 2026-11-11 to 12-06 failed on the winds request from the runner (one 503, eight timeouts, six refusals) and commented on this one issue; none was the site's. docs/live-checks-tally.md has each. Closed at her word; a 429 is a note since 2026-12-06, and whether a timeout becomes one is item 4 at the top.


## The outlook's daily gust maximum: one request, the address refused (2026-11-12)

Open since 2026-10-09 (docs/surface-wind-sources.md, "What changes, and
how often"): Open-Meteo's hourly gust at the DZ is the 15-minute step on
the hour, so it behaves as the last quarter hour's maximum, and over the
three-week sample sat below the hour's largest 15-minute gust at 285 of
466 hours, by up to 6.8 kt. The 10-day outlook's `wind_gusts_10m_max`
(the Daily forecast card's "g") is built from those hourly values, so a
day's figure may sit under the day's largest 15-minute gust. One request
would show it: the outlook's daily fields with `hourly=wind_gusts_10m`
and `minutely_15=wind_gusts_10m` in the DZ's time zone (five variables,
one call), and a count per local day of the daily maximum against the
largest of its 24 hourly values and 96 quarter-hour steps. Whatever it
finds changes no flag: the figure is Open-Meteo's own, under no limit,
and a finding would be a note beside it.

Tried from the sandbox on 2026-11-12 at 06:56Z, the session's first
Open-Meteo request: `429`, "Daily API request limit exceeded", with
`X-RateLimit-Limit: 10000.0`, `X-RateLimit-Remaining: 0.0`,
`X-RateLimit-Window: 86400` and `X-RateLimit-Reset: 1794528025`
(2026-11-13 00:00:25Z). So the shared address had spent its day on
requests that were not this repo's, the third such day (2026-09-23,
10-10, 11-12) and the first with the limiter's headers. The reset 25
seconds past midnight fits the reading that a client's day window rolls
from its first request ("Done: counting this browser's Open-Meteo
calls", below): an address busy around the clock has a first request
moments after its last window ends. Not retried (the convention). Still
to do, on a day the address has quota or as a step of a run on a runner.

**2026-11-13, refused again** (the maintainer asked why): one request at
17:02Z, the same 429, reset 1794614444 (2026-11-14T00:00:44Z), a window
opened when nothing of this repo was running. Four days in all. Runners
have their own addresses and have never met it; readers' browsers call
from their own. The one way to a quota of the sandbox's own is a key on
Open-Meteo's paid tier (counted per key), a cost and the maintainer's
call. Until then Open-Meteo work from here runs on a runner.

**2026-11-19, refused again** (the maintainer asked whether we hit the
limit): the rebuild review's live load at 1280 px got a 429 about 19:00Z,
the session's live-card captures at 21:00Z and 22:00Z drew the card with
no Open-Meteo row, and a one-variable request at 21:01Z answered 429 with
reset 1795132821 (2026-11-20T00:00:21Z), the same shape. Not us: this
repo's requests from the sandbox over the two days were a few Playwright
card loads, some tens of calls against 10,000. Five days in all (09-23,
10-10, 11-12, 11-13, 11-19).

A sixth, 2026-11-25: 489 of 10,000 left at 05:21Z, and by about 11:15Z the Previous Runs API answered 429, `X-RateLimit-Remaining: 0.0`, reset 1795651228 (2026-11-26T00:00:28Z); the Historical Forecast API answered 200 a minute earlier, by another address of the pool or its own count, not worked out. The day's Open-Meteo fetch ran on a runner instead (run 45603101195).

**How the sandbox hits the limit, worked out 2026-11-19** (the maintainer
asked why and how). The sandbox leaves by a pool of addresses, not one.
Cloudflare's `/cdn-cgi/trace` on any host it fronts answers with the
client's address, and two allowlisted hosts are on it
(developers.cloudflare.com, the relay's workers.dev domain): thirty
requests a moment apart at 21:08Z left by eight addresses,
160.79.106.145, .147, .148, .149, .150, .151, .152 and .159. Open-Meteo's
limiter counts per IPv4 address (docs/open-meteo-terms.md,
`RateLimiter.swift`), so each address has its own 10,000 and its own
window, and six probes at 21:01Z and 21:09Z answered 429 with four
different reset seconds (00:00:01Z, :21, :24 and :32 on the 20th): at
least four addresses spent, each window reopened within half a minute of
the last ending, and no probe found an address with quota left (one was
cut off by the proxy, "Connection reset by peer"; a 429 costs nothing).
A pool of eight at 10,000 each is tens of thousands of Open-Meteo
requests a day from whoever else shares it. Whose the 160.79.106.0/24
range is was not read from here (no reverse record, no whois tool,
docs.anthropic.com not allowlisted); it is the egress every cloud session
on this platform shares, as far as the sandbox can see.

**Probed 2026-11-20 at 01:36Z**, the session being awake: three
one-variable requests all answered 200, cost 1.0, and the tightest window
reported was the minute's (600; remaining 599, 596, 595; two reset
seconds, so two addresses), so the day window on those addresses had more
than 99% left 96 minutes after the reset: the pool's day spend was under
about 70 calls. The quota is not burnt steadily; a window that reopens
seconds after midnight needs only one request then, and the 10,000 can go
in one bulk job later in the day. When it goes is unmeasured: a probe
every few hours on a day the session is awake would show it (a scheduled
wake for it was declined by the session's permission check on
2026-11-19). A runner cannot measure it. What would end it: the paid key
above; it goes in the query string (`apikey=`), which the session's
credential store cannot inject (it sets headers), so it would be an
environment variable the scripts read, never committed.

## The project profile (finalised 2026-12-06)

`.agents/project-profile.md`, drafted 2026-11-23 and finalised at her word, "Finalise as practised". Its one open line is item 2 at the top.


## Dropped: the FD winds fallback (2026-11-23)

The maintainer, 2026-11-23: "Drop the FD fallback". Done that day: the fetch, the bulletin parser, the `nws-fd` source, `SITE.fdWindsStation`, the cards' fallback branches and their tests are gone; the winds cards have one source and say "none loaded" without naming a second. The bulletin itself stopped: IEM's archive of NCEP's text products (`/api/1/nws/afos/list.json?cccc=KWNO&date=`, read 2026-11-23) holds FD1US1 four times on 11-02, twice on 11-03 (last entered 08:01Z) and none on 11-04 or 11-23, the Alaska, Hawaii and Canada bulletins stopping with it and only the Pacific ones (FBOC) going on; api.weather.gov lists the same. The code ran the fallback under Node that day: null after 11 requests. To restore it, the parser and fetch are in the history before this change.

The cause, read 2026-11-23: NWS Service Change Notice 26-47, "Termination of the NAM, SREF, HREF, HiresW, and NAM MOS: Effective Nov 3, 2026" (the updated issue of 2026-11-05, NOUS41 KWBC 051545 AAD; the PDF at weather.gov/media/notification/pdf_2026/SCN26-47_Retirement_of_NAM_SREF_HREF_HiresW_NAM_MOS_aad.pdf and the same text in IEM's archive, pil PNSWSH). NCEP discontinued the NAM at 12Z on 2026-11-03, replaced by the RRFS (SCN 26-48), and the notice lists under "WMO headers discontinued for NAM" `FB(US|AK|HW)3[135789] KWNO` and `FBCN3[135] KWNO`, the winds-aloft bulletins, and the older `FDUS`, `FDAK`, `FDUE`, `FDUM`, `FDUW` and `FDCN` headers from KWBC. It names no replacement bulletin and gives no reason particular to it: the bulletins are there only as headers "discontinued for NAM", the model they were made from. They were not in the notice's first three issues (2026-07-06, 09-09, 10-02); the fourth, of 2026-11-05, two days after the last bulletin, was "Updated to list additional WMO headers terminated with this implementation". Neither list the notice links for what the RRFS does not carry over (`www.emc.ncep.noaa.gov/rrfs_info/nam_retirements.txt`, `nam_sbn_removals.txt`, read 2026-11-24) mentions them. aviationweather.gov's own answer the same day: `api/data/windtemp` returns 400, "Wind/temp tables have been discontinued with the retirement of the NAM model", citing the notice. So no host has it, and the relay cannot help.

The same notice points to SCN 26-89 (2026-10-02) for the National Blend of Models: from the 12Z run of 2026-11-03 the NBM's NAM and HiresW inputs are replaced by the RRFS and REFS, over CONUS among others, and one dry-thunderstorm probability product is dropped; its text bulletins go on. That is the cycle at which the NBH header lost its version token (docs/nbm-lowest-cloud-base.md), and it means the NBM cloud base on the Ceiling & sky card, and the NDFD forecasts the error pages archive, straddle a change of input models on that date.

The Lincoln AI meetup deck was brought up to date the same day at the maintainer's word (below); the deck as given is in the history at 60e8b95.

## The RRFS: usable through Open-Meteo, not as a second source; logged beside the default (2026-11-24)

The maintainer, on the model that replaced the NAM: "can we use this?" Read 2026-11-24. NOAA runs the Rapid Refresh Forecast System hourly at 3 km and distributes it as GRIB2 on pressure levels and BUFR station soundings on NOMADS (`pub/data/nccf/com/rrfs/prod/`, listed that day; SCN 26-48), with no text bulletin, so a browser cannot read it and the relay would have to decode GRIB2 or BUFR: a project, not a fallback. Open-Meteo already serves it: its page for the endpoint this app calls is now "GFS & RRFS Forecast API" (open-meteo.com/en/docs/gfs-api), listing RRFS CONUS (3 km, hourly, 84 hours, updated every 6 hours) and RRFS North America (13 km) as selectable models (`ncep_rrfs_conus`, `ncep_rrfs_north_america`), and warning: "The HRRR weather model will be discontinued in the future with the release of RRFSv2. The NAM weather model will be discontinued at the end of November 2026 ... Please migrate to the RRFS models." So the RRFS can be asked for by name, but from the same host as the winds the app already reads: a second model to set beside the first, not a second source for when Open-Meteo is down.

What it touches here: the winds request names no model, so it takes Open-Meteo's default. Checked 2026-11-24 about 03:20Z, at her word, with the app's own request sent four ways from the sandbox (about 80 of the address's calls): the default was identical to `ncep_hrrr_conus` and to `gfs_seamless` at 960 of 960 hour-levels (48 hours, twenty pressure levels) and to `ncep_rrfs_conus` at none, so the default does not draw on the RRFS yet. The RRFS served all twenty pressure levels for all 48 hours and the 10, 80 and 120 m winds, not the 180 m one (the default has it; the HRRR by name has 10 and 80 m only). For that one hour the RRFS table was within 15° and 5 kt of the default from 500 ft up, 24° off at the surface in a 4 kt wind.

Logged from 2026-11-24, at her word: every comparison run also asks the RRFS for the same hour and records its table minus the default's, row by row, with the model's run (`rrfs` on the record, `RrfsLog`; `rrfsLogOf` in src/domain/modelCompare.ts, `levelDiffs`; scripts/schulzeCompare.live.ts), so the size of the change is on file before Open-Meteo drops the HRRR. One more winds request a run, on the runners' addresses. The first full record, 04:03Z that day: the RRFS run served was the 18Z one, available at 03:02Z, nine hours after its start, where the HRRR is hourly. The plan is docs/rrfs-comparison-plan.md (2026-11-24, at her word). Built the same day at her go-ahead: the RRFS's 10 m wind in the surface-wind sampler against KPMV (record version 3, a fifth row on `#wind-errors`), a daily check that opens one `model-switch` issue the day the default stops being the HRRR, and both models' cloud cover on the comparison's record. Built 2026-11-25 at her word ("Build the forecast model comparison steps that are outstanding"): the RRFS rows on `#parity` (a panel under the Schulze one, shown as they come, 11 runs so far), the 500 ft row's reading (it moved less than its neighbours: 5° and 1 kt at the median against 10° at the surface and at 1,000 ft) and the RRFS's archived 10 m wind on `#wind-errors`, each row beside the default model over the same hours (2026-09-26 to 11-22: at the start of run the RRFS's speed a median 2 kt over KPMV against the default's 1, its direction 11° against 6°). Figures and files are in the plan's steps 2, 5, 6 and 7. Found on the way: Open-Meteo's RRFS cloud cover read 100% in all nine logged hours, the default's 17% to 100%. Set against KPMV's sky on 2026-11-27 at her word (an agent's work, re-run and checked; data/parity/rrfs-cloud-vs-kpmv-2026-11-27.md): not stuck, since it read 81, 38, 16, 7 and 0% in later hours, and over 13 paired hours each model's total sat on the same side of 5/8 as KPMV's ceiling in 5 of 6 ceiling hours; the two differ in which band they put a 6,000 to 12,000 ft deck in (the plan's step 5). Left for her in the plan: a Data health line for the switch, splitting the error pages at 2026-11-03, what to do when the default switches, and that cloud-cover reading.

## The session's environment: hosts and wildcards restored (2026-11-23 and 11-24)

Read with `get_environment` that day: the session runs in the personal environment "sandbox" (107 hosts, shared with other projects), which had `api.weather.gov` and `radar.weather.gov` but not the `*.weather.gov` wildcard, and none of aviationweather.gov, NOAA's raw-file host, `gml.noaa.gov`, USPA, eCFR, the FAA's sites, usairnet, markschulze.net, the Naval Observatory or the NOAA S3 buckets, all of which CLAUDE.md lists. The maintainer: "I may have removed them by accident." Restored the same day on her approval, as exact hosts (`update_environment` takes no wildcard): `aviationweather.gov`, `www.weather.gov`, `forecast.weather.gov`, `tgftp.nws.noaa.gov`, `gml.noaa.gov`, `www.uspa.org`, `www.ecfr.gov`, `www.faa.gov`, `www.faasafety.gov`, `www.usairnet.com`, `www.markschulze.net`, `aa.usno.navy.mil`, `noaa-ndfd-pds.s3.amazonaws.com`, `noaa-nbm-grib2-pds.s3.amazonaws.com`; www.weather.gov and aviationweather.gov answered within a minute. The maintainer added `*.noaa.gov` in Settings the same evening; on 2026-11-24 01:08Z three NOAA hosts never listed by name (`www.emc.ncep.noaa.gov`, `www.nco.ncep.noaa.gov`, `www.ncei.noaa.gov`) answered. She then entered the rest in Settings, each wildcard with its bare domain: `*.weather.gov`, `*.aviationweather.gov`, `*.open-meteo.com`, `*.uspa.org`, `*.ecfr.gov`, `*.faa.gov`, `*.faasafety.gov`, `*.usairnet.com`, `*.markschulze.net` (read with `get_environment` 2026-11-24, 139 hosts; `digital.weather.gov`, `uspa.org`, `ecfr.gov`, `faa.gov` and `usairnet.com` answered). Open-Meteo is reachable again, so the rule against spending its shared quota from here matters again. Still hers to decide: a dedicated environment for this repository ("maybe we should have a dedicated cloud environment for this project?"). One named "LSPC" exists but holds another project's hosts, and a running session cannot be moved to another environment.

**The environment's setup script fails at every container build, hers to fix (seen 2026-11-22 and again 2026-11-25).** It exits 1 at its line 362, which makes the rules folder with a backslash in the path (`mkdir -p "$HOME/.claude\rules"`), so the next line cannot write into `$HOME/.claude/rules/` and the two copies of the constitution it would write after are missing from the session; the global rules file before it is written. The fix is a forward slash on that line. The script is 480 lines, past the 100 the session's tool can send, so it cannot be proposed from here: it is edited in the environment's settings.

## Done 2026-11-25: the page footer cut, and an About page (the maintainer: "this block is getting huge")

Of three options put to her she chose both halves: names only in the footer, and a small About page. The footer (`AppFooter`) is now the data credit, the pages' names and the sign-off: 62 words at 390 px where it had about 190 (the earlier figure estimated from the source, not counted). Each page's line of description, the full Open-Meteo statement of what the dashboard changes, and who makes the site and how are on `#about` (`AboutPage`, one list for both: `SITE_PAGES`). The footer still names Open-Meteo with its link and the licence's, and says its data are "reworked by this dashboard (how)", so the fact of the change stays in view on every tab and does not rest on a reading of the licence: creativecommons.org answered the sandbox's proxy with a 403 that day, so CC BY 4.0's text was not read. Five new or changed tests, six breaks, each caught; fixture build in Chromium at 1280, 390 and 320 px: no link past the edge, the About page's three cards and seven links, no page errors. The live-site check loads `#about`. Merged with the Canopy tab and the jump-run image's scale as #325; the deploy and the live-site check passed (run 45526404691, its first with `#canopy` and `#about`), and the deployed site, loaded from the sandbox at 01:34Z on 2026-11-25 at 390 px, showed the Canopy tab's two cards and no weather list, the footer at 62 words, the About page's three cards and seven links, and the jump-run image at zoom 14 with 0.5 north in the frame.

## Done 2026-11-25: "Stats for nerds", a fold on five cards (the maintainer's rule: "important warnings stay out. details on data-source comparisons get hidden")

Built at her word, with her name for it (`NerdStats`, src/components/common/): one fold per card, closed, holding how one data source compared with another and how a figure is worked out. Surface wind: the six-month forecast-gust figures (112 words). Winds aloft: what makes Mark Schulze's table differ, with the link to `#winds-method` (66). Ceiling & sky: the NBM bulletins' detail, the cloud-cover comparison (its one-line brief dropped, since the fold repeats it) and the usairnet line, in one fold with what was already folded (256). Radar: how the marker was placed (23; "approximately" stays in view). Density altitude: the method and the match to the NWS calculator (75). About 370 words leave the Jumpers tab's view. In view as before: every warning, limit and source, what a report cannot show, the standing notes, the dated DZ facts and each Data line. The triage is docs/card-fold-triage-2026-11-25.md; the Sectional card's line was triaged to fold and left in view (two sentences on how its links work, not stats). Six new tests hold both sides (a comparison left in view fails, a caveat folded away fails; eight breaks, each caught); fixture build in Chromium at 1280, 390 and 320 px with every fold opened: nothing past the page, no page errors.

Also done that day at her word ("Fold as described"): two keys folded under "How to read this" (`ReadingKey`), since they are keys and not stats, as the Hourly wind card's key already was: Ceiling & sky's how-to-read paragraph (181 words) and what the TAF's group words and blank cells mean (53 on the fixture). In view on the TAF card: "Decoded from the text above", that a category is "not a jump rule", and "Not decoded". The "As Schulze" switch stays on the card. Two new tests, four breaks, each caught; every fold opened in Chromium at 1280, 390 and 320 px, nothing past the page. The cuts proposed on 2026-11-21 ran the same day ("Card wording", below). Read on the deployed site 2026-11-25 (390 px, each fold opened, one load a tab): Surface wind, Winds aloft, Ceiling & sky's two, Radar, the TAF's key and Density altitude, each closed on load with the text as built and no sideways scroll; the Winds aloft fold on live data read "1,165 ft, against the field's 1,182 ft". Not read: the Pilots tab's copy of the Winds aloft fold, since Open-Meteo refused the sandbox's address on that load (429) and the card draws the fold only with a table; it is the Jumpers tab's component.

## The layouts: the section bar is the layout, option C is on trial at `beta/`

Three options were mocked up 2026-11-25 (docs/mockups/layout-options-2026-11-25.html): A, a landing page of tiles; B, the page as it is with a bar of five labelled icons; C, five short pages on a bottom bar. B was tried at `beta/` and became the layout on 2026-11-27; C has been at `beta/` since 2026-11-30, linked from `#about` only, and stays on trial by her word of 2026-12-06 (CLAUDE.md has both). Not built: sections as addresses (the `#` is the tab).

Open with her, from building C: Data health and Refresh are on More only; Pilots is still one long page, opened from More, with no bar of its own sections; the profile and unit switches are in the header of every page; the Pilots list's note still says the jumper limits "are on the Jumpers tab", which in the trial is the Now page.


## The disclaimer: a pop-up since 2026-12-06

From 2026-11-30 the note was a banner in full until "Got it", then one line; since 2026-12-06 the full note is a pop-up (CLAUDE.md, "The disclaimer is a pop-up"). Settled on the way: the tap holds 90 days ("go with 90"; she asked for the arguments for and against any limit first); "instructor or S&TA" where it said "any licensed professional". Open with her: a shared tablet at the DZ shows the line to everyone for 90 days after one tap.


## Done 2026-11-30: the sign photo's link moved off the header (the maintainer: "move it")

Asked whether "Photo of the posted sign (undated)" should go to the footer or a docs page; my answer was neither, and she took it. The link is now beside the source of a waiver tier's limit on the Surface wind card ("Caution and gust ceiling: LSPC Waivered Wind Limits (photo of the posted sign (undated))") and on `#citations` beside the request to confirm the transcription (`WaiverSignLink`); the header no longer carries it. Six tests in tests/waiverSign.test.ts, each seen to fail with its code broken (six breaks); fixture build in Chromium at 1280, 390 and 320 px: one link, on the Surface wind card, with a waiver tier chosen and none on USPA BSR, the photo served as a JPEG, no sideways scroll. Merged as #338 with the About page's trial link and the "instructor or S&TA" wording; the deploy passed, and the deployed site, loaded from the sandbox at 390 px at 00:28Z on 2026-12-01: a browser holding a tap on the 2026-11-30 words got the note in full, opening "not endorsed or approved by USPA, LSPC, or any instructor or S&TA"; the sign link on the Surface wind card with a waiver tier and not in the header, the photo served; the link on `#citations`; `#about` saying "no instructor or S&TA has reviewed them" and its link opening the trial; no page errors. The live-site check for that deploy passed later (run 46544519237).

## Seen 2026-11-30: GitHub's error page in place of the ceiling-errors page

The maintainer's screenshot, about 18:40Z: GitHub's "unicorn" page at `ceiling-errors/index.html`. It is GitHub's own answer for a server fault, not a page of this site. From the sandbox at 18:42Z the site's home, `ceiling-errors/`, `beta/` and `parity/summary.json` each answered 200 in 3 of 3 fetches, with the page's own title; the last deploy and live-site check (17:39Z and 17:41Z) had passed, and a Forecast keeper run queued at 18:23Z was still pending. Not checked: GitHub's status page (not reachable from the sandbox).

## Done 2026-11-30: "At the DZ", the club's own pages as links (the maintainer: "some lspc links")

Asked first as "Idk why we don't have the burble manifest on my lspc page": nothing in the repository mentioned Burble or any page of the club's. She then gave four links: the club's website, the Burble storefront, Facebook and Instagram. Built: a config list (`src/config/dzLinks.ts`) drawn as a card, "At the DZ", on `#about` and on the trial layout's More page (`DzLinks`), each link opening outside the site, a line saying they are the drop zone's pages and nothing on them is copied, no card when the list is empty, nothing added to the footer. Four tests, six breaks each caught; fixture build in Chromium at 1280, 390 and 320 px: the links on both pages (three when checked; the club's website was added after, from the same list), none on the dashboard, no sideways scroll.

Open with her: (1) there is no manifest link to add: by her word of 2026-11-30 the manifest "seems to be only available via the burble me app". She had pasted `https://burblesoft.com/login/me` with no words; I took it for the manifest link and put it on the list as "the club's manifest" (#341), she said it is not, and it came out the same hour. She then pasted the app's two store pages (Google Play and the App Store), which are on the list as "BurbleMe app (Android)" and "(iPhone)" with "Burble's app; the club's manifest is in it, not on a web page": my reading of two bare links after her sentence, and her "seems" printed as a plain statement, both for her to correct. Neither store page was opened from the sandbox. Merged as #342 (the sign-in entry, live from #341's deploy at about 01:15Z, came off with it); the deploy passed (run 46552329999) and the deployed `#about`, loaded from the sandbox at 390 px at 01:20Z on 2026-12-01, lists six links (the club's site, the two app pages, the storefront, Facebook, Instagram) and no sign-in. GitHub's live-site checks were slow that evening: #340's ran an hour late and passed (run 46550744630), #341's was cancelled when #342's deploy superseded it, and #342's passed (run 46552530164); (2) whether a manifest link, once given, also gets one place on the dashboard, since the footer is not to grow; (3) settled 2026-12-01Z once she had allowed the hosts: skydivelspc.com answered as the club's site (its title), the storefront as "Lincoln Sport Parachute Club - Gift Cards", and the club's site links the storefront, Facebook and Instagram at the addresses she gave; the two social pages themselves were not opened, and no daily check watches the list. The club's site also links two Burble booking pages (`bookings.burblesoft.com/index/6743/18` and `/21`) and no manifest: for her, whether either booking page joins the list. Merged as #340; the deploy passed (run 46550503568), and the deployed site at 390 px at 01:07Z showed the four links on `#about` and on the trial's More page, each opening in a new tab, and none on the dashboard.

## Done 2026-11-30: a Share page with a QR code (the maintainer: "a button or link available on all pages to open a qr code to share the main link", and "track how often the share is used")

Built by an agent under a contract she saw (a page, not a pop-up; the footer, not the header; the main address; the code made once by a dev-only library she approved), on its own worktree, then merged here onto the trial layout and read. `#share` draws the code for the main address with the tag `?ref=qr`, black on white, with the plain address under it; it is in the footer's list, on `#about`, on the trial's More page and at the foot of each page that renders in place of the dashboard. GoatCounter counts the page as `/lspc-weather/#share` and a scan as the referrer `qr`, with no new counting code. Checked here on the merged tree: the four gates (1,558 tests), no QR library in the bundle, the code decoded from my own screenshots at 1280, 390 and 320 px to the tagged address, and every page passing `scripts/liveSite.ts` on the fixture build. Merged as #336; the deploy and the live-site check passed (run 46476049480), and on the deployed page, loaded from the sandbox at 390 px that day, the code decoded to the tagged address, the link under it was the plain one, and the dashboard's footer listed "Share this site".

Scanned from a phone, by her word of 2026-12-07 ("the qr on the lspc page works"). Waiting on her (item 8 at the top): (2) after the first scans, whether GoatCounter lists the referrer `qr` and the page `#share`; neither has been seen there, and a scan from her own phone counts unless that browser is opted out. (3) `qr` counts visits that arrived by the code's address, so an address copied onward after a scan counts too. (4) Choices made without her: error correction M (33 modules a side), the sentence "counting sets no cookies", the page's place in the footer list, and a footer on `#about`, which had none. Not built: a print layout for a paper sign, and the link on the two static pages (ceiling errors, the talk).

## A landing page of tiles? (the maintainer, 2026-11-24: "might make a landing page like the axis one has")

An idea, not a decision. AXIS's home is a grid of tiles, one per tool (docs/axis-conditions-tool.md). Here it would be a page of tiles for what the site already has: the Jumpers and Pilots tabs, exit separation and drift, wing loading, USPA's Canopy Risk Quotient (an outbound tile), the citations page, and the research pages (`#parity`, `#wind-errors`, the ceiling-error page). To settle before any of it is built: whether it replaces the dashboard as what the plain address opens (readers come for the wind first, and the Surface wind card is first on purpose) or sits at its own hash; which tiles; and whether a tile may show a live figure or only a name (a figure on a tile is a second place for every caveat the card carries).

## AXIS Flight School's tools, beside this app (2026-11-24)

At the maintainer's word, docs/axis-conditions-tool.md: what AXIS's pages for Skydive Arizona read and show that this app does not, to inform decisions here and not to copy (her word the same day; the doc's "What it suggests for this app" is the reading), from twenty-five screenshots she sent (and the conditions page itself, opened later that day once she had allowed `axis.tools`). Sources this app lacks: NOAA's rucsoundings for the winds (not read, the host reset the connection twice), a weather station at the field through Weather Underground, and the DZ's manifest. Built 2026-11-24 at her word: exit separation on the Drift card (below, "Done 2026-11-24: exit separation"). Waiting on her, in the doc's order: a moon line, if LSPC runs night jumps; a station at the field; heat index and a "a report cannot show a changing wind" sentence. Done 2026-11-24 at her word ("link this page"): the Wing loading card links USPA's Canopy Risk Quotient page, uspa.org/canopy-risk-quotient, as USPA's own self-assessment and works no score (`USPA_CANOPY_RISK_QUOTIENT`); the quiz was moved, not retired (the doc's row has the sources), and the daily link check now opens the page, and fails on its old PDF address, which answers 200 with a 404 page. Merged as #323 after a local review (three findings fixed: the card's opening words, the issue text a failed link check opens, a doubled test pin); the deploy and the live-site check passed (run 45513773729), and the deployed card, loaded from the sandbox at 00:00Z on 2026-11-25 at 390 px, showed the paragraph and the link, which opened USPA's page (200, its title, no 404 page). And whether to find and read the SIM's wing-loading table for advanced canopies, which AXIS quotes as 6-10 B (`uspa.org/sim/6-10` served no section text that day), for a note on the Wing loading card. Not taken: "insignificant" gusts (a threshold of AXIS's own), wind chill aloft, AXIS's canopy size recommendation, the repack date, the draw generator and ChronoPrism (competition tools).

## Card wording: less wordy notes and explanations (2026-11-21)

At the maintainer's word, a review of every user-facing string
(docs/card-wording-review-2026-11-21.md: a table of note height against
data height per card at 390 px, then current and proposed wording for
every note over about 40 words, with word counts and the tests that pin
each string). On the Student Jumpers page the notes are 1,669 words,
proposed 1,308; the Ceiling & sky key is 606 px of prose under 1,101 px
of tables, Surface wind's notes 346 px over 209 px of data. Nothing in
the app changed. Hers to pick from; the doc's recommended order is the
forecast wind flag (which repeats the observed flag's guidance beneath
it, 161 to 76 words), the Ceiling & sky key as a list keyed by the row
labels, the Winds aloft "About these numbers", the non-VFR note's 91.155
rows into a `<details>`, then Density altitude. Flagged for her as the
app's own judgements: the outlook's "confidence drops fast past a few
days", the drift card's "deploy above your minimum, not at it" and
"rougher half of the estimate", Winds aloft's "treat them as guidance",
and "IFR: reduced ceiling/visibility". Flagged as stale: the `#citations`
intro's CFR reading date (2026-09-23; the log says 2026-11-03 and names
91.155), a "used to" history sentence on the outlook's fallback note, and
the disclaimer's "read on 2026-09-22 and 2026-09-23" (pinned by
tests/disclaimer.test.ts; "first read" proposed).

**Built 2026-11-22 at her word:** the Winds aloft card's four folded paragraphs are a page of their own, `#winds-method` ("How the winds aloft table is built", `src/components/WindsMethodPage.tsx`, linked from the card and the footer, on the live-site check's page list), and the card keeps one line per fact (W1 to W4; the ground figure for the hour stays on the card, since it changes); the Forecast wind flag carries the limit's own sentence and a pointer to the Surface wind card instead of repeating the observed flag (F2, 161 to about 70 words, the waiver citation gone with the waiver sentence); the Ceiling & sky non-VFR note folds 91.155's rows under a summary and drops "reduced ceiling/visibility" (C4). Fixture build: every page at every width passed `scripts/liveSite.ts` from the sandbox. Waiting on her: P3 (Density altitude's second note under "How the figures are worked") and the rest of the doc's proposals.

**Built 2026-11-25 at her word ("Work on shortening the notes on the remaining cards"):** the review's proposals for the cards not yet cut, applied in its words or close to them: S1 and S3 (Surface wind's round-reserve and Licensed notes), F1, F3 and F4 (the wind, visibility and flight-category flags' guidance), A (the empty advisory list), H1, D1 to D3 (Drift), O1 and O2 (the outlook), R, WL, P1, P4 and SET. Two sentences flagged there as the app's own judgements are gone, not shortened, each with a test that fails if it returns: the Drift card's "These are floors: deploy above your minimum, not at it" (the BSR says minimum; the instruction was the app's; `tests/spot.test.ts`) and the outlook's "Confidence drops fast past a few days ... check current conditions before jumping" (an unsourced claim about forecast skill; the banner already sends the reader to current sources; `tests/dailyDirection.test.ts`). The Radar and TAF notes no longer repeat the station's distance, which each card's subtitle prints. Two standing notes lost an em dash for a colon (Winds aloft, Density altitude), in the claim text on `#citations` too. Words of notes in view at 390 px in the fixture build (clock 2026-11-21 14:00 CST), main at f167760 (c772cc6 before the rewrite of 2026-12-01) against this change: Student Jumpers 1,318 to 1,203, Licensed Jumpers 1,131 to 1,019, Pilots 860 to 837, Canopy 213 to 208; Drift 338 to 291, the outlook 80 to 49, Licensed Surface wind 168 to 148. Every page passed `scripts/liveSite.ts` at every width on that build. Not applied: W6 (the collapsed-view line), O3 (the day detail's key, already folded), P2 (Nearby METARs, five words), DIS (the banner), CIT1 to CIT3, Data health. Hers to say: whether either dropped sentence comes back.

## Code review and docs audit of the whole project (2026-11-20)

Four agents at the maintainer's word, each in its own worktree with a
scope no other could edit, each fixing only verified, small, local bugs
with a test proved by breaking, and writing the rest down. Their
write-ups, each with what was looked at, each finding with file:line,
what changed and what was left:

- docs/code-review-2026-11-20-domain.md (src/domain and its tests): four
  fixed, among them usairnet's METAR dated a month ahead in the first
  minutes of a month (`metarObservedMs` used a TAF's day rule) and a
  blank NBM sky field read as 0% cover; six left.
- docs/code-review-2026-11-20-ui-api.md (components, hooks, api, config,
  styles): eight fixed, among them the 10-day outlook's "Today" taken by
  position, which after local midnight on the gridpoint fallback labelled
  yesterday "Today", and the daily fixture anchored at 12:00 UTC;
  duplicate React keys on the Ceiling & sky card's two NBM sources (one
  URL); a TAF error printing its whole URL; dead CSS and dead
  `ceilingCoverage`; seven stale comments; seven left.
- docs/code-review-2026-11-20-ops.md (scripts, workflows, relay): one
  fixed by the agent (the sky-parity issue step commented on any open
  issue when the label was refused) and three by the session the same
  day (parity-summary's checkout takes the whole history for its rebase,
  its artifact listing no longer swallows a failure, live-site's issue
  step guards its label); five left.
- docs/docs-audit-2026-11-20.md: 17 corrections in 11 documents, the
  undated present tense brought to the code as it is, dated readings left
  alone; one finding (the dead export above, since removed).

The four together, on one branch: the four gates green (95 files, 1,428
tests), `scripts/liveSite.ts` run from the sandbox against the combined
fixture build, both legs, every page passed at every width; CI green on
PR #307.

Left for the maintainer, the heaviest first (the docs have the rest):

- **parity-summary.yml downloads every unexpired surface-wind artifact
  daily**: about 1,100 zips in 14 minutes on 2026-11-18 and 1,165 the
  next day, heading for about 2,500 around 2026-12-10 (one artifact per
  sample since 11-10, 30-day retention), against GitHub's documented
  1,000 requests an hour for the workflow token (read 2026-11-20; the
  11-19 run made about 1,300 in 16 minutes without a 403, so whether zip
  downloads count is unclear). A `created_at` window of about seven days
  in the listing would hold it; a policy call beside the 2026-10-30 word
  not to time-box the sample.
- **`fmtLimitSpeed` prints a whole-knot limit without the decimal**
  CLAUDE.md says limits render with ("12 kt" beside "16.5 kt"); a wording
  call, and tests/advisories.test.ts pins "use 12 kt".
- **`comingHours` "next 12 hours" takes 13 points** (the hour under way
  and twelve more); the test pins it; a wording call.
- **`useWeatherData`: an older refresh's late timeout can mark a newer
  report stale** for up to two minutes (the observation's success does
  not record its refresh sequence); and `withStaleness`'s memo omits
  `now`, so the 30-minute age rule is latent. Both in the UI review doc
  with the shape of a fix.
- **`spot.ts` `integrate`** takes the mean of a layer's two bounding
  winds over a partly crossed layer, not the mean over the crossed part:
  inside the estimate's stated tolerance, and a change would move a
  figure readers compare with Schulze's.
- **Artifact names `parity-<run id>`** carry no run attempt (the
  surfacewind names do); upload-artifact v4 may reject a duplicate on a
  re-run; unverified from here, no re-run in the last 100 runs.
- The advisory list's empty state with no observation loaded, the gust
  readout's colour being the Watch badge's, `SourceLink`'s ⓘ label on a
  role-less span, the keeper's three retries of a 429 (runners only), the
  refresh's single push after its rebase, the sampler loop's 120 s grace:
  each a note in its doc.

## Issue #283: uspa.org behind a Cloudflare challenge for a day (closed 2026-12-07)

Twice, a month apart (2026-10-09, 2026-11-09), every SIM request answered by a challenge for about a day; the check fails, by its own rule, since a cited part cannot be checked while it stands. If a third day comes, the question for her is whether a daily issue for a standing challenge is wanted, or the check should log the refusal as a note and fail only on a changed part; that changes what the check promises (CLAUDE.md, "Citations").


## The surface-wind sampler lost its runner once (2026-11-07)

The job of 2026-11-07 16:37Z (run 42392240606) failed in its fourth hour
("The hosted runner lost communication with the server"); the first three
hours' artifacts were uploaded, hours 4 and 5 were not run, and the
five-hourly schedule started the next job at 23:57Z.
About four hours of samples (19:38 to 23:57Z) are missing from
`surfacewind-2026-11`; nothing in the script failed. The first such loss in about 1,000 hours; noted so a
gap in the archive that day is not read as a fault of the sources.

**Done 2026-11-10, at the maintainer's word:** the job samples in
eighteen slices of one cadence, seventeen minutes, with an upload after
each, so a lost runner costs at most the sample in hand; and each run
queues its successor before it starts, as the forecast keeper does, so
the chain does not wait on the schedule. The loop's grid logic takes only
the latest tick within its grace when a slice starts a little late (the
old arithmetic took every tick in the window, which a 30-second cadence
under test showed and the 17-minute cadence never could). The archiver
reads any `surfacewind-*` artifact and paginates, so eighteen a run
changes nothing there; about 110 artifacts a day, kept thirty days. The
first run of the new workflow (42736056524, 2026-11-10) queued its
successor and uploaded one artifact per slice seventeen minutes apart;
the 00:41Z scheduled start that night never appeared, GitHub's throttling
of a cron line, which is what the queued successor is for.

## Done: how often each check cried wolf (2026-11-07)

Tallied at the maintainer's word in docs/live-checks-tally.md:
sky-parity failed 12 of 45 scheduled runs, four on the app's TAF decoder
(never shown to a reader), three on the check's own strictness, five on
one bad answer from another host, all but the 403 covered by the retry
rules since 2026-10-31 and 11-01; the live-site check failed 8 of 148,
one the site's (#249), six the runner image (#237), one unexplained
(#208). Nothing in either check's rules needs loosening. Take it again
after a month of the retry rules.

## Settled: the flight categories against 105.17 and BSR 2-1 I; 91.155 cited (2026-11-03)

The maintainer asked whether AIM 7-1-7's LIFR (ceiling under 500 ft
and/or visibility under 1 SM) and IFR (500 to under 1,000 ft and/or 1 to
under 3 SM) are incompatible with 105.17's minimum visibility by the
figures alone, nothing judged; and asked for 91.155 to be cited and
linked, since the flag's guidance named the pilot's VFR minimums with no
source.

Read on 2026-11-03 through the eCFR API (Title 14 current as of
2026-10-30): 105.17, 105.19 and 91.155 in full, each matching its claim;
the versions endpoint lists no change to 105.17 or 91.155 since its
earliest point, so the text is the one read on 2026-09-23 (law.cornell.edu,
the link the maintainer gave, is not allowlisted). SIM 2-1 the same day:
2-1 B says no skydive may violate FAA regulations, and 2-1 I's minimum
opening altitudes are as cited (tandem 5,000 ft AGL, students and A
3,000, B 2,500, C and D 2,500, waiverable to no lower than 2,000).

What the figures say:

- **By visibility: yes.** Every row of 105.17's table asks at least 3 SM
  (3, 3 and 5 SM) and the table has no airspace column, so Class G's
  1 SM in 91.155 does not loosen it; IFR's and LIFR's visibility bands end
  below 3 SM. The Visibility flag already prints that ("under both rows").
- **By ceiling alone** (visibility 3 SM or more): the visibility rows are
  met, so it is 105.17 (a), no parachute operation into or through a
  cloud, and (b), 500 ft below any cloud in the rows below 10,000 ft MSL,
  set against BSR 2-1 I: the lowest opening altitude anyone may use is
  2,000 ft AGL, so under a ceiling below 1,000 ft AGL every canopy opens
  above the layer and comes down through it or its gaps. An overcast has
  no gaps; a broken layer (5/8 to 7/8) has them, 105.17's 2,000 ft
  horizontal distance holds in them, and the METAR does not say where
  they are, so for a broken ceiling the figures say "through or within
  2,000 ft of cloud", not "through cloud".
- **MVFR** (ceiling 1,000 to 3,000 ft and/or visibility 3 to 5 SM) the
  figures do not settle: 3 SM meets the two lower rows and a 3,000 ft
  ceiling is above every opening altitude; what the reader compares it to
  is the exit.

The app still gives no verdict. At the maintainer's word later that day
the flag prints the comparison under IFR or LIFR
(`flightCategoryComparisonText`, `src/config/thresholds.ts`; built in
`src/domain/advisories.ts` from the half of the report that put the
category in those bands): the visibility against 3 SM, the lowest row of
105.17's table, which has no airspace column; and the ceiling against
2,000 ft AGL, the lowest minimum opening altitude in BSR 2-1 I, with
105.17's cloud rules and the gaps sentence when the layer is broken. Each
section named is linked (the advisory's `citations`, one ordered list).
2-1 I is not among A9's sources on `#citations`, since the daily SIM
check would then test A9's AIM quotation against 2-1 I's text; A9 says
the figure is A2's and asks whether the reading is right. MVFR gets no
comparison. The flag's level (MVFR a watch, IFR and LIFR a caution) is
still the app's and the maintainer's call. Two cleanups the same day, for
no change on screen: 2-1 I's altitudes are one table
(`OPENING_ALTITUDES_FT_AGL`, the C/D waiver floor beside it, the lowest
figure derived), from which the citation's label, A2's claim, the drift
card's note and defaults and the comparison's 2,000 ft are built; and the
advisory's three citation fields (`citation`, `secondaryCitation`,
`furtherCitations`) are one ordered list, `citations`, the
trigger's source first, held by a test to one link per authority.

Done the same day: `CITATIONS.far91155` (14 CFR 91.155, Basic VFR
weather minimums), its reading-log entry, the flag's guidance naming it
as its second link, the Ceiling & sky card's note giving every row of its
table (`FAR_91155_ROWS`: Class E and G, day and night, both altitude
bands, since the app reads neither the airspace nor the band) under
105.17's, and A9 citing and quoting it. The change's review found the
card saying "the same distances" after 105.17's higher row, printing only
the day rows and the lower Class E band, A9 stating 105.17 (b) as 500 ft
without its band, and the app's comparison filed among the source's
words; all fixed the same day. Which airspace is over the DZ the app does
not read; the sectional on the Pilots tab shows it, and A9 asks the pilot
which rows apply and whether any surface area of controlled airspace
(91.155 (c) and (d)) reaches the DZ.

## Review of the whole project (2026-11-03)

At the maintainer's ask, a review agent read the whole project for
correctness bugs with the no-verdict rule in its brief (`npm test` green
at 1,320). Nine findings, fixed the same day with a test each proved by
breaking the fix:

- **The source log dropped every NBM entry on reload:** `src/api/sourceLog.ts`
  kept its own list of sources, which lacked `nbm`. The list is now
  `SOURCE_KEYS` in `src/domain/types.ts`, from which `SourceKey` derives.
- **With the relay off, the Refresh button stayed disabled for the life
  of the page** (unreachable on the deployed site): the refresh marked
  every source pending and nothing fetched the NBM. It now marks only the
  sources it fetches (`sourcesFetched`); Data health lists the same.
- **A HEAD that threw aborted the relay's NBM lookup** instead of moving
  to the older file as a refused HEAD did (`relay/src/nbm.ts`). Caught
  now; `tests/nbmRelay.test.ts` throws one.
- **Two overlapping refreshes let an older answer overwrite a newer one:**
  each refresh is numbered and a source's answer applies only if no newer
  refresh's has (`src/domain/latest.ts`), for the winds, outlook, TAF and
  NBM.
- **The stored wind unit was used unvalidated** (`lspc:windUnit` set by
  hand printed "12 foo"): `toSpeedUnit` validates it.
- **The NWS path rounded visibility to a tenth** (1/4 SM read 0.3) where
  IEM kept 0.25; now to the sixteenth of a mile, which also turns NWS's
  16,090 m for 10 SM into 10.
- **The NWS path passed the decode's 0° for calm** while the type said
  calm has no direction; nulled now.
- **The hourly chart's `maxKt`/`gridKt` were in the display unit:**
  renamed; the arithmetic was right.

A second review of the fixes found seven more, fixed the same day: the
refresh guard covered only successes, so an older refresh's late failure
still marked a source stale and a late "no current TAF" blanked a newer
TAF (now a source applies only its newest refresh's result, success or
failure, and a superseded catch returns at once); the visibility fix had
stopped in the domain while the METAR card, the flag and the
nearby-stations table still rounded to a tenth (every print now goes
through `fmtVisibilitySm`, which writes the METAR's fractions); the
relay's catch swallowed a bucket that timed out on every HEAD into "has
no NBH file" (now "unreachable"); a stale `comparableDirection` comment;
and the surface-wind sample's record version is 2 (a calm NWS report now
carries no direction), with the `#wind-errors` direction error skipping a
calm report on either version. One Refresh-button test was dropped as
unable to fail against the old code. The relay change was deployed by
Workers Builds on merge (2026-11-03 01:29Z), which builds `relay/` from
`main`; this entry said it waited on the maintainer until 2026-11-04.

**The modules the first pass had not read**, reviewed the same day at the
maintainer's ask (the parity and wind-error summaries, the kept-forecast,
NDFD gust, chances, cloud-cover, usairnet, SIM-text and citation-answer
modules, the three report pages, the comparison and live scripts): eight
findings, fixed with a test each where the code is pure:

- `vsMetarOf` counted a direction error for a calm NWS report on a
  version-1 record, where the page already skipped it; it skips it now.
- `#wind-errors` said the sample was every five minutes; seventeen since
  2026-10-30.
- The hour's rain amount came from the first hourly report, so a
  corrected report after one reading `P////` left it unknown; null only
  when no report gave a figure.
- Spreads over standing archives (`Math.min(...leads)` and the like) that
  V8 refuses past about a hundred thousand values: a loop (`extent`) at
  every site in `src/domain` whose list grows with an archive.
- The Open-Meteo wind fetch passed the weekly refresh's "nothing newer"
  gate on either run alone; the gate is now per run.
- The Schulze comparison would have failed the daily run on a 200 whose
  body was not the forecast, thrown outside its try; caught now, counted
  under `unreadable`.
- Two more, changed 2026-11-07 at the maintainer's word: `arrivalLags`
  timed only the newest report a source gained between samples, and now
  times every one (docs/source-parity.md: four more reports timed, no
  median moved, usairnet's longest lag 28 to 48 minutes); and
  `scripts/cloudCoverFetch.py` wrote its records only after every
  download, so a failed one lost the rest of the part; it now writes
  each fetch as it comes back, and the by-hand workflow uploads the file
  on failure too (the weekly refresh still commits only after a clean
  exit). Checked 2026-11-07 with a one-day METAR fetch and an Open-Meteo
  site at an impossible latitude: the METAR records were kept, the run
  failed on the 400 and said so.
- **For the maintainer's judgement, not changed:** the flight-category
  flag's level is the app's (MVFR a watch, IFR/LIFR a caution,
  `src/domain/advisories.ts`), and so is the overcast flag's watch; AIM
  7-1-7 defines the categories, not a severity. Whether a level with no
  published source sits with the no-verdict rule, or the two flags should
  carry one neutral level, is the maintainer's call; put to the S&TA on
  2026-11-05 as B2 on `#citations` (item 3 at the top), unchanged until
  answered.

Reviewed and found sound: the advisories and thresholds, the METAR, TAF,
FD and Open-Meteo normalisers, the winds-aloft interpolation and the "As
Schulze" view, the sun, density-altitude and flight-category arithmetic,
the page count and usage counters, the live-site and live-issue rules,
`fetchJson`, the gridpoint dedupe, the TAF chain, the relay's origin rule
and range cut, the polling hooks' pause and resume, the cards' wording,
every workflow's shell, and the tests for self-asserting assertions.

## Watch: a change document for the 2026 SIM

USPA revises the online SIM within an edition through change documents,
listed on https://www.uspa.org/sim under "Available Change Documents". The
list loads by script, so a fetch cannot read it. In the maintainer's
browser on 2026-10-10 it held only an Archive folder (2021-2022 SIM Rev1
to Rev4, 2023-2024 SIM Rev1 to Rev3), none for the 2026 SIM. When one
appears, read it, read again any part it changes that this app cites or
quotes, and record it in `src/config/readingLog.ts`. The daily
fingerprint check catches a changed cited part either way; a change
document is what would name the revision.

## Done: the waiver sign's photo, first under the tier selector

Moved 2026-11-30 to the Surface wind card and `#citations` (the section "the sign photo's link moved off the header").

Asked 2026-10-08, added 2026-10-09: under the LSPC waiver tier buttons
(`ProfileSelector`), "Photo of the posted sign (undated)" opens
`public/lspc-waiver-sign.jpg`, served with the site. It is a crop of
`docs/lspc-waivered-wind-limits.jpg` (the photo as taken, kept as the
record) to the framed sign, 1,400 px wide and about 210 KB against 3 MB;
a test checks the file is there.

## Open-Meteo's cloud cover: shown, and now compared

Added 2026-10-08 at the maintainer's request: the Ceiling & sky card
shows Open-Meteo's total cloud cover beside the NWS sky cover, with the
low/mid/high bands in the tooltip. It rides on the winds request
(`OPEN_METEO_CLOUD_VARIABLES`), is left out when Open-Meteo does not
answer, and is never shown as a ceiling: Open-Meteo serves cloud as a
share of the sky (total, and bands to 3 km, 3 to 8 km and above 8 km;
open-meteo.com/en/docs, read 2026-10-08), with no base height. It is one
colour whatever the amount; since 2026-10-09 the NWS bars are too (the
few/scattered/broken/overcast colours had no key and read as a verdict).

What the dashboard reads the sky from: now, the KPMV METAR (IEM first,
api.weather.gov second, sky groups parsed from the text:
`normalizeIemCurrent`, `normalizeNwsObservation`); forecast hours,
the NWS gridpoint's `skyCover` and derived ceiling with Open-Meteo's
cover beside it; the 10-day outlook, Open-Meteo's daily weather code, or
on the fallback the day's mean NWS cover.

Compared 2026-10-10 over six months (2026-04-01 to 10-09, 4,482 hours):
the NWS forecast from NOAA's NDFD archive and Open-Meteo's from its
Historical Forecast and Previous Runs APIs, each against KPMV's report
([cloud-cover-sources.md](cloud-cover-sources.md)). The two read
differently rather than one tracking the other: the NWS figure is graded,
seldom 0 or 100, its median rising with the reported cover (23% on CLR
hours, 83% on OVC); Open-Meteo's is near yes-or-no; at the same hour they
differed by a median 19 points; each was at or above 5/8 on about three
quarters of the hours KPMV reported a ceiling and about a fifth of the
hours it reported none (some of that fifth may be cloud above the
ceilometer's 12,000 ft). Decided 2026-10-10 by the maintainer: the card
keeps both, with a note on how each compared (`CeilingSkyPanel`, figures
in `src/config/cloudComparison.ts`). The per-pressure-level cover (`cloud_cover_850hPa` and so on) is not
used: every level read 0% the day it was looked at.

Found on the way, not explained: **KPMV never reports FEW.** None of its
71,889 reports from 2024-01-01 to 2026-10-10 had a FEW layer, against
2,896 at KLNK and 7,214 at KOFF, so a KPMV SCT may cover amounts under
3/8, which the card, showing the layers as written, does not say. Looked
into 2026-10-10 (cloud-cover-sources.md, "Stations that never report
FEW"): 19 of 46 Nebraska stations reported no FEW in September 2026, all
AWOS sharing one report shape, while every ASOS reported FEW; the FAA's
AWOS standard requires FMH-1 coding, which has FEW, and publishes no
algorithms; the likely cause is one family's software, unconfirmed, and
the state aeronautics division or the manufacturer could settle it. Dated
the same day ([cloud-cover-stations.md](cloud-cover-stations.md)): seven
AWOS reported FEW until new equipment (remarks AO1 to AO2) arrived
between 2002-08-27 and 2003-03-04, and none has since; beside a nearby
ASOS, a no-FEW AWOS reports SCT where a FEW-reporting AWOS gives FEW, and
agrees about ceilings as often. Open-Meteo's start of run agreed with each
station's ceiling call more often than the NWS at all fourteen stations
fetched 2026-10-11, and neither forecast reads much differently at a
no-FEW station.

Ceiling heights, compared 2026-10-13 ([ceiling-heights.md](ceiling-heights.md)):
the NWS ceiling was within 700 ft of KPMV's on half the hours both had
one, a median error of one 100 ft step by band; it seldom forecast a
ceiling under 500 ft (41 hours against 149 reported). Open-Meteo has no
ceiling figure; its low band marks a ceiling of 3,000 ft or lower on 92
to 93% of those hours without placing it. Whether the card should say so
is open.

## Done: counting this browser's Open-Meteo calls

The maintainer, 2026-10-31: first track the usage. Built the same day.
Each attempt at an Open-Meteo request (`fetchJson`'s `onAttempt`, so a
retry counts every try, as the server charges) is recorded with its
charge by Open-Meteo's formula (`openMeteoCallWeight`,
`src/domain/openMeteoUsage.ts`: variables over ten, times days over
fourteen above fourteen, never under 1) and by how it ended: the weight
when answered or timed out on this side (the server had the request); 1
on an HTTP error, the limiter's 429 included; nothing when it never
arrived. In memory and this browser's localStorage
(`src/api/openMeteoUsage.ts`, pruned to the last fourteen UTC days). Data
health shows today's and this hour's requests and calls beside the free
limits (10,000 a day, 5,000 an hour, per address), says other browsers on
the address share the limits unseen, and lists the fortnight by UTC day.
The summary's windows are the clock's; the limiter's roll from the second
of each client's first request (`RateLimiter.swift`, read again
2026-11-04, correcting the 10-31 reading), so the UTC day is an
approximation, close while the site is used around the clock. Two tabs of
one browser merge their records on each write; a restored fortnight shows
on the first render; an answered request whose body will not parse counts
once. It cannot see any other browser's requests or the server's tally;
to read typical usage, open Data health on a device that has been showing
the site and expand "By day".

**The headers appeared, and are exposed (read 2026-11-04 07:35Z).** The
API answered the app's winds request with `X-RateLimit-Cost: 9.6` (the
formula's figure exactly), `X-RateLimit-Limit: 600.0`,
`X-RateLimit-Remaining: 577.4`, `X-RateLimit-Reset` and
`X-RateLimit-Window: 60`, and names them all in
`access-control-expose-headers`, so a browser may read them. They carry
the window with the least remaining, ties to the later reset (`quota()`,
same reading): on a quiet address the minute's, and the hour's or the
day's only once its remaining falls under the minute's, that is, once the
day has about 9,400 calls on it, which is the signal the refresh-slowing
idea below asked for. Built the same day at the maintainer's word:
`fetchJson` hands the answer's headers to its caller, the Open-Meteo path
keeps the newest answer's figures (`parseRateLimitHeaders`, `ServerQuota`,
in memory only), and Data health prints them under the browser's count
("Open-Meteo's own count for this address, from its answer 3 min ago:
577.4 of 600 calls left this minute, every browser on the address
included; that request cost 9.6"). Checked in a production build without
fixtures through the proxy at 1280 and 320 px: the line showed, no
sideways scroll.

The maintainer, 2026-11-04: are we logging usage over time? The browser's
own count is, for fourteen days; the server's figures were not. Built
2026-11-05: each request record carries the server's reading from its
answer (`s`: remaining, limit, window), stored with the record, and the
By-day table has a fourth column, "Server's tightest" (`tightestOf`,
`UsageDay.tightest`: per UTC day the fewest calls the server reported
left, the later reading on a tie), the address's nearest approach to a
limit as this browser saw it, without a backend. Checked at 320 and 390 px.

## Maybe, later: slow the refresh when calls run high

The maintainer, 2026-10-31: could the refresh slow to every 15 minutes
when calls exceed a threshold? Not built; noted for after the counting
has shown typical use. It would take a threshold on the server's
`X-RateLimit-Remaining` (now readable), the winds timer (`REFRESH_MS`,
`src/hooks/useWeatherData.ts`) taking a longer interval while over it,
and a Data health line saying so. The cost is what the ten-minute refresh
buys: a new HRRR run reaches Open-Meteo between :20 and :59
(docs/run-split.md), and a fifteen-minute refresh sees it up to five
minutes later. A refresh rate, not a weather judgement; the line that
says it is slowed must still be a fact, not advice.

## Open-Meteo's call counting: the winds request counts as 9.6 calls

Found by the 2026-10-31 re-reading of Open-Meteo's pages
(docs/open-meteo-terms.md, "Read again 2026-10-31"): the pricing FAQ
defines an API call as more than 10 variables or more than 2 weeks, so
the winds-aloft request's 96 hourly variables for two days
(`openMeteoHourlyVariables`, `src/domain/normalize.ts`) are about 9.6
calls, and a browser refreshing every ten minutes makes about 1,400 a day
plus the outlook's 144. **Settled the same day, from the source:** the
free API's server is open source and its limiter charges every free
response the FAQ's weight (same doc, with the files and formula): 9.6 for
the winds request, 1 for the outlook. The limit is per address, each
reader's own, so the exhaustion test the maintainer proposed could never
reach a reader and would have cost the sandbox's shared address its day
and run against a service whose README asks for fair use; no test, no
warning.

The exposure: 10.6 calls a refresh, 144 refreshes a day for a tab left
open and visible (`usePolling` stops the timer while hidden), about 1,500
a day; a phone looked at for ten minutes costs 11 or 21. Seven jumpers on
the DZ's Wi-Fi for an afternoon are nowhere near 10,000; seven displays
showing the site all day behind one address would cross it, and the
winds card would fall back to NOAA's FD winds until midnight UTC. Every
one of the 96 variables is consumed (temperatures in the table, which
`interpolateWindsAloft` interpolates between levels, heights to place the
levels, cloud covers on the Ceiling & sky card), so nothing
drops for free. The levers, each with a cost: the seven extra pressure
levels beyond Schulze's (`OPEN_METEO_EXTRA_PRESSURE_LEVELS`, 28
variables, about 6.8 calls instead of 9.6) at the price of the rows they
decide; or a slower refresh (fifteen minutes about 1,000 calls a reader a
day, thirty about 500) at the price of catching a new HRRR run late. The
second forecast day (`forecast_days=2`) costs nothing (the weight scales
with days only above fourteen). The maintainer's call.

## Listed: this app on Open-Meteo's list of users (open-meteo/open-meteo#2300, merged 2026-11-10)

Open-Meteo's README asks users to add their app to its list, and this
app qualifies (winds aloft, cloud cover, the outlook). Its terms and
licence were read 2026-10-23 (docs/open-meteo-terms.md): the site met
them; the repository's comparison docs, two figures and `data/parity/`
archives lacked credits, and each now has one. The README's list was read
2026-11-04 (one line per entry, Apps alphabetical, a second link in
parentheses; one entry, not a second under Repositories, which holds
things used as code). The entry, in the maintainer's wording:

    - [LSPC Weather](https://amelia-m.github.io/lspc-weather/) Skydiving
      weather dashboard for one drop zone (Lincoln Sport Parachute Club,
      Nebraska): winds aloft by altitude for freefall drift, cloud cover
      and a 10-day outlook from Open-Meteo beside the NWS forecast and
      the nearest METAR. Free, open source, no account.
      ([source](https://github.com/amelia-m/lspc-weather))

Sent by the maintainer on 2026-11-04 as
<https://github.com/open-meteo/open-meteo/pull/2300>, one commit, no
conflicts. Merged on 2026-11-10 by patrick-zippenfenig as 28d8b4c (the
maintainer's screenshot of the pull request, 2026-12-11; the sandbox's
GitHub proxy refuses open-meteo/open-meteo, a repository outside the
session's scope). An entry for the Eloy page waits on its meta
description (another drop zone's text until fixed) and on a licence for
"open source" (asked 2026-12-11).

## Settled: the DZ's coordinates now sit on the landing area

Raised 2026-10-08 by the maintainer, from Mark Schulze's map: the app's
point (40.8675, −96.11) and Schulze's preset for the club were both in the
field south-west of the runway, downhill from it. Jumpers land north or
east of a barbed-wire fence west and north of the runway: on the runway,
the alfalfa field east of it where students are aimed, and the pea gravel
near the north-east corner by the buildings. The same day she gave the
middle of the landing area by the pea gravel, 40°52'13.0"N 96°06'30.5"W,
and `SITE.dz` moved there (40.8703, −96.1085: four decimals, since
api.weather.gov's points endpoint refuses more). It is the same
Open-Meteo cell and the same NWS gridpoint (OAX 77,42), so no forecast
changes; Open-Meteo's ground there is 355 m (1,165 ft) against 349 m at
the old point, so the 10 m wind now stands above the field's published
1,182 ft and the Surface row is that wind itself (`isSurface`); KPMV is
61° from it rather than 60°. The link to Schulze's page carries the new
point; his own list's pin for the club is still in the south-west field
(1,132 ft on Open-Meteo's terrain). Logs before 2026-10-08 are at the old
point.

## Surface rows against the measured wind: scripted, run again

The comparison of both forecast Surface rows against KPMV's measured wind
(first by hand 2026-10-08 over 156 hours: the 10 m row nearer in 104,
Schulze's in 23, tied in 29; docs/markschulze-altitude-reference.md,
"Which Surface row is nearer the measured wind") is
`scripts/surfaceRows.ts` since 2026-10-18 (79 hours at the landing area,
the same result). Run again 2026-10-28 over 306 hours from 2026-09-24:
202, 41 and 63 ("Again, to 2026-10-27"); and 2026-11-05 over 369 hours
when the maintainer asked whether the week's changed weather was worth a
look: 249, 47 and 73, and over the eight new days alone (61 windier
hours, KPMV median 7.7 kt) 47, 6 and 8, both rows further above the
measured wind than before ("Again, to 2026-11-04"). The script takes
`--from` and `--to`; the logs it needs are archived daily as
`data/parity/parity-logs-<day>.jsonl.gz` (pass them to `--logs`), so a
re-run in another season is the KPMV fetch from IEM and the script. Still worth re-running in
other seasons.

## Which forecast run the winds-aloft request is served

**Settled 2026-10-27, as far as a sample can** (docs/run-split.md, "What
the sample found"): it is the clock, not Mark Schulze's next-hour
request. A new HRRR run reaches Open-Meteo's servers one copy at a time,
between about :20 and :59 (140 of 148 arrivals), and for some minutes
after each copy a request gets the new run or the old one, whichever
server answers. The sampler's two app requests a moment apart disagreed
in the same minutes (5.5% from :30, 0.2% to 1.5% before), with his tool
not involved; his hour in progress and his next hour mismatched at the
same rates in both halves of the hour. Counted, not explained: in 50 of
86 mismatched pairings his table differed from both of the app's answers
(his request on the other copy, or his cache), and 16 of 250 mismatched
with the newest run an hour or more old. Neither is worth another
sampler. The Winds aloft card (`WindsAloftPanel`) says why the two can
differ for a while.

How it got there. Seen 2026-09-23: the app and Schulze's tool, both
reading Open-Meteo, on different runs for the same hour. Checked
2026-09-24: his raw 700 hPa level matched `best_match`, `gfs_seamless`
and `ncep_hrrr_conus` exactly and none of `ecmwf_ifs025`, `gfs_global`,
`icon_seamless` or `gem_seamless`, so different models are ruled out; the
app's response carries no caching headers (`Cache-Control`, `Age`, `ETag`,
`Expires`), and no run time, only `generationtime_ms` and the values. The
sampler to 2026-10-05 (docs/source-parity.md) counted different runs in
114 of 1,611 same-hour comparisons, 2.5% on his hour in progress and
11.4% on his next hour (read after half past, since the card snaps to the
nearest hour), but the minute and the next-hour request change together,
so the logs could not tell a run's arrival from his tool's caching; the
"different run" flag is also the script's heuristic (two raw levels
within 150 ft more than 5° or 2 kt apart). A lead from the surface-wind
sample (2026-10-09): Open-Meteo's metadata API (`/data/<model>/static/meta.json`)
gives each model's last run and its availability time, and its
model-updates page says its redundant servers can differ "while the data
is being copied". **Logged since 2026-10-21:** each Schulze comparison
records the `ncep_hrrr_conus` and `ncep_gfs025` metadata, read three times
at once (`omRuns`, `RUN_DOMAINS`, `runsSeen`, scripts/schulzeCompare.live.ts); eight reads a
second apart on 2026-10-21 gave one run with two availability times, so
a run reaches the servers at different moments. `scripts/runAge.ts`
(src/domain/runAge.ts) counts the comparisons by minutes since the newest
run and by whether the reads disagreed:

    npx tsx scripts/runAge.ts --logs data/parity/parity-logs-*.jsonl.gz

The comparisons were too few (9 judged, 2 flagged, to 2026-10-22), so the
run-split sampler ran every four minutes from 2026-10-23 to 10-27, asking
the tool for both hours (`hourOffset=0` and `=1`) and the app twice; its
1,291 records are
`data/parity/runsplit-2026-10-23-to-2026-10-27.jsonl.gz`, the result is
at the top of this section, and the workflow is deleted.

## Surface wind: which forecast source

**The maintainer asked, 2026-11-10:** the Hourly wind card reads the NWS
and "Open-Meteo seems to have less error"; can the card take a toggle, or
was there a reason for keeping the NWS? Read that day from the figures on
file (`public/wind-errors/summary.json` as rebuilt 2026-11-09, and
docs/surface-wind-sources.md), forecast minus KPMV's report, in knots:

| series, against KPMV | hours | speed: median, mean | gust (where reported): mean |
|---|---|---|---|
| NWS from NOAA's archive, latest issuance, 2026-04-01 to 11-09 | 5,189 | 0, +0.1 | +1.7 (1,050 h) |
| Open-Meteo's archive, start of run, the same span | 5,189 | +1, +0.6 | +2.9 (1,051 h) |
| NWS hour, the standing sample, 2026-10-09 to 11-08 | 1,595 | −1, −0.6 | +2.6 (396) |
| Open-Meteo hourly, the same sample | 1,595 | +1.2, +1.2 | +5.2 (396) |

The median miss, sign aside, is about 2 kt for every series. What differs
is the lean: the NWS a little low or centred, Open-Meteo a knot high, and
on gusts Open-Meteo about twice as far above the report; on direction
Open-Meteo leans less (+5° against +9°). So the data do not say
Open-Meteo has less error; neither is clearly nearer, and Open-Meteo's
gust runs higher.

Why the card reads the NWS: the Hourly wind chart and the Forecast flag
read one series (`snapshot.hourly`), so what the flag says is what the
chart draws, the fault the flag was built to close (CLAUDE.md); the
maintainer's call of 2026-10-30 put Open-Meteo's 10 m wind on the Winds
aloft card's Surface row and nowhere else; and the card's standing gust
note (`FORECAST_GUST_NOTE`) is the NWS gust's record. A toggle that
switched the chart alone would split chart and flag; one that switched
both would move when the flag fires (Open-Meteo's gust is about 2.5 kt
higher) on a reader's setting. The app's Open-Meteo request carries two
days of 10 m wind and no gust; the card's horizons run to seven days.

Options, for the maintainer: (a) leave it, with the comparison above as a
standing note beside the NWS series, the gust note's pattern; (b) draw
Open-Meteo's 10 m wind as a second, labelled line on the chart, the flag
staying on the NWS; (c) a toggle switching chart and flag together, the
flag naming its source. Recommended: (a) or (b), since neither changes
when a flag fires on a reader's setting, and the figures do not favour a
switch.

**A first reading, 2026-10-30; the sampler runs on** (docs/surface-wind-sources.md,
"The first three weeks"): over 1,217 reports from 2026-10-09 to 10-30
every source missed by a median 2 kt; the NWS hour ran a little low
(signed mean −0.64 kt) and Open-Meteo's hourly, 15-minute and current
values a knot high (+1.0 to +1.1), being one 15-minute series read three
ways, so `minutely_15` and `current` add nothing over the hourly value
here. On 294 reported gusts the NWS ran +2.3 kt and Open-Meteo +4.3. The
maintainer, 2026-10-30: one season is a brief window; keep logging over
seasons, times of day and kinds of weather. So the sampler runs on
without an end date, every seventeen minutes, archived monthly and the
`#wind-errors` page rebuilt weekly; a reading in another season is
`scripts/surfaceWindSummary.ts` over every `data/parity/surfacewind-*`
archive. The other schedules were checked the same day for the same
minute-of-hour lock: `comparisons.yml` runs on eight fixed minutes, but
the question its minute figures fed is settled and `#parity` counts runs;
`forecast-keep.yml` snapshots at :23 on purpose; the daily runs read one
report a day. Nothing else samples at a cadence.

The question as first put, 2026-10-09: whether Open-Meteo's `minutely_15`
or `current` 10 m wind forecasts KPMV better than the NWS hour or
Open-Meteo's hourly value; a two-hour sample settled how the sources are
built, not accuracy. Also seen: the NWS gridpoint is served from caches
up to an hour old (docs/nws-gridpoint-age.md, 2026-10-23), and
Open-Meteo's hourly gust equals the 15-minute step on the hour (above,
"The outlook's daily gust maximum"). Since 2026-10-23 Open-Meteo's own
archive gives six months beside it ("Open-Meteo's archive"): start of run
a knot high by day and centred at night, its gust high in 64% of KPMV's
gusting hours. Over the sample's own days the archive's start of run was
centred where the sample's hourly read +0.8; worked out 2026-11-12
(`scripts/omArchiveVsSample.ts`; same doc, "Worked out 2026-11-12"): the
value the live API served sat +0.65 kt over what the archive later held
for the same hour (246 hours), +1.15 at night and +0.16 by day; +0.61
over 534 hours to 11-08. **Why, worked out 2026-11-13** (lead time;
`scripts/omArchiveLead.ts`, `src/domain/liveVsArchive.ts`; "Addendum
2026-11-13"): the archive's "start of run" value equals the live API's
value at lead 0, the run's own hour, in 5,451 of 5,554 values, against
256 of 5,570 at lead 1; the hour under way is always at lead 1 or 2 (a
run arrives about ninety minutes after its hour), so the gap is the
forecast's first hours against the run's own hour (+0.50 kt at lead 1,
+0.69 at 2, +0.74 at 3; at night +0.72 to +1.12, by day +0.27 to +0.38).
Asking later in the hour moves the live value only about 0.15 kt nearer.
The archive is at a lead no live forecast has. Open, for the maintainer:
the `#wind-errors` page's archive section is labelled "start of run"
(`omArchiveSection`); "the run's own hour" would say what it is.

## Done: the observation beside the forecast; not the forecast beside the observation

Asked 2026-10-30, after the surface-wind sample's first reading: (1)
KPMV's observed wind under the Winds aloft card's Surface row, so the
comparison happens where the forecast is read, recommended since the
observation is the fact and belongs beside the forecast, labelled; (2)
Open-Meteo's forecast 10 m wind beside the observation on the Surface
wind card, not recommended, since the card's bar, limit lines and flags
are the report's and a forecast figure beside them invites reading the
limits against it. **The maintainer's answers, 2026-10-30:** yes to the
first, no to the second. Since 2026-10-31 the Winds aloft card shows
KPMV's latest report under its table ("Observed at KPMV (11 mi ENE of
the DZ), <time>: S 190° 12 kt, gust 22 kt. A report, not a row of the
forecast above."), with a test; the Surface wind card shows no forecast
figure.

## Done: a note on the card about the forecast gust

The kept forecasts' gust ran above KPMV's reported gust in 45 of 53
gusting hours (docs/kept-forecasts-vs-kpmv.md, "Gust, closer"), so a
forecast flag may name afternoons the station does not report as gusty;
changing the flag would be a threshold of the app's own, so the option
was a standing note. The maintainer, 2026-10-23: "depends how consistent
the difference is"; 53 hours would not settle it. NOAA's NDFD archive
holds the wind grids beside the sky and ceiling (`wmo/wspd/`,
`wmo/wgust/`, `wmo/wdir/`; `wmo/wgust/2026/04/01/` holds hourly files,
`YWAZ88_KWBN_…`, at :47), already matched to the API's `windGust` 42
of 42 hours on 2026-10-13 ("Forecasts kept for later", below), so six
months were read the same day (docs/nws-gust-archive.md): 964 gusting
hours at the latest issuance, above in 605, the same in 93, below in 266,
+1.5 kt on average; of 111 gusty days, 54 within 2 kt, 42 more than 2 kt
high, 15 more than 2 kt low; low (−0.6 kt) on reported gusts of 23 kt or
more; at the Student profile's 12 kt, the forecast at or over it in 2,477
hours and KPMV in 1,055, 41 of those under in the forecast. Run again
2026-10-27 to 10-25 ("Read again 2026-10-27"): 978 hours, 615, 93, 270,
+1.51 kt; the three added days changed nothing. The forecast gust was
never under the forecast wind, so those counts are the flag's own; the
speed was centred over six months (+0.13 kt).

**Built 2026-10-28**, the maintainer's call ("yes, with a note about the
typical range of the magnitude of the difference"): `FORECAST_GUST_NOTE`
(`src/config/forecastGustNote.ts`) on the Surface wind card gives the
side (above in 63% of 978 gusting hours, the same in 10%, below in 28%),
the typical size (half the differences 3 kt or less, nine in ten 8 kt or
less, mean +1.5 kt), that it ran a little low on reported gusts of 23 kt
or more, and the 6 kt it sat over the steady wind when no gust was
reported, dated and linked to docs/nws-gust-archive.md; a test holds the
figures to the doc. No colour, no threshold; the flag reads the forecast
as issued.

## Done: a forecast lowest cloud base from the NBM

Asked 2026-10-24: does the dashboard have both the ceiling and the lowest
cloud base? For the latest report, yes (the Sky line lists every layer);
for the forecast only the ceiling, since the NWS gridpoint has no
lowest-base element. usairnet's "Lowest cloud base" row is the NBM's
`LCB`, readable from NOAA's open data bucket (CORS header sent; 28 MB
files, so the relay cuts out KPMV's block); MDL's key, read 2026-10-26:
hundreds of feet, -88 for unlimited, the base "whether or not a ceiling
is present (could be FEW or SCT layer)" (docs/usairnet-parity.md, "Where
usairnet's rows come from"). **Built 2026-10-27**, the maintainer's call
that morning: a "base" row on the Ceiling & sky card through the relay's
second path (docs/nbm-lowest-cloud-base.md).

## Done: the #wind-errors page refreshes weekly

Since 2026-10-23 the weekly ceiling data refresh
(`.github/workflows/ceiling-data-refresh.yml`) also rebuilds the
`#wind-errors` page's data file from the kept snapshots, the week's KPMV
reports and the surface-wind archives, at the maintainer's request, and
fetches Open-Meteo's archived 10 m wind and NOAA's NDFD wind, gust and
direction each week, so the page's archive sections run from 2026-04-01
and keep growing. A rebuild holding less than the published file is not
copied in; a wind-side failure leaves the wind file as it was, commits
the ceiling data, and fails the run so it is seen. The docs' wind figures
are dated readings the weekly run does not redraw. Its first run on a
runner, 2026-10-26 (run 40340551073, started 14:32Z, nearly seven hours
after its 07:41Z cron, as the week before's was): every step passed, the
four archives committed as "Ceiling and wind data to 2026-10-25"
(2f67fd3), the deploy and live-site check passed, the kept section's
latest-issuance row went from 223 to 296 hours and the archives' from
about 4,790 to 4,862. Nothing to fix.

## Forecasts kept for later

Started 2026-10-13 at the maintainer's request: where no archive holds a
forecast the dashboard shows, keep it now. As read that day: the NWS
gridpoint's sky cover and ceiling are archived in NDFD
(noaa-ndfd-pds.s3.amazonaws.com, `wmo/sky/` and `cig/`; each checked value
for value, docs/cloud-cover-sources.md, docs/ceiling-heights.md), as are
visibility, wind speed, gust and direction, temperature, dew point and
rainfall (`vis`, `wspd`, `wgust`, `wdir`, `temp`, `td`, `qpf`; checked at
the drop zone, below); not archived are the hourly rain
chance (NDFD has only a 12-hour `pop12`, the highest hourly chance in its
12 hours, from which the hours cannot be got back), the thunder chance
(no element) and rainfall past day 3 (the API's `quantitativePrecipitation`
ran to day 8; NDFD's `qpf` has only the three-day headers). Open-Meteo's Historical Forecast
and Previous Runs APIs hold hourly forecasts, the winds aloft among them;
the 10-day outlook's daily figures as the card asks for them
(`precipitation_probability_max` in particular) are not held.

`.github/workflows/forecast-keep.yml` keeps, once an hour, every
gridpoint field the card reads and the outlook as the card asks for it,
on the `forecast-archive` branch (`data/YYYY/MM/DD/HHMMZ.json.gz`, about
4 KB each), which also gives the lead a reader saw. Since 2026-10-15 the
ceiling-error chart reads their `ceilingHeight`; since 10-17 the same
page scores their rain and thunder chances against KPMV
(docs/forecast-chances.md); since 10-22 their wind, gust, direction,
temperature, visibility and rainfall have a first reading
(docs/kept-forecasts-vs-kpmv.md, by hand).

**The keeper does not run hourly on a cron line.** By 2026-10-15 GitHub
had started its `23 * * * *` schedule 10 times in 47 hours, the
throttling the comparison sampler met. The maintainer chose the loop on
2026-10-16: `scripts/forecastKeepLoop.sh` runs up to 340 minutes, keeps a
snapshot at minute 23 of each hour and pushes each as taken, and each run
first queues its successor with a `workflow_dispatch`; a three-hourly
schedule restarts it if a dispatch fails; a run that loses an hour runs
to its end and then fails, so the loss shows. Tried before merging
against a throwaway copy with 30-second spacing (two snapshots pushed
under distinct names, exit 0; with pushes refused, nothing pushed, exit
1). First handoff read 2026-10-17: every hour from 18:23Z on the 16th to
00:23Z on the 17th had its snapshot, against four in the 17 hours before.
A "cancelled" dispatch in the run list is the schedule taking the queued
run's place under `cancel-in-progress: false`, not a lost hour; a gap in
the branch's file names is what would show one.

What the loop involves, read 2026-10-16 and on GitHub's own pages
2026-10-20 ("KOFF's TAF", below): Actions is free for standard hosted
runners in public repositories (a job looping around the clock is about
43,000 minutes a month, many times the Free plan's private-repository
quota); a hosted job stops at 6 hours and a run at 35 days, so a loop is
a chain of starts; scheduled workflows in a public repository are
disabled after a stretch of inactivity; the terms bar "any other activity
unrelated to the production, testing, deployment, or publication of the
software project", and a keeper whose records check this project's own
forecasts is arguably within it, as the surface-wind sampler is. A loop
makes each start count for hours, but not arrive on time: the sampler's
five-hourly starts covered 57% of the time from 2026-10-09 to 10-14 and
96% since; a queue of one waiting start is what closes the gaps. What it
buys: the forecast a reader saw in the hour before a jump, which a
snapshot every 3 to 6 hours misses and cannot be fetched later.

### NDFD against the API, element by element (2026-10-13)

`scripts/ndfdApiCheck.py` read api.weather.gov's gridpoint for the drop
zone (OAX/77,42, `updateTime` 17:31:36Z) and, around 18:00Z, the CONUS
NDFD files for each element issued either side of that update, decoded
at the nearest grid point (0.87 km away); its output is
`data/parity/ndfd-api-check-2026-10-13T1800Z.jsonl.gz` (`--from` prints
the comparison again). Compared in the office's unit (whole knots, whole
°F, visibility to 0.05 mile, rainfall per 6-hour period in mm). The
issuance at 17:46Z, the first after the API's update, matched the API at
every hour: visibility 30 of 30, wind speed, gust and direction and
temperature and dew point 42 of 42 each, rainfall 11 of 11 periods; the
day 4 to 7 files (the 97 and 87 headers, which carry wind, temperature,
dew point, gust on 97 only, and `pop12`, no visibility or rainfall) 16 of
16 hours each. The issuance at 17:16Z, before the update, differed by 1
°F at 16 hours and by up to half a mile at 9 hours of visibility: what
the API served from 17:31Z was in the next issuance, 15 minutes after
the update. One pair shows that much, not how long an edit can take.

The 17:16Z visibility file's last two hours decoded as −16,091,830 m,
−9999 miles to the metre: a no-data fill. Every message in both files
holds that one negative value and no other, at about 1.5 million of the
grid's 2.95 million points in the first hours (the Pacific off
California among them) rising toward the end of the 30-hour span, the
drop zone among them at 22Z and 23Z in the 17:16Z file; the files declare
no bitmap and no missing-value management (`bitmapPresent` and
`missingValueManagementUsed` both 0, `grid_complex` packing), so a decoder
hands the fill back as a number. Every element is non-negative, so the script counts a
negative value as missing; a reader of the archive has to do the same.
NDFD packs m/s, K and m to about a tenth (5 kt comes back 5.05); in the
office's units the figures are the same. `pop12` equalled the highest of
the API's hourly chances in all 12 standard periods from day 1 to 7; a
file's first `pop12`, from its own reference time, is not a standard
period. The 88 and 87 headers are the same grids on a 5 km mesh and held
the same figures here. One moment at one point says the archive and the
API were the same forecast that hour, not whether a past day's archive
was ever edited after the fact.

## The ceiling chart's old artifact

The ceiling-error chart moved on 2026-10-16 from a private claude.ai
artifact to the site (`public/ceiling-errors/`, docs/ceiling-heights.md,
"The chart"). Compared the same day: the artifact's data file was the
site's byte for byte, its page older, and every published version was a
commit first (`git log --follow public/ceiling-errors/index.html`), so
nothing would be lost. Deleted 2026-10-17 at the
maintainer's word; its link no longer opens.

## Settled: the ceiling data refresh's first runs on GitHub

`.github/workflows/ceiling-data-refresh.yml` (added 2026-10-17) had been
run step by step in a scratch copy but never on GitHub. On 2026-10-19 no
run had appeared by 14:01Z, 6 h 20 min after its 07:41Z slot, as this
repository's other scheduled jobs started late the same days (the 13:00Z
sky-parity run at 16:10Z on 10-18, the live-site check three hours
late); it was not dispatched by hand (`gh workflow run ceiling-data-refresh.yml
--ref main` would cover the same days), since a run commits to `main`. It
ran at 14:57Z (run 39273713027, every step green, a minute long): one
commit, "Ceiling data to 2026-10-18" (`b46f05d`), a `ceiling-` and a
`metar-` file and the data file (KPMV's reports to 10-18 23:55Z, the
drop-zone rows from 4,643 to 4,691 hours, 86 kept snapshots from 25); the
deploy it dispatched succeeded. The live-site check did not follow that
deploy, since deploys dispatched by a workflow's token raise no
`workflow_run` event; the check now starts from `deploy.yml`. Ran again
2026-10-26 (2f67fd3). Settled by the maintainer on 2026-10-20: a ceiling
and a METAR file every week (about 15 KB) rather than merged archives,
since the repository's growth (docs/ceiling-heights.md, "Repository
growth") is nowhere near a risk; the schedule stays unless they change
it.

## Viewing the deployed site from the sandbox

Settled 2026-10-17, nothing for the maintainer to do. Chromium here
rejects the egress proxy's certificate because its trust store
(`~/.pki/nssdb`) is empty and filling it needs NSS's `certutil`, not
installed. Not needed: `--ignore-certificate-errors-spki-list` takes the
SHA-256 hashes of public keys to trust; given those of the bundle's
proxy CA certificates (`/root/.ccr/ca-bundle.crt`, subjects with
`O = Anthropic`) and the session proxy as its proxy, it loaded the live site,
and without the flag failed with ERR_CERT_AUTHORITY_INVALID. The recipe
is in CLAUDE.md, "The deployed site in a browser"; the hashes are taken
from the bundle each time, so a rotated CA needs nothing changed. What
the first load found is under "Live-site smoke test" below.

## Issue #208: a 3 px sideways scroll at 320 px, seen once

The live-site check of 2026-10-24 at 04:43Z (run 40063461188, head
632789c) found Jumpers and Pilots 323 px wide at 320 px on both loads.
The run 19 minutes before, on the same app code (632789c was docs only),
passed, and so did every run since, so it was the data of that quarter
hour, and which element was past the edge is not known, because the
check recorded only the width. PR #210 (2026-10-25) positioned the 10-day
and TAF scrollers so their screen-reader labels cannot widen the page, a
candidate, not a finding. Since 2026-10-26 the check names the innermost
elements past the edge (`overflowReport`, `scripts/liveSiteDom.ts`). The
issue is the maintainer's to close.

## Issue #209: aviationweather.gov dated a TN a day early; and a timeout

The sky-parity run of 2026-10-24 (run 40110944332) failed one test on
Offutt's temperatures alone: `TX26/2420Z TN12/2510Z` in a TAF issued
241000Z, which the app put on the 25th at 10Z as written and
aviationweather.gov's decode put on the 24th, a day early. Read again
2026-10-26, their decoder dated 12 of 12 TX/TN groups across 374 CONUS
TAFs as written, so the fault is not constant or reproducible. The check
now asks whether each of the app's groups sits on the day and hour its
own text gives (`temperatureAsWritten`, `src/domain/taf.ts`) and, when
every one does and the sides differ only in time, prints a note instead
of failing. The run of 2026-10-25 failed the same test on a 20-second
timeout fetching the TAFs, as #147 did on the METAR; it opened no second
issue. Nothing for the code to fix; #209 is the maintainer's to close.

## Done: the NBM bulletin's header lost its version token (2026-11-03 12Z)

Found 2026-11-04 about 00:30Z: the relay answered `/nbm/KPMV` 502, "no
KPMV block in blend.20261103/23/text/blend_nbhtx.t23z", and the file had
the block; its header read " KPMV   NBM  NBH GUIDANCE" where every file
through the 11Z cycle read " KPMV   NBM V5.0 NBH GUIDANCE", and both
patterns required the token. Both take it as optional now, the relay
answers a block it cannot find in a file it read with 500 rather than the
bucket's 502, and the live-site check counts that.
docs/nbm-lowest-cloud-base.md, "The header lost its version", has the
files read. Deployed by Workers Builds on merge.

## Done: the sky-parity run of 2026-11-03, a 1 hPa QNH and a label too long

The daily run of 2026-11-03 (19:52Z) failed twice over and opened no
issue; found by reading the run list.

**The failure:** KOFF period 4's `QNH2972INS`, the app's 29.72 inHg
against aviationweather's `altim` 1007 hPa, where 29.72 × 33.8639 is
1006.43 and the check required the rounded figures to agree. Read the
same day through aviationweather.gov's TAF API for twenty USAF stations
(`https://aviationweather.gov/api/data/taf?ids=KOFF,KTIK,KBLV,KWRI,KDOV,KLSV,KSUU,KSKA,KRND,KFFO,KGUS,KMUO,KEDW,KBAB,KMCF,KCHS,KLFI,KSSC,KPOB,KDYS&format=json`):
70 pairs, 68 the rounded
33.8639 conversion; the two that were not were both 29.72 inHg (KOFF,
KBLV), both 1007, and no single factor fits all 70. The check now takes
the app's figure within 1 hPa of theirs (`scripts/skyParity.live.ts`),
which loses nothing: a misread is tens of hectopascals off.

**The missing issue:** the step that opens one issue per failed check
first creates the label with `gh label create --force`, and GitHub
answered 422: the sky-parity label's description was 113 characters
against a limit of 100, so the step died before the issue. The
descriptions are now under 100 (`LABEL_DESCRIPTION_MAX`, `CHECK_LABELS`,
tested), and the workflow goes on to the issue when the label command
fails, with a warning. The keeper's "cancelled" runs in the same list are
the known pattern ("Forecasts kept for later").

## Issue #256: aviationweather.gov answered the GFA link 502, once

The daily check of 2026-11-01 (18:09Z) failed "opens the GFA and the
SIGMET map" on a 502; the next run passed, and nothing in
`src/config/sources.ts` changed. The third one-off in this check (#147
and #238 were one timeout each). Done the same day at the maintainer's
word: `fetchWithRetry` tries once more on a 502, 503 or 504 as on a
timeout; a second in a row still fails, and any other status is the
finding (`RETRIED_STATUSES`, `tests/liveFetch.test.ts`). The issue is the
maintainer's to close.

## Issue #238: a timeout again, on the day the Chart Supplement edition changed

The sky-parity run of 2026-10-29 (run 40933195884) failed "parses the
METAR text the way aviationweather.gov decodes it" on a 20-second
timeout, as #147 did with a connect timeout; every other check passed,
among them the one that mattered that day: 2026-10-29 was the first Chart
Supplement edition on which the inferred AIRAC numbering and the
year-month form differed, and the link opened cycle 2611 with FAA's
search answering 200 (src/domain/chartSupplement.ts). The next day's run
passed. The maintainer closed #238 on 2026-10-31 (with PR #244 linked),
and #237 the same day. Nothing waits here.

## Done: the sky-parity issue's body, narrower, from the failed test names

Asked by the maintainer, 2026-10-31, reading #238's body: is it too
broad, and would more but narrower checks burn workflow runs? Proposed
and agreed: narrower issues, not more workflows, since Vitest already
knows which test failed. Done 2026-10-31: the workflow runs Vitest with
the JSON reporter beside the console one, and `scripts/liveIssue.ts`
(`src/domain/liveIssue.ts`, pure and tested) turns the report into one
issue per failed check, labelled `sky-parity`, `pilot-links` or
`sim-text` (`live-checks` when the run failed before the checks started),
titled by the failed test, with the failure's own message in the body and
a note when it was a timeout; the three checks' fetches go through
`scripts/liveFetch.ts`, which tries once more on a timeout (both issues
so far were a single 20-second timeout). Checked on a sample report, by
running the script on one, and by running the checks from here with the
JSON reporter; the checks' test timeout went from 60 to 180 s so a
second attempt is never cut off by Vitest.

## Issue #249: the hour stepper past the edge at 320 px, after 11:30 PM

The live-site check failed on the docs-only deploy of 2026-10-31 at
04:44Z: Jumpers and Pilots were 323 px wide at 320 px, the elements past
the edge the forecast hour stepper's `+1 h` buttons (`ForecastHourNav`).
The same build had passed at 04:19Z; what changed was the clock. The
readout prints the weekday only when the valid hour is on another local
day ("Sat 12:00 AM local"; `validWeekday`), and at 11:44 PM Central the nearest forecast
hour was Saturday's midnight; the whole readout sat in one nowrap span,
so the row overflowed its box, by 11 px in the sandbox's font and more in
the runner's. The daily run, in the morning, never met it. Fixed the
same night: the weekday is a word of its own before the span
(`tests/windsHour.test.ts` pins the markup). Measured 2026-10-31 05:20Z
in the runner's font (DejaVu Sans, wider than the sandbox's Inter): the
old markup ran to 298 px in Inter and 339 in DejaVu in a box ending at
289; with the weekday freed, 280 and 303, the page at 320 in both; with
"local" freed as well, 280 in both fonts. The maintainer closed #249 on
2026-10-31.

**Built 2026-11-05:** the live-site workflow's second leg (`late-evening`)
builds the fixture site, serves it on the runner and runs the same script
with the browser's clock at 2026-10-31T04:45Z in the DZ's zone
(`LIVE_CLOCK`), and the script measures each stepper row against its box
(`hourNavs`, `measureHourNavs`), a fault before the page widens. Run from
here: the fixed site passed every page; with the weekday put back inside
the span, Jumpers and Pilots failed at 320 px on the stepper rule alone.
Dispatched on the branch (run 42112228274) and on `main` after the merge:
both legs passed. Against live data a pinned clock would pick a forecast
hour the data does not hold, so the live leg never sets one.

## Issue #147: a timeout, not a disagreement

The sky-parity run of 2026-10-11 (run 38161231894) failed "parses the
METAR text the way aviationweather.gov decodes it" on its first request
(connect ETIMEDOUT to an aviationweather.gov address), so it compared
nothing; the same run's other requests and every daily run since passed.
Closed as not planned on 2026-10-17 at the maintainer's word.

## KOFF's TAF: no feed a browser can read carries it

**Done, 2026-10-27:** the relay is deployed at
`lspc-taf-relay.amelia-m.workers.dev` and the card reads Offutt's TAF
through it (docs/taf-relay.md, "Checked after deploying").

Why it was needed, read 2026-10-13: Offutt's TAF is issued by the USAF,
not the NWS. api.weather.gov has no product under any lookup; IEM has no
KOFF TAF since 2020 (nor KFFO, KBAD or KDOV), since its archive is built
from NWS text products; aviationweather.gov's API and NOAA's raw file
(tgftp.nws.noaa.gov/data/forecasts/taf/stations/KOFF.TXT) carry it but
send no CORS header. Offutt does not issue around the clock: the TAF of
Saturday 10 October 10Z ended "LAST NO AMDS AFT 1013 NEXT 1310", a gap
over the weekend and the Columbus Day holiday (Monday 12 October); read again 2026-10-20, a
weekday issue as expected. Offutt is about 20 mi from the DZ, KOMA 32,
KLNK 34. Until the relay, the card showed KOMA and linked Offutt's TAF.
Options put to the maintainer: a free Cloudflare Worker in their name
adding a CORS header; a workflow copying the TAF to the site or, via
`raw.githubusercontent.com` (which sends `access-control-allow-origin: *`
with `max-age=300`), to a data branch, 5 to 15 minutes behind; keyed services would put the key in the public
page.

On 2026-10-20 the maintainer judged the relay a small cost and
allowlisted `docs.github.com` and `developers.cloudflare.com`. Read that
day: GitHub's Actions limits (a hosted job stops at 6 hours, a run at 35
days, 20 concurrent jobs on Free, GITHUB_TOKEN 1,000 API requests an hour
per repository; Actions free for standard hosted runners in public
repositories) and its terms, which bar using Actions "as a content
delivery network or as part of a serverless application" and "any other
activity unrelated to the production, testing, deployment, or publication
of the software project": a workflow polling for a TAF to serve a page is
the serverless case, so that route is out on the terms, not the limits
(the keeper and the samplers gather data the pages are built from, which
reads as publication; not settled here). Cloudflare's Workers Free plan
allows 100,000 requests a day, resetting at midnight UTC, and 10 ms of
CPU per request, network waits not counted; the card's two relay requests
every 10 minutes per open page (288 a day) let the free plan cover about
347 pages open all day; the paid plan is $5 a month.

The relay was written 2026-10-20 (`relay/`, checked in Cloudflare's
runtime locally and end to end in a browser; docs/taf-relay.md) and
deployed 2026-10-27 once the maintainer created the account and connected
the repository (`TAF_RELAY_URL`, src/config/tafRelay.ts). Since
2026-10-20 the chain passes over a TAF past its valid time:
`fetchTafChain` (src/api/tafChain.ts) moves to the next station when the
latest TAF has ended or carries no forecast (`tafStanding`,
src/domain/taf.ts: `CNL` or `NIL`), the card names each station passed
over and why, a TAF whose end cannot be read is kept, and a TAF that ends
on screen says so until a newer one is fetched.

## Live-site smoke test

**Broken by the runner image, 2026-10-28 to 10-30.** Every run from
2026-10-28 16:52Z (the deploy of PR #236) to 2026-10-30 03:32Z (PR #239)
failed before the check started:
`ubuntu-latest` had become `ubuntu-26.04`, on which Playwright 1.56.1
would not install Chromium. The workflow opened #237 and commented at
each failure, which nobody read for two days (one deploy was docs only
and not waited for; two PRs waited but their summaries were written
before reading why). Fixed 2026-10-30 by pinning the job to
`ubuntu-24.04`, with a comment saying when to unpin. A failed live-site
run is not always a site fault; the issue body says so when `live.log` is
missing.

Run against live data on 2026-09-22, the first time the app had been
exercised against anything but the fixtures. Every source answered.
Settled: the winds-aloft valid time is right (0400Z shown at 04:01Z,
identical to Mark Schulze's tool at 13,000 ft); the TAF falls back as
designed (KOFF no product, KOMA yes, as `SITE.tafStations` predicts); the FD fallback was wrong and is
fixed (it printed the bulletin's 3,000 ft MSL wind as the Surface row);
the sky decode was wrong on live data and is fixed (a 2026-09-23
screenshot showed "Clear", "No ceiling", VFR and no flag under `OVC027`,
since api.weather.gov's `cloudLayers` was `[]` for seven reports; usairnet
decoded the same METAR as overcast at 2,700 ft; the normaliser now reads
the sky from the METAR text, CLAUDE.md); the Licensed profile reads
correctly with no flag and the gap named.

Exercised since: the deployed site in a browser on 2026-10-17 (how, in
"Viewing the deployed site from the sandbox"), at 1280, 390 and 320 px
with no sideways scroll and every source answering; Open-Meteo's two
requests failed on the first try as "blocked by CORS policy" and
succeeded on the retry, most likely the sandbox proxy's own failure on a
slow request, since Open-Meteo sends the header; the one 404 was
`/favicon.ico`, and since 2026-10-17 both pages name `public/favicon.svg`
(checked in a base-path build served locally: a 200 from both, no 404).
Then every page at every width on live data the same day, a Saturday
with KPMV gusting 18 kt: `#citations` at 320 px was 348 px wide on
unbroken URL-like words in a "read" line
(`weather.gov/epz/wxcalc_densityaltitude,`), fixed with `overflow-wrap:
break-word` on `.panel-body`; the radar card before its lazily loaded image sat at its
60 px minimum with the drop-zone ring floating, fixed by giving the
image its size (`RADAR_IMAGE_PX`, 600 by 550); the wide tables run past a
phone's edge inside their own scroll boxes by design. The live-site
workflow's first run on a GitHub runner (39057948085, after the
2026-10-17 deploy) passed every page with no note at all, so the
first-request failures are the proxy's, not something a reader meets.

## Settled: the Student profile models no canopy type, and needs none

BSR 2-1 H states two maximum ground winds for solo students: 14 mph on
ram-air canopies, 10 mph on round reserves. The app has one Student
profile with one band at the 14 mph figure, and the Surface wind card
says so. Two ways to close it, both needing a decision the code cannot
make: model canopy type (a second profile or a toggle, at the cost of a
control on the most-read card), or drop the round-reserve figure and
scope the profile to ram-air (cheaper, but it hides a published limit).
The maintainer's call, 2026-10-10: leave both until it is known whether
any student rig has a round reserve. A lead: most of the club's student
rigs carry an Aerodyne Smart reserve, whose maker's page (read
2026-10-26) describes a 7-cell canopy with glide and flare, a ram-air
reserve though the words are not used.

**Known, 2026-10-26, the maintainer's word: no student canopy at LSPC has
a round reserve.** So neither option is taken as written: no canopy model
is built (dead weight here), and the published figure is not dropped
(BSR 2-1 H still states it). The Surface wind card, the hourly chart's
legend and the Student flag name the 10 mph figure as before and, where
each says what it leaves unchecked, add that no student rig at LSPC
carries a round reserve, with the source and date
(`STUDENT_ROUND_RESERVE_FACT`, `windBandCaveat.notHere`,
`src/config/thresholds.ts`). A fact about the DZ from its maintainer, not
an instructor's sign-off, so A1 on `#citations` still asks an instructor
to confirm it for every student rig, and A5's question about the waiver
reaching the figure is marked moot while it holds.

## Winds aloft

The sub-surface question that sat here is settled and fixed: pressure
levels below the model's terrain are dropped in `normalizeOpenMeteo`.
Evidence, the measurements and the sources that could *not* be read are
in [`subsurface-pressure-levels.md`](subsurface-pressure-levels.md). The
share this entry used to quote (~4%, rising to ~15%) was a property of
the **fixture**, which sets `elevation: 360`; live Open-Meteo returned
349 at the point used until 2026-10-08 (355 at the landing area since),
which put the sub-surface share at 0% in all 384 hours. The fix is worth
having anyway: which side of that 10-metre line the DEM lands on is not
something this app controls, and an hour missing `wind_speed_10m` would
have built the Surface row 70% out of a wind stamped below ground.

## Radar card: a pin at the drop zone

**Done**, approach 2, on measured georeferencing: `RADAR_IMAGE_GEOREF` in
`src/config/site.ts` carries the constants and the method, and
`radarImageFraction` in `src/domain/radarGeo.ts` derives the position.
Measured 2026-09-22: the RIDGE "standard" image is equirectangular over a
bbox square in degrees (4.287° a side), centred on the radar in longitude
and 0.060° north of it in latitude, rendered into 600×550 px; fitted by
projecting ~11,000 county-boundary vertices into the image, median
residual 0 px, 90th percentile 1 px, and repeated on KUEX and KDMX to
±0.002°. NWS publishes **no** georeferencing for these files (`/ridge/standard/`
holds GIFs and nothing else, no world file, no `.aux.xml`), so if NWS
changes the product the marker moves silently: re-measure with the same
method. The obvious assumption that the image is centred on its radar is
wrong in latitude by 8 px (~7 km); `tests/radarGeo.test.ts` fails if the
offset is simplified away. The header and footer bars are drawn over the
map, so `radarImageFraction` returns null under them.

Approach 3 (centring the interactive-radar link on the DZ): the
`?settings=v1_<base64>` parameter is base64 JSON, read from the site's
bundles on 2026-09-23 ([`radar-interactive-link.md`](radar-interactive-link.md)),
and the reading said a single-station view is re-centred on the radar
once the station list loads. **Settled 2026-10-28 in a browser** (same
doc, "Settled in a browser"), once the maintainer allowlisted the
viewer's basemap, tile and geocoder hosts: a KOAX station link with its
centre on the DZ (B) settles centred on KOAX; the mosaic (C), the
"weather for a location" view (D) and the `/location` quickset (E) settle
centred on the DZ. So approach 3 as asked is not possible. **The
maintainer's call:** keep the plain station link (KOAX's own product,
the DZ off screen until zoomed out), or link the DZ-centred mosaic (C) or
the location view with a marker (D), which show the national composite.
`scripts/radarLinks.mjs` opens any of them again.

## Mark Schulze's Winds Aloft: AGL or MSL?

**Settled: AGL.** Evidence and a re-check recipe in
[`markschulze-altitude-reference.md`](markschulze-altitude-reference.md).
The winds-aloft card says so, since it is the cross-check it sends
jumpers to.

## More sources to compare against

Amelia flagged these on 2026-09-30 as possible comparison sources, alongside usairnet and Mark Schulze's tool:

- <https://jumpslut.com/directory/ne/lincoln-sport-parachute-club/>, the club's own entry on jumpslut.com
- <https://jumpslut.com/directory/weather/>, that site's weather directory
- <https://www.windy.com/?40.868,-96.078,13>, Windy, centred near the drop zone at zoom 13.
  That point is about 1.6 mi east of the DZ point in `src/config/site.ts` (40.8703, -96.1085, the landing area since 2026-10-08); whether the difference matters depends on the model's grid spacing.
  (An earlier link, <https://www.windy.com/?39.500,-98.350,4,p:favs>, was centred on the middle of the US with the favourites panel open.)

Nobody has opened any of them yet, so it is not known what each shows (observation, forecast, winds aloft), which feed or model it reads, or whether it can be fetched from a script.
Neither `jumpslut.com` nor `windy.com` is on the sandbox allowlist, and Windy renders in the browser, so a page scrape may not work there.
First step: open each, note what it displays and its source, then decide whether it earns a `scripts/*.live.ts` comparison and a row on `#parity`.

## Club background: USPA article on the club's 60th year

<https://www.uspa.org/uspa-news/making-a-sport-of-itlincoln-sport-parachute-club-celebrates-60-years>, flagged by Amelia on 2026-09-30.
Not a weather source.
It is a USPA news piece about the club, kept here as possible background for the README or the drop-zone details the app states.
Not yet read, so nothing in it has been checked against `src/config/site.ts` or anything else in the repo.
