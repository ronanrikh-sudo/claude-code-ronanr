// WAR FC fight shorts tech pack for the supplier: a short A4 landscape PDF (4 pages).
//   node scripts/production.mjs && node scripts/techpack.mjs
// Page 1 order + sizes, pages 2-3 one per cut (print views with pins, logo sizes and positions, build notes),
// page 4 colours + notes. Logo sizes and positions are measured from the print artwork itself (data-part
// tags in shorts.mjs), so the cm figures match the files. Writes out/production/WAR-FC-Fight-Shorts-Tech-Pack.pdf
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from './pw.mjs';
import { W, H } from './kit.mjs';
import { PRODUCTS, CONCEPTS, BUILD, PX_PER_CM, FS_SLIT_CM } from './shorts.mjs';
import { WAR_RED, WHITE } from './brand.mjs';
import { REF } from './techpack-ref.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PROD = path.join(ROOT, 'out/production');
const THUMB = path.join(PROD, 'thumbs');
fs.mkdirSync(THUMB, { recursive: true });
const CROPS = JSON.parse(fs.readFileSync(path.join(PROD, 'crops.json'), 'utf8'));

// ------------------------------------------------------------------ order
const DATE = '18 December 2026';
const REV = 'F';
const SIZES = ['S', 'M', 'L', 'XL'];
// per style, both events: 28 fighters per event over 2 colours x 2 cuts = 7 per style per event
// (fight card weights: 56/61 kg S, 66/70 kg M, 74-77 kg L, 93 kg XL) + a buffer of one S, M, L
const EVENT_RUN = { S: 2, M: 7, L: 3, XL: 2 };
const BUFFER = { S: 1, M: 1, L: 1, XL: 0 };
const PER_STYLE = Object.fromEntries(SIZES.map((s) => [s, EVENT_RUN[s] + BUFFER[s]]));
const CODE = { 'fight-short': 'FS', compression: 'CP' }, COL = { black: 'BLK', white: 'WHT' };
const VIEWS = ['front', 'back', 'side-wordmark', 'side-sash'];
const VIEW_NAME = { front: 'Front', back: 'Back', 'side-wordmark': 'Side-Right', 'side-sash': 'Side-Left' };
const VIEW_LABEL = { front: 'Front', back: 'Back', 'side-wordmark': 'Right side', 'side-sash': 'Left side' };
const STYLES = Object.values(PRODUCTS).flatMap((p) => Object.values(CONCEPTS).map((c) => ({ p, c, code: `WFC-${CODE[p.key]}-${COL[c.key]}` })));
const TEMPLATE = {
  'fight-short': { name: 'NON VELCRO SHORTER CUT', inseam: '6"', change: 'add straight side slits' },
  compression: { name: 'FRONT BACK 2 SEAM SHORTER CUT', inseam: '7.4"' },
};
const PRODUCT_NAME = { 'fight-short': 'Fight short', compression: 'Compression short' };
const COLOURS = {
  black: [['Base', '#121212'], ['Streaks', '#1B1B1B'], ['WAR red', WAR_RED], ['White', WHITE], ['Sash', '#0B0B0B']],
  white: [['Base', '#EEEEEC'], ['Streaks', '#DADAD8'], ['WAR red', WAR_RED], ['Dark red', '#8E0B13'], ['Near-black', '#151515']],
};
const WAISTBAND_COLOURS = [['Ground', '#0F0F0F'], ['Rules + spears', WAR_RED], ['Crowns + CAGECRAFT', WHITE]];

// ------------------------------------------------------------------ placements, measured from the print artwork
const WB_SEAM = { 'fight-short': 804, compression: 814 }; // waistband seam at CF (px)
const SIDE_REF = { 'fight-short': { y: 812, x: 1022 }, compression: { y: 822, x: 1001 } }; // side views: under-band line, side seam / side centre

