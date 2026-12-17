// Production renders on the supplier's templates (Dec 2026 order).
//   node scripts/production.mjs [filter]
// out/production/mockups/<code>_<view>.png   shaded flat-lays on the supplier cuts (studio background)
// out/production/mockups/cutouts/...         the same, transparent (for the tech pack)
// out/production/print/<code>_<view>_ART.pdf    print artwork at 1:1 for size M, cropped to the garment: pure
//                                               vector (no images, no fonts), bleed (45 px ≈ 1.8–2 cm) past the
//                                               template outline, no guides
// out/production/print/<code>_<view>_ART.svg    the same artwork as SVG
// out/production/print/<code>_<view>_GUIDE.pdf  the same with cyan guide lines (template outline, seams) + label
// out/production/print/<code>_<view>_ART.png    150 dpi raster of the ART file
// out/production/preview/<code>_<view>.png      screen preview with guides (for the tech pack)
// Codes: WFC-FS-BLK / WFC-FS-WHT (fight short), WFC-CP-BLK / WFC-CP-WHT (compression short).
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from './pw.mjs';
import { W, H, RENDER } from './kit.mjs';
import { PRODUCTS, CONCEPTS, BUILD, PX_PER_CM, BLEED, GUIDE } from './shorts.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'out/production');
const args = process.argv.slice(2);
const printOnly = args.includes('--print-only');
const only = args.find((a) => !a.startsWith('--')) || '';
for (const d of ['mockups/cutouts', 'print', 'preview']) fs.mkdirSync(path.join(OUT, d), { recursive: true });

export const CODE = { 'fight-short': 'FS', compression: 'CP' };
export const COL = { black: 'BLK', white: 'WHT' };
export const VIEWS = ['front', 'back', 'side-wordmark', 'side-sash'];
export const VIEW_NAME = { front: 'Front', back: 'Back', 'side-wordmark': 'Side-Right', 'side-sash': 'Side-Left' };
const CROP = {};
const code = (p, c) => `WFC-${CODE[p.key]}-${COL[c.key]}`;

BUILD.supplier = true;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
for (const p of Object.values(PRODUCTS)) for (const c of Object.values(CONCEPTS)) for (const view of VIEWS) {
  const name = `${code(p, c)}_${VIEW_NAME[view]}`;
  if (only && !name.includes(only)) continue;
  // shaded mockups
  BUILD.print = false;
  if (!printOnly) for (const transparent of [false, true]) {
    RENDER.transparent = transparent;
    await page.setContent(`<!doctype html><html><body style="margin:0;background:${transparent ? 'transparent' : '#ccc'}">${p.fn(c, view)}</body></html>`);
    await page.screenshot({ path: path.join(OUT, 'mockups', transparent ? 'cutouts' : '', `${name}.png`), clip: { x: 0, y: 0, width: W, height: H }, omitBackground: transparent });
  }
  RENDER.transparent = false;
  // print artwork, cropped to the template outline + bleed + 1.5 cm margin
  BUILD.print = true;
  const svg = p.fn(c, view);
  BUILD.print = false;
  await page.setContent(`<!doctype html><html><body style="margin:0">${svg}</body></html>`);
  const k = PX_PER_CM[p.key];
  const bb = await page.evaluate(() => { const b = document.querySelector('#guides').getBBox(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });
  const pad = BLEED + Math.round(k * 1.5);
  const cx = Math.max(0, Math.floor(bb.x - pad)), cy = Math.max(0, Math.floor(bb.y - pad));
  const cw = Math.min(W - cx, Math.ceil(bb.w + pad * 2)), ch = Math.min(H - cy, Math.ceil(bb.h + pad * 2));
  CROP[name] = { x: cx, y: cy, w: cw, h: ch, k };
  await page.screenshot({ path: path.join(OUT, 'preview', `${name}.png`), clip: { x: cx, y: cy, width: cw, height: ch } });
  const wcm = (cw / k).toFixed(2), hcm = (ch / k).toFixed(2);
  const label = `<text x="${cx + 12}" y="${cy + 26}" font-family="Arial, Helvetica, sans-serif" font-size="17" fill="${GUIDE}">${name.replace('_', ' · ')} · size M · 1:1 (${wcm} × ${hcm} cm) · cyan = guides only, do not print</text>`;
  const art = svg.replace(/<g fill="none" stroke="#00AEEF"[^>]*id="guides">[\s\S]*?<\/g>(?=\s*<\/svg>)/, '');
  if (art.includes(GUIDE)) throw new Error(`guides not stripped: ${name}`);
  const sized = (s) => s.replace(`width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"`, `width="${wcm}cm" height="${hcm}cm" viewBox="${cx} ${cy} ${cw} ${ch}"`);
  // the same artwork as a standalone SVG (for Illustrator / CorelDRAW): no embedded font (the lettering is
  // outlined), so the unused @font-face block is dropped
  const artSvg = sized(art).replace(/<style>@font-face[\s\S]*?<\/style>/g, '');
  if (/<image|<text|url\(data:/.test(artSvg)) throw new Error(`ART.svg not pure vector: ${name}`);
  fs.writeFileSync(path.join(OUT, 'print', `${name}_ART.svg`), `<?xml version="1.0" encoding="UTF-8"?>\n${artSvg}`);
  for (const [suffix, s] of [['ART', art], ['GUIDE', svg.replace(/<\/svg>\s*$/, `${label}</svg>`)]]) {
    const pdfPage = await browser.newPage();
    await pdfPage.setContent(`<!doctype html><html><head><style>@page{size:${wcm}cm ${hcm}cm;margin:0}html,body{margin:0}svg{display:block}</style></head><body>${sized(s)}</body></html>`);
    await pdfPage.pdf({ path: path.join(OUT, 'print', `${name}_${suffix}.pdf`), width: `${wcm}cm`, height: `${hcm}cm`, printBackground: true, preferCSSPageSize: true });
    await pdfPage.close();
  }
  // 150 dpi raster of the print-ready artwork
  const dpr = 150 / 2.54 / k;
  const rp = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: dpr });
  await rp.setContent(`<!doctype html><html><body style="margin:0">${art}</body></html>`);
  await rp.screenshot({ path: path.join(OUT, 'print', `${name}_ART.png`), clip: { x: cx, y: cy, width: cw, height: ch } });
  await rp.close();
  console.log('rendered', name);
}
await browser.close();
const cropFile = path.join(OUT, 'crops.json');
const prev = fs.existsSync(cropFile) ? JSON.parse(fs.readFileSync(cropFile, 'utf8')) : {};
fs.writeFileSync(cropFile, JSON.stringify({ ...prev, ...CROP }, null, 1));
