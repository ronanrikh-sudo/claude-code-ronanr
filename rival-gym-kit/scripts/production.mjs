// Rival Gym production renders for the suppliers (Dec 2026 order, confirmed invoice CC2026032).
//   node scripts/production.mjs
// Fightwear supplier (full sublimation), on their templates (BUILD.supplier, see garments.mjs):
//   RVL-RG-BLK  rashguard, Idea A    RVL-MS-BLK  MMA shorts, Idea A (6" cut, added straight side slits)
//   out/production/mockups/<code>_<view>.png        shaded flat-lays (studio background); cutouts/ transparent
//   out/production/print/<code>_<view>_ART.pdf      print artwork 1:1 at size M, cropped to the garment: pure
//                                                   vector (no images, no fonts), 2 cm bleed past the outline
//   out/production/print/<code>_<view>_ART.svg      the same artwork as SVG
//   out/production/print/<code>_<view>_GUIDE.pdf    the same with cyan guides (outline, seams, slits) + label
//   out/production/print/<code>_<view>_ART.png      150 dpi raster (shipped as a JPG preview)
//   out/production/preview/<code>_<view>.png        screen preview with guides (for the tech pack)
// Tee supplier (print on a black blank): RVL-TEE-BLK, Idea B.2, mockups only here (artwork in pack.mjs).
// Measurements for the tech packs go to out/production/measure.json.
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from './pw.mjs';
import { W, H, RENDER, BUILD, PX_PER_CM, BLEED, GUIDE, rashguard, shorts, tee } from './garments.mjs';
import { IDEAS } from './emblem.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'out/production');
for (const d of ['mockups/cutouts', 'print', 'preview']) fs.mkdirSync(path.join(OUT, d), { recursive: true });

export const STYLES = [
  { code: 'RVL-RG-BLK', key: 'rashguard', fn: rashguard, idea: IDEAS.A, supplier: true },
  { code: 'RVL-MS-BLK', key: 'shorts', fn: shorts, idea: IDEAS.A, supplier: true },
  { code: 'RVL-TEE-BLK', key: 'tee', fn: tee, idea: IDEAS.B2, supplier: false },
];
export const VIEWS = ['front', 'back'];
export const VIEW_NAME = { front: 'Front', back: 'Back' };

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
const measure = async () => page.evaluate(() => {
  const parts = {};
  for (const el of document.querySelectorAll('[data-part]')) {
    const r = el.getBoundingClientRect();
    parts[el.dataset.part] = { x: r.x, y: r.y, w: r.width, h: r.height };
  }
  return parts;
});
const M = { crops: {}, parts: {} };
for (const st of STYLES) for (const view of VIEWS) {
  const name = `${st.code}_${VIEW_NAME[view]}`;
  BUILD.supplier = st.supplier;
  BUILD.print = false;
  for (const transparent of [false, true]) {
    RENDER.transparent = transparent;
    await page.setContent(`<!doctype html><html><body style="margin:0;background:${transparent ? 'transparent' : '#ccc'}">${st.fn(st.idea, view)}</body></html>`);
    await page.screenshot({ path: path.join(OUT, 'mockups', transparent ? 'cutouts' : '', `${name}.png`), clip: { x: 0, y: 0, width: W, height: H }, omitBackground: transparent });
  }
  RENDER.transparent = false;
  M.parts[name] = await measure();
  if (st.key === 'tee') { console.log('rendered', name); continue; }

  // print artwork, cropped to the template outline + bleed + 1.5 cm margin
  BUILD.print = true;
  const svg = st.fn(st.idea, view);
  BUILD.print = false;
  await page.setContent(`<!doctype html><html><body style="margin:0">${svg}</body></html>`);
  M.parts[name] = { ...M.parts[name], ...(await measure()) };
  const k = PX_PER_CM[st.key];
  const bb = await page.evaluate(() => { const b = document.querySelector('#guides').getBBox(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });
  const pad = BLEED[st.key] + Math.round(k * 1.5);
  const cx = Math.max(0, Math.floor(bb.x - pad)), cy = Math.max(0, Math.floor(bb.y - pad));
  const cw = Math.min(W - cx, Math.ceil(bb.w + pad * 2)), ch = Math.min(H - cy, Math.ceil(bb.h + pad * 2));
  M.crops[name] = { x: cx, y: cy, w: cw, h: ch, k };
  await page.screenshot({ path: path.join(OUT, 'preview', `${name}.png`), clip: { x: cx, y: cy, width: cw, height: ch } });
  const wcm = (cw / k).toFixed(2), hcm = (ch / k).toFixed(2);
  const label = `<text x="${cx + 12}" y="${cy + 24}" font-family="Arial, Helvetica, sans-serif" font-size="${Math.round(k * 0.7)}" fill="${GUIDE}">${name.replace('_', ' · ')} · size M · 1:1 (${wcm} × ${hcm} cm) · cyan = guides only, do not print</text>`;
  const art = svg.replace(/<g fill="none" stroke="#00AEEF"[^>]*id="guides">[\s\S]*?<\/g>(?=\s*<\/svg>)/, '');
  if (art.includes(GUIDE)) throw new Error(`guides not stripped: ${name}`);
  if (/<image|<text|url\(data:|mask=|filter=/.test(art)) throw new Error(`ART not pure vector: ${name}`);
  const sized = (s) => s.replace(`width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"`, `width="${wcm}cm" height="${hcm}cm" viewBox="${cx} ${cy} ${cw} ${ch}"`);
  fs.writeFileSync(path.join(OUT, 'print', `${name}_ART.svg`), `<?xml version="1.0" encoding="UTF-8"?>\n${sized(art)}`);
  for (const [suffix, s] of [['ART', art], ['GUIDE', svg.replace(/<\/svg>\s*$/, `${label}</svg>`)]]) {
    const pdfPage = await browser.newPage();
    await pdfPage.setContent(`<!doctype html><html><head><style>@page{size:${wcm}cm ${hcm}cm;margin:0}html,body{margin:0}svg{display:block}</style></head><body>${sized(s)}</body></html>`);
    await pdfPage.pdf({ path: path.join(OUT, 'print', `${name}_${suffix}.pdf`), width: `${wcm}cm`, height: `${hcm}cm`, printBackground: true, preferCSSPageSize: true });
    await pdfPage.close();
  }
  const rp = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 150 / 2.54 / k });
  await rp.setContent(`<!doctype html><html><body style="margin:0">${art}</body></html>`);
  await rp.screenshot({ path: path.join(OUT, 'print', `${name}_ART.png`), clip: { x: cx, y: cy, width: cw, height: ch } });
  await rp.close();
  console.log('rendered', name);
}
await browser.close();
fs.writeFileSync(path.join(OUT, 'measure.json'), JSON.stringify(M, null, 1));
