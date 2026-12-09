// WAR FC fight shorts production tech pack (A4 landscape PDF) for the supplier.
//   node scripts/production.mjs && node scripts/techpack.mjs
// Reads the renders in out/production (mockups/cutouts, preview, crops.json) and measures every print
// placement from the print artwork itself (data-part tags in shorts.mjs), so the cm figures match the files.
// Writes out/production/WAR-FC-Fight-Shorts-Tech-Pack.pdf
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from './pw.mjs';
import { W, H } from './kit.mjs';
import { PRODUCTS, CONCEPTS, BUILD, PX_PER_CM } from './shorts.mjs';
import { warLogo, yacLogo, cagecraftLogo, WAR_RED, WHITE } from './brand.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PROD = path.join(ROOT, 'out/production');
const THUMB = path.join(PROD, 'thumbs');
fs.mkdirSync(THUMB, { recursive: true });
const CROPS = JSON.parse(fs.readFileSync(path.join(PROD, 'crops.json'), 'utf8'));

// ------------------------------------------------------------------ order
import { REF } from './techpack-ref.mjs';
const DATE = '9 December 2026';
const SIZES = ['S', 'M', 'L', 'XL'];
// per style, both events: 28 fighters per event split over 2 colours x 2 cuts = 7 per style per event
// (weights from the fight card: 56/61 kg S, 66/70 kg M, 74-77 kg L, 93 kg XL) + buffer S, M, L
const EVENT_RUN = { S: 2, M: 7, L: 3, XL: 2 };
const BUFFER = { S: 1, M: 1, L: 1, XL: 0 };
const PER_STYLE = Object.fromEntries(SIZES.map((s) => [s, EVENT_RUN[s] + BUFFER[s]]));
const CODE = { 'fight-short': 'FS', compression: 'CP' }, COL = { black: 'BLK', white: 'WHT' };
const VIEWS = ['front', 'back', 'side-wordmark', 'side-sash'];
const VIEW_NAME = { front: 'Front', back: 'Back', 'side-wordmark': 'Side-Right', 'side-sash': 'Side-Left' };
const VIEW_LABEL = { front: 'Front', back: 'Back', 'side-wordmark': "Wearer's right side", 'side-sash': "Wearer's left side" };
const STYLES = Object.values(PRODUCTS).flatMap((p) => Object.values(CONCEPTS).map((c) => ({ p, c, code: `WFC-${CODE[p.key]}-${COL[c.key]}` })));

const TEMPLATE = {
  'fight-short': { name: 'NON VELCRO CURVED SHORTER CUT', cn: '全包橡筋腰弧角短裤标准框架(短款)', inseam: '4.5"', inseamCm: '11.4 cm' },
  compression: { name: 'FRONT BACK 2 SEAM SHORTER CUT', cn: '男士带前后裆紧身短裤标准框架(短款)', inseam: '7.4"', inseamCm: '18.8 cm' },
};
const PRODUCT_NAME = { 'fight-short': 'Fight short', compression: 'Compression short' };

// ------------------------------------------------------------------ colours
const hex2rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const cmyk = (h) => {
  const [r, g, b] = hex2rgb(h).map((v) => v / 255), k = 1 - Math.max(r, g, b);
  if (k >= 1) return [0, 0, 0, 100];
  return [(1 - r - k) / (1 - k), (1 - g - k) / (1 - k), (1 - b - k) / (1 - k), k].map((v) => Math.round(v * 100));
};
const PALETTE = {
  black: [
    ['Base (all-over ground)', '#121212'], ['Streak tones', '#1B1B1B', '#202020', '#262626', '#2C2C2C'],
    ['WAR red: logo red, sash keylines + spears, hip swipe', WAR_RED], ['Logo white: WAR letters, sash text, YAC, AX, claw streaks', WHITE],
    ['Sash band', '#0B0B0B'], ['Waistband ground', '#0F0F0F'],
  ],
  white: [
    ['Base (all-over ground)', '#EEEEEC'], ['Streak tones', '#E2E2E0', '#DADAD8', '#E7E7E5', '#D3D3D1'],
    ['WAR red: logo red', WAR_RED], ['Dark red: sash band, hip swipe', '#8E0B13'],
    ['Near-black: WAR letters, sash keylines, YAC, AX, claw streaks', '#151515'], ['Logo white: sash text + spears, waistband prints', WHITE],
    ['Waistband ground', '#0F0F0F'],
  ],
};

// ------------------------------------------------------------------ placements, measured from the print artwork
const PART = {
  crest: 'WAR FC crest (crown, WAR, FIGHTING CHAMPIONSHIPS)',
  warWide: 'WAR FC wordmark (WAR, FIGHTING CHAMPIONSHIPS)',
  yac: 'Your Automotive Centre',
  sash: 'PROVE YOU BELONG sash',
  ccPanel: 'CAGECRAFT emblem on the front waist panel',
  ccEmblem: 'CAGECRAFT emblem, printed on the waistband',
  ccWord: 'CAGECRAFT wordmark on the waistband',
  crownBand: 'Crown bands on the waistband (x2)',
  axWord: 'AX Carpentry wordmark (vertical)',
  sashSide: 'Sash ends wrapping round from front and back',
  sideCrown: 'Crown on the waistband',
};
const COLOUR_OF = {
  crest: ['Red #ED1C24 + white #F4F4F2', 'Red + near-black #151515'],
  warWide: ['Red #ED1C24 + white #F4F4F2', 'Red + near-black #151515'],
  yac: ['White #F4F4F2', 'Near-black #151515'],
  axWord: ['White #F4F4F2', 'Near-black #151515'],
  sash: ['Band #0B0B0B, red keylines + spears, white text', 'Band #8E0B13, #151515 keylines, white text + spears'],
  sashSide: ['As sash', 'As sash'],
  ccPanel: ['Panel #141414, white emblem', 'Same on both'],
  ccEmblem: ['White on band', 'Same on both'],
  ccWord: ['White on band', 'Same on both'],
  crownBand: ['Red rules + spears, white crown', 'Same on both'],
  sideCrown: ['White on band', 'Same on both'],
};
const WB_SEAM = { 'fight-short': 804, compression: 814 }; // waistband seam at CF (px)
const SIDE_REF = { 'fight-short': { y: 812, x: 1022 }, compression: { y: 822, x: 1001 } }; // side views: under-band line, side seam / side centre

