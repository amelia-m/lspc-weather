# Page counts

Since 2026-10-31 the dashboard counts page views with GoatCounter, on the
maintainer's `amelia-m` site, the same one her personal site at
amelia-m.github.io counts to. Its dashboard is
<https://amelia-m.goatcounter.com> (her login). The app sends paths
starting `/lspc-weather/`, and the dashboard lists them with the trailing
slash dropped: the Jumpers tab as `/lspc-weather`, the other pages as
`/lspc-weather/#pilots`, `/lspc-weather/#citations`,
`/lspc-weather/#parity` and `/lspc-weather/#wind-errors` (seen in the
maintainer's dashboard, 2026-11-03); the personal site's start `/`. To
see one site alone, put `/lspc-weather` (no trailing slash, or the
Jumpers tab drops out) in the dashboard's "Filter paths" box; the Pages
list already tells them apart by path, and the Totals line adds both.
GoatCounter sets no cookies and keeps no personal data.

**A day counted nowhere.** On 2026-11-02 the endpoint was moved to a
site of its own, `lspc-weather.goatcounter.com`, so the two sites would
have dashboards of their own; the site had not been made on the account,
and GoatCounter answers a code it does not have with "error 400: no site
at this domain" (read in the maintainer's browser on the site's root
page, 2026-11-03; the count endpoint is presumed answered the same, not
read), so every view from that deploy to the next, about a day, was
counted nowhere.
Back on `amelia-m` since 2026-11-03. The sandbox could not have seen the
400 (GoatCounter's hosts are not on its allowlist); the lesson is in
docs/open-questions.md. A site of its own is one line to change
(`PAGE_COUNT_ENDPOINT`, the policy's `img-src` and the tests) once the
site exists on the account.

## How it is sent

Not with GoatCounter's script. Its count.js would need an inline
`window.goatcounter = {...}` block to count the `#` pages (its own example,
www.goatcounter.com/help/spa), and the app's Content-Security-Policy refuses
inline scripts; it would also be the one third-party script the app runs.
GoatCounter documents its `/count` endpoint for integrations of one's own,
with stable query parameters (www.goatcounter.com/help/pixel, read
2026-10-31), so the app requests that URL as an image on every page shown:

- `src/domain/pageCount.ts` decides whether to count and builds the URL
  (pure, `tests/pageCount.test.ts`);
- `src/api/pageCount.ts` reads the browser's state and sends it;
- `src/App.tsx` calls it whenever the `#` page changes;
- `src/config/pageCount.ts` holds the endpoint (null turns counting off),
  and `vite.config.ts` allows that one URL in `img-src`. Neither
  `script-src` nor `connect-src` names GoatCounter, and a test holds both.

The parameters are GoatCounter's: `p` (path), `t` (title), `r` (referrer,
first view of a visit only, since later `#` pages are reached from inside
the app), `s` (screen width), `q` (the query string, where campaign tags
such as `?utm_source=` arrive) and `rnd` (a cache buster). GoatCounter
reads the tags out of `q` itself, with no setting to switch on: the source
from `utm_source`, `ref`, `src` or `source`, the campaign from
`utm_campaign` or `campaign` (`hit.go`, read in its source on 2026-10-31).
Its one related control is the Referrer box under data collection in the
site's settings, "Referer header and campaign parameters", which is on by
default. An earlier version of this doc said a Campaign Parameters setting
had to be on; GoatCounter has none.

## The Share page and its QR code

Since 2026-11-30 the site has a Share page (`#share`, `src/components/SharePage.tsx`), counted like the other `#` pages: `/lspc-weather/#share` in the dashboard's Pages list. Its QR code opens the main address with one tag, `https://amelia-m.github.io/lspc-weather/?ref=qr` (`SHARE_QR_URL`, `src/config/share.ts`). GoatCounter takes `ref` from the query as where the visit came from (above), so a visit that began with a scan should be listed under the referrer `qr`; nothing in the app counts scans itself. The tag stays in the address for the rest of the visit, so every page viewed in it is sent with the tag, and an address copied or passed on after a scan arrives with it too: `qr` counts visits that came by the code's address, scanned or passed on, not scans alone. The address printed under the code has no tag. Not yet seen in the maintainer's dashboard.

## When it does not count

count.js's filters, read from its source on 2026-10-31
(github.com/arp242/goatcounter, `public/count.js`), with two differences:

- a prerendered page and a page in a frame, as count.js;
- any host but `amelia-m.github.io` (`PAGE_COUNT_HOST`). This stands in
  for count.js's list of local addresses and its file check, which missed
  IPv6 loopback and `.local` names, and it also keeps a fork of this
  public repository, deployed to its own github.io, from counting into the
  maintainer's account under the same paths. `npm run dev`, any preview and
  a file opened from disk are never counted;
- a browser opted out with GoatCounter's own switch. count.js sets
  `skipgc` to `t` in local storage when a page running it is opened with
  `#toggle-goatcounter`. Storage is per origin, and the dashboard shares
  amelia-m.github.io's, so a browser opted out on the personal site
  (`https://amelia-m.github.io/#toggle-goatcounter`) is opted out here
  too. The dashboard's own URL with that hash toggles the same flag, with
  count.js's messages, and is not itself counted;
- a browser under automation (`navigator.webdriver`). count.js sends such
  a view flagged as a bot; this app sends nothing, so the live-site
  workflow's daily loads of every page at three widths are not counted.

A background tab is counted when it is first shown, as count.js does; if
its page changes first, the earlier page is dropped, not counted late.

## Whose views the count leaves out

Since 2026-11-07 the maintainer's personal laptop is opted out with the
toggle above (her word that day), so the dashboard's counts from then on
do not include her own views from it; views from any other browser of
hers still count until it is opted out too. Read the counts before that
date as including hers.

## Checked

2026-10-31, the production build with fixtures served locally in
Playwright's Chromium under the hostname amelia-m.github.io (mapped to the
local server), GoatCounter's endpoint intercepted: a reader's browser sent
one request per page (Jumpers, `#citations`, `#pilots`), each carrying the
query's `utm_source`, and the policy logged no violation; with `skipgc`
set it sent none, with `navigator.webdriver` left true it sent none, under
any other hostname it sent none, and `#toggle-goatcounter` set the flag and
sent none.

2026-11-03, seen counted in the dashboard itself: the maintainer's
`amelia-m` dashboard for the week to 2026-11-02 listed `/lspc-weather`
with 4 visits and `/lspc-weather/#pilots` with 2, titled "LSPC Weather —
Skydiving conditions for NE69", beside the personal site's `/` with 4.

2026-11-02, the same check with the `lspc-weather` site code: the three
pages sent one request each to that endpoint, with the page's path in
`p`, and the policy logged no violation; the endpoint itself, which the
check intercepts, answered the real requests with a 400 (above).

2026-11-30, the same kind of check for the Share page (the fixture build under the hostname amelia-m.github.io mapped to a local server, the endpoint intercepted): the dashboard opened as the code opens it sent one request with `p` `/lspc-weather/` and `q` `?ref=qr`; the Share page reached from its footer sent `/lspc-weather/#share` with the same `q`; `#share` opened plainly sent its path and no `q`; with `skipgc` set, and with `navigator.webdriver` left true, it sent none; the policy logged no violation. The code in the page's screenshot, read back by a QR decoder (jsQR), gave the tagged address at 1280, 390, and 320 px. No phone has scanned it.

## Not counted

`public/ceiling-errors/` is a standalone page with its own policy and no
build step; it is not counted. Neither is the talk page
(`public/talk/index.html`, "How this was built", since 2026-11-11): a
self-contained render that carries no count request.
