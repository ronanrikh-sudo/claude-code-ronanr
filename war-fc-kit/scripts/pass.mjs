// WAR FC ALL ACCESS lanyard pass: A6 portrait (105 x 148 mm) + 3 mm bleed, front and back.
//   node scripts/pass.mjs
// Outputs (out/pass/):
//   WAR-FC-All-Access-Pass-Print.pdf   2 pages (front, back) at 111 x 154 mm incl. bleed: vector type and
//                                       logos over a 400 dpi raster atmosphere. No slot or corners: the
//                                       printer punches a 15 x 3 mm slot (top centre) and rounds corners 3 mm.
//   WAR-FC-All-Access-Pass-Front.png / -Back.png   trim-size previews at 300 dpi (corners + slot cut)
//   WAR-FC-All-Access-Pass-Mockup.png              both sides hanging on WAR FC lanyards
// Look: the WAR FC fight posters (black ground, red smoke and light rays behind the logo, cage mesh,
// tall condensed white type, red rules, red outline date box, white sponsor strip at the foot).
// Change EVENT for the second show.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from './pw.mjs';
import { warLogo, axLogo, yacLogo, emblemLogo, WAR_RED, WHITE } from './brand.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(here, '..');
const A = (p) => path.join(ROOT, 'assets', p);
const OUT = path.join(ROOT, 'out/pass');
const TMP = path.join(OUT, 'tmp');
fs.mkdirSync(TMP, { recursive: true });

export const EVENT = {
  no: '01',
  date: 'SATURDAY 20<sup>TH</sup> FEBRUARY 2027',
  venue: 'WESTERN SYDNEY CONVENTION CENTRE',
};

// ---- geometry (mm) ------------------------------------------------------------------------------
const TW = 105, TH = 148, BL = 3;                 // trim + bleed
const W = TW + 2 * BL, H = TH + 2 * BL;           // 111 x 154
const SLOT = { w: 15, h: 3, top: 4.5 };           // punched lanyard slot, from the trim top
const CORNER = 3;
const PX = 96 / 25.4;                             // CSS px per mm

// ---- assets -------------------------------------------------------------------------------------
const b64 = (p) => fs.readFileSync(p).toString('base64');
const font = (fam, file, weight = 400, style = 'normal') =>
  `@font-face{font-family:'${fam}';font-style:${style};font-weight:${weight};src:url(data:font/woff2;base64,${b64(A('fonts/' + file))}) format('woff2');}`;
const FONTS = `<style>${font('Bebas', 'bebas-neue-latin-400-normal.woff2')}
${[300, 400, 500, 600].map((w) => font('Oswald', `oswald-latin-${w}-normal.woff2`, w)).join('\n')}
@font-face{font-family:'Saira WAR';font-style:italic;font-weight:100 900;src:url(data:font/woff2;base64,${b64(A('fonts/saira-italic-latin.woff2'))}) format('woff2');}</style>`;

// WAR FC logo exactly as supplied (white WAR, red crown and bar, black PROVE YOU BELONG on the banner)
const WAR_SVG = fs.readFileSync(A('src/WarFC-Logo.svg'), 'utf8').replace(/<\?xml[^>]*>/, '').replace(/<!--[\s\S]*?-->/g, '');
const warFull = (style) => WAR_SVG.replace('<svg ', `<svg style="${style}" `);
// just the PROVE YOU BELONG banner (crop the viewBox to the banner group)
const pybBanner = (style) => WAR_SVG.replace(/viewBox="[^"]*"/, 'viewBox="88 228.5 491.5 32"').replace('<svg ', `<svg style="${style}" preserveAspectRatio="xMidYMid meet" `);

// RAB Trades (supplied PNG, red + black on transparent) -> one-colour white, cropped, for the strip
const RAB_WHITE = path.join(TMP, 'rab_white.png');
execFileSync('python3', ['-I', '-c', `
import sys
from PIL import Image
im = Image.open(sys.argv[1]).convert('RGBA'); a = im.getchannel('A')
im = Image.new('RGBA', im.size, (244, 244, 242, 255)); im.putalpha(a)
im.crop(a.getbbox()).save(sys.argv[2])
`, A('src/rab-trades.png'), RAB_WHITE]);