BUILD.supplier = true;
BUILD.print = true;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
const PLACE = {};
for (const p of Object.values(PRODUCTS)) {
  PLACE[p.key] = {};
  for (const view of VIEWS) {
    await page.setContent(`<!doctype html><html><body style="margin:0">${p.fn(CONCEPTS.black, view)}</body></html>`);
    const parts = await page.evaluate(() => [...document.querySelectorAll('[data-part]')].map((el) => {
      const r = el.getBoundingClientRect(), t = el.querySelector('text'), inner = el.lastElementChild.getBoundingClientRect();
      const tr = t ? t.getBoundingClientRect() : null;
      return { part: el.dataset.part, x: r.x, y: r.y, w: r.width, h: r.height, tx: tr && tr.x + tr.width / 2, ty: tr && tr.y + tr.height / 2, iw: inner.width, ih: inner.height };
    }));
    const ORDER = ['crest', 'warWide', 'yac', 'axWord', 'sash', 'sashSide', 'ccPanel', 'ccEmblem', 'ccWord', 'crownBand', 'sideCrown'];
    PLACE[p.key][view] = parts.sort((a, b) => ORDER.indexOf(a.part) - ORDER.indexOf(b.part));
  }
}
BUILD.print = false;

const k = (cut) => PX_PER_CM[cut];
const cm = (v, cut) => (v / k(cut)).toFixed(1);
// numbered rows for one cut: one pin per placement, shared numbering across the four views
function rowsFor(cut) {
  const rows = [], kk = k(cut), wb = WB_SEAM[cut];
  const sash = { 'fight-short': { w: 112, font: 0.42, ang: 58 }, compression: { w: 90, font: 0.42, ang: 72 } }[cut];
  for (const view of VIEWS) {
    const side = view.startsWith('side');
    const seen = new Set();
    for (const q of PLACE[cut][view]) {
      if (q.part === 'crownBand' && seen.has('crownBand')) continue; // one row for the pair
      seen.add(q.part);
      const cx = q.x + q.w / 2, cy = q.y + q.h / 2;
      let size, pos, pin = [cx, cy];
      if (q.part === 'sash') {
        pin = [q.tx, q.ty];
        const leg = view === 'back' ? "back of wearer's left leg" : "front of wearer's left leg";
        size = `Band ${cm(sash.w, cut)} cm + 0.3 cm keylines; text ${(sash.w * sash.font * 11.4 / kk).toFixed(1)} cm long`;
        pos = `${leg}, rising ${sash.ang}° from the hem to the outer side seam; text centre ${cm(Math.abs(q.tx - 1000), cut)} cm from CF, ${cm(q.ty - wb, cut)} cm below the waistband seam`;
      } else if (q.part === 'sashSide') {
        size = 'Continues the sash';
        pos = 'Spear tips stop either side of the AX wordmark, see artwork';
        pin = [side && view === 'side-sash' ? 1000 : cx, cy];
      } else if (['crownBand', 'ccWord', 'ccPanel', 'ccEmblem', 'sideCrown'].includes(q.part)) {
        size = q.part === 'crownBand' ? `${cm(q.w, cut)} × ${cm(q.h, cut)} cm each`
          : q.part === 'ccPanel' ? `Panel ${cm(q.w, cut)} cm wide, full waistband height; emblem ${cm(q.iw, cut)} × ${cm(q.ih, cut)} cm`
          : `${cm(q.w, cut)} × ${cm(q.h, cut)} cm`;
        pos = q.part === 'crownBand' ? 'Either side of CF, centred on the waistband height' : side ? 'Centred on the side of the waistband' : 'Centred on CF, on the waistband';
        if (q.part === 'crownBand') pin = [q.x + q.w / 2, cy];
      } else if (side) {
        const ref = SIDE_REF[cut], sx = view === 'side-wordmark' ? W - ref.x : ref.x;
        const back = view === 'side-wordmark' ? cx < sx : cx > sx; // side views: front is to the left on the left side, right on the right side
        const off = Math.abs(cx - sx) / kk;
        size = `${cm(q.h, cut)} cm long × ${cm(q.w, cut)} cm; runs vertically, reads bottom to top`;
        pos = `${off < 1 ? 'Centred on the side' : `Centre ${off.toFixed(1)} cm ${back ? 'behind' : 'in front of'} the ${cut === 'fight-short' ? 'side seam' : 'side centre line'}`}; top ${cm(q.y - ref.y, cut)} cm below the waistband`;
      } else {
        const dx = (cx - 1000) / kk;
        const wearerLeft = view === 'back' ? dx < 0 : dx > 0;
        size = `${cm(q.w, cut)} × ${cm(q.h, cut)} cm`;
        pos = `${Math.abs(dx) < 0.3 ? 'Centred on CF' : `Centre ${Math.abs(dx).toFixed(1)} cm from CF on the wearer's ${wearerLeft ? 'left' : 'right'}${view === 'back' ? ' (back of leg)' : ''}`}; top edge ${cm(q.y - wb, cut)} cm below the waistband seam`;
      }
      rows.push({ view, part: q.part, size, pos, pin });
    }
  }
  return rows.map((r, i) => ({ ...r, n: i + 1 }));
}
const ROWS = { 'fight-short': rowsFor('fight-short'), compression: rowsFor('compression') };

