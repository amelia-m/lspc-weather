// The jump run's gestures, worked in a browser: the bearing's dial (tap, drag,
// arrow keys), the handle that drags the offset, two fingers turning the run,
// and one finger on the image still scrolling the page. No test in `npm test`
// can hold these (no browser there) and the live-site check does not: this is
// the look taken by hand on 2026-12-02, kept in the repository on 2026-12-17 so
// a change to JumpRunMap, BearingDial, or ExitSeparation can be checked the
// same way. Touches are sent through Chromium's debugging interface, which is
// not a real phone: a pass here does not replace a look on one.
//
// Run it against a fixture build, which this serves itself:
//   BASE_PATH=/ VITE_USE_FIXTURES=true npx vite build --outDir _scratch/site
//   node scripts/jumpRunGestures.mjs _scratch/site _scratch/out "$(find /opt/pw-browsers/chromium-* -maxdepth 3 -type f -name chrome | head -1)"
// It prints one line per check and ALL OK or SOME FAILED, exits 1 on a failure,
// and writes two screenshots of the card into the second folder. Every request
// off the local build is refused or answered with a blank image, so it asks no
// weather host anything.
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE ?? '/opt/node22/lib/node_modules/playwright/index.mjs');
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const [dist, out, exe] = process.argv.slice(2);
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.json': 'application/json' };
const server = http.createServer((req, res) => { let p = path.join(dist, decodeURIComponent(new URL(req.url, 'http://x').pathname)); if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html'); if (!fs.existsSync(p)) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': types[path.extname(p)] ?? 'application/octet-stream' }); fs.createReadStream(p).pipe(res); }).listen(0, '127.0.0.1');
await new Promise((r) => server.once('listening', r));
const base = `http://127.0.0.1:${server.address().port}/`;
const browser = await chromium.launch({ executablePath: exe });
const blank = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');
const results = [];
const check = (name, ok, detail) => { results.push(ok); console.log(`${ok ? 'ok  ' : 'FAIL'} ${name}: ${detail}`); };
for (const width of [390, 320, 1280]) {
  const ctx = await browser.newContext({ viewport: { width, height: 800 }, deviceScaleFactor: 2, hasTouch: true, timezoneId: 'America/Chicago' });
  const page = await ctx.newPage();
  const errors = []; page.on('pageerror', (e) => errors.push(String(e)));
  await page.route((u) => !u.href.startsWith(base), (r) => (r.request().resourceType() === 'image' ? r.fulfill({ body: blank, contentType: 'image/png' }) : r.abort()));
  await page.goto(base);
  // The disclaimer is a pop-up over the page since 2026-12-06: nothing behind it takes a tap until its button is tapped.
  await page.waitForSelector('.disclaimer-button'); await page.click('.disclaimer-button');
  await page.waitForSelector('.bearing-dial');
  const bearing = () => page.evaluate(() => Number(document.querySelector('.exit-sep .drift-inputs select').value));
  const offsetNow = () => page.evaluate(() => { const s = [...document.querySelectorAll('.jumprun .drift-inputs select')]; return { tenths: Number(s[0].value), toward: s[1] ? s[1].selectedOptions[0].textContent : null }; });
  const seconds = () => page.evaluate(() => [...document.querySelectorAll('.exit-sep-kv dd strong')].map((e) => e.textContent).join(', '));
  const box = async (sel) => { await page.locator(sel).scrollIntoViewIfNeeded(); return page.locator(sel).boundingBox(); };
  // 1. the dial
  let d = await box('.bearing-dial'); const dc = { x: d.x + d.width / 2, y: d.y + d.height / 2 };
  const start = await bearing(); const secStart = await seconds();
  await page.mouse.click(dc.x + 30, dc.y);
  check(`${width} dial tap east`, (await bearing()) === 90, `bearing ${start} -> ${await bearing()}; needle ${await page.evaluate(() => document.querySelector('.bearing-dial g').getAttribute('transform'))}; aria ${await page.getAttribute('.bearing-dial', 'aria-valuetext')}`);
  d = await box('.bearing-dial'); dc.x = d.x + d.width / 2; dc.y = d.y + d.height / 2;
  await page.mouse.move(dc.x + 30, dc.y); await page.mouse.down(); await page.mouse.move(dc.x + 22, dc.y + 22, { steps: 4 }); await page.mouse.move(dc.x, dc.y + 120, { steps: 6 }); await page.mouse.up();
  check(`${width} dial drag to south, finger off the dial`, (await bearing()) === 180, `bearing ${await bearing()}; seconds ${secStart} -> ${await seconds()}`);
  await page.focus('.bearing-dial'); await page.keyboard.press('ArrowRight'); await page.keyboard.press('ArrowRight');
  check(`${width} dial arrow keys`, (await bearing()) === 200, `bearing ${await bearing()}`);
  const secBeforeOffset = await seconds();
  // 2. the handle
  let f = await box('.jumprun-frame'); let fc = { x: f.x + f.width / 2, y: f.y + f.height / 2 };
  const h0 = await page.locator('.jumprun-handle').boundingBox();
  check(`${width} handle on the cross`, Math.abs(h0.x + 24 - fc.x) < 1 && Math.abs(h0.y + 24 - fc.y) < 1 && h0.width === 48, `handle centre ${(h0.x + 24).toFixed(1)},${(h0.y + 24).toFixed(1)} frame centre ${fc.x.toFixed(1)},${fc.y.toFixed(1)}`);
  await page.mouse.move(fc.x + 4, fc.y + 4); await page.mouse.down(); await page.mouse.move(fc.x, fc.y - 30, { steps: 4 }); await page.mouse.move(fc.x + 2, fc.y - 60, { steps: 4 });
  const mid = await offsetNow(); await page.mouse.up();
  const o1 = await offsetNow();
  check(`${width} handle dragged 60 px north`, o1.tenths === 2 && o1.toward === 'north', `during ${JSON.stringify(mid)}, after ${JSON.stringify(o1)}; diamond ${await page.evaluate(() => !!document.querySelector('.jumprun-offset'))}`);
  f = await box('.jumprun-frame'); fc = { x: f.x + f.width / 2, y: f.y + f.height / 2 };
  const h1 = await page.locator('.jumprun-handle').boundingBox();
  const g = await page.evaluate(() => document.querySelector('.jumprun-overlay g').getAttribute('transform'));
  check(`${width} handle follows the diamond`, Math.abs(h1.y + 24 - (fc.y - 51.2 * 1.15)) < 1.5, `handle centre y ${(h1.y + 24 - fc.y).toFixed(1)} from the frame's, diamond ${g}`);
  await page.mouse.move(h1.x + 24, h1.y + 24); await page.mouse.down(); await page.mouse.move(fc.x + 60, fc.y - 20, { steps: 5 }); await page.mouse.move(fc.x + 85, fc.y - 35, { steps: 5 }); await page.mouse.up();
  const o2 = await offsetNow();
  check(`${width} handle dragged east-north-east`, o2.tenths === 3 && o2.toward === 'east-north-east', JSON.stringify(o2));
  const secAfterOffset = await seconds();
  // 3. two fingers turn the run
  const cdp = await ctx.newCDPSession(page);
  f = await box('.jumprun-frame'); fc = { x: f.x + f.width / 2, y: f.y + f.height / 2 };
  const before = await bearing(); const scrollBefore = await page.evaluate(() => scrollY);
  const pts = (a) => [{ x: fc.x - 60 * Math.cos(a), y: fc.y + 80 - 60 * Math.sin(a), id: 1 }, { x: fc.x + 60 * Math.cos(a), y: fc.y + 80 + 60 * Math.sin(a), id: 2 }];
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: pts(0) });
  for (let i = 1; i <= 9; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: pts((i * 10 * Math.PI) / 180) });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  check(`${width} two fingers turned 90 clockwise`, (await bearing()) === (before + 90) % 360 && (await page.evaluate(() => scrollY)) === scrollBefore, `bearing ${before} -> ${await bearing()}; scroll ${scrollBefore} -> ${await page.evaluate(() => scrollY)}; offset still ${JSON.stringify(await offsetNow())}`);
  // 4. one finger on the image, off the handle, scrolls the page
  f = await box('.jumprun-frame');
  const sy = await page.evaluate(() => scrollY); const off4 = await offsetNow(); const b4 = await bearing();
  const x = f.x + 30, y0 = f.y + f.height - 40;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: y0, id: 5 }] });
  for (let i = 1; i <= 8; i++) await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: y0 - i * 20, id: 5 }] });
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(400);
  const sy2 = await page.evaluate(() => scrollY);
  check(`${width} one finger on the image scrolls the page and moves nothing`, sy2 > sy + 50 && JSON.stringify(await offsetNow()) === JSON.stringify(off4) && (await bearing()) === b4, `scroll ${sy} -> ${sy2}; offset ${JSON.stringify(await offsetNow())}; bearing ${await bearing()}`);
  // 5. width, and the picture
  const wide = await page.evaluate(() => { const c = document.querySelector('.exit-sep'); const r = c.getBoundingClientRect(); const d = document.querySelector('.bearing-dial').getBoundingClientRect(); return { page: document.documentElement.scrollWidth, vw: innerWidth, dialRight: Math.round(d.right), cardRight: Math.round(r.right) }; });
  check(`${width} fits`, wide.page <= wide.vw + 1 && wide.dialRight <= wide.cardRight + 1 && errors.length === 0, `${JSON.stringify(wide)} errors ${errors.length}`);
  check(`${width} offset moved no figure`, secAfterOffset === secBeforeOffset, `seconds before the offset drags ${secBeforeOffset}, after ${secAfterOffset}`);
  if (width !== 1280) { await page.locator('.exit-sep').scrollIntoViewIfNeeded(); await page.locator('.exit-sep').screenshot({ path: `${out}/exit-sep-${width}.png` }); }
  await ctx.close();
}
console.log(results.every(Boolean) ? 'ALL OK' : 'SOME FAILED');
await browser.close(); server.close();
process.exit(results.every(Boolean) ? 0 : 1);
