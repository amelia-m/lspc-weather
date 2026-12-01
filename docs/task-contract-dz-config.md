# Task contract: the drop zone's values behind a config

**Asked for by the maintainer on 2026-11-30 ("draft the task contract for the config work"); each open question at its foot was answered by her that day. Nothing in it has started: phase 1 begins when she starts a fresh session on it, which is her go.** Written to her global rules' list for a contract: intent and scope, non-goals, context, constraints, edge cases, output, acceptance and evidence. The `task-contract` skill those rules name was not on this machine, so its wording was not followed.

## Intent

Make everything this app says about one drop zone come from a config, so that a second drop zone can be built from the same code. The first second drop zone is Skydive Arizona (SDAZ), her own unofficial page. LSPC's page must come out the same as it is today.

This is the route she chose on 2026-11-30: the template first, cut down to what SDAZ needs to differ, with SDAZ's config written first so it drives the list (docs/open-questions.md; docs/dz-template-plan.md has the full plan this is cut from).

## Scope

What moves behind the config, and nothing else:

1. **The place.** Name, short name, town, field identifier, time zone; the reference point and its elevation; the landing areas as named pins; the GPS point a jump run is flown on, where a DZ has one.
2. **The stations.** The reporting station (ids on both feeds, position, elevation, usual interval), the nearby ones, the TAF chain, the radar site.
3. **How it jumps.** Exit altitudes (highest, usual, where the winds table folds); its aircraft as a list, each with a jump-run airspeed only where the DZ has given one, dated and attributed.
4. **Its own limits and facts.** Posted wind-limit tiers with their citation; the dated DZ facts the cards print (round reserves, hop-and-pops, jump-run airspeed).
5. **Its links.** The "At the DZ" list (already a config list since 2026-11-30).
6. **Its words.** The page title and header, "LSPC" where an advisory or a note says it, who the disclaimer names, the page's address.
7. **What only LSPC has.** The student canopy list behind the Wing loading card; the six-month gust and cloud comparisons against KPMV; the relay; the page counter; the research pages (parity, wind errors, ceiling errors, the talk). Each becomes something a config can leave out, and LSPC's config keeps.

## Non-goals

- No setup command, no template repository, no `sdaz-weather` repository, no deploy of an SDAZ page. Those follow once SDAZ's config renders here.
- No change to what LSPC's page shows, and no new card or layout.
- No figure invented to fill a gap in SDAZ's config: a value nobody has given prints as not set.
- Nothing of SDAZ's own pages copied; links only (settled 2026-11-30).

## Context

- docs/dz-template-plan.md: the table "What is generic and what is LSPC's" (423 site-specific lines in 114 files, counted 2026-11-30) and "What a blank config shows".
- docs/sdaz-source-survey-2026-11-30.md: SDAZ's reference point (32.80482, -111.57939, 1,508 ft), its three landing areas, nearest stations, aircraft, links and the rental note.
- docs/skydiving-aircraft-research-2026-11-30.md: no published jump-run airspeed exists for the Twin Otter or the Skyvan, so SDAZ's are blank until its pilots give them.
- CLAUDE.md: the governing rule and the consequences list. Every one of them holds for a configured DZ too.

## How it runs

Phases, each its own pull request, gated as this repository's work always is (four gates, a local review, CI, then merge under the 2026-11-25 delegation):

1. **The two configs and the walk.** Write LSPC's config and SDAZ's as data, with the types they must satisfy. Walk every card and page on paper against SDAZ's config and against a blank one, and write down what each prints. No behaviour changes in this phase.
2. **One row of the scope at a time**, in the order above. Each move is proven twice: LSPC's pages unchanged, and SDAZ's config rendering without an LSPC word.
3. **A last pass** for strings and comments the earlier phases missed, and the count of site-specific lines taken again.

## Constraints

- This repository's rules: no verdicts, no thresholds of the app's own, warnings never in a fold, DZ facts dated and attributed, `src/domain/` pure, each new test proven by breaking its code, records kept briefly in `docs/`.
- No spending of the sandbox's Open-Meteo quota: SDAZ renders on fixtures.
- Still hers each time: force-pushes, pushes to `main`, deleting branches or tags.

## Edge cases the config must carry

- No posted wind tiers: only the USPA profiles show, and no card names a waiver.
- No GPS point: the jump-run image centres on the reference point and says so.
- Several landing areas (SDAZ has three), or one.
- Several aircraft or none; an aircraft with no airspeed given, where the airspeed box opens empty and says why.
- Exit altitudes above the 13,000 ft the Drift card stops at today.
- A time zone with no daylight saving (America/Phoenix).
- A public airport with its own identifier, where LSPC's field is private.
- A station only one feed serves, and a DZ with no TAF in reach.
- No relay, no page counter, no research pages.

## Acceptance and evidence