// ------------------------------------------------------------------ images
const S = (p) => JSON.stringify(p);
execFileSync('python3', ['-c', `
import sys, os
from PIL import Image
import json
prod, out = sys.argv[1], sys.argv[2]
sizes = {}
for f in sorted(os.listdir(os.path.join(prod, 'mockups/cutouts'))):
    im = Image.open(os.path.join(prod, 'mockups/cutouts', f)).convert('RGBA')
    im = im.crop(im.getchannel('A').getbbox())
    bg = Image.new('RGB', im.size, (255, 255, 255)); bg.paste(im, (0, 0), im)
    s = 0.45; size = (round(bg.width * s), round(bg.height * s))
    bg.resize(size, Image.LANCZOS).save(os.path.join(out, 'mock_' + f[:-4] + '.jpg'), quality=88)
    if f.endswith('_Front.png'): im.resize(size, Image.LANCZOS).save(os.path.join(out, 'alpha_' + f))
    sizes[f[:-4]] = size
for f in sorted(os.listdir(os.path.join(prod, 'preview'))):
    Image.open(os.path.join(prod, 'preview', f)).convert('RGB').save(os.path.join(out, 'prev_' + f[:-4] + '.jpg'), quality=88)
json.dump(sizes, open(os.path.join(out, 'sizes.json'), 'w'))
`, PROD, THUMB]);
const TSIZE = JSON.parse(fs.readFileSync(path.join(THUMB, 'sizes.json'), 'utf8'));
// image height (mm) on a shared scale: the tallest view of the style gets maxMm
const hMm = (code, view, maxMm, maxWmm = 58) => {
  const sz = VIEWS.map((v) => TSIZE[`${code}_${VIEW_NAME[v]}`]);
  const mmPerPx = Math.min(maxMm / Math.max(...sz.map((z) => z[1])), maxWmm / Math.max(...sz.map((z) => z[0])));
  return (TSIZE[`${code}_${VIEW_NAME[view]}`][1] * mmPerPx).toFixed(1);
};
const b64 = (p) => `data:image/${p.endsWith('.png') ? 'png' : 'jpeg'};base64,${fs.readFileSync(p).toString('base64')}`;
const mock = (code, view) => b64(path.join(THUMB, `mock_${code}_${VIEW_NAME[view]}.jpg`));
const prev = (code, view) => b64(path.join(THUMB, `prev_${code}_${VIEW_NAME[view]}.jpg`));
const svgOf = (logo, w, h) => {
  const [x0, y0, x1, y1] = logo.box;
  return `<svg viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" ${w ? `width="${w}"` : ''} ${h ? `height="${h}"` : ''} style="display:block">${logo.svg}</svg>`;
};

// ------------------------------------------------------------------ pages
const CSS = `
  @page{size:297mm 210mm;margin:0}
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:Inter,sans-serif;color:#151515;-webkit-font-smoothing:antialiased;font-size:10.5px;line-height:1.45}
  .page{width:297mm;height:210mm;padding:13mm 14mm 11mm;position:relative;page-break-after:always;overflow:hidden;background:#fff}
  .hd{position:absolute;top:6mm;left:14mm;right:14mm;display:flex;justify-content:space-between;font:600 8px/1 Inter;letter-spacing:.18em;text-transform:uppercase;color:#8a8a8a}
  .ft{position:absolute;bottom:5.5mm;left:14mm;right:14mm;display:flex;justify-content:space-between;font:500 8px/1 Inter;color:#9a9a9a}
  .kick{font:700 9px/1 Inter;letter-spacing:.24em;text-transform:uppercase;color:${WAR_RED};margin-bottom:6px}
  h1{font:900 25px/1.05 'Inter Display',Inter;text-transform:uppercase;letter-spacing:-.005em;margin-bottom:4px}
  h2{font:800 12px/1.2 'Inter Display',Inter;text-transform:uppercase;letter-spacing:.08em;margin:12px 0 6px}
  .lead{font:500 11.5px/1.5 Inter;color:#444;max-width:205mm}
  table{border-collapse:collapse;width:100%}
  th{font:700 8.5px/1.2 Inter;letter-spacing:.12em;text-transform:uppercase;color:#6a6a6a;text-align:left;padding:5px 7px;border-bottom:1.5px solid #151515}
  td{padding:5px 7px;border-bottom:1px solid #e2e2e0;vertical-align:top}
  td.n,th.n{text-align:right;font-variant-numeric:tabular-nums}
  tr.tot td{font-weight:800;border-top:1.5px solid #151515;border-bottom:none}
  .num{display:inline-flex;align-items:center;justify-content:center;width:17px;height:17px;border-radius:50%;background:${WAR_RED};color:#fff;font:800 9px/1 Inter;flex:none}
  .pin{position:absolute;transform:translate(-50%,-50%);box-shadow:0 0 0 2px #fff,0 2px 5px rgba(0,0,0,.35)}
  .grid{display:grid;gap:6mm}
  .card{border:1px solid #e2e2e0;border-radius:3px;padding:3mm;background:#fafaf9}
  .cap{font:800 9px/1 Inter;letter-spacing:.14em;text-transform:uppercase;text-align:center;margin-top:6px}
  .capn{font:500 8.5px/1.3 Inter;color:#777;text-align:center;margin-top:3px}
  .sw{display:inline-block;width:13px;height:13px;border-radius:2px;border:1px solid rgba(0,0,0,.18);vertical-align:-2px;margin-right:5px}
  .tag{display:inline-block;font:700 8px/1 Inter;letter-spacing:.12em;text-transform:uppercase;padding:3px 5px;border-radius:2px;background:#151515;color:#fff}
  .tbc{background:#fff4d6;color:#7a5600}
  ul{padding-left:14px} li{margin:2px 0}
  .red{color:${WAR_RED}}
  .pt td,.pt th{padding:2.6px 5px}
  .mono{font-family:'DejaVu Sans Mono',monospace;font-size:9.5px}
`;
let pageNo = 0;
const pages = [];
const pageHtml = (body, { dark = false } = {}) => {
  pageNo += 1;
  return `<section class="page" style="${dark ? 'background:#121212;color:#f4f4f2' : ''}">
    <div class="hd"><span>WAR FC × CAGECRAFT · Fight shorts tech pack</span><span>Ref ${REF} · Rev A · ${DATE}</span></div>
    ${body}
    <div class="ft"><span>CAGECRAFT Fightwear · production artwork for supplier use only</span><span>Page ${pageNo} / {{TOTAL}}</span></div>
  </section>`;
};

