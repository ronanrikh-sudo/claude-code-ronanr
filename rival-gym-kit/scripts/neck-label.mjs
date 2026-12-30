// Inside back-neck size labels for the Rival Gym training tee (XS-3XL), in the CAGECRAFT club format.
// Printed on white: black with red accents on a transparent background.
//   out/production/neck-label/<PDF|SVG|PNG>/RVL-TEE_Neck-Label_<size>_Black-Red.* print files at actual size
//   out/production/neck-label/overview.jpg                                      all sizes (preview only)
//   out/production/Rival-Gym-Training-Tee_Neck-Size-Labels_BLACK-RED_RVL-2026-12-TEE.zip
// Shapes (lettering, pills, care icons) come from scripts/neck_label_shapes.py.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from './pw.mjs';
import { topsLockup, RED } from './emblem.mjs';
import { SIZES, TEE_STYLE, REF_TEE } from './supplier.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PROD = path.join(ROOT, 'out/production'), OUT = path.join(PROD, 'neck-label');
const S = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/neck_label_shapes.json'), 'utf8'));
fs.rmSync(OUT, { recursive: true, force: true });

const INK = '#000000', PNG_DPI = 1200;
const ROWS = [ // left, right, right in red?
  ['CLUB', 'RIVAL GYM', true],
  ['KIT BY', 'CAGECRAFT'],
  ['FABRIC', '92% POLYESTER 8% SPANDEX'],
  ['DESIGNED IN', 'AUSTRALIA'],
  ['MADE IN', 'CHINA'],
];
const CARE = [['wash', 'WASH COLD', 'INSIDE OUT'], ['bleach', 'DO NOT', 'BLEACH'], ['dry', 'LINE', 'DRY'], ['iron', 'DO NOT', 'IRON']];

const W = 65; // mm
const n = (v) => +v.toFixed(3);
// outlined text: cap height h (mm), baseline y, tracking in em/1000; anchor l | c | r
function text(t, x, y, h, fill, { style = 'bold', anchor = 'l', track = 40 } = {}) {
  const F = S.glyphs[style], k = h / F.cap;
  let w = 0;
  const pos = [...t].map((c) => { const p = w; w += F.chars[c].adv + track; return p; });
  w = (w - track) * k;
  const x0 = anchor === 'l' ? x : anchor === 'r' ? x - w : x - w / 2;
  return { w, svg: [...t].map((c, i) => (F.chars[c].d ? `<path transform="translate(${n(x0 + pos[i] * k)} ${n(y)}) scale(${n(k * 1e3) / 1e3})" d="${F.chars[c].d}" fill="${fill}"/>` : '')).join('') };
}
const rule = (y, fill, h = 0.3) => `<rect x="0" y="${n(y - h / 2)}" width="${W}" height="${h}" fill="${fill}"/>`;

function label(size, ink = INK) {
  let o = '';
  // Rival oval x CAGECRAFT. The oval's thin side is thickened so it holds at this size.
  const lock = topsLockup({ ring: ink, word: RED, gym: ink }, 'line');
  const k = 36 / 1120, thick = `stroke="${ink}" stroke-width="7" stroke-linejoin="round"`;
  let first = true;
  const art = lock.svg.replace(/<path d="/, (m) => (first ? ((first = false), `<path ${thick} d="`) : m));
  o += `<g transform="translate(${W / 2} ${n(215 * k)}) scale(${n(k * 1e4) / 1e4})">${art}</g>`;
  let y = (lock.box[3] - lock.box[1]) * k + 3.6;
  // the size
  const H = 13.5; y += H;
  o += text(size, W / 2, y, H, ink, { style: 'black', anchor: 'c', track: -20 }).svg;
  // size row
  y += 5.2;
  const gap = 2.6, ws = SIZES.map((z) => (z === size ? S.pills[z].w : text(z, 0, 0, 2, ink, { style: 'black', track: 20 }).w));
  const free = (W - 3 - ws.reduce((a, b) => a + b, 0)) / (SIZES.length - 1);
  if (free < gap) throw new Error('size row too tight');
  let x = 1.5;
  SIZES.forEach((z, i) => {
    if (z === size) {
      // the letters are cut out of the red pill, so the white fabric shows through
      o += `<path transform="translate(${n(x + ws[i] / 2)} ${n(y)})" d="${S.pills[z].d}" fill="${RED}" fill-rule="evenodd"/>`;
    } else o += text(z, x, y + 1, 2, ink, { style: 'black', track: 20 }).svg;
    x += ws[i] + free;
  });
  // details
  y += 4.2; o += rule(y, ink, 0.4);
  const RH = 3.75, C = 1.6;
  for (const [l, r, red] of ROWS) {
    const base = y + RH / 2 + C / 2;
    const a = text(l, 0.4, base, C, ink), b = text(r, W - 0.4, base, C, red ? RED : ink, { anchor: 'r' });
    if (a.w + b.w > W - 3) throw new Error(`row too long: ${l}`);
    o += a.svg + b.svg; y += RH; o += rule(y, ink);
  }
  // care
  y += 4.6; o += text('CORNER INSTRUCTIONS', W / 2, y, 1.7, RED, { anchor: 'c', track: 160 }).svg;
  y += 5;
  const cw = CARE.map(([, a, b]) => Math.max(7.4, text(a, 0, 0, 1.4, ink).w, text(b, 0, 0, 1.4, ink).w));
  const cg = (W - 0.8 - cw.reduce((p, q) => p + q, 0)) / 3;
  let left = 0.4;
  CARE.forEach(([icon, a, b], i) => {
    const cx = left + cw[i] / 2; left += cw[i] + cg;
    o += `<path transform="translate(${n(cx)} ${n(y)})" d="${S.icons[icon]}" fill="${ink}" fill-rule="evenodd"/>`;
    o += text(a, cx, y + 5.9, 1.4, ink, { anchor: 'c' }).svg + text(b, cx, y + 8.2, 1.4, ink, { anchor: 'c' }).svg;
  });
  const h = n(y + 8.4);
  return { h, svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${W}mm" height="${h}mm" viewBox="0 0 ${W} ${h}">${o}</svg>` };
}

