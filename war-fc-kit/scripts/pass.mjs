// WAR FC ALL ACCESS lanyard pass + WAR FC lanyard.
//   node scripts/pass.mjs
// Pass: A6 portrait (105 x 148 mm) + 3 mm bleed, front and back, no event number / date / venue so the
// same pass works at every WAR FC event. Two looks:
//   Option 1  red   : the WAR FC poster look (red smoke and light rays behind the logo)
//   Option 2  dark  : blacked-out (tight red glow, charcoal smoke, white stadium lights)
// Lanyard: 25 mm x 900 mm strap. WAR FC full logo is the hero (placed just above the clip, where it is
// seen), Your Automotive Centre the biggest sponsor, then small emblems (AX, RAB, CAGECRAFT). The two
// halves are rotated 180 deg against each other so both sides read from the neck down.
// Outputs (out/pass/):
//   WAR-FC-All-Access-Pass-Option-{1,2}-Print.pdf   2 pages (front, back) at 111 x 154 mm incl. bleed:
//       vector type and logos over a 400 dpi raster atmosphere. The printer punches a 15 x 3 mm slot
//       (top centre, 4.5 mm down) and rounds the corners 3 mm; neither is in the print file.
//   WAR-FC-All-Access-Pass-Option-{1,2}-{Front,Back}.png   trim-size previews, 300 dpi, slot + corners cut
//   WAR-FC-Lanyard-Print.pdf      25 x 900 mm, vector
//   WAR-FC-Lanyard-Preview.png    the strap artwork in three rows
//   WAR-FC-All-Access-Pass-Options-Mockup.png   both options hanging on the lanyard
//   WAR-FC-Lanyard-Mockup.png                   lanyard hero shot with the Option 1 pass
//   WAR-FC-All-Access-Pass-Option-2-Mockup-9x16.png   portrait shot: Option 2 with the whole lanyard
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from './pw.mjs';
import { warLogo, axLogo, axEmblem, yacLogo, emblemLogo, WAR_RED, WHITE } from './brand.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(here, '..');
const A = (p) => path.join(ROOT, 'assets', p);
const OUT = path.join(ROOT, 'out/pass');
const TMP = path.join(OUT, 'tmp');
fs.mkdirSync(TMP, { recursive: true });

// ---- geometry (mm) ------------------------------------------------------------------------------
const TW = 105, TH = 148, BL = 3;                 // pass trim + bleed
const W = TW + 2 * BL, H = TH + 2 * BL;           // 111 x 154
const SLOT = { w: 15, h: 3, top: 4.5 };           // punched lanyard slot, from the trim top
const CORNER = 3;
const LW = 25, LL = 900, HALF = LL / 2;           // lanyard strap
const PX = 96 / 25.4;                             // CSS px per mm

// ---- assets -------------------------------------------------------------------------------------
const b64 = (p) => fs.readFileSync(p).toString('base64');
const font = (fam, file, weight = 400, style = 'normal') =>
  `@font-face{font-family:'${fam}';font-style:${style};font-weight:${weight};src:url(data:font/woff2;base64,${b64(A('fonts/' + file))}) format('woff2');}`;
const FONTS = `<style>${font('Bebas', 'bebas-neue-latin-400-normal.woff2')}
${[300, 400, 500, 600].map((w) => font('Oswald', `oswald-latin-${w}-normal.woff2`, w)).join('\n')}</style>`;