BUILD.supplier = true;
BUILD.print = true;
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: W, height: H } });
const PLACE = {}, OUTLINE = {};
for (const p of Object.values(PRODUCTS)) {
  PLACE[p.key] = {};
  OUTLINE[p.key] = {};
  for (const view of VIEWS) {
    await page.setContent(`<!doctype html><html><body style="margin:0">${p.fn(CONCEPTS.black, view)}</body></html>`);
    const { parts, pts } = await page.evaluate(() => {
      const parts = [...document.querySelectorAll('[data-part]')].map((el) => {
        const r = el.getBoundingClientRect(), t = el.querySelector('text, [data-label]');
        const tr = t ? t.getBoundingClientRect() : null;
        return { part: el.dataset.part, x: r.x, y: r.y, w: r.width, h: r.height, tx: tr && tr.x + tr.width / 2, ty: tr && tr.y + tr.height / 2 };
      });
      const sil = document.querySelector('#guides path'), L = sil.getTotalLength(), pts = [];
      for (let i = 0; i <= 3000; i++) { const q = sil.getPointAtLength((L * i) / 3000); pts.push([q.x, q.y]); }
      return { parts, pts };
    });
    PLACE[p.key][view] = parts;
    OUTLINE[p.key][view] = pts;
  }
}
BUILD.print = false;

const cm = (v, cut) => (v / PX_PER_CM[cut]).toFixed(1);
const find = (cut, view, part) => PLACE[cut][view].find((q) => q.part === part);
const hemAt = (cut, view, x) => Math.max(...OUTLINE[cut][view].filter(([px]) => Math.abs(px - x) < 8).map(([, py]) => py));
const ctr = (q) => [q.x + q.w / 2, q.y + q.h / 2];
// one row per placement; a number can pin more than one view (sash and waistband: front + back)
function rowsFor(cut) {
  const wb = WB_SEAM[cut], fsCut = cut === 'fight-short';
  const sz = (q) => `${cm(q.w, cut)} × ${cm(q.h, cut)} cm`;
  const top = (q) => `top ${cm(q.y - wb, cut)} cm below the waistband seam`;
  const legLogo = (q, view) => {
    const cx = q.x + q.w / 2;
    return `${view === 'back' ? 'Back' : 'Front'}, wearer's right leg: centre ${cm(Math.abs(cx - 1000), cut)} cm from CF, bottom ${cm(hemAt(cut, view, cx) - (q.y + q.h), cut)} cm above the hem`;
  };
  const side = (q, view) => {
    const ref = SIDE_REF[cut], sx = view === 'side-wordmark' ? W - ref.x : ref.x;
    const off = Math.abs(q.x + q.w / 2 - sx) / PX_PER_CM[cut];
    return `${off < 1 ? 'centred on the side' : `${off.toFixed(1)} cm behind the side seam`}, top ${cm(q.y - ref.y, cut)} cm below the waistband; vertical, reads upward`;
  };
  const crest = find(cut, 'front', 'crest'), word = find(cut, 'back', 'warWide');
  const af = find(cut, 'front', 'axStack'), yb = find(cut, 'back', 'yac'), ys = find(cut, 'side-wordmark', 'yac'), ax = find(cut, 'side-sash', 'axWord');
  const sf = find(cut, 'front', 'sash'), sb = find(cut, 'back', 'sash');
  const wbF = find(cut, 'front', fsCut ? 'ccPanel' : 'ccEmblem'), wbB = find(cut, 'back', 'ccWord');
  const sash = { 'fight-short': { w: 112, ang: 58 }, compression: { w: 90, ang: 72 } }[cut];
  return [
    { label: 'WAR FC crest', size: sz(crest), pos: `Front, centred on CF, ${top(crest)}`, pins: [['front', ctr(crest)]] },
    { label: 'WAR FC wordmark', size: sz(word), pos: `Back, centred on CF, ${top(word)}`, pins: [['back', ctr(word)]] },
    { label: 'AX Carpentry', size: sz(af), pos: legLogo(af, 'front'), pins: [['front', ctr(af)]] },
    { label: 'Your Automotive Centre', size: sz(yb), pos: legLogo(yb, 'back'), pins: [['back', ctr(yb)]] },
    { label: 'Your Automotive Centre', size: `${cm(ys.h, cut)} × ${cm(ys.w, cut)} cm`, pos: `Right side, ${side(ys, 'side-wordmark')}`, pins: [['side-wordmark', ctr(ys)]] },
    { label: 'AX Carpentry', size: `${cm(ax.h, cut)} × ${cm(ax.w, cut)} cm`, pos: `Left side, ${side(ax, 'side-sash')}`, pins: [['side-sash', ctr(ax)]] },
    { label: 'PROVE YOU BELONG sash', size: `${cm(sash.w, cut)} cm band`, pos: `Wearer's left leg, front and back, at ${sash.ang}°; runs into the hem and round the side`, pins: [['front', [sf.tx, sf.ty]], ['back', [sb.tx, sb.ty]]] },
    { label: 'Waistband', size: 'Full band', pos: `Print as artwork: CAGECRAFT ${fsCut ? 'emblem on the front waist panel' : 'emblem'} at front CF, wordmark at back CF, crown bands either side`, pins: [['front', ctr(wbF)], ['back', ctr(wbB)]] },
  ].map((r, i) => ({ ...r, n: i + 1 }));
}
const ROWS = { 'fight-short': rowsFor('fight-short'), compression: rowsFor('compression') };