const svgOf = (logo, style) => {
  const [x0, y0, x1, y1] = logo.box;
  return `<svg viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" style="${style};display:block;overflow:visible">${logo.svg}</svg>`;
};

// ---- small helpers ------------------------------------------------------------------------------
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const n2 = (v) => +v.toFixed(2);

// ---- the atmosphere (rendered to a 400 dpi PNG, so the PDF keeps it exactly) --------------------
function atmosphere(side) {
  const front = side === 'front';
  const r = rng(front ? 11 : 29);
  const cx = W / 2, cy = BL + (front ? 33 : 27);  // light source behind the logo / crown
  // light rays radiating from behind the logo (poster 1)
  let rays = '';
  for (let i = 0, a = 0; a < Math.PI * 2; i++) {
    const w = 0.025 + r() * 0.06, L = 150;
    const p = (t) => `${n2(cx + Math.cos(t) * L)},${n2(cy + Math.sin(t) * L)}`;
    rays += `<path d="M${cx},${cy} L${p(a)} L${p(a + w)} Z" fill="${i % 4 === 0 ? '#ff5a4f' : WAR_RED}" opacity="${n2(0.05 + r() * 0.16)}"/>`;
    a += w + 0.03 + r() * 0.09;
  }
  // stadium lights along the top edge (poster 2), with soft beams
  const lights = [12, 33, 55.5, 78, 99].map((x, i) => {
    const tilt = (cx - x) * 0.28, op = i === 2 ? 0.05 : 0.08;
    return `<path d="M${x - 1.6},0 L${x + 1.6},0 L${x + 15 + tilt},95 L${x - 15 + tilt},95 Z" fill="url(#beam)" opacity="${op}"/>
      <circle cx="${x}" cy="1.2" r="7" fill="url(#lamp)" opacity="${i === 2 ? 0.35 : 0.6}"/>`;
  }).join('');
  // dust and scratches
  let dust = '';
  for (let i = 0; i < 170; i++) dust += `<circle cx="${n2(r() * W)}" cy="${n2(r() * H)}" r="${n2(0.04 + r() * r() * 0.22)}" fill="#fff" opacity="${n2(0.08 + r() * 0.3)}"/>`;
  for (let i = 0; i < 16; i++) {
    const x = r() * W, y = r() * H, a = (r() - 0.5) * 1.2 + (r() < 0.5 ? 0 : Math.PI / 2), l = 2 + r() * 7;
    dust += `<path d="M${n2(x)},${n2(y)} l${n2(Math.cos(a) * l)},${n2(Math.sin(a) * l)}" stroke="#fff" stroke-width="${n2(0.05 + r() * 0.06)}" opacity="${n2(0.08 + r() * 0.16)}"/>`;
  }
  const meshTop = front ? 54 : 46;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * PX}" height="${H * PX}">
  <defs>
    <radialGradient id="glow" cx="${cx}" cy="${cy}" r="72" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#b5121a" stop-opacity="${front ? 0.95 : 0.7}"/><stop offset="0.28" stop-color="#6d0a0f" stop-opacity="0.75"/>
      <stop offset="0.6" stop-color="#2a0406" stop-opacity="0.5"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <radialGradient id="core" cx="${cx}" cy="${cy}" r="30" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#ff3a2f" stop-opacity="0.55"/><stop offset="1" stop-color="#ff3a2f" stop-opacity="0"/></radialGradient>
    <radialGradient id="rayfade" cx="${cx}" cy="${cy}" r="85" gradientUnits="userSpaceOnUse">
      <stop offset="0.08" stop-color="#fff" stop-opacity="1"/><stop offset="0.55" stop-color="#fff" stop-opacity="0.45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <mask id="raymask"><rect width="${W}" height="${H}" fill="url(#rayfade)"/></mask>
    <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <radialGradient id="lamp"><stop offset="0" stop-color="#fff"/><stop offset="0.25" stop-color="#ffe9e4" stop-opacity="0.7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="floor" cx="${cx}" cy="${BL + (front ? 92 : 96)}" r="58" gradientTransform="translate(0 ${BL + (front ? 92 : 96)}) scale(1 0.34) translate(0 ${-(BL + (front ? 92 : 96))})" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#c0141c" stop-opacity="0.42"/><stop offset="1" stop-color="#c0141c" stop-opacity="0"/></radialGradient>
    <pattern id="mesh" width="3.6" height="3.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45 ${cx} 90)">
      <path d="M0,0 H3.6 M0,0 V3.6" stroke="#b9b9b9" stroke-width="0.17" fill="none"/></pattern>
    <linearGradient id="meshfade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="${meshTop / H}" stop-color="#fff" stop-opacity="0"/><stop offset="${(meshTop + 22) / H}" stop-color="#fff" stop-opacity="1"/>
      <stop offset="${(BL + 104) / H}" stop-color="#fff" stop-opacity="0.8"/><stop offset="${(BL + 118) / H}" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <radialGradient id="meshside" cx="0.5" cy="0.5" r="0.75"><stop offset="0.2" stop-color="#fff" stop-opacity="0.35"/><stop offset="1" stop-color="#fff"/></radialGradient>
    <mask id="meshmask"><rect width="${W}" height="${H}" fill="url(#meshfade)"/></mask>
    <filter id="soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="0.5"/></filter>
    <filter id="blur2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter>
    <filter id="meshblur"><feGaussianBlur stdDeviation="0.09"/></filter>
    <filter id="smoke" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.028 0.05" numOctaves="5" seed="${front ? 7 : 19}"/>
      <feColorMatrix type="matrix" values="0 0 0 0 0.85  0 0 0 0 0.08  0 0 0 0 0.1  2.4 0 0 0 -1.05"/></filter>
    <filter id="haze" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.04 0.022" numOctaves="4" seed="${front ? 3 : 41}"/>
      <feColorMatrix type="matrix" values="0 0 0 0 0.9  0 0 0 0 0.88  0 0 0 0 0.88  0 2.2 0 0 -1.05"/></filter>
    <filter id="grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="2.6" numOctaves="1" seed="5"/>
      <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  1.7 0 0 0 -0.86"/></filter>
    <radialGradient id="smokefade" cx="${cx}" cy="${cy + 6}" r="78" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="0.7" stop-color="#fff" stop-opacity="0.55"/><stop offset="1" stop-color="#fff" stop-opacity="0.15"/></radialGradient>
    <mask id="smokemask"><rect width="${W}" height="${H}" fill="url(#smokefade)"/></mask>
    <linearGradient id="hazefade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="0.55" stop-color="#fff" stop-opacity="0.15"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="hazemask"><rect width="${W}" height="${H}" fill="url(#hazefade)"/></mask>
    <radialGradient id="vig" cx="0.5" cy="0.42" r="0.78"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.88"/></radialGradient>
    <linearGradient id="foot" x1="0" y1="0" x2="0" y2="1">
      <stop offset="${(BL + 106) / H}" stop-color="#000" stop-opacity="0"/><stop offset="${(BL + 119) / H}" stop-color="#000" stop-opacity="0.9"/><stop offset="1" stop-color="#000" stop-opacity="0.96"/></linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="#070707"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  <g mask="url(#raymask)" filter="url(#soft)">${rays}</g>
  <rect width="${W}" height="${H}" filter="url(#smoke)" mask="url(#smokemask)" opacity="0.75"/>
  <rect width="${W}" height="${H}" filter="url(#haze)" mask="url(#hazemask)" opacity="0.22"/>
  <g filter="url(#blur2)">${lights}</g>
  <rect width="${W}" height="${H}" fill="url(#core)"/>
  <rect width="${W}" height="${H}" fill="url(#floor)"/>
  <g mask="url(#meshmask)" opacity="0.2" filter="url(#meshblur)"><rect width="${W}" height="${H}" fill="url(#mesh)"/></g>
  <rect width="${W}" height="${H}" fill="url(#vig)"/>
  <rect width="${W}" height="${H}" fill="url(#foot)"/>
  ${dust}
  <rect width="${W}" height="${H}" filter="url(#grain)" opacity="0.13"/>
</svg>`;
}

// ---- typography pieces --------------------------------------------------------------------------
// red rules with spear tips pointing outward, around a word (the crest-bar language)
const spearRule = (dir, len) => `<svg viewBox="0 -1 ${len} 2" style="width:${len}mm;height:2mm;display:block;${dir < 0 ? 'transform:scaleX(-1)' : ''}">
  <path d="M0,-0.28 L${len - 3.2},-0.28 L${len - 3.2},-0.62 L${len},0 L${len - 3.2},0.62 L${len - 3.2},0.28 L0,0.28 Z" fill="${WAR_RED}"/></svg>`;
const spaced = (ls) => `letter-spacing:${ls}em;margin-right:-${ls}em`;

const sponsors = () => {
  const logos = [
    svgOf(axLogo(WHITE), 'height:11.6mm'),
    svgOf(yacLogo(WHITE), 'width:25mm'),
    `<img src="data:image/png;base64,${b64(RAB_WHITE)}" style="height:12.2mm;display:block">`,
    svgOf(emblemLogo(WHITE), 'width:17.5mm'),
  ];
  return `<div style="position:absolute;left:7mm;right:7mm;top:123mm;height:15mm;display:flex;align-items:center;justify-content:space-between">${logos.join('')}</div>`;
};
const divider = (top) => `<div style="position:absolute;left:12mm;right:12mm;top:${top}mm;height:0.25mm;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.28) 30%,rgba(255,255,255,.28) 70%,rgba(255,255,255,0))"></div>
  <div style="position:absolute;left:50%;top:${top - 1.6}mm;transform:translateX(-50%);background:#030303;padding:0 2.2mm">${svgOf(warLogo({ red: WAR_RED }, ['Crown']), 'width:6.4mm')}</div>`;
const microtext = (txt) => {
  const run = Array(3).fill(txt).join('  ·  ');
  const col = (x, rot) => `<div style="position:absolute;left:${x}mm;top:74mm;width:0;height:0"><div style="position:absolute;transform:translate(-50%,-50%) rotate(${rot}deg);white-space:nowrap;font:400 1.55mm/1 Oswald;${spaced(0.32)};color:rgba(255,255,255,.17)">${run}</div></div>`;
  return col(4.6, -90) + col(TW - 4.6, 90);
};
const dateBox = (top) => `<div style="position:absolute;left:0;right:0;top:${top}mm;display:flex;justify-content:center">
    <div style="border:0.32mm solid ${WAR_RED};padding:1.7mm 4.6mm 1.35mm;font:400 5.6mm/1 Bebas;${spaced(0.06)};color:${WAR_RED};white-space:nowrap">${EVENT.date}</div></div>`;
const venue = (top) => `<div style="position:absolute;left:0;right:0;top:${top}mm;text-align:center;font:400 2.45mm/1 Oswald;color:rgba(244,244,242,.9)"><span style="${spaced(0.26)}">${EVENT.venue}</span></div>`;

function front(bg) {
  return `<div class="side">
  <img class="bg" src="${bg}">
  <div class="trim">
    <div style="position:absolute;left:0;right:0;top:13.2mm;text-align:center;font:500 2.3mm/1 Oswald;color:rgba(244,244,242,.86)"><span style="${spaced(0.36)}">PRESENTED BY AX CARPENTRY</span></div>
    ${warFull('position:absolute;left:6.5mm;top:18.4mm;width:92mm;height:auto;overflow:visible')}
    <div style="position:absolute;left:0;right:0;top:56.5mm;text-align:center;font:900 italic 6.6mm/1 'Saira WAR';color:${WAR_RED};letter-spacing:.02em">${EVENT.no}</div>
    <div style="position:absolute;left:0;right:0;top:67mm;text-align:center"><span data-fit="76" style="font:400 26mm/0.8 Bebas;color:${WHITE};letter-spacing:.012em;white-space:nowrap;display:inline-block">ALL ACCESS</span></div>
    <div style="position:absolute;left:0;right:0;top:84.6mm;display:flex;align-items:center;justify-content:center;gap:3.2mm">
      ${spearRule(-1, 20)}<div style="font:400 7.6mm/0.8 Bebas;color:${WAR_RED};${spaced(0.42)};padding-top:0.6mm">PASS</div>${spearRule(1, 20)}</div>
    ${dateBox(95.4)}
    ${venue(107.4)}
    ${divider(116.6)}
    ${sponsors()}
    ${microtext('WAR FIGHTING CHAMPIONSHIPS  ·  ALL ACCESS')}
  </div></div>`;
}

function back(bg) {
  const rules = ['MUST BE WORN AND VISIBLE AT ALL TIMES', 'NON-TRANSFERABLE', 'ACCESS MAY BE REVOKED AT THE PROMOTER’S DISCRETION', 'LOST PASSES WILL NOT BE REPLACED'];
  return `<div class="side">
  <img class="bg" src="${bg}">
  <div class="trim">
    ${svgOf(warLogo({ red: WAR_RED }, ['Crown']), 'position:absolute;left:34.5mm;top:17.5mm;width:36mm')}
    <div style="position:absolute;left:0;right:0;top:41.5mm;text-align:center"><span data-fit="74" style="font:400 15mm/0.8 Bebas;color:${WHITE};letter-spacing:.012em;white-space:nowrap;display:inline-block">ALL ACCESS</span></div>
    <div style="position:absolute;left:0;right:0;top:55.6mm;display:flex;align-items:center;justify-content:center;gap:2.6mm">
      ${spearRule(-1, 16)}<div style="font:400 5.6mm/0.8 Bebas;color:${WAR_RED};${spaced(0.42)};padding-top:0.4mm">PASS</div>${spearRule(1, 16)}</div>
    <div style="position:absolute;left:13mm;right:13mm;top:66.5mm;border:0.25mm solid rgba(255,255,255,.2);background:rgba(0,0,0,.45);padding:4.2mm 4mm 3.6mm">
      <div style="text-align:center;font:500 2.05mm/1 Oswald;color:${WAR_RED};margin-bottom:3.1mm"><span style="${spaced(0.34)}">CONDITIONS OF ACCESS</span></div>
      ${rules.map((t) => `<div style="text-align:center;font:400 2.15mm/1.25 Oswald;color:rgba(244,244,242,.88);margin-top:1.55mm"><span style="${spaced(0.12)}">${t}</span></div>`).join('')}
    </div>
    <div style="position:absolute;left:0;right:0;top:98.6mm;text-align:center;font:500 2.3mm/1 Oswald;color:rgba(244,244,242,.86)"><span style="${spaced(0.34)}">WAR FIGHTING CHAMPIONSHIPS <span style="color:${WAR_RED}">${EVENT.no}</span></span></div>
    ${dateBox(104.4)}
    ${venue(116.4)}
    ${pybBanner('position:absolute;left:15.5mm;top:127.4mm;width:74mm;height:auto')}
    ${microtext('WAR FIGHTING CHAMPIONSHIPS  ·  ALL ACCESS')}
  </div></div>`;
}

const page = (body, extraCss = '') => `<!doctype html><html><head><meta charset="utf-8">${FONTS}<style>
  @page { size: ${W}mm ${H}mm; margin: 0 }
  html, body { margin: 0; padding: 0; background: #000 }
  .side { position: relative; width: ${W}mm; height: ${H}mm; overflow: hidden; break-after: page; background: #070707 }
  .side:last-child { break-after: auto }
  .bg { position: absolute; left: 0; top: 0; width: ${W}mm; height: ${H}mm; display: block }
  .trim { position: absolute; left: ${BL}mm; top: ${BL}mm; width: ${TW}mm; height: ${TH}mm }
  sup { font-size: .56em; vertical-align: .62em; line-height: 0; margin-left: .04em }
  ${extraCss}
</style></head><body>${body}</body></html>`;

async function fit(pg) {
  await pg.evaluate(async () => {
    await document.fonts.ready;
    for (const el of document.querySelectorAll('[data-fit]')) {
      const target = parseFloat(el.dataset.fit) * 96 / 25.4;
      const fs0 = parseFloat(getComputedStyle(el).fontSize);
      el.style.fontSize = (fs0 * target / el.getBoundingClientRect().width) + 'px';
    }
  });
}

// ---- lanyard mockup -------------------------------------------------------------------------------
function mockup(frontPng, backPng) {
  const k = 1; // mm user units
  const MW = 360, MH = 240;
  const r = rng(91);
  let specks = '';
  for (let i = 0; i < 260; i++) specks += `<circle cx="${n2(r() * MW)}" cy="${n2(r() * MH)}" r="${n2(0.05 + r() * 0.12)}" fill="#fff" opacity="${n2(0.03 + r() * 0.07)}"/>`;
  const strapText = Array(14).fill('WAR FIGHTING CHAMPIONSHIPS ✦ PROVE YOU BELONG ✦ ').join('');
  // one strap: from a point off the top edge down to the crimp, 20 mm wide, folding to 12 mm at the crimp
  const strap = (id, x0, y0, x1, y1, flip) => {
    const ang = Math.atan2(y1 - y0, x1 - x0), len = Math.hypot(x1 - x0, y1 - y0);
    const deg = (ang * 180) / Math.PI;
    return `<g transform="translate(${n2(x0)} ${n2(y0)}) rotate(${n2(deg)})">
      <clipPath id="${id}"><path d="M0,-10 L${len},-6 L${len},6 L0,10 Z"/></clipPath>
      <g clip-path="url(#${id})">
        <rect x="-2" y="-11" width="${len + 4}" height="22" fill="#0d0d0d"/>
        <rect x="-2" y="-11" width="${len + 4}" height="22" fill="url(#weave)" opacity="0.5"/>
        <path d="M0,-8.2 L${len},-4.9 M0,8.2 L${len},4.9" stroke="${WAR_RED}" stroke-width="1.1"/>
        <text x="${flip ? -60 : -8}" y="1.55" font-family="Bebas" font-size="4.6" fill="#f2f2f0" letter-spacing="0.9" transform="scale(1 ${n2(0.92)})">${strapText}</text>
        <rect x="-2" y="-11" width="${len + 4}" height="22" fill="url(#strapshade)"/>
      </g></g>`;
  };
  const hang = (png, cx, rot, ids) => {
    const top = 70, crimpY = 44;
    const card = `<g filter="url(#cardshadow)"><image href="${png}" x="${cx - TW / 2}" y="${top}" width="${TW}" height="${TH}"/></g>
      <path d="M${cx - TW / 2 + CORNER},${top} H${cx + TW / 2 - CORNER} Q${cx + TW / 2},${top} ${cx + TW / 2},${top + CORNER} V${top + TH - CORNER} Q${cx + TW / 2},${top + TH} ${cx + TW / 2 - CORNER},${top + TH} H${cx - TW / 2 + CORNER} Q${cx - TW / 2},${top + TH} ${cx - TW / 2},${top + TH - CORNER} V${top + CORNER} Q${cx - TW / 2},${top} ${cx - TW / 2 + CORNER},${top} Z
        M${cx - SLOT.w / 2 + 1.5},${top + SLOT.top} H${cx + SLOT.w / 2 - 1.5} A1.5,1.5 0 0 1 ${cx + SLOT.w / 2 - 1.5},${top + SLOT.top + SLOT.h} H${cx - SLOT.w / 2 + 1.5} A1.5,1.5 0 0 1 ${cx - SLOT.w / 2 + 1.5},${top + SLOT.top} Z"
        fill="url(#gloss)" fill-rule="evenodd"/>`;
    const slotMid = top + SLOT.top + SLOT.h / 2;
    // swivel J-hook: ring -> shank -> hook through the slot (the part behind the card is hidden)
    const hook = `<g clip-path="url(#${ids}-hookclip)">
        <path d="M${cx},${crimpY + 17.5} V${slotMid - 2.6} Q${cx},${slotMid + 0.6} ${cx + 3},${slotMid + 0.6}" fill="none" stroke="url(#metalV)" stroke-width="2.4" stroke-linecap="round"/>
      </g>
      <clipPath id="${ids}-hookclip"><rect x="${cx - 20}" y="0" width="40" height="${slotMid}"/></clipPath>
      <rect x="${cx - 2.1}" y="${crimpY + 13.2}" width="4.2" height="5.2" rx="1.2" fill="url(#metalH)"/>
      <circle cx="${cx}" cy="${crimpY + 10.6}" r="3.3" fill="none" stroke="url(#metalV)" stroke-width="1.25"/>`;
    const crimp = `<rect x="${cx - 7.5}" y="${crimpY - 1}" width="15" height="8.6" rx="1.6" fill="url(#metalH)"/>
      <path d="M${cx - 6.6},${crimpY + 1.5} H${cx + 6.6} M${cx - 6.6},${crimpY + 5.2} H${cx + 6.6}" stroke="#6d6d6d" stroke-width="0.35" opacity="0.8"/>
      <rect x="${cx - 7.5}" y="${crimpY - 1}" width="15" height="8.6" rx="1.6" fill="none" stroke="#3a3a3a" stroke-width="0.25"/>`;
    return `${strap(ids + 'L', cx - 34, -6, cx - 4.5, crimpY + 1, false)}${strap(ids + 'R', cx + 34, -6, cx + 4.5, crimpY + 1, true)}
      <g transform="rotate(${rot} ${cx} ${crimpY + 4})">${crimp}<g>${card}</g>${hook}</g>`;
  };
  return `<!doctype html><html><head><meta charset="utf-8">${FONTS}<style>html,body{margin:0;background:#0b0b0b}</style></head><body>
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MW} ${MH}" width="1800" height="1200" style="display:block">
  <defs>
    <radialGradient id="bgr" cx="0.5" cy="0.2" r="0.9"><stop offset="0" stop-color="#2a2a2a"/><stop offset="0.55" stop-color="#151515"/><stop offset="1" stop-color="#060606"/></radialGradient>
    <radialGradient id="redbloom" cx="0.5" cy="0.58" r="0.5"><stop offset="0" stop-color="#ED1C24" stop-opacity="0.14"/><stop offset="1" stop-color="#ED1C24" stop-opacity="0"/></radialGradient>
    <filter id="cardshadow" x="-30%" y="-20%" width="160%" height="150%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="5"/><feOffset dx="3" dy="9" result="b"/><feFlood flood-color="#000" flood-opacity="0.75"/><feComposite in2="b" operator="in" result="s"/>
      <feGaussianBlur in="SourceAlpha" stdDeviation="0.8"/><feOffset dx="0.6" dy="1.4" result="b2"/><feFlood flood-color="#000" flood-opacity="0.6"/><feComposite in2="b2" operator="in" result="s2"/>
      <feMerge><feMergeNode in="s"/><feMergeNode in="s2"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <linearGradient id="gloss" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity="0.09"/><stop offset="0.32" stop-color="#fff" stop-opacity="0.02"/><stop offset="0.38" stop-color="#fff" stop-opacity="0.1"/>
      <stop offset="0.46" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="0.03"/></linearGradient>
    <linearGradient id="metalH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f4f4"/><stop offset="0.35" stop-color="#a9a9a9"/><stop offset="0.55" stop-color="#e2e2e2"/><stop offset="1" stop-color="#6b6b6b"/></linearGradient>
    <linearGradient id="metalV" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a7a7a"/><stop offset="0.4" stop-color="#f2f2f2"/><stop offset="0.7" stop-color="#bdbdbd"/><stop offset="1" stop-color="#5e5e5e"/></linearGradient>
    <linearGradient id="strapshade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0.45"/><stop offset="0.3" stop-color="#fff" stop-opacity="0.05"/><stop offset="0.7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.5"/></linearGradient>
    <pattern id="weave" width="0.9" height="0.9" patternUnits="userSpaceOnUse"><path d="M0,0.45 H0.9" stroke="#2a2a2a" stroke-width="0.3"/></pattern>
  </defs>
  <rect width="${MW}" height="${MH}" fill="url(#bgr)"/>
  <rect width="${MW}" height="${MH}" fill="url(#redbloom)"/>
  ${specks}
  ${hang(frontPng, 118, -2.5, 'f')}
  ${hang(backPng, 244, 3, 'b')}
  </svg></body></html>`;
}

// ---- render ---------------------------------------------------------------------------------------
const browser = await chromium.launch();
try {
  const DPR = 400 / 96 * 1.0; // ~400 dpi atmosphere
  const bgs = {};
  for (const side of ['front', 'back']) {
    const p = await browser.newPage({ viewport: { width: Math.ceil(W * PX), height: Math.ceil(H * PX) }, deviceScaleFactor: DPR });
    await p.setContent(`<html><body style="margin:0">${atmosphere(side)}</body></html>`);
    const f = path.join(TMP, `bg_${side}.jpg`); // q95 JPEG keeps the print PDF light; the grain hides any artefacts
    await p.screenshot({ path: f, type: 'jpeg', quality: 95, clip: { x: 0, y: 0, width: W * PX, height: H * PX } });
    await p.close();
    bgs[side] = `data:image/jpeg;base64,${b64(f)}`;
  }

  // print PDF (both sides)
  const pg = await browser.newPage();
  await pg.setContent(page(front(bgs.front) + back(bgs.back)));
  await fit(pg);
  await pg.pdf({ path: path.join(OUT, 'WAR-FC-All-Access-Pass-Print.pdf'), width: `${W}mm`, height: `${H}mm`, printBackground: true, preferCSSPageSize: true });
  await pg.close();

  // trim-size previews with rounded corners and the slot cut out (300 dpi)
  const slotMask = `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${TW} ${TH}"><path fill-rule="evenodd" fill="#000" d="M${CORNER},0 H${TW - CORNER} Q${TW},0 ${TW},${CORNER} V${TH - CORNER} Q${TW},${TH} ${TW - CORNER},${TH} H${CORNER} Q0,${TH} 0,${TH - CORNER} V${CORNER} Q0,0 ${CORNER},0 Z M${TW / 2 - SLOT.w / 2 + 1.5},${SLOT.top} H${TW / 2 + SLOT.w / 2 - 1.5} A1.5,1.5 0 0 1 ${TW / 2 + SLOT.w / 2 - 1.5},${SLOT.top + SLOT.h} H${TW / 2 - SLOT.w / 2 + 1.5} A1.5,1.5 0 0 1 ${TW / 2 - SLOT.w / 2 + 1.5},${SLOT.top} Z"/></svg>`).toString('base64')}`;
  const previews = {};
  for (const side of ['front', 'back']) {
    const p = await browser.newPage({ viewport: { width: Math.ceil(TW * PX), height: Math.ceil(TH * PX) }, deviceScaleFactor: 300 / 96 });
    const body = (side === 'front' ? front : back)(bgs[side]);
    await p.setContent(page(`<div style="position:absolute;left:-${BL}mm;top:-${BL}mm">${body}</div>`,
      `html,body{background:transparent} body{width:${TW}mm;height:${TH}mm;overflow:hidden;position:relative;-webkit-mask:url("${slotMask}") 0 0/100% 100% no-repeat;mask:url("${slotMask}") 0 0/100% 100% no-repeat}`));
    await fit(p);
    const f = path.join(OUT, `WAR-FC-All-Access-Pass-${side === 'front' ? 'Front' : 'Back'}.png`);
    await p.screenshot({ path: f, omitBackground: true, clip: { x: 0, y: 0, width: TW * PX, height: TH * PX } });
    await p.close();
    previews[side] = `data:image/png;base64,${b64(f)}`;
  }

  // lanyard mockup
  const m = await browser.newPage({ viewport: { width: 1800, height: 1200 }, deviceScaleFactor: 2 });
  await m.setContent(mockup(previews.front, previews.back));
  await m.evaluate(() => document.fonts.ready);
  await m.screenshot({ path: path.join(OUT, 'WAR-FC-All-Access-Pass-Mockup.png') });
  await m.close();
  console.log('pass done');
} finally {
  await browser.close();
}