// WAR FC logo exactly as supplied (white WAR, red crown and bar, black PROVE YOU BELONG on the banner)
const WAR_SVG = fs.readFileSync(A('src/WarFC-Logo.svg'), 'utf8').replace(/<\?xml[^>]*>/, '').replace(/<!--[\s\S]*?-->/g, '');
const WAR_VB = [0, 0, 670.2, 259.3];
const warFull = (style) => WAR_SVG.replace('<svg ', `<svg style="${style}" `);
const pybBanner = (style) => WAR_SVG.replace(/viewBox="[^"]*"/, 'viewBox="88 228.5 491.5 32"').replace('<svg ', `<svg style="${style}" preserveAspectRatio="xMidYMid meet" `);
// the logo's inner markup (no <svg> wrapper) for nesting inside the lanyard SVG
const WAR_INNER = WAR_SVG.replace(/^[\s\S]*?<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');

// RAB Trades (supplied PNG, red + black on transparent) -> one-colour white versions:
//   full badge for the pass strip; the RAB TRADES wordmark alone for the lanyard (the ring text would
//   be unreadable at strap size)
const RAB_WHITE = path.join(TMP, 'rab_white.png'), RAB_MARK = path.join(TMP, 'rab_mark_white.png');
execFileSync('python3', ['-I', '-c', `
import sys
from PIL import Image
src = Image.open(sys.argv[1]).convert('RGBA'); a = src.getchannel('A')
im = Image.new('RGBA', src.size, (244, 244, 242, 255)); im.putalpha(a)
im.crop(a.getbbox()).save(sys.argv[2])
im.crop((287, 410, 638, 549)).save(sys.argv[3])   # red RAB + TRADES (measured from the supplied file)
`, A('src/rab-trades.png'), RAB_WHITE, RAB_MARK]);
const pngSize = (p) => { const b = fs.readFileSync(p); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };

const svgOf = (logo, style) => {
  const [x0, y0, x1, y1] = logo.box;
  return `<svg viewBox="${x0} ${y0} ${x1 - x0} ${y1 - y0}" style="${style};display:block;overflow:visible">${logo.svg}</svg>`;
};

function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const n2 = (v) => +v.toFixed(2);

// ---- the atmosphere (rendered to a 400 dpi JPEG, so the PDF keeps it exactly) -------------------
const TONES = {
  red: {
    glow: [['#b5121a', 0.95], ['#6d0a0f', 0.75], ['#2a0406', 0.5]], glowR: 72, core: 0.55,
    ray: (i, r) => ({ fill: i % 4 === 0 ? '#ff5a4f' : WAR_RED, op: 0.05 + r() * 0.16 }),
    smoke: [0.85, 0.08, 0.1], smokeOp: 0.75, haze: 0.22, floor: 0.42, beam: 0.08, lamp: 0.6, vig: 0.88, mesh: 0.2,
  },
  dark: {
    glow: [['#5e0a0f', 0.7], ['#250406', 0.55], ['#0b0101', 0.4]], glowR: 50, core: 0.2,
    ray: (i, r) => (i % 5 === 0 ? { fill: WAR_RED, op: 0.03 + r() * 0.05 } : { fill: '#d8d8d8', op: 0.012 + r() * 0.03 }),
    smoke: [0.2, 0.2, 0.21], smokeOp: 0.6, haze: 0.16, floor: 0.12, beam: 0.11, lamp: 0.85, vig: 0.96, mesh: 0.17,
  },
};

function atmosphere(side, toneKey) {
  const T = TONES[toneKey];
  const front = side === 'front';
  const r = rng(front ? 11 : 29);
  const cx = W / 2, cy = BL + (front ? 34 : 26);  // light source behind the logo / crown
  let rays = '';
  for (let i = 0, a = 0; a < Math.PI * 2; i++) {
    const w = 0.025 + r() * 0.06, L = 150, { fill, op } = T.ray(i, r);
    const p = (t) => `${n2(cx + Math.cos(t) * L)},${n2(cy + Math.sin(t) * L)}`;
    rays += `<path d="M${cx},${cy} L${p(a)} L${p(a + w)} Z" fill="${fill}" opacity="${n2(op)}"/>`;
    a += w + 0.03 + r() * 0.09;
  }
  const lights = [12, 33, 55.5, 78, 99].map((x, i) => {
    const tilt = (cx - x) * 0.28;
    return `<path d="M${x - 1.6},0 L${x + 1.6},0 L${x + 15 + tilt},95 L${x - 15 + tilt},95 Z" fill="url(#beam)" opacity="${i === 2 ? T.beam * 0.6 : T.beam}"/>
      <circle cx="${x}" cy="1.2" r="7" fill="url(#lamp)" opacity="${i === 2 ? T.lamp * 0.6 : T.lamp}"/>`;
  }).join('');
  let dust = '';
  for (let i = 0; i < 170; i++) dust += `<circle cx="${n2(r() * W)}" cy="${n2(r() * H)}" r="${n2(0.04 + r() * r() * 0.22)}" fill="#fff" opacity="${n2(0.08 + r() * 0.3)}"/>`;
  for (let i = 0; i < 16; i++) {
    const x = r() * W, y = r() * H, a = (r() - 0.5) * 1.2 + (r() < 0.5 ? 0 : Math.PI / 2), l = 2 + r() * 7;
    dust += `<path d="M${n2(x)},${n2(y)} l${n2(Math.cos(a) * l)},${n2(Math.sin(a) * l)}" stroke="#fff" stroke-width="${n2(0.05 + r() * 0.06)}" opacity="${n2(0.08 + r() * 0.16)}"/>`;
  }
  const meshTop = front ? 50 : 44, fy = BL + (front ? 88 : 84);
  const [sr, sg, sb] = T.smoke;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W * PX}" height="${H * PX}">
  <defs>
    <radialGradient id="glow" cx="${cx}" cy="${cy}" r="${T.glowR}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="${T.glow[0][0]}" stop-opacity="${T.glow[0][1]}"/><stop offset="0.28" stop-color="${T.glow[1][0]}" stop-opacity="${T.glow[1][1]}"/>
      <stop offset="0.6" stop-color="${T.glow[2][0]}" stop-opacity="${T.glow[2][1]}"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
    <radialGradient id="core" cx="${cx}" cy="${cy}" r="30" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#ff3a2f" stop-opacity="${T.core}"/><stop offset="1" stop-color="#ff3a2f" stop-opacity="0"/></radialGradient>
    <radialGradient id="rayfade" cx="${cx}" cy="${cy}" r="85" gradientUnits="userSpaceOnUse">
      <stop offset="0.08" stop-color="#fff" stop-opacity="1"/><stop offset="0.55" stop-color="#fff" stop-opacity="0.45"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <mask id="raymask"><rect width="${W}" height="${H}" fill="url(#rayfade)"/></mask>
    <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <radialGradient id="lamp"><stop offset="0" stop-color="#fff"/><stop offset="0.25" stop-color="#ffe9e4" stop-opacity="0.7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
    <radialGradient id="floor" cx="${cx}" cy="${fy}" r="58" gradientTransform="translate(0 ${fy}) scale(1 0.34) translate(0 ${-fy})" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#c0141c" stop-opacity="${T.floor}"/><stop offset="1" stop-color="#c0141c" stop-opacity="0"/></radialGradient>
    <pattern id="mesh" width="3.6" height="3.6" patternUnits="userSpaceOnUse" patternTransform="rotate(45 ${cx} 90)">
      <path d="M0,0 H3.6 M0,0 V3.6" stroke="#b9b9b9" stroke-width="0.17" fill="none"/></pattern>
    <linearGradient id="meshfade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="${meshTop / H}" stop-color="#fff" stop-opacity="0"/><stop offset="${(meshTop + 22) / H}" stop-color="#fff" stop-opacity="1"/>
      <stop offset="${(BL + 100) / H}" stop-color="#fff" stop-opacity="0.8"/><stop offset="${(BL + 114) / H}" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="meshmask"><rect width="${W}" height="${H}" fill="url(#meshfade)"/></mask>
    <filter id="soft" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="0.5"/></filter>
    <filter id="blur2" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.2"/></filter>
    <filter id="meshblur"><feGaussianBlur stdDeviation="0.09"/></filter>
    <filter id="smoke" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.028 0.05" numOctaves="5" seed="${front ? 7 : 19}"/>
      <feColorMatrix type="matrix" values="0 0 0 0 ${sr}  0 0 0 0 ${sg}  0 0 0 0 ${sb}  2.4 0 0 0 -1.05"/></filter>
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
    <radialGradient id="vig" cx="0.5" cy="0.42" r="0.78"><stop offset="0.55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="${T.vig}"/></radialGradient>
    <linearGradient id="foot" x1="0" y1="0" x2="0" y2="1">
      <stop offset="${(BL + 104) / H}" stop-color="#000" stop-opacity="0"/><stop offset="${(BL + 118) / H}" stop-color="#000" stop-opacity="0.9"/><stop offset="1" stop-color="#000" stop-opacity="0.96"/></linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="${toneKey === 'dark' ? '#040404' : '#070707'}"/>
  <rect width="${W}" height="${H}" fill="url(#glow)"/>
  <g mask="url(#raymask)" filter="url(#soft)">${rays}</g>
  <rect width="${W}" height="${H}" filter="url(#smoke)" mask="url(#smokemask)" opacity="${T.smokeOp}"/>
  <rect width="${W}" height="${H}" filter="url(#haze)" mask="url(#hazemask)" opacity="${T.haze}"/>
  <g filter="url(#blur2)">${lights}</g>
  <rect width="${W}" height="${H}" fill="url(#core)"/>
  <rect width="${W}" height="${H}" fill="url(#floor)"/>
  <g mask="url(#meshmask)" opacity="${T.mesh}" filter="url(#meshblur)"><rect width="${W}" height="${H}" fill="url(#mesh)"/></g>
  <rect width="${W}" height="${H}" fill="url(#vig)"/>
  <rect width="${W}" height="${H}" fill="url(#foot)"/>
  ${dust}
  <rect width="${W}" height="${H}" filter="url(#grain)" opacity="0.13"/>
</svg>`;
}

// ---- pass typography pieces ---------------------------------------------------------------------
// red rules with spear tips pointing outward, around a word (the crest-bar language)
const spearRule = (dir, len) => `<svg viewBox="0 -1 ${len} 2" style="width:${len}mm;height:2mm;display:block;${dir < 0 ? 'transform:scaleX(-1)' : ''}">
  <path d="M0,-0.28 L${len - 3.2},-0.28 L${len - 3.2},-0.62 L${len},0 L${len - 3.2},0.62 L${len - 3.2},0.28 L0,0.28 Z" fill="${WAR_RED}"/></svg>`;
const spaced = (ls) => `letter-spacing:${ls}em;margin-right:-${ls}em`;
const crown = (w) => svgOf(warLogo({ red: WAR_RED }, ['Crown']), `width:${w}mm`);

const sponsors = (top) => {
  const logos = [
    svgOf(axLogo(WHITE), 'height:11.6mm'),
    svgOf(yacLogo(WHITE), 'width:25mm'),
    `<img src="data:image/png;base64,${b64(RAB_WHITE)}" style="height:12.2mm;display:block">`,
    svgOf(emblemLogo(WHITE), 'width:17.5mm'),
  ];
  return `<div style="position:absolute;left:7mm;right:7mm;top:${top}mm;height:15mm;display:flex;align-items:center;justify-content:space-between">${logos.join('')}</div>`;
};
const divider = (top) => `<div style="position:absolute;left:12mm;right:12mm;top:${top}mm;height:0.25mm;background:linear-gradient(90deg,rgba(255,255,255,0),rgba(255,255,255,.28) 30%,rgba(255,255,255,.28) 70%,rgba(255,255,255,0))"></div>
  <div style="position:absolute;left:50%;top:${top - 1.6}mm;transform:translateX(-50%);background:#020202;padding:0 2.2mm">${crown(6.4)}</div>`;
const microtext = (txt) => {
  const run = Array(3).fill(txt).join('  ·  ');
  const col = (x, rot) => `<div style="position:absolute;left:${x}mm;top:74mm;width:0;height:0"><div style="position:absolute;transform:translate(-50%,-50%) rotate(${rot}deg);white-space:nowrap;font:400 1.55mm/1 Oswald;${spaced(0.32)};color:rgba(255,255,255,.17)">${run}</div></div>`;
  return col(4.6, -90) + col(TW - 4.6, 90);
};
const redBox = (top, text) => `<div style="position:absolute;left:0;right:0;top:${top}mm;display:flex;justify-content:center">
    <div style="border:0.32mm solid ${WAR_RED};padding:1.75mm 4.4mm 1.4mm 4.4mm;font:400 5mm/1 Bebas;color:${WAR_RED};white-space:nowrap"><span style="${spaced(0.2)}">${text}</span></div></div>`;
const passWord = (top, size, rule, gap) => `<div style="position:absolute;left:0;right:0;top:${top}mm;display:flex;align-items:center;justify-content:center;gap:${gap}mm">
      ${spearRule(-1, rule)}<div style="font:400 ${size}mm/0.8 Bebas;color:${WAR_RED};${spaced(0.42)};padding-top:${size * 0.075}mm">PASS</div>${spearRule(1, rule)}</div>`;
const allAccess = (top, fitMm, size) => `<div style="position:absolute;left:0;right:0;top:${top}mm;text-align:center"><span data-fit="${fitMm}" style="font:400 ${size}mm/0.8 Bebas;color:${WHITE};letter-spacing:.012em;white-space:nowrap;display:inline-block">ALL ACCESS</span></div>`;

function front(bg) {
  return `<div class="side">
  <img class="bg" src="${bg}">
  <div class="trim">
    <div style="position:absolute;left:0;right:0;top:13.2mm;text-align:center;font:500 2.3mm/1 Oswald;color:rgba(244,244,242,.86)"><span style="${spaced(0.36)}">PRESENTED BY AX CARPENTRY</span></div>
    ${warFull('position:absolute;left:6mm;top:19.4mm;width:93mm;height:auto;overflow:visible')}
    ${allAccess(64.2, 80, 26)}
    ${passWord(83.6, 7.8, 20, 3.2)}
    ${redBox(94.6, 'OFFICIAL CREDENTIAL')}
    ${divider(116.2)}
    ${sponsors(122.4)}
    ${microtext('WAR FIGHTING CHAMPIONSHIPS  ·  ALL ACCESS')}
  </div></div>`;
}

function back(bg) {
  const rules = ['MUST BE WORN AND VISIBLE AT ALL TIMES', 'NON-TRANSFERABLE', 'ACCESS MAY BE REVOKED AT THE PROMOTER’S DISCRETION', 'LOST PASSES WILL NOT BE REPLACED'];
  return `<div class="side">
  <img class="bg" src="${bg}">
  <div class="trim">
    <div style="position:absolute;left:35mm;top:15.6mm">${crown(35)}</div>
    ${allAccess(36.6, 60, 15)}
    ${passWord(51.2, 5.6, 16, 2.6)}
    <div style="position:absolute;left:13mm;right:13mm;top:61.6mm;border:0.25mm solid rgba(255,255,255,.2);background:rgba(0,0,0,.45);padding:4.2mm 4mm 3.6mm">
      <div style="text-align:center;font:500 2.05mm/1 Oswald;color:${WAR_RED};margin-bottom:3.1mm"><span style="${spaced(0.34)}">CONDITIONS OF ACCESS</span></div>
      ${rules.map((t) => `<div style="text-align:center;font:400 2.15mm/1.25 Oswald;color:rgba(244,244,242,.88);margin-top:1.55mm"><span style="${spaced(0.12)}">${t}</span></div>`).join('')}
    </div>
    <div style="position:absolute;left:0;right:0;top:94.2mm;text-align:center;font:500 2.3mm/1 Oswald;color:rgba(244,244,242,.86)"><span style="${spaced(0.34)}">WAR FIGHTING CHAMPIONSHIPS</span></div>
    ${pybBanner('position:absolute;left:19.5mm;top:100.4mm;width:66mm;height:auto')}
    ${divider(116.2)}
    ${sponsors(122.4)}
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

// ---- lanyard artwork (vector) ---------------------------------------------------------------------
// One half (450 mm), reading from the neck (x = 0) to the clip (x = 450). Units repeat back from the
// clip end so the WAR logo always sits just above the clip.
function lanyardHalf() {
  const mid = LW / 2;
  const [rw, rh] = pngSize(RAB_MARK);
  const warH = 44 * WAR_VB[3] / WAR_VB[2];
  const war = { w: 44, svg: (x) => `<svg x="${n2(x)}" y="${n2(mid - warH / 2)}" width="44" height="${n2(warH)}" viewBox="${WAR_VB.join(' ')}" overflow="visible">${WAR_INNER}</svg>` };
  const logoItem = (logo, { w, h }) => {
    const [x0, y0, x1, y1] = logo.box, bw = x1 - x0, bh = y1 - y0;
    const s = w ? w / bw : h / bh, hh = bh * s;
    return { w: bw * s, svg: (x) => `<g transform="translate(${n2(x - x0 * s)} ${n2(mid - hh / 2 - y0 * s)}) scale(${s.toFixed(4)})">${logo.svg}</g>` };
  };
  const yac = logoItem(yacLogo(WHITE), { w: 36 });
  const ax = logoItem(axEmblem(WHITE), { h: 9.4 });
  const cc = logoItem(emblemLogo(WHITE), { w: 14.5 });
  const rabW = 13.5, rabH = rabW * rh / rw;
  const rab = { w: rabW, svg: (x) => `<image href="data:image/png;base64,${b64(RAB_MARK)}" x="${n2(x)}" y="${n2(mid - rabH / 2)}" width="${rabW}" height="${n2(rabH)}"/>` };
  const crownSep = logoItem(warLogo({ red: WAR_RED }, ['Crown']), { w: 6.2 });
  const dot = { w: 1.1, svg: (x) => `<circle cx="${n2(x + 0.55)}" cy="${mid}" r="0.55" fill="${WAR_RED}"/>` };
  const spearL = { w: 9, svg: (x) => `<path d="M${n2(x)},${mid} L${n2(x + 2.4)},${mid - 0.75} L${n2(x + 2.4)},${mid - 0.3} L${n2(x + 9)},${mid - 0.3} L${n2(x + 9)},${mid + 0.3} L${n2(x + 2.4)},${mid + 0.3} L${n2(x + 2.4)},${mid + 0.75} Z" fill="${WAR_RED}"/>` };
  const spearR = { w: 9, svg: (x) => `<g transform="translate(${n2(2 * x + 9)} 0) scale(-1 1)">${spearL.svg(x)}</g>` };
  // one unit in reading order (neck -> clip): emblems, Your Automotive Centre, WAR (hero, next to the clip)
  const unit = [[crownSep, 7], [ax, 6], [dot, 6], [rab, 6], [dot, 6], [cc, 9], [yac, 7], [spearL, 4], [war, 4], [spearR, 9]];
  const unitLen = unit.reduce((a, [it, g]) => a + it.w + g, 0);
  let out = '';
  for (let end = HALF - 6; end > -unitLen; end -= unitLen) {    // WAR ends 28 mm from the clip, last 15 mm clear for the crimp
    let x = end - unitLen;
    const xs = unit.map(([it, g]) => { const x0 = x; x += it.w + g; return x0; });
    const warOn = xs[unit.findIndex(([it]) => it === war)] >= 3;
    // only whole items near the neck fold, and no spears without their WAR logo
    unit.forEach(([it], i) => { if (xs[i] >= 3 && (warOn || (it !== spearL && it !== spearR))) out += it.svg(xs[i]); });
  }
  // tonal claw streaks in the ground (the kit's War Streaks language), very quiet
  const r = rng(303);
  let streaks = '';
  for (let i = 0; i < 70; i++) {
    const x = r() * HALF, y = 3 + r() * (LW - 6), l = 6 + r() * 16, a = (-18 + (r() - 0.5) * 8) * Math.PI / 180;
    streaks += `<path d="M${n2(x)},${n2(y)} l${n2(l * Math.cos(a))},${n2(l * Math.sin(a))}" stroke="#262626" stroke-width="${n2(0.4 + r() * 0.9)}" stroke-linecap="round" opacity="${n2(0.5 + r() * 0.5)}"/>`;
  }
  return `<svg width="${HALF}" height="${LW}" overflow="hidden"><rect width="${HALF}" height="${LW}" fill="#0b0b0b"/>${streaks}
    <rect y="1.6" width="${HALF}" height="0.55" fill="${WAR_RED}"/><rect y="${LW - 2.15}" width="${HALF}" height="0.55" fill="${WAR_RED}"/>
    <rect y="2.7" width="${HALF}" height="0.18" fill="#fff" opacity="0.18"/><rect y="${LW - 2.88}" width="${HALF}" height="0.18" fill="#fff" opacity="0.18"/>
    ${out}</svg>`;
}
// full strap for production: [half rotated 180] [half], the fold (neck) at 450 mm
const lanyardInner = (half) => `<g transform="rotate(180 ${HALF / 2} ${LW / 2})">${half}</g><g transform="translate(${HALF} 0)">${half}</g>`;

// ---- mockups --------------------------------------------------------------------------------------
const MOCK_DEFS = `
    <filter id="cardshadow" x="-30%" y="-20%" width="160%" height="150%">
      <feGaussianBlur in="SourceAlpha" stdDeviation="5"/><feOffset dx="3" dy="9" result="b"/><feFlood flood-color="#000" flood-opacity="0.75"/><feComposite in2="b" operator="in" result="s"/>
      <feGaussianBlur in="SourceAlpha" stdDeviation="0.8"/><feOffset dx="0.6" dy="1.4" result="b2"/><feFlood flood-color="#000" flood-opacity="0.6"/><feComposite in2="b2" operator="in" result="s2"/>
      <feMerge><feMergeNode in="s"/><feMergeNode in="s2"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="strapshadow" x="-5%" y="-60%" width="110%" height="220%"><feGaussianBlur in="SourceAlpha" stdDeviation="1.6"/><feOffset dx="1.5" dy="4"/><feComponentTransfer><feFuncA type="linear" slope="0.6"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <linearGradient id="gloss" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity="0.09"/><stop offset="0.32" stop-color="#fff" stop-opacity="0.02"/><stop offset="0.38" stop-color="#fff" stop-opacity="0.1"/>
      <stop offset="0.46" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="0.03"/></linearGradient>
    <linearGradient id="metalH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f4f4f4"/><stop offset="0.35" stop-color="#a9a9a9"/><stop offset="0.55" stop-color="#e2e2e2"/><stop offset="1" stop-color="#6b6b6b"/></linearGradient>
    <linearGradient id="metalV" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#7a7a7a"/><stop offset="0.4" stop-color="#f2f2f2"/><stop offset="0.7" stop-color="#bdbdbd"/><stop offset="1" stop-color="#5e5e5e"/></linearGradient>
    <linearGradient id="strapshade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0.35"/><stop offset="0.25" stop-color="#fff" stop-opacity="0.04"/><stop offset="0.7" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity="0.4"/></linearGradient>
`;

// metal crimp + J-hook + the card, tilted slightly about the crimp
function badge({ png, cx, rot, id, cardTop, crimpY }) {
    const top = cardTop;
    const card = `<g filter="url(#cardshadow)"><image href="${png}" x="${cx - TW / 2}" y="${top}" width="${TW}" height="${TH}"/></g>
      <path d="M${cx - TW / 2 + CORNER},${top} H${cx + TW / 2 - CORNER} Q${cx + TW / 2},${top} ${cx + TW / 2},${top + CORNER} V${top + TH - CORNER} Q${cx + TW / 2},${top + TH} ${cx + TW / 2 - CORNER},${top + TH} H${cx - TW / 2 + CORNER} Q${cx - TW / 2},${top + TH} ${cx - TW / 2},${top + TH - CORNER} V${top + CORNER} Q${cx - TW / 2},${top} ${cx - TW / 2 + CORNER},${top} Z
        M${cx - SLOT.w / 2 + 1.5},${top + SLOT.top} H${cx + SLOT.w / 2 - 1.5} A1.5,1.5 0 0 1 ${cx + SLOT.w / 2 - 1.5},${top + SLOT.top + SLOT.h} H${cx - SLOT.w / 2 + 1.5} A1.5,1.5 0 0 1 ${cx - SLOT.w / 2 + 1.5},${top + SLOT.top} Z"
        fill="url(#gloss)" fill-rule="evenodd" stroke="#fff" stroke-opacity="0.16" stroke-width="0.22"/>`;
    const slotMid = top + SLOT.top + SLOT.h / 2;
    const hook = `<clipPath id="${id}-hookclip"><rect x="${cx - 20}" y="0" width="40" height="${slotMid}"/></clipPath>
      <g clip-path="url(#${id}-hookclip)">
        <path d="M${cx},${crimpY + 17.5} V${slotMid - 2.6} Q${cx},${slotMid + 0.6} ${cx + 3},${slotMid + 0.6}" fill="none" stroke="url(#metalV)" stroke-width="2.4" stroke-linecap="round"/></g>
      <rect x="${cx - 2.1}" y="${crimpY + 13.2}" width="4.2" height="5.2" rx="1.2" fill="url(#metalH)"/>
      <circle cx="${cx}" cy="${crimpY + 10.6}" r="3.3" fill="none" stroke="url(#metalV)" stroke-width="1.25"/>`;
    const crimp = `<rect x="${cx - 8.5}" y="${crimpY - 1}" width="17" height="8.6" rx="1.6" fill="url(#metalH)"/>
      <path d="M${cx - 7.6},${crimpY + 1.5} H${cx + 7.6} M${cx - 7.6},${crimpY + 5.2} H${cx + 7.6}" stroke="#6d6d6d" stroke-width="0.35" opacity="0.8"/>
      <rect x="${cx - 8.5}" y="${crimpY - 1}" width="17" height="8.6" rx="1.6" fill="none" stroke="#3a3a3a" stroke-width="0.25"/>`;
    return `<g transform="rotate(${rot} ${cx} ${crimpY + 4})">${crimp}<g>${card}</g>${hook}</g>`;
}
const specks = (MW, MH, seed, n) => {
  const r = rng(seed);
  let out = '';
  for (let i = 0; i < n; i++) out += `<circle cx="${n2(r() * MW)}" cy="${n2(r() * MH)}" r="${n2(0.05 + r() * 0.12)}" fill="#fff" opacity="${n2(0.03 + r() * 0.07)}"/>`;
  return out;
};

function scene({ MW, MH, pxW, passes, cardTop, crimpY, spread }) {
  // a strap from a point off the top edge to the crimp; the art runs neck -> clip along it
  const strap = (id, x0, y0, x1, y1) => {
    const deg = Math.atan2(y1 - y0, x1 - x0) * 180 / Math.PI, len = Math.hypot(x1 - x0, y1 - y0), hw = LW / 2;
    return `<g transform="translate(${n2(x0)} ${n2(y0)}) rotate(${n2(deg)})">
      <clipPath id="${id}"><path d="M0,${-hw} L${n2(len - 14)},${-hw} L${n2(len)},-7 L${n2(len)},7 L${n2(len - 14)},${hw} L0,${hw} Z"/></clipPath>
      <g filter="url(#strapshadow)"><g clip-path="url(#${id})">
        <use href="#strapart" transform="translate(${n2(len - HALF)} ${-hw})"/>
        <rect x="-2" y="${-hw}" width="${n2(len + 4)}" height="${LW}" fill="url(#strapshade)"/>
      </g></g></g>`;
  };
  const hang = (p) => `${strap(p.id + 'L', p.cx - spread, -8, p.cx - 5, crimpY + 1)}${strap(p.id + 'R', p.cx + spread, -8, p.cx + 5, crimpY + 1)}${badge({ ...p, cardTop, crimpY })}`;
  return `<!doctype html><html><head><meta charset="utf-8">${FONTS}<style>html,body{margin:0;background:#0b0b0b}</style></head><body>
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MW} ${MH}" width="${pxW}" height="${pxW * MH / MW}" style="display:block">
  <defs>
    <g id="strapart">${lanyardHalf()}</g>
    <radialGradient id="bgr" cx="0.5" cy="0.2" r="0.9"><stop offset="0" stop-color="#2a2a2a"/><stop offset="0.55" stop-color="#151515"/><stop offset="1" stop-color="#060606"/></radialGradient>
    <radialGradient id="redbloom" cx="0.5" cy="0.6" r="0.5"><stop offset="0" stop-color="#ED1C24" stop-opacity="0.13"/><stop offset="1" stop-color="#ED1C24" stop-opacity="0"/></radialGradient>
    ${MOCK_DEFS}
  </defs>
  <rect width="${MW}" height="${MH}" fill="url(#bgr)"/>
  <rect width="${MW}" height="${MH}" fill="url(#redbloom)"/>
  ${specks(MW, MH, 91, 260)}
  ${passes.map(hang).join('')}
  </svg></body></html>`;
}

// Portrait shot of the whole lanyard: the strap laid out as a loop (round over the top, as if around a
// neck, straight tangents down to the crimp) with the pass below. The strap is drawn in short pieces
// along that path so the print bends round the curve.
function loopScene({ MW, MH, pxW, png, rot, topY, bottom = 30, off = 4.2, tuck = 6 }) {
  const cx = MW / 2, hw = LW / 2, TP = 18, PW = 4.5;  // taper into the crimp: length, pinched half-width
  const cardTop = MH - bottom - TH, crimpY = cardTop - 28, qy = crimpY + 1;
  const geo = (R) => {
    const cy = topY + R, dy = qy - cy, d = Math.hypot(off, dy), tl = Math.sqrt(d * d - R * R), b = Math.acos(R / d);
    const a1 = Math.atan2(dy, -off) + b, a2 = Math.atan2(dy, off) - b + 2 * Math.PI;
    return { R, cy, tl, a1, a2, arc: R * (a2 - a1) };
  };
  // pick the radius that uses the visible strap length (900 mm less what tucks into the crimp each end)
  let lo = 20, hi = (qy - topY) / 2 - 1;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2, t = geo(m); if (2 * t.tl + t.arc < LL - 2 * tuck) lo = m; else hi = m; }
  const g = geo((lo + hi) / 2);
  const P = (a) => [cx + g.R * Math.cos(a), g.cy + g.R * Math.sin(a)];
  let n = 0;
  const piece = ([x, y], ang, s0, len, clipD) => {
    n++;
    return `<g transform="translate(${n2(x)} ${n2(y)}) rotate(${(ang * 180 / Math.PI).toFixed(3)})">
      <clipPath id="lp${n}"><path d="${clipD}"/></clipPath>
      <g clip-path="url(#lp${n})"><use href="#fullart" transform="translate(${(-(s0 + tuck)).toFixed(3)} ${-hw})"/>
        <rect x="-2" y="${-hw}" width="${n2(len + 4)}" height="${LW}" fill="url(#strapshade)"/></g></g>`;
  };
  const Ql = [cx - off, qy], Qr = [cx + off, qy], T1 = P(g.a1), T2 = P(g.a2);
  let strap = piece(Ql, Math.atan2(T1[1] - Ql[1], T1[0] - Ql[0]), 0, g.tl,
    `M0,${-PW} L${TP},${-hw} L${n2(g.tl + 0.6)},${-hw} L${n2(g.tl + 0.6)},${hw} L${TP},${hw} L0,${PW} Z`);
  const N = Math.ceil(g.arc / 2), dA = (g.a2 - g.a1) / N, c = 2 * g.R * Math.sin(dA / 2), e = hw * Math.tan(dA / 2) + 0.15;
  for (let k = 0; k < N; k++) {
    const a = g.a1 + k * dA;
    strap += piece(P(a), a + dA / 2 + Math.PI / 2, g.tl + k * g.R * dA, c, `M${n2(-e)},${-hw} H${n2(c + e)} V${hw} H${n2(-e)} Z`);
  }
  const s2 = g.tl + g.arc;
  strap += piece(T2, Math.atan2(Qr[1] - T2[1], Qr[0] - T2[0]), s2, g.tl,
    `M-0.6,${-hw} L${n2(g.tl - TP)},${-hw} L${n2(g.tl)},${-PW} L${n2(g.tl)},${PW} L${n2(g.tl - TP)},${hw} L-0.6,${hw} Z`);
  const cardMid = (cardTop + TH / 2) / MH;
  return `<!doctype html><html><head><meta charset="utf-8"><style>html,body{margin:0;background:#0b0b0b}</style></head><body>
  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${MW} ${MH}" width="${pxW}" height="${n2(pxW * MH / MW)}" style="display:block">
  <defs>
    <g id="fullart">${lanyardInner(lanyardHalf())}</g>
    <radialGradient id="bgr" cx="0.5" cy="0.42" r="0.8"><stop offset="0" stop-color="#262626"/><stop offset="0.5" stop-color="#141414"/><stop offset="1" stop-color="#050505"/></radialGradient>
    <radialGradient id="redbloom" cx="0.5" cy="${n2(cardMid)}" r="0.42"><stop offset="0" stop-color="#ED1C24" stop-opacity="0.14"/><stop offset="1" stop-color="#ED1C24" stop-opacity="0"/></radialGradient>
    <radialGradient id="loopglow" cx="0.5" cy="${n2((topY + g.R) / MH)}" r="0.3"><stop offset="0" stop-color="#ED1C24" stop-opacity="0.06"/><stop offset="1" stop-color="#ED1C24" stop-opacity="0"/></radialGradient>
    <filter id="surface" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.6" numOctaves="2" seed="4"/>
      <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0.5 0 0 0 -0.22"/></filter>
    <filter id="loopshadow" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur in="SourceAlpha" stdDeviation="1.8"/><feOffset dx="1.2" dy="3.5"/><feComponentTransfer><feFuncA type="linear" slope="0.65"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    ${MOCK_DEFS}
  </defs>
  <rect width="${MW}" height="${MH}" fill="url(#bgr)"/>
  <rect width="${MW}" height="${MH}" fill="url(#loopglow)"/>
  <rect width="${MW}" height="${MH}" fill="url(#redbloom)"/>
  <rect width="${MW}" height="${MH}" filter="url(#surface)" opacity="0.18"/>
  ${specks(MW, MH, 57, 420)}
  <g filter="url(#loopshadow)">${strap}</g>
  ${badge({ png, cx, rot, id: 'loop', cardTop, crimpY })}
  </svg></body></html>`;
}

