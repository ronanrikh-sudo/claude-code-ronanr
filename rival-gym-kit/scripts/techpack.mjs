// Supplier order forms + tech packs (A4 landscape PDFs). Run after production.mjs and logos.mjs.
//   out/production/Rival-Gym-Fightwear_Order-Form-Tech-Pack.pdf   fightwear supplier (rashguard + MMA shorts), 4 pages
//   out/production/Rival-Gym-Training-Tee_Order-Form-Tech-Pack.pdf tee supplier, 2 pages
// No prices, costs or client contact details: the supplier fills in price, lead time and ship date.
// Logo sizes and positions are measured from the rendered print artwork (out/production/measure.json).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from './pw.mjs';
import { BUILD, PX_PER_CM, SLIT_CM, rgY, shortsGeo } from './garments.mjs';
import { DATE, REV, REF_FW, REF_TEE, SIZES, FW_STYLES, TEE_STYLE, TEE_PRINT, DISPATCH, RED, WHITE, BASE } from './supplier.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PROD = path.join(ROOT, 'out/production');
const THUMB = path.join(PROD, 'thumbs');
fs.mkdirSync(THUMB, { recursive: true });
const M = JSON.parse(fs.readFileSync(path.join(PROD, 'measure.json'), 'utf8'));
const TEE_SIZES = JSON.parse(fs.readFileSync(path.join(PROD, 'tee-art/sizes.json'), 'utf8'));

// ------------------------------------------------------------------ geometry references (size M)
BUILD.supplier = true; BUILD.print = true;
const SG = shortsGeo();
BUILD.print = false;
const RG = { k: PX_PER_CM.rashguard, frontNeck: 678, backNeck: 546, hem: rgY(1889), patTop: rgY(1346), patBot: rgY(1874) };
BUILD.supplier = false;
const MS = { k: PX_PER_CM.shorts, wbSeam: 816 };
const cm = (px, k) => (px / k).toFixed(1);
const part = (name, p) => M.parts[name][p];
const ctr = (q) => [q.x + q.w / 2, q.y + q.h / 2];
const centred = (q, k) => { const off = (q.x + q.w / 2 - 1000) / k; return Math.abs(off) < 0.5 ? 'centred on CF' : `box centre ${Math.abs(off).toFixed(1)} cm ${off < 0 ? 'left' : 'right'} of CF`; };

const rgOval = part('RVL-RG-BLK_Front', 'oval'), rgLock = part('RVL-RG-BLK_Back', 'lockup');
const msOval = part('RVL-MS-BLK_Front', 'oval'), msLock = part('RVL-MS-BLK_Back', 'lockup');
const ROWS = {
  rashguard: [
    { label: 'Rival Gym oval', size: `${cm(rgOval.w, RG.k)} × ${cm(rgOval.h, RG.k)} cm`, pos: `Front, ${centred(rgOval, RG.k)}, top ${cm(rgOval.y - RG.frontNeck, RG.k)} cm below the front neck seam`, pins: [['front', ctr(rgOval)]] },
    { label: 'Back lockup: Rival oval × CAGECRAFT', size: `${cm(rgLock.w, RG.k)} × ${cm(rgLock.h, RG.k)} cm`, pos: `Back, centred on CB, top ${cm(rgLock.y - RG.backNeck, RG.k)} cm below the back neck seam`, pins: [['back', ctr(rgLock)]] },
    { label: 'Hem pattern (red)', size: `${cm(RG.hem - RG.patTop, RG.k)} cm deep`, pos: `Front and back, full width of the body: from ${cm(RG.hem - RG.patBot, RG.k)} cm above the hem up to ${cm(RG.hem - RG.patTop, RG.k)} cm, fading into the black. Not on the sleeves`, pins: [['front', [1000, 1560]], ['back', [1000, 1560]]] },
  ],
  shorts: [
    { label: 'Rival Gym oval', size: `${cm(msOval.w, MS.k)} × ${cm(msOval.h, MS.k)} cm`, pos: `Front, ${centred(msOval, MS.k)}, top ${cm(msOval.y - MS.wbSeam, MS.k)} cm below the waistband seam. Crosses the CF seam`, pins: [['front', ctr(msOval)]] },
    { label: 'Back lockup: CAGECRAFT × RIVAL GYM', size: `${cm(msLock.w, MS.k)} × ${cm(msLock.h, MS.k)} cm`, pos: `Back, centred on CB, top ${cm(msLock.y - MS.wbSeam, MS.k)} cm below the waistband seam`, pins: [['back', ctr(msLock)]] },
    { label: 'Hem pattern (red)', size: `${cm(SG.corner[1] - SG.pTop, MS.k)} cm deep`, pos: `Both legs, front and back, following the hem: from ${cm(SG.corner[1] - SG.pivot[1], MS.k)} cm above the hem up to ${cm(SG.corner[1] - SG.pTop, MS.k)} cm at the side seam, fading into the black`, pins: [['front', [690, 1520]], ['back', [690, 1520]]] },
  ],
};
for (const r of Object.values(ROWS)) r.forEach((row, i) => { row.n = i + 1; });