// 1. cover
const WAR_COVER = svgOf(warLogo({ red: WAR_RED, white: WHITE }, ['Crown', 'WAR', 'FIGHTING_CHAMPIONSHIPS']), 300);
pages.push(pageHtml(`
  <div style="display:flex;height:100%;gap:10mm;align-items:stretch">
    <div style="flex:0 0 104mm;display:flex;flex-direction:column;justify-content:space-between;padding:6mm 0 4mm">
      <div>${WAR_COVER}
        <div style="margin-top:12mm" class="kick">Production tech pack</div>
        <div style="font:900 34px/1.02 'Inter Display';text-transform:uppercase">Official<br>fight shorts</div>
        <div style="margin-top:6mm;font:500 12px/1.55 Inter;color:#c9c9c7">Two cuts on the supplier's standard templates, each in two colourways. Fully sublimated, with no custom sizing.</div>
      </div>
      <table style="color:#f4f4f2">
        ${[['Client', 'WAR Fighting Championships'], ['Prepared by', 'CAGECRAFT Fightwear'], ['Order ref', `${REF} (Rev A)`], ['Date', DATE], ['Quantity', '68 pairs · 4 styles × 17'], ['Print method', 'Full sublimation, all panels + waistband']]
          .map(([a, b]) => `<tr><td style="border-color:#2c2c2c;color:#9a9a9a;width:32mm">${a}</td><td style="border-color:#2c2c2c;font-weight:600">${b}</td></tr>`).join('')}
      </table>
    </div>
    <div style="flex:1;display:grid;grid-template-columns:1fr 1fr;grid-template-rows:1fr 1fr;gap:4mm;padding:4mm 0">
      ${STYLES.map((s) => `<div style="background:#1a1a1a;border-radius:3px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:3mm">
        <img src="${b64(path.join(THUMB, `alpha_${s.code}_Front.png`))}" style="height:62mm;object-fit:contain">
        <div class="cap" style="color:#f4f4f2">${s.code}</div><div class="capn" style="color:#9a9a9a">${PRODUCT_NAME[s.p.key]} · ${s.c.label}</div></div>`).join('')}
    </div>
  </div>`, { dark: true }));

// 2. order + size breakdown
const tot = Object.fromEntries(SIZES.map((s) => [s, PER_STYLE[s] * STYLES.length]));
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
pages.push(pageHtml(`
  <div class="kick">01 · Order</div><h1>Quantities and size breakdown</h1>
  <p class="lead">68 pairs in total: 17 of each of the 4 styles, all with the same size split. Every size uses the supplier's standard template sizing, with no custom grading.</p>
  <h2>Order by style</h2>
  <table>
    <tr><th>Style code</th><th>Product</th><th>Template</th><th>Colourway</th>${SIZES.map((s) => `<th class="n">${s}</th>`).join('')}<th class="n">Total</th></tr>
    ${STYLES.map((s) => `<tr><td style="font-weight:700">${s.code}</td><td>${PRODUCT_NAME[s.p.key]}</td><td>${TEMPLATE[s.p.key].name} (${TEMPLATE[s.p.key].inseam} inseam)</td><td>${s.c.label}</td>${SIZES.map((z) => `<td class="n">${PER_STYLE[z]}</td>`).join('')}<td class="n" style="font-weight:700">${sum(PER_STYLE)}</td></tr>`).join('')}
    <tr class="tot"><td colspan="4">Total</td>${SIZES.map((z) => `<td class="n">${tot[z]}</td>`).join('')}<td class="n">${sum(tot)}</td></tr>
  </table>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10mm;margin-top:4mm">
    <div><h2>How the numbers add up</h2>
      <table>
        <tr><td>Fights per event</td><td class="n">14</td></tr>
        <tr><td>Fighters (pairs of shorts) per event</td><td class="n">28</td></tr>
        <tr><td>Two events</td><td class="n">56</td></tr>
        <tr><td>Buffer: 1 × S, M, L in each of the 4 styles</td><td class="n">12</td></tr>
        <tr class="tot"><td>Order total</td><td class="n">68</td></tr>
      </table></div>
    <div><h2>Per style (×4 styles)</h2>
      <table>
        <tr><th>Size</th><th>Fighter weights</th><th class="n">Events</th><th class="n">Buffer</th><th class="n">Per style</th></tr>
        ${[['S', '56–61 kg'], ['M', '66–70 kg'], ['L', '74–77 kg'], ['XL', '93 kg']].map(([z, wt]) => `<tr><td style="font-weight:700">${z}</td><td>${wt}</td><td class="n">${EVENT_RUN[z]}</td><td class="n">${BUFFER[z]}</td><td class="n" style="font-weight:700">${PER_STYLE[z]}</td></tr>`).join('')}
        <tr class="tot"><td colspan="2">Per style</td><td class="n">${sum(EVENT_RUN)}</td><td class="n">${sum(BUFFER)}</td><td class="n">${sum(PER_STYLE)}</td></tr>
      </table>
      <p style="margin-top:5px;color:#666;font-size:9px">Each colour gets one pair per bout (one corner each), split evenly between the two cuts. Sizes come from the event 1 fight card.</p></div>
  </div>`));