// ---- render ---------------------------------------------------------------------------------------
const OPTIONS = [['red', 'Option-1'], ['dark', 'Option-2']];
const slotMask = `data:image/svg+xml;base64,${Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${TW} ${TH}"><path fill-rule="evenodd" fill="#000" d="M${CORNER},0 H${TW - CORNER} Q${TW},0 ${TW},${CORNER} V${TH - CORNER} Q${TW},${TH} ${TW - CORNER},${TH} H${CORNER} Q0,${TH} 0,${TH - CORNER} V${CORNER} Q0,0 ${CORNER},0 Z M${TW / 2 - SLOT.w / 2 + 1.5},${SLOT.top} H${TW / 2 + SLOT.w / 2 - 1.5} A1.5,1.5 0 0 1 ${TW / 2 + SLOT.w / 2 - 1.5},${SLOT.top + SLOT.h} H${TW / 2 - SLOT.w / 2 + 1.5} A1.5,1.5 0 0 1 ${TW / 2 - SLOT.w / 2 + 1.5},${SLOT.top} Z"/></svg>`).toString('base64')}`;

const browser = await chromium.launch();
try {
  const previews = {};
  for (const [tone, label] of OPTIONS) {
    const bgs = {};
    for (const side of ['front', 'back']) {
      const p = await browser.newPage({ viewport: { width: Math.ceil(W * PX), height: Math.ceil(H * PX) }, deviceScaleFactor: 400 / 96 });
      await p.setContent(`<html><body style="margin:0">${atmosphere(side, tone)}</body></html>`);
      const f = path.join(TMP, `bg_${tone}_${side}.jpg`); // q95 JPEG keeps the print PDF light; the grain hides any artefacts
      await p.screenshot({ path: f, type: 'jpeg', quality: 95, clip: { x: 0, y: 0, width: W * PX, height: H * PX } });
      await p.close();
      bgs[side] = `data:image/jpeg;base64,${b64(f)}`;
    }
    const pg = await browser.newPage();
    await pg.setContent(page(front(bgs.front) + back(bgs.back)));
    await fit(pg);
    await pg.pdf({ path: path.join(OUT, `WAR-FC-All-Access-Pass-${label}-Print.pdf`), width: `${W}mm`, height: `${H}mm`, printBackground: true, preferCSSPageSize: true });
    await pg.close();
    for (const side of ['front', 'back']) {
      const p = await browser.newPage({ viewport: { width: Math.ceil(TW * PX), height: Math.ceil(TH * PX) }, deviceScaleFactor: 300 / 96 });
      await p.setContent(page(`<div style="position:absolute;left:-${BL}mm;top:-${BL}mm">${(side === 'front' ? front : back)(bgs[side])}</div>`,
        `html,body{background:transparent} body{width:${TW}mm;height:${TH}mm;overflow:hidden;position:relative;-webkit-mask:url("${slotMask}") 0 0/100% 100% no-repeat;mask:url("${slotMask}") 0 0/100% 100% no-repeat}`));
      await fit(p);
      const f = path.join(OUT, `WAR-FC-All-Access-Pass-${label}-${side === 'front' ? 'Front' : 'Back'}.png`);
      await p.screenshot({ path: f, omitBackground: true, clip: { x: 0, y: 0, width: TW * PX, height: TH * PX } });
      await p.close();
      previews[`${tone}_${side}`] = `data:image/png;base64,${b64(f)}`;
    }
  }

  // lanyard: production PDF (vector) and a three-row preview of the strap
  const half = lanyardHalf();
  const full = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${LL} ${LW}" width="${LL}mm" height="${LW}mm" style="display:block">${lanyardInner(half)}</svg>`;
  const lp = await browser.newPage();
  await lp.setContent(`<!doctype html><html><head><style>@page{size:${LL}mm ${LW}mm;margin:0}html,body{margin:0}</style></head><body>${full}</body></html>`);
  await lp.pdf({ path: path.join(OUT, 'WAR-FC-Lanyard-Print.pdf'), width: `${LL}mm`, height: `${LW}mm`, printBackground: true, preferCSSPageSize: true });
  await lp.close();
  const rowLen = 300, rows = LL / rowLen, sc = 7; // 7 CSS px per mm
  const pv = await browser.newPage({ viewport: { width: rowLen * sc + 160, height: 400 }, deviceScaleFactor: 1.5 });
  await pv.setContent(`<!doctype html><html><head>${FONTS}</head><body style="margin:0;background:#d9d9d7;font:500 15px Oswald;color:#333;letter-spacing:.14em;padding-bottom:40px">
    <div style="padding:34px 80px 0">WAR FC LANYARD · 25 × 900 MM · FOLDS AT 450 MM (NECK) · BOTH SIDES READ FROM THE NECK DOWN</div>
    ${Array.from({ length: rows }, (_, i) => `<div style="margin:26px 80px 0;width:${rowLen * sc}px;height:${LW * sc}px;overflow:hidden;box-shadow:0 10px 24px rgba(0,0,0,.25)">
      <svg viewBox="${i * rowLen} 0 ${rowLen} ${LW}" width="${rowLen * sc}" height="${LW * sc}" style="display:block">${lanyardInner(half)}</svg></div>
      <div style="margin:10px 80px 0;font-size:12px;color:#777">${i * rowLen}–${(i + 1) * rowLen} MM${i === 1 ? ' · NECK FOLD AT 450 MM' : ''}${i === 0 ? ' · CLIP END' : ''}${i === rows - 1 ? ' · CLIP END' : ''}</div>`).join('')}
  </body></html>`);
  await pv.evaluate(() => document.fonts.ready);
  await pv.screenshot({ path: path.join(OUT, 'WAR-FC-Lanyard-Preview.png'), fullPage: true });
  await pv.close();

  // mockups
  const m1 = await browser.newPage({ viewport: { width: 1800, height: 1500 }, deviceScaleFactor: 2 });
  await m1.setContent(scene({ MW: 360, MH: 300, pxW: 1800, cardTop: 132, crimpY: 104, spread: 30,
    passes: [{ png: previews.red_front, cx: 118, rot: -2.5, id: 'o1' }, { png: previews.dark_front, cx: 244, rot: 3, id: 'o2' }] }));
  await m1.evaluate(() => document.fonts.ready);
  await m1.screenshot({ path: path.join(OUT, 'WAR-FC-All-Access-Pass-Options-Mockup.png') });
  await m1.close();
  const m2 = await browser.newPage({ viewport: { width: 1400, height: 1750 }, deviceScaleFactor: 2 });
  await m2.setContent(scene({ MW: 240, MH: 300, pxW: 1400, cardTop: 140, crimpY: 112, spread: 50,
    passes: [{ png: previews.red_front, cx: 120, rot: -1.5, id: 'h' }] }));
  await m2.evaluate(() => document.fonts.ready);
  await m2.screenshot({ path: path.join(OUT, 'WAR-FC-Lanyard-Mockup.png') });
  await m2.close();
  const m3 = await browser.newPage({ viewport: { width: 1080, height: 1920 }, deviceScaleFactor: 2 });
  await m3.setContent(loopScene({ MW: 340, MH: 340 * 16 / 9, pxW: 1080, png: previews.dark_front, rot: -1.2, topY: 34 }));
  await m3.screenshot({ path: path.join(OUT, 'WAR-FC-All-Access-Pass-Option-2-Mockup-9x16.png') });
  await m3.close();
  console.log('pass + lanyard done');
} finally {
  await browser.close();
}