// ------------------------------------------------------------------ images
execFileSync('python3', ['-c', `
import sys, os
from PIL import Image
prod, out = sys.argv[1], sys.argv[2]
for f in sorted(os.listdir(os.path.join(prod, 'mockups/cutouts'))):
    if not (f.endswith('_Front.png') or f.endswith('_Back.png')): continue
    im = Image.open(os.path.join(prod, 'mockups/cutouts', f)).convert('RGBA')
    im = im.crop(im.getchannel('A').getbbox())
    bg = Image.new('RGB', im.size, (255, 255, 255)); bg.paste(im, (0, 0), im)
    bg.resize((round(bg.width * 0.4), round(bg.height * 0.4)), Image.LANCZOS).save(os.path.join(out, 'mock_' + f[:-4] + '.jpg'), quality=86)
for f in sorted(os.listdir(os.path.join(prod, 'preview'))):
    Image.open(os.path.join(prod, 'preview', f)).convert('RGB').save(os.path.join(out, 'prev_' + f[:-4] + '.jpg'), quality=86)
`, PROD, THUMB]);
const b64 = (p) => `data:image/jpeg;base64,${fs.readFileSync(p).toString('base64')}`;
const mock = (code, view) => b64(path.join(THUMB, `mock_${code}_${VIEW_NAME[view]}.jpg`));
const prev = (code, view) => b64(path.join(THUMB, `prev_${code}_${VIEW_NAME[view]}.jpg`));