// 3. style overview
pages.push(pageHtml(`
  <div class="kick">02 · Styles</div><h1>The four styles</h1>
  <p class="lead">One design in two colourways (Black Corner and White Corner), each on two cuts. The artwork, logo positions and waistband are the same on both colourways of a cut. Only the colours change.</p>
  <div class="grid" style="grid-template-columns:repeat(4,1fr);margin-top:6mm">
    ${STYLES.map((s) => `<div class="card" style="padding:2mm">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1mm;background:#fff">
        <img src="${mock(s.code, 'front')}" style="width:100%;height:50mm;object-fit:contain"><img src="${mock(s.code, 'back')}" style="width:100%;height:50mm;object-fit:contain">
      </div>
      <div class="cap">${s.code}</div><div class="capn">${PRODUCT_NAME[s.p.key]} · ${s.c.label}<br>${TEMPLATE[s.p.key].name} · ${TEMPLATE[s.p.key].inseam}</div>
      <table style="margin-top:3mm;font-size:9px">${SIZES.map((z) => `<tr><td>${z}</td><td class="n">${PER_STYLE[z]}</td></tr>`).join('')}<tr class="tot"><td>Total</td><td class="n">17</td></tr></table>
    </div>`).join('')}
  </div>`));

// 4-5. construction
const TPL_FS = b64(path.join(ROOT, 'assets/src/supplier/template-fight-short-non-velcro-curved-shorter-4.5in.png'));
const construction = (cut) => {
  const t = TEMPLATE[cut], fsCut = cut === 'fight-short';
  const spec = fsCut ? [
    ['Template', `${t.name} (${t.inseam} / ${t.inseamCm} inseam), ${t.cn}. Use the supplier's standard pattern and size chart.`],
    ['Fabric', "Supplier's standard fight-short fabric for this template (white base for sublimation). <span class=\"tag tbc\">Confirm</span> composition and GSM."],
    ['Print', 'Full sublimation on every panel: front, back and both sides. The waistband and front waist panel are also printed. Artwork bleeds past every seam line.'],
    ['Waistband', 'Full elastic waistband per template, printed with the waistband artwork: #0F0F0F ground, red rules and spears, white crowns. Inner drawcord per template, black.'],
    ['Front waist panel', 'Keep the template\'s front panel (the rectangle at CF of the waistband). Print it #141414 with the white CAGECRAFT emblem (pin on the placement page).'],
    ['J-stitch fly', '<b>Omit.</b> The faux-fly J-stitch would cut through the WAR crest. Keep the CF seam and print the crest across it, aligned.'],
    ['Side splits', 'Curved side splits per template. The artwork runs into the split edges and the PROVE YOU BELONG sash ends at the hem.'],
    ['Thread', 'Tone-on-tone: black on Black Corner (BLK), white on White Corner (WHT).'],
  ] : [
    ['Template', `${t.name} (${t.inseam} / ${t.inseamCm} inseam), ${t.cn}. Use the supplier's standard pattern and size chart.`],
    ['Fabric', "Supplier's standard compression fabric for this template (white base for sublimation). <span class=\"tag tbc\">Confirm</span> composition and GSM."],
    ['Print', 'Full sublimation on every panel, including the curved front and back panels, the side panels, the hem bands and the waistband. Artwork bleeds past every seam line.'],
    ['Waistband', 'Plain waistband per template, printed: #0F0F0F ground, red rules and spears, white crowns. The CAGECRAFT emblem is printed on the band at front centre and the CAGECRAFT wordmark at back centre. There is no separate waist panel.'],
    ['Panel seams', 'Curved front and back panel seams per template (flatlock). The WAR crest crosses both front panel seams and the back YAC logo crosses the right back panel seam. Engineer the print so it lines up across each seam.'],
    ['Hem', 'Hem bands per template, printed with the leg artwork (the sash runs into the hem band). Leg gripper per template.'],
    ['Thread', 'Tone-on-tone: black on Black Corner (BLK), white on White Corner (WHT).'],
  ];
  const img = fsCut
    ? `<img src="${TPL_FS}" style="width:100%;height:58mm;object-fit:contain"><div class="capn">Supplier template · ${t.name} (${t.inseam})</div>`
    : `<div style="height:58mm;display:flex;align-items:center;justify-content:center;padding:4mm"><div style="font:600 10px/1.45 Inter;color:#777;text-align:center">Supplier template<br><b style="color:#151515">${t.name} (${t.inseam})</b><br>${t.cn}<br><br>Front and back views with curved front and back panel seams, a plain waistband and hem bands. Template image as supplied with this order.</div></div>`;
  return pageHtml(`
    <div class="kick">03 · Construction</div><h1>${PRODUCT_NAME[cut]}: ${t.name}</h1>
    <p class="lead">Styles ${STYLES.filter((s) => s.p.key === cut).map((s) => `<b>${s.code}</b>`).join(' and ')}. Build to the supplier's standard template. The only construction change is listed below${fsCut ? ' (no J-stitch)' : ''}.</p>
    <div style="display:grid;grid-template-columns:62mm 1fr;gap:8mm;margin-top:5mm">
      <div>
        <div class="card" style="background:#fff">${img}</div>
        <div class="grid" style="grid-template-columns:1fr 1fr;gap:2mm;margin-top:3mm">
          <div class="card" style="padding:1mm;background:#fff"><img src="${mock(`WFC-${CODE[cut]}-BLK`, 'front')}" style="width:100%;height:30mm;object-fit:contain"></div>
          <div class="card" style="padding:1mm;background:#fff"><img src="${mock(`WFC-${CODE[cut]}-BLK`, 'back')}" style="width:100%;height:30mm;object-fit:contain"></div>
        </div><div class="capn">Our flat drawing on this template (BLK shown)</div>
      </div>
      <table>${spec.map(([a, b]) => `<tr><td style="width:36mm;font-weight:700">${a}</td><td>${b}</td></tr>`).join('')}</table>
    </div>`);
};
pages.push(construction('fight-short'), construction('compression'));