const browser = await chromium.launch();
for (const d of ['PDF', 'SVG', 'PNG']) fs.mkdirSync(path.join(OUT, d), { recursive: true });
let H = 0, cards = '';
for (const z of SIZES) {
  const { svg, h } = label(z), name = `RVL-TEE_Neck-Label_${z}_Black-Red`;
  if (/<image|<text|mask=|filter=/.test(svg)) throw new Error('not pure vector');
  if ([...svg.matchAll(/(?:fill|stroke)="(#[^"]+)"/g)].some((m) => ![INK, RED].includes(m[1]))) throw new Error('unexpected colour');
  H = h;
  fs.writeFileSync(path.join(OUT, 'SVG', `${name}.svg`), `<?xml version="1.0" encoding="UTF-8"?>\n${svg}`);
  const pg = await browser.newPage(), pdf = path.join(OUT, 'PDF', `${name}.pdf`);
  await pg.setContent(`<!doctype html><style>@page{size:${W}mm ${h}mm;margin:0}html,body{margin:0}svg{display:block}</style>${svg}`);
  await pg.pdf({ path: pdf, width: `${W}mm`, height: `${h}mm`, printBackground: true, preferCSSPageSize: true, pageRanges: '1' });
  await pg.close();
  execFileSync('pdftocairo', ['-r', String(PNG_DPI), '-png', '-transp', '-singlefile', pdf, path.join(OUT, 'PNG', name)]);
  cards += `<div class="c">${svg.replace(/width="[^"]*mm" height="[^"]*mm"/, 'width="100%"')}</div>`;
}
const pg = await browser.newPage({ viewport: { width: 2380, height: 500 }, deviceScaleFactor: 1.5 });
await pg.setContent(`<!doctype html><style>*{box-sizing:border-box}body{margin:0;padding:40px;background:#d9d9d9}.r{display:grid;grid-template-columns:repeat(7,1fr);gap:18px}.c{padding:26px 22px;background:#fff}.c svg{display:block}</style><div class="r">${cards}</div>`);
await pg.screenshot({ path: path.join(OUT, 'overview.jpg'), type: 'jpeg', quality: 90, fullPage: true });
await browser.close();

// ------------------------------------------------------------------ zip
const TOP = `Rival-Gym-Training-Tee_Neck-Size-Labels_BLACK-RED_${REF_TEE}`, STAGE = path.join(PROD, 'zip-stage'), D = path.join(STAGE, TOP);
fs.rmSync(D, { recursive: true, force: true }); fs.mkdirSync(D, { recursive: true });
for (const d of ['PDF', 'SVG', 'PNG']) fs.cpSync(path.join(OUT, d), path.join(D, d), { recursive: true });
fs.copyFileSync(path.join(OUT, 'overview.jpg'), path.join(D, '0_Overview_all-sizes_preview-only.jpg'));
fs.writeFileSync(path.join(D, 'README.txt'), `RIVAL GYM TRAINING TEE - INSIDE NECK SIZE LABELS (BLACK + RED PRINT)
Order ref ${REF_TEE} - ${TEE_STYLE.code} - prepared by CAGECRAFT Fightwear
Use these for the Rival Gym tees INSTEAD OF the CAGECRAFT "Essentials Training Tee" neck label,
and instead of any earlier Rival Gym neck label files.

QUANTITY (one label per tee)
  ${SIZES.map((z, i) => `${z} ${TEE_STYLE.sizes[i]}`).join(', ')}  =  ${TEE_STYLE.qty}

PRINT
  - Two colours, on white: BLACK and RED ${RED}.
  - The background is transparent: do not print a white box.
  - Size ${W / 10} x ${(H / 10).toFixed(1)} cm, the same on every tee size. Files are at actual size: print at 100%.
  - Position: inside back neck, centred, top of the label 2 cm below the neck tape.
  - In the size row, the letters inside the red shape are cut out (the white shows through).

FILES (same artwork in each folder, use the format you prefer)
  PDF, SVG   full vector, no fonts, no images
  PNG        ${PNG_DPI} dpi, transparent background

PLEASE CONFIRM BEFORE PRINTING
  - The fabric is 92% polyester / 8% spandex, as written on the label.
  - The label size matches the tee size. Please send a photo of one printed sample first.
`);
const zip = path.join(PROD, `${TOP}.zip`);
fs.rmSync(zip, { force: true });
execFileSync('zip', ['-r', '-q', '-X', zip, TOP], { cwd: STAGE });
console.log('label', W, 'x', H, 'mm;', path.basename(zip), (fs.statSync(zip).size / 1e6).toFixed(2), 'MB');