// ------------------------------------------------------------------ images
execFileSync('python3', ['-c', `
import sys, os, json
from PIL import Image
prod, out = sys.argv[1], sys.argv[2]
crops = {}
for f in sorted(os.listdir(os.path.join(prod, 'mockups/cutouts'))):
    im = Image.open(os.path.join(prod, 'mockups/cutouts', f)).convert('RGBA')
    bb = im.getchannel('A').getbbox(); crops[f[:-4]] = bb
    im = im.crop(bb)
    bg = Image.new('RGB', im.size, (255, 255, 255)); bg.paste(im, (0, 0), im)
    bg.resize((round(bg.width * 0.45), round(bg.height * 0.45)), Image.LANCZOS).save(os.path.join(out, 'mock_' + f[:-4] + '.jpg'), quality=86)
for f in sorted(os.listdir(os.path.join(prod, 'preview'))):
    Image.open(os.path.join(prod, 'preview', f)).convert('RGB').save(os.path.join(out, 'prev_' + f[:-4] + '.jpg'), quality=86)
json.dump(crops, open(os.path.join(out, 'crops.json'), 'w'))
`, PROD, THUMB]);
const MOCK_CROP = JSON.parse(fs.readFileSync(path.join(THUMB, 'crops.json'), 'utf8'));
const b64 = (p, mime = 'image/jpeg') => `data:${mime};base64,${fs.readFileSync(p).toString('base64')}`;
const mock = (name) => b64(path.join(THUMB, `mock_${name}.jpg`));
const prev = (name) => b64(path.join(THUMB, `prev_${name}.jpg`));
const TEMPLATE_IMG = b64(path.join(ROOT, 'assets/src/supplier/template-fight-short-non-velcro-shorter-6in.jpg'), 'image/jpeg');
const teeArt = (view) => fs.readFileSync(path.join(PROD, 'tee-art', `${TEE_SIZES[view].file}.svg`), 'utf8').replace(/^<\?xml[^>]*>\s*/, '').replace(/width="[^"]*" height="[^"]*"/, 'width="100%"');