// 6-7. placement pages (one per cut, both colourways)
const placement = (cut) => {
  const code = `WFC-${CODE[cut]}-BLK`, rows = ROWS[cut];
  const imgH = 41; // mm
  const panel = (view) => {
    const cr = CROPS[`${code}_${VIEW_NAME[view]}`];
    const pins = rows.filter((r) => r.view === view).map((r) => {
      const px = ((r.pin[0] - cr.x) / cr.w) * 100, py = ((r.pin[1] - cr.y) / cr.h) * 100;
      return `<span class="num pin" style="left:${px.toFixed(2)}%;top:${py.toFixed(2)}%">${r.n}</span>`;
    }).join('');
    return `<div><div style="position:relative;height:${imgH}mm;aspect-ratio:${cr.w}/${cr.h};margin:0 auto"><img src="${prev(code, view)}" style="width:100%;height:100%;display:block">${pins}</div>
      <div class="cap">${VIEW_LABEL[view]}</div></div>`;
  };
  return pageHtml(`
    <div class="kick">04 · Artwork placement</div><h1>${PRODUCT_NAME[cut]}: logo positions (size M)</h1>
    <div class="grid" style="grid-template-columns:repeat(4,1fr);gap:3mm;margin-top:3mm">${VIEWS.map(panel).join('')}</div>
    <table class="pt" style="margin-top:2mm;font-size:8px;line-height:1.3">
      <tr><th style="width:6mm">#</th><th style="width:19mm">View</th><th style="width:40mm">Element</th><th style="width:40mm">Size (W × H)</th><th>Position</th><th style="width:50mm">Colour BLK / WHT</th></tr>
      ${rows.map((r) => `<tr><td><span class="num" style="width:15px;height:15px;font-size:8px">${r.n}</span></td><td>${VIEW_LABEL[r.view]}</td><td style="font-weight:600">${PART[r.part]}</td><td>${r.size}</td><td>${r.pos}</td><td>${COLOUR_OF[r.part][0]}${COLOUR_OF[r.part][1] === 'Same on both' ? ' (both)' : ` / ${COLOUR_OF[r.part][1]}`}</td></tr>`).join('')}
    </table>
    <p style="margin-top:1.5mm;font-size:7.8px;line-height:1.35;color:#777">Cyan lines are our reading of the template outline and seams. They are guides only and must not be printed. Measurements are for size M, taken from the print files (1:1). Logo sizes are given as drawn; for S, L and XL, scale the artwork with the pattern and keep each logo on the same landmarks (CF, waistband seam, side seam). The all-over streak ground, hip swipe and claw streaks are free artwork and can run to any pattern piece as shown.</p>`);
};
pages.push(placement('fight-short'), placement('compression'));

// 8-11. style pages
for (const s of STYLES) {
  const pal = PALETTE[s.c.key];
  pages.push(pageHtml(`
    <div style="display:flex;justify-content:space-between;align-items:flex-end">
      <div><div class="kick">05 · Style</div><h1>${s.code}</h1><div class="lead">${PRODUCT_NAME[s.p.key]} · ${s.c.label} · ${TEMPLATE[s.p.key].name} (${TEMPLATE[s.p.key].inseam}) · 17 pairs: ${SIZES.map((z) => `${z} ${PER_STYLE[z]}`).join(', ')}</div></div>
    </div>
    <div class="grid" style="grid-template-columns:repeat(4,1fr);gap:3mm;margin-top:5mm">
      ${VIEWS.map((v) => `<div class="card" style="background:#fff;padding:2mm"><div style="height:76mm;display:flex;align-items:center;justify-content:center"><img src="${mock(s.code, v)}" style="height:${hMm(s.code, v, 74)}mm;max-width:100%;object-fit:contain"></div><div class="cap">${VIEW_LABEL[v]}</div><div class="capn mono">${s.code}_${VIEW_NAME[v]}_ART.pdf</div></div>`).join('')}
    </div>
    <h2>Colours</h2>
    <table style="font-size:9.5px">
      ${pal.map(([label, ...hx]) => `<tr><td style="width:88mm">${label}</td><td>${hx.map((h) => `<span style="white-space:nowrap;margin-right:12px"><span class="sw" style="background:${h}"></span><b>${h}</b> <span style="color:#888">RGB ${hex2rgb(h).join('/')}</span></span>`).join('')}</td></tr>`).join('')}
    </table>`));
}