// the supplier's 6" template sheet, and the straight-slit change drawn in the same line style
const TEMPLATE_IMG = `data:image/jpeg;base64,${fs.readFileSync(path.join(ROOT, 'assets/src/supplier/template-fight-short-non-velcro-shorter-6in.jpg')).toString('base64')}`;
const SLIT_DIAGRAM = (() => {
  const ink = '#151515', R = WAR_RED, t = (x, y, txt, o = {}) => `<text x="${x}" y="${y}" text-anchor="${o.a || 'start'}" font-family="Inter" font-weight="${o.w || 700}" font-size="${o.s || 12}" fill="${o.c || ink}">${txt}</text>`;
  return `<svg viewBox="0 0 300 250" style="width:100%;display:block">
    <path d="M112,14 L100,108 L118,206 L282,218 L290,14" fill="#fff" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M112,14 L290,14" stroke="#bbb" stroke-width="1.5" stroke-dasharray="5 4"/>
    <path d="M100,108 L92,204 L118,206 Z" fill="#dcdcdc" stroke="${ink}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M100,108 L118,206" stroke="${ink}" stroke-width="2.4"/>
    <g stroke="${ink}" stroke-width="1.4" stroke-dasharray="4 3" fill="none"><path d="M124,195 L280,206"/><path d="M107,116 L122,190"/></g>
    <path d="M97,108 L112,109.2" stroke="${R}" stroke-width="5" stroke-linecap="round"/>
    <g stroke="${R}" stroke-width="2.2"><path d="M70,108 L70,205 M62,108 L78,108 M62,205 L78,205"/></g>
    ${t(58, 152, `${FS_SLIT_CM} cm`, { a: 'end', s: 15, w: 800, c: R })}${t(58, 168, `(${(FS_SLIT_CM / 2.54).toFixed(0)}")`, { a: 'end', s: 11, w: 700, c: R })}
    ${t(122, 92, 'bar-tack', { s: 11, c: R })}<path d="M120,88 L110,102" stroke="${R}" stroke-width="1.4"/>
    ${t(170, 186, 'hem', { s: 11, w: 600 })}
    ${t(150, 240, 'square corner + straight slit', { a: 'middle', s: 12, w: 800, c: R })}
    ${t(200, 60, 'leg panel', { a: 'middle', s: 11, w: 500, c: '#888' })}</svg>`;
})();

// ------------------------------------------------------------------ pages
const CSS = `
  @page{size:297mm 210mm;margin:0}
  *{box-sizing:border-box;margin:0;padding:0}
  body{font-family:Inter,sans-serif;color:#151515;-webkit-font-smoothing:antialiased;font-size:10.5px;line-height:1.45}
  .page{width:297mm;height:210mm;padding:14mm 14mm 11mm;position:relative;page-break-after:always;overflow:hidden;background:#fff}
  .hd{position:absolute;top:6.5mm;left:14mm;right:14mm;display:flex;justify-content:space-between;font:600 8px/1 Inter;letter-spacing:.18em;text-transform:uppercase;color:#8a8a8a}
  .ft{position:absolute;bottom:5.5mm;right:14mm;font:500 8px/1 Inter;color:#9a9a9a}
  h1{font:900 24px/1.05 'Inter Display',Inter;text-transform:uppercase;margin-bottom:3px}
  h2{font:800 11px/1.2 'Inter Display',Inter;text-transform:uppercase;letter-spacing:.08em;margin:9px 0 5px}
  .lead{font:500 11px/1.5 Inter;color:#444}
  table{border-collapse:collapse;width:100%}
  th{font:700 8px/1.2 Inter;letter-spacing:.12em;text-transform:uppercase;color:#6a6a6a;text-align:left;padding:4px 6px;border-bottom:1.5px solid #151515}
  td{padding:4px 6px;border-bottom:1px solid #e2e2e0;vertical-align:top}
  .n{text-align:right;font-variant-numeric:tabular-nums}
  tr.tot td{font-weight:800;border-top:1.5px solid #151515;border-bottom:none}
  .num{display:inline-flex;align-items:center;justify-content:center;width:16px;height:16px;border-radius:50%;background:${WAR_RED};color:#fff;font:800 8.5px/1 Inter}
  .pin{position:absolute;transform:translate(-50%,-50%);box-shadow:0 0 0 1.5px #fff,0 2px 4px rgba(0,0,0,.35)}
  .cap{font:800 8.5px/1 Inter;letter-spacing:.14em;text-transform:uppercase;text-align:center;margin-top:4px}
  .sw{display:inline-block;width:12px;height:12px;border-radius:2px;border:1px solid rgba(0,0,0,.2);vertical-align:-2px;margin-right:4px}
  ul{padding-left:13px} li{margin:2px 0}
`;
let pageNo = 0;
const pages = [];
const pageHtml = (body) => {
  pageNo += 1;
  return `<section class="page"><div class="hd"><span>WAR FC fight shorts · tech pack</span><span>Ref ${REF} · Rev ${REV} · ${DATE}</span></div>
    ${body}<div class="ft">Page ${pageNo} / {{TOTAL}}</div></section>`;
};
const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);

// 1. order
pages.push(pageHtml(`
  <h1>WAR FC fight shorts · order</h1>
  <p class="lead">68 pairs, 4 styles. Built on your standard templates and size chart (no custom sizing), fully sublimated. Artwork is in the zip.
    <b style="color:${WAR_RED}">Rev F: the fight shorts (WFC-FS) move to your NON VELCRO SHORTER CUT (6" inseam), with a straight side slit added. Replaces Rev E (7.5" curved cut). Compression shorts unchanged.</b></p>
  <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:4mm;margin-top:5mm">
    ${STYLES.map((s) => `<div style="border:1px solid #e2e2e0;border-radius:3px;padding:2mm">
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:1mm"><img src="${mock(s.code, 'front')}" style="width:100%;height:44mm;object-fit:contain"><img src="${mock(s.code, 'back')}" style="width:100%;height:44mm;object-fit:contain"></div>
      <div class="cap">${s.code}</div><div style="text-align:center;font-size:8.5px;color:#666;margin-top:2px">${PRODUCT_NAME[s.p.key]} · ${s.c.label}</div></div>`).join('')}
  </div>
  <table style="margin-top:6mm">
    <tr><th>Style</th><th>Template</th><th>Colourway</th>${SIZES.map((z) => `<th class="n">${z}</th>`).join('')}<th class="n">Total</th></tr>
    ${STYLES.map((s) => `<tr><td style="font-weight:700">${s.code}</td><td>${TEMPLATE[s.p.key].name} (${TEMPLATE[s.p.key].inseam} inseam)${TEMPLATE[s.p.key].change ? `, ${TEMPLATE[s.p.key].change}` : ''}</td><td>${s.c.label}</td>${SIZES.map((z) => `<td class="n">${PER_STYLE[z]}</td>`).join('')}<td class="n" style="font-weight:700">${sum(PER_STYLE)}</td></tr>`).join('')}
    <tr class="tot"><td colspan="3">Total</td>${SIZES.map((z) => `<td class="n">${PER_STYLE[z] * STYLES.length}</td>`).join('')}<td class="n">${sum(PER_STYLE) * STYLES.length}</td></tr>
  </table>`));

// 2-3. one page per cut
const cutPage = (cut) => {
  const code = `WFC-${CODE[cut]}-BLK`, rows = ROWS[cut], fsCut = cut === 'fight-short';
  const panel = (view) => {
    const cr = CROPS[`${code}_${VIEW_NAME[view]}`];
    const pins = rows.flatMap((r) => r.pins.filter(([v]) => v === view).map(([, [x, y]]) =>
      `<span class="num pin" style="left:${(((x - cr.x) / cr.w) * 100).toFixed(2)}%;top:${(((y - cr.y) / cr.h) * 100).toFixed(2)}%">${r.n}</span>`)).join('');
    return `<div><div style="position:relative;height:62mm;aspect-ratio:${cr.w}/${cr.h};margin:0 auto"><img src="${prev(code, view)}" style="width:100%;height:100%;display:block">${pins}</div><div class="cap">${VIEW_LABEL[view]}</div></div>`;
  };
  const notes = fsCut
    ? ['Template: NON VELCRO SHORTER CUT, <b>6" inseam</b> (size M), square hem corners. Standard fit, your size chart. <b>Replaces the 7.5" curved cut in Rev E.</b>',
      '<b>Anti-slip waistband</b>: covered elastic, silicone gripper inside the band, internal drawcord. Keep the flat front panel. Print the band as artwork; where it gathers (sides, back) fit the print to your band strip so the crowns and CAGECRAFT read cleanly when worn.',
      `<b>Change: add small side slits.</b> Your template has none. Open each outer side seam straight up from the hem for about ${FS_SLIT_CM} cm (${(FS_SLIT_CM / 2.54).toFixed(0)}"), keep the square corners, bar-tack the top of each slit.`,
      '<b>No J-stitch</b> (as your template): it would cut through the WAR crest.',
      'Light 4-way stretch fabric for kicking. Crest crosses the CF seam: line the print up across it.',
      'Thread: black on BLK, white on WHT.']
    : ['Template: FRONT BACK 2 SEAM SHORTER CUT, 7.4" inseam. Standard fit, your size chart.',
      '<b>Waistband in the same printed fabric as the shorts</b>, over elastic, with a <b>silicone anti-slip gripper</b> inside. <b>Not a woven elastic band.</b>',
      'CAGECRAFT emblem printed on the band at front CF (no waist panel), wordmark at back CF.', 'Crest crosses both front panel seams: line the print up across them.', 'Hem bands printed with the leg artwork.', 'Thread: black on BLK, white on WHT.'];
  return pageHtml(`
    <h1>${PRODUCT_NAME[cut]} · ${STYLES.filter((s) => s.p.key === cut).map((s) => s.code).join(' / ')}</h1>
    <p class="lead">Logo positions at size M${fsCut ? ' on your NON VELCRO SHORTER CUT (6"), drawn with the added side slits' : ''} (BLK shown; WHT is the same layout). Cyan lines are guides only${fsCut ? ' (dashed = CF seam and side slits)' : ''}.</p>
    <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:3mm;margin-top:3mm">${VIEWS.map(panel).join('')}</div>
    <div style="display:grid;grid-template-columns:${fsCut ? '1fr 56mm 62mm' : '1fr 66mm'};gap:${fsCut ? 5 : 7}mm;margin-top:3mm">
      <table style="font-size:9px">
        <tr><th style="width:7mm">#</th><th style="width:40mm">Logo</th><th style="width:28mm">Size</th><th>Position</th></tr>
        ${rows.map((r) => `<tr><td><span class="num">${r.n}</span></td><td style="font-weight:700">${r.label}</td><td>${r.size}</td><td>${r.pos}</td></tr>`).join('')}
      </table>${fsCut ? `
      <div style="border:2px solid ${WAR_RED};border-radius:3px;padding:2.5mm 3mm;align-self:start">
        <div style="font:900 10px/1 Inter;text-transform:uppercase;letter-spacing:.1em;color:${WAR_RED}">Change to your template</div>
        <div style="display:grid;grid-template-columns:27mm 1fr;gap:2mm;margin-top:2mm;align-items:center">
          <img src="${TEMPLATE_IMG}" style="width:100%;display:block">
          <div style="font-size:8.5px;line-height:1.35"><b>Base:</b> your NON VELCRO SHORTER CUT, 6" inseam, square corners, no slits.</div>
        </div>
        <div style="margin-top:2mm">${SLIT_DIAGRAM}</div>
        <div style="font-size:8.5px;color:${WAR_RED};font-weight:700;margin-top:1.5mm">Add: straight side slit, about ${FS_SLIT_CM} cm (${(FS_SLIT_CM / 2.54).toFixed(0)}"). Template has none.</div></div>` : ''}
      <div><h2 style="margin-top:0">Build</h2><ul style="font-size:9.5px">${notes.map((n) => `<li>${n}</li>`).join('')}</ul></div>
    </div>`);
};
pages.push(cutPage('fight-short'), cutPage('compression'));

// 4. colours + notes
const sw = ([label, h]) => `<span style="white-space:nowrap;margin-right:14px"><span class="sw" style="background:${h}"></span>${label} <b>${h}</b></span>`;
pages.push(pageHtml(`
  <h1>Colours and notes</h1>
  <table style="margin-top:4mm">
    <tr><td style="width:40mm;font-weight:700">Black Corner (BLK)</td><td>${COLOURS.black.map(sw).join('')}</td></tr>
    <tr><td style="font-weight:700">White Corner (WHT)</td><td>${COLOURS.white.map(sw).join('')}</td></tr>
    <tr><td style="font-weight:700">Waistband (all styles)</td><td>${WAISTBAND_COLOURS.map(sw).join('')}</td></tr>
  </table>
  <p style="margin-top:2mm;color:#666;font-size:9px">Match to HEX on the strike-off. WAR red is the client's logo red (CMYK 0/100/100/0).</p>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:10mm;margin-top:4mm">
    <div><h2>Before bulk</h2><ul>
      <li>Digital proof of the artwork on your pattern pieces, size M, for each style.</li>
      <li>Strike-off per colourway (BLK + WHT) for colour sign-off.</li>
      <li>One sewn sample of each cut. On the fight short, check the 6" inseam and the side slits.</li></ul>
      <h2>Print</h2><ul>
      <li>Print from the <b>_ART</b> files: 1:1 at size M, with bleed. Grade with your pattern for S, L and XL.</li>
      <li>Cyan lines in the _GUIDE files are guides only. Do not print them.</li>
      <li>Logos must not fall into seam allowances or the hem turn. Logos crossing seams must line up within 3 mm.</li></ul></div>
    <div><h2>Please confirm</h2><ul>
      <li>Fabric and GSM for both templates.</li>
      <li>Size/care labels and packaging (polybag per pair, style code + size on the bag).</li>
      <li>Lead time and ship date.</li></ul>
      <h2>Files (zip)</h2><ul>
      <li><b>01_Print-Artwork</b>: per style and view, _ART.pdf + _ART.svg (print, full vector, no fonts), _GUIDE.pdf (with guides), _ART-preview.jpg (preview only).</li>
      <li><b>02_Logos</b>: each logo as vector PDF + SVG.</li>
      <li><b>03_Mockups</b>: every style and view.</li></ul></div>
  </div>`));

const html = `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head><body>${pages.join('').replaceAll('{{TOTAL}}', String(pageNo))}</body></html>`;
const pdfPage = await browser.newPage();
await pdfPage.setContent(html, { waitUntil: 'load' });
await pdfPage.pdf({ path: path.join(PROD, 'WAR-FC-Fight-Shorts-Tech-Pack.pdf'), width: '297mm', height: '210mm', printBackground: true, preferCSSPageSize: true });
await browser.close();
fs.writeFileSync(path.join(PROD, 'placements.json'), JSON.stringify(ROWS, null, 1));
console.log('tech pack:', pageNo, 'pages');