// ------------------------------------------------------------------ layout
const CSS = `
  @page{size:297mm 210mm;margin:0}
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:Inter,sans-serif;color:#151515;-webkit-font-smoothing:antialiased;font-size:10.5px;line-height:1.45}
  .page{width:297mm;height:210mm;padding:14mm 14mm 11mm;position:relative;page-break-after:always;overflow:hidden;background:#fff}
  .hd{position:absolute;top:6.5mm;left:14mm;right:14mm;display:flex;justify-content:space-between;font:600 8px/1 Inter;letter-spacing:.18em;text-transform:uppercase;color:#8a8a8a}
  .ft{position:absolute;bottom:5.5mm;right:14mm;font:500 8px/1 Inter;color:#9a9a9a}
  .ft2{position:absolute;bottom:5.5mm;left:14mm;font:500 8px/1 Inter;color:#9a9a9a}
  h1{font:900 23px/1.05 'Inter Display',Inter;text-transform:uppercase;margin-bottom:3px}
  h2{font:800 11px/1.2 'Inter Display',Inter;text-transform:uppercase;letter-spacing:.08em;margin:8px 0 5px}
  .lead{font:500 11px/1.5 Inter;color:#444}
  table{border-collapse:collapse;width:100%}
  th{font:700 8px/1.2 Inter;letter-spacing:.12em;text-transform:uppercase;color:#6a6a6a;text-align:left;padding:4px 6px;border-bottom:1.5px solid #151515}
  td{padding:4px 6px;border-bottom:1px solid #e2e2e0;vertical-align:top}
  .n{text-align:right;font-variant-numeric:tabular-nums}
  tr.tot td{font-weight:800;border-top:1.5px solid #151515;border-bottom:none}
  .num{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:50%;background:${RED};color:#fff;font:800 8.5px/1 Inter}
  .pin{position:absolute;transform:translate(-50%,-50%);box-shadow:0 0 0 1.5px #fff,0 2px 4px rgba(0,0,0,.35)}
  .cap{font:800 8.5px/1 Inter;letter-spacing:.14em;text-transform:uppercase;text-align:center;margin-top:4px}
  .sub{text-align:center;font-size:8.5px;color:#666;margin-top:2px}
  .sw{display:inline-block;width:12px;height:12px;border-radius:2px;border:1px solid rgba(0,0,0,.2);vertical-align:-2px;margin-right:4px}
  .card{border:1px solid #e2e2e0;border-radius:3px;padding:2.5mm}
  .kv{display:grid;grid-template-columns:auto 1fr;gap:1.6mm 4mm;font-size:10px;align-content:start}
  .kv span{color:#777;font-weight:600;text-transform:uppercase;letter-spacing:.08em;font-size:8px;padding-top:1px}
  .confirm{border:1.5px solid #151515;border-radius:3px;padding:3mm 4.5mm 4mm}
  .confirm .ch{font:800 10px/1 'Inter Display',Inter;text-transform:uppercase;letter-spacing:.1em}
  .confirm .lines{display:grid;grid-template-columns:1fr 1fr;gap:0 9mm}
  .fl{display:flex;gap:3mm;align-items:flex-end;margin-top:4.2mm;font-size:10px}
  .fl span{white-space:nowrap;font-weight:600}.fl i{flex:1;border-bottom:1px solid #9a9a9a;height:1px}
  .change{border:2px solid ${RED};border-radius:3px;padding:2.5mm 3mm}
  .change .ch{font:900 10px/1 'Inter Display',Inter;text-transform:uppercase;letter-spacing:.1em;color:${RED}}
  ul{padding-left:13px} li{margin:2px 0}
`;
const makeDoc = (title, ref, rev) => {
  const pages = [];
  return {
    pages,
    add(body) {
      pages.push(`<section class="page"><div class="hd"><span>${title}</span><span>Ref ${ref} · Rev ${rev} · ${DATE}</span></div>${body}
        <div class="ft2">CAGECRAFT Fightwear · confidential artwork, for this order only</div><div class="ft">Page ${pages.length + 1} / {{TOTAL}}</div></section>`);
    },
    html() { return `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${pages.join('').replaceAll('{{TOTAL}}', String(pages.length))}</body></html>`; },
  };
};
const sum = (a) => a.reduce((x, y) => x + y, 0);
const sizeHead = SIZES.map((z) => `<th class="n">${z}</th>`).join('');
const confirm = (lines) => `<div class="confirm"><div class="ch">Supplier to confirm</div><div class="lines">${lines.map((l) => `<div class="fl"><span>${l}</span><i></i></div>`).join('')}</div></div>`;
const panel = (name, rows, view, h) => {
  const cr = M.crops[name];
  const pins = rows.flatMap((r) => r.pins.filter(([v]) => v === view).map(([, [x, y]]) =>
    `<span class="num pin" style="left:${(((x - cr.x) / cr.w) * 100).toFixed(2)}%;top:${(((y - cr.y) / cr.h) * 100).toFixed(2)}%">${r.n}</span>`)).join('');
  return `<div><div style="position:relative;height:${h}mm;aspect-ratio:${cr.w}/${cr.h};margin:0 auto"><img src="${prev(name)}" style="width:100%;height:100%;display:block">${pins}</div><div class="cap">${view === 'front' ? 'Front' : 'Back'}</div></div>`;
};
const placeTable = (rows) => `<table style="font-size:9.5px">
  <tr><th style="width:7mm">#</th><th style="width:58mm">Print</th><th style="width:30mm">Size (M)</th><th>Position (size M)</th></tr>
  ${rows.map((r) => `<tr><td><span class="num">${r.n}</span></td><td style="font-weight:700">${r.label}</td><td>${r.size}</td><td>${r.pos}</td></tr>`).join('')}</table>`;