// 12. waistband + sash detail
const wbCrop = (code, view) => {
  const cr = CROPS[`${code}_${VIEW_NAME[view]}`], cut = code.includes('-FS-') ? 'fight-short' : 'compression';
  const top = cut === 'fight-short' ? 600 : 664, bot = cut === 'fight-short' ? 840 : 850;
  const x0 = cut === 'fight-short' ? 470 : 560, x1 = W - x0;
  const sx = ((x0 - cr.x) / cr.w) * 100, sy = ((top - cr.y) / cr.h) * 100;
  const scale = cr.w / (x1 - x0);
  return `<div style="overflow:hidden;position:relative;width:100%;aspect-ratio:${x1 - x0}/${bot - top};border:1px solid #e2e2e0">
    <img src="${prev(code, view)}" style="position:absolute;width:${(scale * 100).toFixed(2)}%;left:${(-sx * scale).toFixed(2)}%;top:${(-((top - cr.y) / (bot - top)) * 100).toFixed(2)}%"></div>`;
};
pages.push(pageHtml(`
  <div class="kick">06 · Details</div><h1>Waistband</h1>
  <p class="lead">The waistband is the same on all four styles: a black ground, two crown bands (red rules, red spear tips, white crown) and CAGECRAFT at CF. The fight short carries the CAGECRAFT emblem on the front waist panel and the wordmark at the back. The compression short has the emblem printed straight onto the band at the front and the wordmark at the back.</p>
  <div class="grid" style="grid-template-columns:1fr 1fr;gap:6mm;margin-top:5mm">
    ${['fight-short', 'compression'].map((cut) => `<div>
      <h2>${PRODUCT_NAME[cut]}</h2>
      ${wbCrop(`WFC-${CODE[cut]}-BLK`, 'front')}<div class="capn" style="margin-bottom:3mm">Front</div>
      ${wbCrop(`WFC-${CODE[cut]}-BLK`, 'back')}<div class="capn">Back</div></div>`).join('')}
  </div>
  <div class="grid" style="grid-template-columns:1fr 1fr;gap:6mm;margin-top:4mm">
    <div><h2>Waistband colours</h2><table style="font-size:9.5px">
      ${[['Ground', '#0F0F0F'], ['Rules + spear tips', WAR_RED], ['Crowns, CAGECRAFT', WHITE], ['Fight short front waist panel', '#141414']].map(([a, h]) => `<tr><td>${a}</td><td><span class="sw" style="background:${h}"></span><b>${h}</b></td></tr>`).join('')}
    </table></div>
    <div><h2>Sash lettering</h2><p>PROVE YOU BELONG is set in Saira Black Italic with 0.12 em tracking. It is supplied outlined in the artwork files, so no font is needed. Do not retype it.</p></div>
  </div>`));

// 13. colour master
const allHex = [];
for (const c of Object.values(PALETTE)) for (const [, ...hx] of c) for (const h of hx) if (!allHex.includes(h)) allHex.push(h);
for (const h of ['#141414']) if (!allHex.includes(h)) allHex.push(h);
pages.push(pageHtml(`
  <div class="kick">07 · Colour</div><h1>Colour specification</h1>
  <p class="lead">Match colours to the HEX / RGB values on the strike-off. The artwork files are RGB. CMYK is a straight conversion for reference only; use your own sublimation profile. WAR red is the client's logo red (CMYK 0/100/100/0, close to PMS 485 C). Please match it closely and send a printed swatch with the strike-off.</p>
  <table style="margin-top:4mm;font-size:9.5px">
    <tr><th style="width:16mm"></th><th>HEX</th><th>RGB</th><th>CMYK (ref.)</th><th>Used on</th></tr>
    ${allHex.map((h) => {
      const used = [];
      for (const [ck, rows] of Object.entries(PALETTE)) for (const [label, ...hx] of rows) if (hx.includes(h)) used.push(`${ck === 'black' ? 'BLK' : 'WHT'}: ${label}`);
      if (h === '#141414') used.push('Fight short front waist panel (both)');
      return `<tr><td><span class="sw" style="background:${h};width:26px;height:14px"></span></td><td style="font-weight:700">${h}</td><td>${hex2rgb(h).join(' / ')}</td><td>${h === WAR_RED ? '0 / 100 / 100 / 0 (logo spec)' : cmyk(h).join(' / ')}</td><td>${used.join(' · ')}</td></tr>`;
    }).join('')}
  </table>`));

// 14. logos
pages.push(pageHtml(`
  <div class="kick">08 · Artwork</div><h1>Logos and artwork files</h1>
  <p class="lead">Every logo is in the artwork files at its print position. The same logos are also supplied on their own in 02_Logos, as vector PDF and SVG in each colourway used.</p>
  <table style="margin-top:4mm">
    <tr><th>Logo</th><th>Where</th><th>Colourways supplied</th><th>Source</th></tr>
    ${[
      ['WAR FC crest', 'Front centre (both cuts)', 'Red + white (BLK) · red + #151515 (WHT)', "Client's vector logo"],
      ['WAR FC wordmark', 'Back, under the waistband', 'Red + white (BLK) · red + #151515 (WHT)', "Client's vector logo"],
      ['WAR crown', 'Waistband crown bands, sides', 'White', "Client's vector logo"],
      ['Your Automotive Centre', "Back of the wearer's right leg + wearer's right side", 'White (BLK) · #151515 (WHT)', 'Traced from the sponsor\'s PNG <span class="tag tbc">Original needed</span>'],
      ['AX Carpentry wordmark', "Wearer's left side (vertical)", 'White (BLK) · #151515 (WHT)', "Sponsor's vector logo"],
      ['CAGECRAFT emblem', 'Front waistband / waist panel', 'White', 'Traced from our print file'],
      ['CAGECRAFT wordmark', 'Back waistband', 'White', 'Traced from our logo file'],
      ['PROVE YOU BELONG sash', 'Leg sash (front + back) and sides', 'BLK + WHT strips, outlined text', 'Our artwork'],
    ].map((r) => `<tr>${r.map((c, i) => `<td${i === 0 ? ' style="font-weight:700"' : ''}>${c}</td>`).join('')}</tr>`).join('')}
  </table>
  <div class="grid" style="grid-template-columns:repeat(4,1fr);gap:4mm;margin-top:6mm;align-items:center">
    <div class="card" style="background:#121212;height:24mm;display:flex;align-items:center;justify-content:center">${svgOf(warLogo({ red: WAR_RED, white: WHITE }, ['Crown', 'WAR', 'FIGHTING_CHAMPIONSHIPS']), null, 62)}</div>
    <div class="card" style="background:#eeeeec;height:24mm;display:flex;align-items:center;justify-content:center">${svgOf(warLogo({ red: WAR_RED, white: '#151515' }, ['WAR', 'FIGHTING_CHAMPIONSHIPS']), 150)}</div>
    <div class="card" style="background:#121212;height:24mm;display:flex;align-items:center;justify-content:center">${svgOf(yacLogo(WHITE), 130)}</div>
    <div class="card" style="background:#121212;height:24mm;display:flex;align-items:center;justify-content:center">${svgOf(cagecraftLogo(WHITE), 130)}</div>
  </div>`));

