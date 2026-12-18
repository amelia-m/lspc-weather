// The dashboard header below 900 px, measured: its height, how many rows the
// profile's buttons take, the smallest type, and any button past the screen or
// clipped, at 320, 360, 389, and 390 px in each profile state (Student on the
// BSR, on each of two waiver tiers, Licensed) and on Pilots, in the sandbox's font and in
// DejaVu Sans, the runner's and the wider. CLAUDE.md asks for exactly this
// after any change to the header ("Measure a change at 390, 360, and 320 px in
// each profile state and on Pilots"); it was a scratch file from 2026-12-06,
// kept in the repository on 2026-12-17. It also reads the winds table on the
// Jumpers tab: every row one line, nothing past the card, bars and ticks drawn
// (observedRowH's first figure is the report's heading line, which wraps on a
// phone; the two after it are the wind's row and the gust's).
//
// buttonRows counts lines by the buttons' centres (by their tops until
// 2026-12-18, which at some widths split one line of two button sizes in two).
//
// It measures and prints; it judges nothing and always exits 0. Compare the
// lines with CLAUDE.md's figures or with a run on the commit before.
//   BASE_PATH=/ VITE_USE_FIXTURES=true npx vite build --outDir _scratch/site
//   node scripts/headerMeasure.mjs _scratch/site _scratch/out "$(find /opt/pw-browsers/chromium-* -maxdepth 3 -type f -name chrome | head -1)"
// Every request off the local build is refused, so it asks no weather host
// anything.
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? '/opt/node22/lib/node_modules/playwright/index.mjs');
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const [dist, out, exe] = process.argv.slice(2);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };
const server = http.createServer((req, res) => { let p = path.join(dist, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html'); if (!fs.existsSync(p)) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(res); }).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: exe });
const states = [['student', 'Student BSR', ''], ['waiver:21+', 'Student waiver', ''], ['waiver:6-10', 'Student 6-10', ''], ['licensed', 'Licensed', ''], ['student', 'Pilots', '#pilots']];
for (const font of ['Inter', 'DejaVu']) for (const w of [320, 360, 389, 390]) for (const [profile, name, hash] of states) {
  const page = await (await browser.newContext({ viewport: { width: w, height: 800 }, deviceScaleFactor: w === 320 && font === 'Inter' ? 2 : 1, timezoneId: 'America/Chicago' })).newPage();
  await page.addInitScript((p) => { try { localStorage.setItem('lspc:windProfile', p); if (p.startsWith('waiver')) localStorage.setItem('lspc:lastStudentProfile', p); } catch {} }, profile);
  await page.clock.install({ time: new Date('2026-10-30T20:00:00Z') });
  await page.route((u) => !u.href.startsWith(base), (r) => r.abort());
  await page.goto(base + hash); await page.waitForSelector('.app-head-dash');
  await page.locator('.disclaimer-button').click(); await page.waitForSelector('.disclaimer-short');
  if (font === 'DejaVu') await page.addStyleTag({ content: "* { font-family: 'DejaVu Sans' !important }" });
  const m = await page.evaluate(() => {
    const h = document.querySelector('.app-head-dash');
    const btns = [...h.querySelectorAll('.profile-toggles button')];
    const rows = new Set(btns.map((x) => { const r = x.getBoundingClientRect(); return Math.round((r.top + r.height / 2) / 12); }));
    const sub = h.querySelector('.app-sub');
    const past = btns.filter((x) => x.getBoundingClientRect().right > innerWidth + 0.5 || x.getBoundingClientRect().left < -0.5).length;
    const clipped = btns.filter((x) => x.scrollWidth > x.clientWidth + 1).length;
    return { head: Math.round(h.getBoundingClientRect().height), subHeight: Math.round(sub.getBoundingClientRect().height), buttonRows: rows.size, minH: btns.length ? Math.min(...btns.map((x) => Math.round(x.getBoundingClientRect().height))) : null, minText: btns.length ? Math.min(...btns.map((x) => parseFloat(getComputedStyle(x).fontSize))).toFixed(1) : null, subText: parseFloat(getComputedStyle(sub).fontSize).toFixed(1), past, clipped, pageOver: document.documentElement.scrollWidth - innerWidth };
  });
  // The observed row under the Jumpers table: every table row one line, nothing past the card.
  let row = null;
  if (!hash) row = await page.evaluate(() => {
    const t = document.querySelector('.aloft-table'); if (!t) return 'no table';
    const body = t.querySelector('tbody.aloft-observed'); if (!body) return 'NO OBSERVED ROW';
    const wrap = t.closest('.aloft-wrap') ?? t.parentElement;
    const heights = [...t.querySelectorAll('tbody:not(.aloft-observed) tr')].map((r) => Math.round(r.getBoundingClientRect().height));
    const obs = [...body.querySelectorAll('tr')].map((r) => Math.round(r.getBoundingClientRect().height));
    return { forecastRowH: [Math.min(...heights), Math.max(...heights)], observedRowH: obs, tableOver: Math.round(t.getBoundingClientRect().right - wrap.getBoundingClientRect().right), bars: getComputedStyle(t.querySelector('.aloft-bar-cell')).display !== 'none', ticks: body.querySelectorAll('.speed-tick').length };
  });
  if (w === 320 && font === 'Inter') await page.locator('.app-head-dash').screenshot({ path: `${out}/head-320-${name.replace(/ /g, '-')}.png` });
  if (w === 390 && font === 'Inter' && profile === 'student' && !hash) await page.locator('[data-card="windsAloft"]').first().screenshot({ path: `${out}/wind-card-390.png` }).catch(() => {});
  console.log(font, w, name.padEnd(15), JSON.stringify(m), row ? JSON.stringify(row) : '');
  await page.close();
}
await browser.close(); server.close();
