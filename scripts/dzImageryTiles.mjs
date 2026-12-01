// Fetch USGS imagery tiles around a point, stitch them in a browser canvas, and
// list the large green patches with their centres as lat/lon (read-only fetches).
// Usage: node tiles.mjs <lat> <lon> <zoom> <half-width in tiles> <tile dir> <out png>
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';

const [lat, lon, z, half] = process.argv.slice(2, 6).map(Number);
const [tileDir, out] = process.argv.slice(6, 8);
const n = 2 ** z;
const cx = Math.floor(((lon + 180) / 360) * n);
const cy = Math.floor(((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n);
const side = 2 * half + 1;
const tiles = [];
for (let dy = -half; dy <= half; dy += 1) {
  for (let dx = -half; dx <= half; dx += 1) {
    const x = cx + dx;
    const y = cy + dy;
    const path = `${tileDir}/${z}_${y}_${x}.img`;
    const url = `https://basemap.nationalmap.gov/arcgis/rest/services/USGSImageryOnly/MapServer/tile/${z}/${y}/${x}`;
    const code = execFileSync('curl', ['-s', '-m', '60', '-o', path, '-w', '%{http_code}', url]).toString();
    if (code !== '200') console.log('tile', z, y, x, 'status', code);
    tiles.push({ left: (dx + half) * 256, top: (dy + half) * 256, data: readFileSync(path).toString('base64') });
  }
}
const size = side * 256;
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const page = await browser.newPage({ viewport: { width: size, height: size } });
await page.setContent(`<body style="margin:0"><canvas id="c" width="${size}" height="${size}"></canvas></body>`);
const patches = await page.evaluate(async (list) => {
  const c = document.getElementById('c');
  const g = c.getContext('2d');
  for (const t of list) {
    const img = new Image();
    img.src = `data:image/jpeg;base64,${t.data}`;
    await img.decode();
    g.drawImage(img, t.left, t.top);
  }
  const { width: w, height: h } = c;
  const px = g.getImageData(0, 0, w, h).data;
  // Green: clearly more green than red and blue. Watered grass in a desert.
  const green = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i += 1) {
    const r = px[i * 4];
    const gr = px[i * 4 + 1];
    const b = px[i * 4 + 2];
    if (gr > r + 12 && gr > b + 12) green[i] = 1;
  }
  const seen = new Uint8Array(w * h);
  const found = [];
  for (let i = 0; i < w * h; i += 1) {
    if (!green[i] || seen[i]) continue;
    let count = 0;
    let sx = 0;
    let sy = 0;
    let x0 = w;
    let x1 = 0;
    let y0 = h;
    let y1 = 0;
    const stack = [i];
    seen[i] = 1;
    while (stack.length) {
      const k = stack.pop();
      const x = k % w;
      const y = (k - x) / w;
      count += 1;
      sx += x;
      sy += y;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
      for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + ax;
        const ny = y + ay;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const m = ny * w + nx;
        if (green[m] && !seen[m]) {
          seen[m] = 1;
          stack.push(m);
        }
      }
    }
    if (count >= 400) found.push({ count, cx: sx / count, cy: sy / count, x0, x1, y0, y1 });
  }
  return found.sort((a, b) => b.count - a.count).slice(0, 25);
}, tiles);
writeFileSync(out, await page.screenshot());
await browser.close();

const toLat = (py) => {
  const yTile = cy - half + py / 256;
  return (Math.atan(Math.sinh(Math.PI * (1 - (2 * yTile) / n))) * 180) / Math.PI;
};
const toLon = (pxl) => ((cx - half + pxl / 256) / n) * 360 - 180;
const mPerPx = (156543.03392 * Math.cos((lat * Math.PI) / 180)) / n;
console.log(`origin tile x=${cx - half} y=${cy - half} zoom=${z}; ${mPerPx.toFixed(2)} m per pixel; saved ${out}`);
for (const p of patches) {
  const wFt = (p.x1 - p.x0 + 1) * mPerPx * 3.28084;
  const hFt = (p.y1 - p.y0 + 1) * mPerPx * 3.28084;
  const fill = p.count / ((p.x1 - p.x0 + 1) * (p.y1 - p.y0 + 1));
  console.log(
    `${toLat(p.cy).toFixed(5)}, ${toLon(p.cx).toFixed(5)}  ${Math.round(wFt)} x ${Math.round(hFt)} ft (E-W x N-S)  fill ${fill.toFixed(2)}  px ${Math.round(p.cx)},${Math.round(p.cy)}  n=${p.count}`,
  );
}