1. **LSPC unchanged:** the rendered pages on the fixture build are the same before and after each phase, shown by a saved before-and-after comparison, not by eye.
2. **SDAZ clean:** with SDAZ's config, no page contains any of a written list of LSPC's words (KPMV, LSPC, Lincoln, Weeping Water, NE69, Offutt, Plattsmouth, Brown's, 1,182, OAX), held by a test.
3. **A blank config is honest:** it prints "not set" where the plan's table says, and raises no flag from a missing limit, held by tests.
4. The four gates on each phase, and `scripts/liveSite.ts` passing on the fixture build with each config at 1,280, 390 and 320 px.
5. The count of site-specific lines outside the config, before and after.
6. A list of what was deferred and what was assumed, carried into docs/open-questions.md.

## The questions put to her, and her answers (2026-11-30)

1. **Form of the config:** a JSON file per drop zone with a typed loader (my pick, since the later setup command writes JSON), or a TypeScript module. She asked for the arguments (given in chat): JSON can be read and written by the setup command, the Python scripts and the relay, edited by someone who is not a programmer, and holds no logic, but takes no comments, so every "who said so, and when" becomes a field of its own, which is the shape a dated DZ fact already has; a TypeScript module is checked as it is typed, keeps comments and is the smallest change from today's `site.ts`, but only TypeScript can read it and a setup command would have to write code. Her follow-up the same day: "build the comments in as a field in the json?" Yes, in two kinds: a value that came from someone carries its own `source` and `date` (and the page can print them, as it does for a dated DZ fact today), and any entry may carry a `note` the app never shows, for the reader of the file. Long reasoning stays in `docs/`, with the note pointing to it. She said "fine" to those two rules for `note`, so the config is JSON: taken from that and from her follow-up, not from a yes to the question itself, and the first thing phase 1's session says back to her before it writes a file.
2. **Where SDAZ's config lives for now:** settled, "y": in this repository beside LSPC's, picked at build time, until `sdaz-weather` exists.
3. **LSPC's research pages and comparisons:** kept as things LSPC's config turns on (my pick), not removed. Her thought: "might be useful to have a toolbox of comparisons for other DZs to compare data sources?" My answer, which she took ("fine", 2026-11-30): yes, as a later phase of its own and not part of this cut-down work. The comparisons that need only public archives and one run (NDFD's forecast wind and gust against the DZ's station, Open-Meteo's archived wind against it) would give any DZ its own figures in an afternoon and are the ones to make portable first; the samplers that loop for weeks, and the comparisons against Mark Schulze's tool and usairnet, stay LSPC's. In this work the scripts only stop hard-coding the station where a phase already touches them. One rule either way: a page prints a comparison only from that DZ's own run, never LSPC's figures borrowed.
4. **SDAZ's exit altitudes:** hers to give; blank until then.
5. **Who does the work:** settled 2026-11-30 ("y" to each): the moves themselves by one session at a time, each phase started fresh from this contract and the docs and not carried on in the conversation that drafted it; agents for the read-only walk of phase 1, an independent review of each phase's diff, and self-contained pieces (the before-and-after page comparison, the test that no LSPC word is left). Lanes in worktrees, raised after, are an option she has not taken up. How it was reached: this session phase by phase, or an agent per phase under this contract. She asked for the arguments against subagents (given in chat, 2026-11-30): the phases all change the same few files, so agents cannot run side by side; a fresh agent knows only its brief, and this work turns on rules and on wording whose reasons are in CLAUDE.md, where a well-meant rewording is the failure; and its diff has to be read and re-run before it is believed, so a mechanical move saves little. For them: a long session loses detail too, and this one has been summarised several times, so a bounded phase from a written contract may be done more reliably by a fresh start than by carrying on here. My pick, changed: the moves themselves by one session at a time, each phase begun fresh from this contract and the docs; agents for the read-only walk of phase 1, for an independent review of each phase's diff, and for self-contained pieces (the before-and-after page comparison, the test that no LSPC word is left). She then asked whether worktrees are not an option (2026-11-30). They are, and "cannot run side by side" overstated it: a worktree keeps agents out of each other's files while they work, and what remains is the merge. The Share page was built that way on 2026-11-30 and its merge had three overlaps. So: phase 1 lands first and alone, since every later phase builds on its config types; its walk records which files each row of the scope touches; rows that share no file then run as two or three lanes in worktrees (likely the place and stations in `site.ts`; limits, facts, aircraft and exit altitudes in `thresholds.ts` and the Drift card; and what only LSPC has), each merged in turn with the unchanged-pages comparison run again on the merged tree, not only in the lane. The strings pass stays last and single. Not yet chosen.

## Starting phase 1

A fresh session on this repository, told: "Do phase 1 of docs/task-contract-dz-config.md." It reads this file, CLAUDE.md, docs/dz-template-plan.md ("What is generic and what is LSPC's", "What a blank config shows") and docs/sdaz-source-survey-2026-11-30.md, then:

1. says back in a few lines what it will write (the JSON's shape with `source`, `date` and `note` fields, LSPC's config, SDAZ's config, a blank one) and waits for her yes;
2. dispatches one read-only agent for the walk of every card and page against the three configs, with this contract pasted in;
3. writes the configs and their types, changes no behaviour, runs the four gates, has an agent review the diff, and opens the pull request;
4. records which files each row of the scope touches, so the later phases are ordered from that list.
