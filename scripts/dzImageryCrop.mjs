// Enlarge part of the stitched zoom-16 image with a labelled pixel grid, from tiles
// already saved (no fetches). Marks may be passed to draw candidate points.
// Usage: node crop.mjs <tile dir> <x0> <y0> <w> <h> <scale> <out png> [marks json]
import { readFileSync, writeFileSync } from 'node:fs';
import { chromium } from '/opt/node22/lib/node_modules/playwright/index.mjs';

const [tileDir, x0s, y0s, ws, hs, ss, out, marksJson] = process.argv.slice(2);
const [x0, y0, w, h, s] = [x0s, y0s, ws, hs, ss].map(Number);
const marks = marksJson ? JSON.parse(marksJson) : [];
const OX = 12451;
const OY = 26436;
const tiles = [];
for (let ty = 0; ty < 7; ty += 1)
  for (let tx = 0; tx < 7; tx += 1)
    tiles.push({ left: tx * 256, top: ty * 256, data: readFileSync(`${tileDir}/16_${OY + ty}_${OX + tx}.img`).toString('base64') });
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
const page = await browser.newPage({ viewport: { width: w * s, height: h * s } });
await page.setContent(`<body style="margin:0"><canvas id="c" width="${w * s}" height="${h * s}"></canvas></body>`);
await page.evaluate(
  async ({ list, x0, y0, w, h, s, marks }) => {
    const c = document.getElementById('c');
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = true;
    for (const t of list) {
      const img = new Image();
      img.src = `data:image/jpeg;base64,${t.data}`;
      await img.decode();
      g.drawImage(img, (t.left - x0) * s, (t.top - y0) * s, 256 * s, 256 * s);
    }
    g.font = '11px sans-serif';
    for (let x = Math.ceil(x0 / 25) * 25; x < x0 + w; x += 25) {
      g.strokeStyle = x % 50 === 0 ? 'rgba(255,255,0,0.55)' : 'rgba(255,255,0,0.2)';
      g.beginPath();
      g.moveTo((x - x0) * s, 0);
      g.lineTo((x - x0) * s, h * s);
      g.stroke();
      if (x % 50 === 0) {
        g.fillStyle = 'black';
        g.fillRect((x - x0) * s + 1, 0, 30, 13);
        g.fillStyle = 'yellow';
        g.fillText(String(x), (x - x0) * s + 2, 11);
      }
    }
    for (let y = Math.ceil(y0 / 25) * 25; y < y0 + h; y += 25) {
      g.strokeStyle = y % 50 === 0 ? 'rgba(255,255,0,0.55)' : 'rgba(255,255,0,0.2)';
      g.beginPath();
      g.moveTo(0, (y - y0) * s);
      g.lineTo(w * s, (y - y0) * s);
      g.stroke();
      if (y % 50 === 0) {
        g.fillStyle = 'black';
        g.fillRect(0, (y - y0) * s + 1, 30, 13);
        g.fillStyle = 'yellow';
        g.fillText(String(y), 2, (y - y0) * s + 12);
      }
    }
    for (const m of marks) {
      g.strokeStyle = 'red';
      g.lineWidth = 2;
      g.beginPath();
      g.arc((m.x - x0) * s, (m.y - y0) * s, 8, 0, 2 * Math.PI);
      g.stroke();
      g.fillStyle = 'red';
      g.font = 'bold 14px sans-serif';
      g.fillText(m.label, (m.x - x0) * s + 11, (m.y - y0) * s + 5);
    }
  },
  { list: tiles, x0, y0, w, h, s, marks },
);
writeFileSync(out, await page.screenshot(out.endsWith('.jpg') ? { type: 'jpeg', quality: 82 } : {}));
await browser.close();
console.log('saved', out);