// ================================================================== FIGHTWEAR
const fw = makeDoc('Rival Gym fightwear · order form + tech pack', REF_FW, REV.fw);
const fwTotal = sum(FW_STYLES.map((s) => s.qty));
fw.add(`
  <h1>Order form · Rival Gym fightwear</h1>
  <p class="lead">${fwTotal} pieces in 2 styles, fully sublimated on your standard templates and size chart (no custom sizing). Print artwork is in the zip.
    <b style="color:${RED}">Rev B: the MMA shorts move to your NON VELCRO SHORTER CUT (6" inseam), with a straight side slit added. Replaces Rev A (4.5" curved cut). Rashguard unchanged.</b></p>
  <div style="display:grid;grid-template-columns:1fr 1fr 74mm;gap:5mm;margin-top:4.5mm">
    ${FW_STYLES.map((s) => `<div class="card">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:2mm"><img src="${mock(`${s.code}_Front`)}" style="width:100%;height:50mm;object-fit:contain"><img src="${mock(`${s.code}_Back`)}" style="width:100%;height:50mm;object-fit:contain"></div>
      <div class="cap">${s.code}</div><div class="sub">${s.name} · front and back</div></div>`).join('')}
    <div class="kv" style="padding-top:1mm">
      <span>Buyer</span><b>CAGECRAFT Fightwear</b>
      <span>Order ref</span><b>${REF_FW}</b>
      <span>Date</span><b>${DATE}</b>
      <span>Print</span><b>Full sublimation</b>
      <span>Fabric</span><b>Rashguard: 85% polyester / 15% spandex (as our Legacy). Shorts: your standard fight-short fabric, black</b>
      <span>Sizes</span><b>Your standard size charts</b>
      <span>Target</span><b>${DISPATCH}</b>
    </div>
  </div>
  <table style="margin-top:5mm">
    <tr><th>Style</th><th>Product</th><th>Template</th><th>Colourway</th>${sizeHead}<th class="n">Total</th></tr>
    ${FW_STYLES.map((s) => `<tr><td style="font-weight:700">${s.code}</td><td>${s.name}</td><td>${s.template}</td><td>${s.colour}</td>${s.sizes.map((n) => `<td class="n">${n}</td>`).join('')}<td class="n" style="font-weight:700">${s.qty}</td></tr>`).join('')}
    <tr class="tot"><td colspan="4">Total</td>${SIZES.map((z, i) => `<td class="n">${sum(FW_STYLES.map((s) => s.sizes[i]))}</td>`).join('')}<td class="n">${fwTotal}</td></tr>
  </table>
  <div style="margin-top:5mm">${confirm(['Unit price RVL-RG-BLK', 'Unit price RVL-MS-BLK', 'Shorts fabric + GSM', 'Lead time', 'Ship date', 'Confirmed by / date'])}</div>`);

// rashguard
const rgNotes = [
  'Template: <b>your standard short-sleeve rashguard</b>, the same one as our CAGECRAFT Legacy rashguard: raglan sleeves, flatlock seams, mesh underarm panels, anti-slip gripper at the hem.',
  'Fabric: 85% polyester / 15% spandex, as the Legacy. Black base, fully sublimated.',
  'Size chart: your standard (Legacy) chart. Artwork is drawn on M: 45.5 cm half-chest, 69.5 cm body length.',
  'Sleeves and mesh underarm panels: plain black.',
  'Neck binding, inside neck print / label: as our usual CAGECRAFT orders.',
  'Thread: black.',
];
fw.add(`
  <h1>Rashguard · RVL-RG-BLK</h1>
  <p class="lead">Print positions at size M. Cyan lines are guides only (outline, raglan seams, neck, dashed = mesh underarm panels).</p>
  <div style="display:grid;grid-template-columns:auto auto 1fr;gap:5mm;margin-top:3mm;align-items:start">
    ${panel('RVL-RG-BLK_Front', ROWS.rashguard, 'front', 96)}${panel('RVL-RG-BLK_Back', ROWS.rashguard, 'back', 96)}
    <div><h2 style="margin-top:0">Build</h2><ul style="font-size:9.5px">${rgNotes.map((n) => `<li>${n}</li>`).join('')}</ul></div>
  </div>
  <div style="margin-top:4mm">${placeTable(ROWS.rashguard)}</div>`);