// 15. production notes
pages.push(pageHtml(`
  <div class="kick">09 · Production</div><h1>Production notes and approvals</h1>
  <div class="grid" style="grid-template-columns:1fr 1fr;gap:10mm;margin-top:4mm">
    <div>
      <h2>Before bulk</h2>
      <ul>
        <li><b>Digital proof:</b> map the artwork onto your production pattern pieces for each style and send a proof showing every piece (size M) for sign-off.</li>
        <li><b>Strike-off:</b> one printed sample per colourway (BLK + WHT) for colour sign-off, especially WAR red #ED1C24 and the White Corner base #EEEEEC.</li>
        <li><b>Pre-production sample:</b> one sewn size M of each cut before bulk. Check that the logos line up across the seams.</li>
      </ul>
      <h2>Print and tolerances</h2>
      <ul>
        <li>Artwork is 1:1 at size M with bleed past the template outline. Grade it with the pattern for S, L and XL and keep logos on their landmarks.</li>
        <li>Logo placement: ±0.5 cm. Logos must not be cut by a seam allowance or hem turn.</li>
        <li>Engineered print across seams (fight short crest at CF, compression crest at the front panel seams, compression back YAC logo at the right back panel seam): align within ±3 mm.</li>
        <li>Cyan guide lines in the _GUIDE files are not printed. Use the _ART files for production.</li>
        <li>Keep the WAR crest, WAR wordmark and sponsor logos crisp. Do not apply texture or distressing to them beyond what is in the artwork.</li>
      </ul>
    </div>
    <div>
      <h2>To confirm <span class="tag tbc">TBC</span></h2>
      <ul>
        <li>Fabric composition and GSM for both templates.</li>
        <li>Size and care labels: we suggest a printed tagless label inside the back waistband.</li>
        <li>Packaging: individually polybagged, with style code and size on the bag.</li>
        <li>Lead time, ship date and freight to Australia.</li>
        <li>Original vector artwork for Your Automotive Centre (currently traced from the sponsor's PNG). We will supply it if it arrives before the proof.</li>
      </ul>
      <h2>Not included</h2>
      <ul><li>No names, numbers or personalisation.</li><li>No custom sizing: supplier standard size chart only.</li><li>No J-stitch on the fight short.</li></ul>
      <h2>Contact</h2>
      <p>CAGECRAFT Fightwear. Please send all proofs and questions to us, not to the client.</p>
    </div>
  </div>`));

// 16. file index
const fileRows = [
  ['00_Tech-Pack/', 'This document'],
  ['01_Print-Artwork/&lt;style&gt;/&lt;style&gt;_&lt;view&gt;_ART.pdf', 'Print-ready vector artwork, 1:1 at size M, with bleed and no guides'],
  ['01_Print-Artwork/&lt;style&gt;/&lt;style&gt;_&lt;view&gt;_GUIDE.pdf', 'The same with the cyan template outline, seams and label (reference only)'],
  ['01_Print-Artwork/&lt;style&gt;/&lt;style&gt;_&lt;view&gt;_ART.png', '150 dpi raster of the ART file'],
  ['02_Logos/', 'Each logo on its own: vector PDF + SVG, per colourway'],
  ['03_Mockups/', 'Flat-lay mockups of every style and view (JPG)'],
  ['README.txt', 'This index, in short'],
];
pages.push(pageHtml(`
  <div class="kick">10 · Files</div><h1>File index</h1>
  <p class="lead">Styles: ${STYLES.map((s) => `<b>${s.code}</b>`).join(', ')}. Views: Front, Back, Side-Right (wearer's right), Side-Left (wearer's left). That makes ${STYLES.length * VIEWS.length} artwork files of each type.</p>
  <table style="margin-top:4mm">${fileRows.map(([a, b]) => `<tr><td class="mono" style="width:120mm">${a}</td><td>${b}</td></tr>`).join('')}</table>
  <h2>Artwork sizes (1:1, size M, including bleed)</h2>
  <table style="font-size:9px">
    <tr><th>Style</th>${VIEWS.map((v) => `<th>${VIEW_LABEL[v]}</th>`).join('')}</tr>
    ${STYLES.map((s) => `<tr><td style="font-weight:700">${s.code}</td>${VIEWS.map((v) => { const cr = CROPS[`${s.code}_${VIEW_NAME[v]}`]; return `<td>${(cr.w / cr.k).toFixed(1)} × ${(cr.h / cr.k).toFixed(1)} cm</td>`; }).join('')}</tr>`).join('')}
  </table>`));

const html = `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${pages.join('').replaceAll('{{TOTAL}}', String(pageNo))}</body></html>`;
fs.writeFileSync(path.join(THUMB, 'techpack.html'), html);
const pdfPage = await browser.newPage();
await pdfPage.setContent(html, { waitUntil: 'load' });
await pdfPage.pdf({ path: path.join(PROD, 'WAR-FC-Fight-Shorts-Tech-Pack.pdf'), width: '297mm', height: '210mm', printBackground: true, preferCSSPageSize: true });
await browser.close();
fs.writeFileSync(path.join(PROD, 'placements.json'), JSON.stringify(ROWS, null, 1));
console.log('tech pack:', pageNo, 'pages');