// MMA shorts
const slitCm = SLIT_CM, inch = (slitCm / 2.54).toFixed(1);
const msNotes = [
  'Template: <b>NON VELCRO SHORTER CUT, 6" inseam</b> (size M), square hem corners. Standard fit, your size chart. <b>Replaces the 4.5" curved cut in Rev A.</b>',
  `<b>Change: add a straight side slit.</b> Your template has none. Keep the square hem corners and open each side seam for about ${slitCm} cm (${inch}") up from the hem, finished like your NON VELCRO STRAIGHT CUT. Bar-tack the top of each slit.`,
  'Waistband: as the template (elastic, flat front panel, drawcord inside), <b>solid black, no print</b>.',
  '<b>No J-stitch</b> faux fly (as your template): keep the front clear for the RIVAL oval.',
  'The oval crosses the CF seam: line the print up across it within 3 mm.',
  'Hem: straight, double-needle. The artwork keeps 1.5 cm of black above the hem for the hem turn.',
  'Thread: black.',
];
// straight-slit detail: a line drawing in the style of the supplier's template sheets
const SLIT_DIAGRAM = (() => {
  const ink = '#151515', t = (x, y, txt, o = {}) => `<text x="${x}" y="${y}" text-anchor="${o.a || 'start'}" font-family="Inter" font-weight="${o.w || 700}" font-size="${o.s || 12}" fill="${o.c || ink}">${txt}</text>`;
  return `<svg viewBox="0 0 300 250" style="width:100%;display:block">
    <path d="M112,14 L102,134 L118,206 L282,218 L290,14" fill="#fff" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M112,14 L290,14" stroke="#bbb" stroke-width="1.5" stroke-dasharray="5 4"/>
    <path d="M102,134 L94,204 L118,206 Z" fill="#dcdcdc" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M102,134 L118,206" stroke="${ink}" stroke-width="2.4"/>
    <g stroke="${ink}" stroke-width="1.4" stroke-dasharray="4 3" fill="none"><path d="M124,197 L280,208"/><path d="M125,189 L280,200"/><path d="M110,141 L122,189"/></g>
    <path d="M99,134 L114,135.2" stroke="${RED}" stroke-width="5" stroke-linecap="round"/>
    <g stroke="${RED}" stroke-width="2.2"><path d="M74,134 L74,205 M66,134 L82,134 M66,205 L82,205"/></g>
    ${t(62, 166, `${SLIT_CM} cm`, { a: 'end', s: 15, w: 800, c: RED })}${t(62, 182, `(${(SLIT_CM / 2.54).toFixed(1)}")`, { a: 'end', s: 11, w: 700, c: RED })}
    ${t(124, 118, 'bar-tack', { s: 11, c: RED })}<path d="M122,114 L112,128" stroke="${RED}" stroke-width="1.4"/>
    ${t(160, 176, 'double-needle hem', { s: 11, w: 600 })}
    ${t(150, 240, 'square corner + straight slit', { a: 'middle', s: 12, w: 800, c: RED })}
    ${t(200, 72, 'leg panel', { a: 'middle', s: 11, w: 500, c: '#888' })}</svg>`;
})();
fw.add(`
  <h1>MMA shorts · RVL-MS-BLK</h1>
  <p class="lead">Print positions at size M on your NON VELCRO SHORTER CUT (6"), drawn with the added side slits. Cyan lines are guides only (outline, waistband seam, front waist panel, dashed = CF seam and slits).</p>
  <div style="display:grid;grid-template-columns:auto auto 1fr;gap:5mm;margin-top:3mm;align-items:start">
    ${panel('RVL-MS-BLK_Front', ROWS.shorts, 'front', 74)}${panel('RVL-MS-BLK_Back', ROWS.shorts, 'back', 74)}
    <div class="change"><div class="ch">Change to your template</div>
      <div style="display:grid;grid-template-columns:0.8fr 1.2fr;gap:3mm;margin-top:2mm;align-items:end">
        <div><img src="${TEMPLATE_IMG}" style="width:100%;display:block"><div class="sub">Base: your template</div></div>
        <div>${SLIT_DIAGRAM}<div class="sub" style="color:${RED};font-weight:700">Add: straight side slit (template has none).</div></div>
      </div></div>
  </div>
  <div style="display:grid;grid-template-columns:1fr 100mm;gap:6mm;margin-top:3mm">
    <div>${placeTable(ROWS.shorts)}</div>
    <div><h2 style="margin-top:0">Build</h2><ul style="font-size:9.3px">${msNotes.map((n) => `<li>${n}</li>`).join('')}</ul></div>
  </div>`);

// colours + notes
const sw = ([label, h]) => `<span style="white-space:nowrap;margin-right:16px"><span class="sw" style="background:${h}"></span>${label} <b>${h}</b></span>`;
fw.add(`
  <h1>Colours and notes</h1>
  <table style="margin-top:4mm">
    <tr><td style="width:46mm;font-weight:700">Both styles</td><td>${[['Black base', BASE], ['Rival red: pattern, RIVAL', RED], ['White: oval ring, GYM, CAGECRAFT', WHITE]].map(sw).join('')}</td></tr>
    <tr><td style="font-weight:700">Shorts waistband</td><td>Solid black, no print</td></tr>
  </table>
  <p style="margin-top:2mm;color:#666;font-size:9px">Match to HEX on the strike-off. Rival red is the client's logo red. The hem pattern fades from red into the black base (no transparency in the files).</p>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10mm;margin-top:3mm">
    <div><h2>Before bulk</h2><ul>
      <li>Digital proof of the artwork on your pattern pieces, size M, for both styles.</li>
      <li>Strike-off for colour sign-off (Rival red on black).</li>
      <li>One sewn sample of each style. On the shorts, check the 6" inseam and the side slits.</li></ul>
      <h2>Print</h2><ul>
      <li>Print from the <b>_ART</b> files: 1:1 at size M, 2 cm bleed past the outline. Grade with your pattern for XS–3XL and keep logos on their landmarks (CF, neck seam, waistband seam).</li>
      <li>Cyan lines in the _GUIDE files are guides only. Do not print them.</li>
      <li>Logos must not fall into seam allowances or the hem turn. The shorts oval crosses the CF seam: line it up within 3 mm.</li>
      <li>The hem pattern is also supplied on its own (02_Logos) if you prefer to lay it onto your pattern pieces.</li></ul></div>
    <div><h2>Please confirm</h2><ul>
      <li>Unit prices, fabric and GSM (shorts), lead time and ship date: see the order form. Target: ${DISPATCH.toLowerCase()}.</li>
      <li>Size/care labels and packaging: polybag per piece, style code + size on the bag.</li></ul>
      <h2>Files (zip)</h2><ul>
      <li><b>00_Order-Form-Tech-Pack</b>: this PDF.</li>
      <li><b>01_Print-Artwork</b>: per style and view, _ART.pdf + _ART.svg (print, full vector, no fonts), _GUIDE.pdf (with guides), _ART-preview.jpg (preview only).</li>
      <li><b>02_Logos</b>: each logo as vector PDF + SVG, and the hem pattern strips 1:1 at size M.</li>
      <li><b>03_Mockups</b>: both styles, front and back.</li></ul></div>
  </div>`);

// ================================================================== TEE
const tee = makeDoc('Rival Gym training tee · order form + tech pack', REF_TEE, REV.tee);
tee.add(`
  <h1>Order form · Rival Gym training tee</h1>
  <p class="lead">${TEE_STYLE.qty} black training tees with a white print on the front chest and the back neck. Print artwork is in the zip (vector, at actual print size).</p>
  <div style="display:grid;grid-template-columns:1fr 92mm;gap:6mm;margin-top:4.5mm">
    <div class="card"><div style="display:grid;grid-template-columns:1fr 1fr;gap:3mm">
      <div><img src="${mock(`${TEE_STYLE.code}_Front`)}" style="width:100%;height:62mm;object-fit:contain"><div class="cap">Front</div></div>
      <div><img src="${mock(`${TEE_STYLE.code}_Back`)}" style="width:100%;height:62mm;object-fit:contain"><div class="cap">Back</div></div></div></div>
    <div class="kv" style="padding-top:1mm">
      <span>Buyer</span><b>CAGECRAFT Fightwear</b>
      <span>Order ref</span><b>${REF_TEE}</b>
      <span>Date</span><b>${DATE}</b>
      <span>Garment</span><b>Black training tee: short sleeve, crew neck with rib collar, set-in sleeves, athletic fit. Your blank (please confirm brand, fabric and GSM)</b>
      <span>Print</span><b>White, 2 placements: front chest + back neck. Screen print (1 colour), or DTF if you prefer: please confirm</b>
      <span>Sizes</span><b>Your standard size chart, XS–3XL</b>
      <span>Target</span><b>${DISPATCH}</b>
    </div>
  </div>
  <table style="margin-top:5mm">
    <tr><th>Style</th><th>Garment</th><th>Colourway</th>${sizeHead}<th class="n">Total</th></tr>
    <tr><td style="font-weight:700">${TEE_STYLE.code}</td><td>${TEE_STYLE.name}</td><td>${TEE_STYLE.colour}</td>${TEE_STYLE.sizes.map((n) => `<td class="n">${n}</td>`).join('')}<td class="n" style="font-weight:700">${TEE_STYLE.qty}</td></tr>
    <tr class="tot"><td colspan="3">Total</td>${TEE_STYLE.sizes.map((n) => `<td class="n">${n}</td>`).join('')}<td class="n">${TEE_STYLE.qty}</td></tr>
  </table>
  <div style="margin-top:5mm">${confirm(['Blank (brand / fabric / GSM)', 'Print method', 'Unit price', 'Lead time', 'Ship date', 'Confirmed by / date'])}</div>`);

// placement page: mockups with dimensions (mockup px; neck seams from the tee drawing)
const TEE_NECK = { front: 682, back: 552 };
const teePanel = (view) => {
  const name = `${TEE_STYLE.code}_${view === 'front' ? 'Front' : 'Back'}`, [bx, by, bx1, by1] = MOCK_CROP[name], bw = bx1 - bx, bh = by1 - by;
  const q = M.parts[name][view === 'front' ? 'oval' : 'lockup'], p = TEE_PRINT[view], s = TEE_SIZES[view];
  const yTop = q.y - by, yNeck = TEE_NECK[view] - by, x0 = q.x - bx, x1 = q.x + q.w - bx, yDim = q.y + q.h - by + 40;
  const t = (x, y, txt, anchor = 'middle') => `<text x="${x}" y="${y}" text-anchor="${anchor}" font-family="Inter" font-weight="800" font-size="58" fill="${RED}" stroke="#fff" stroke-width="12" paint-order="stroke">${txt}</text>`;
  const vx = x1 + (view === 'front' ? 46 : 120);
  return `<div><div style="position:relative;height:84mm;aspect-ratio:${bw}/${bh};margin:0 auto"><img src="${mock(name)}" style="width:100%;height:100%;display:block">
    <svg viewBox="0 0 ${bw} ${bh}" style="position:absolute;inset:0;width:100%;height:100%;overflow:visible"><g stroke="${RED}" stroke-width="7" fill="none">
      <path d="M${x0},${yDim} L${x1},${yDim} M${x0},${yDim - 16} L${x0},${yDim + 16} M${x1},${yDim - 16} L${x1},${yDim + 16}"/>
      <path d="M${vx},${yNeck} L${vx},${yTop} M${vx - 16},${yNeck} L${vx + 16},${yNeck} M${vx - 16},${yTop} L${vx + 16},${yTop}"/>
      <path d="M${1000 - bx},${yNeck - 30} L${1000 - bx},${yDim + 60}" stroke-dasharray="14 10" stroke-width="3" opacity="0.7"/></g>
      ${t((x0 + x1) / 2, yDim + 70, `${s.w} cm`)}${t(vx + 30, Math.max(yTop, yNeck + 60) + 4, `${p.pos.match(/top of print ([\d.]+ cm)/)[1]}`, 'start')}
    </svg></div><div class="cap">${view === 'front' ? 'Front' : 'Back'}</div></div>`;
};
const artTile = (view) => `<div style="background:#151515;border-radius:3px;padding:${view === 'front' ? '5mm 6mm' : '5mm 16mm'}">${teeArt(view)}</div>
  <div class="sub"><b>${TEE_SIZES[view].file}</b><br>${TEE_SIZES[view].w} × ${TEE_SIZES[view].h.toFixed(1)} cm, white</div>`;
tee.add(`
  <h1>Print placements · ${TEE_STYLE.code}</h1>
  <p class="lead">Same print size on every size, XS–3XL. Artwork files are full vector, one colour (white), at actual print size.</p>
  <div style="display:grid;grid-template-columns:auto auto 1fr;gap:6mm;margin-top:3mm;align-items:start">
    ${teePanel('front')}${teePanel('back')}
    <div style="display:grid;gap:3mm">${artTile('front')}<div style="width:62%;margin:0 auto">${artTile('back')}</div></div>
  </div>
  <table style="margin-top:4mm;font-size:9.5px">
    <tr><th style="width:7mm">#</th><th style="width:52mm">Print</th><th style="width:26mm">Print size</th><th>Position</th><th style="width:30mm">Ink</th></tr>
    ${['front', 'back'].map((v, i) => `<tr><td><span class="num">${i + 1}</span></td><td style="font-weight:700">${TEE_PRINT[v].label}</td><td>${TEE_SIZES[v].w} × ${TEE_SIZES[v].h.toFixed(1)} cm</td><td>${TEE_PRINT[v].pos}</td><td>White (${WHITE})</td></tr>`).join('')}
  </table>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10mm">
    <div><h2>Print</h2><ul style="font-size:9.5px">
      <li>Opaque white on black (underbase as needed), soft hand, must survive repeated washing without cracking.</li>
      <li>Finest line: about ${TEE_SIZES.back.minLineMm} mm (thin side of the oval ring in the back-neck print; ${TEE_SIZES.front.minLineMm} mm on the front). Tell us before printing if your screens can't hold it.</li>
      <li>No print on the sleeves. Neck label / inside print: as our usual CAGECRAFT orders.</li></ul></div>
    <div><h2>Before bulk + files</h2><ul style="font-size:9.5px">
      <li>Photo of one printed sample (size M, front and back) for sign-off before the run.</li>
      <li>Packaging: folded, polybag per tee, size on the bag.</li>
      <li>Zip: <b>01_Print-Artwork</b> (PDF + SVG per print, previews on black), <b>02_Mockups</b>.</li></ul></div>
  </div>`);

// ------------------------------------------------------------------ write
const browser = await chromium.launch();
for (const [doc, file] of [[fw, 'Rival-Gym-Fightwear_Order-Form-Tech-Pack.pdf'], [tee, 'Rival-Gym-Training-Tee_Order-Form-Tech-Pack.pdf']]) {
  const pg = await browser.newPage();
  await pg.setContent(doc.html(), { waitUntil: 'load' });
  // nothing may spill off a page
  const spill = await pg.evaluate(() => [...document.querySelectorAll('.page')].map((p, i) => {
    const pb = p.getBoundingClientRect().bottom - 9;
    const worst = Math.max(...[...p.querySelectorAll('table, ul, .confirm, .card, img, .change')].map((e) => e.getBoundingClientRect().bottom));
    return worst > pb ? `page ${i + 1} overflows by ${(worst - pb).toFixed(0)}px` : null;
  }).filter(Boolean));
  if (spill.length) console.warn(file, spill);
  await pg.pdf({ path: path.join(PROD, file), width: '297mm', height: '210mm', printBackground: true, preferCSSPageSize: true });
  await pg.close();
  console.log('wrote', file, doc.pages.length, 'pages');
}
await browser.close();
fs.writeFileSync(path.join(PROD, 'placements.json'), JSON.stringify(ROWS, null, 1));
