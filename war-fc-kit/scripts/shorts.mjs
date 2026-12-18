// WAR FC event fight shorts — round 3: "War Streaks" in two corner colourways.
// Two cuts (Fight Short: loose, side splits | Compression: tight vale-tudo), front and back.
//  - Black Corner: black ground with tonal claw streaks, red + white brushed accents, black sash
//  - White Corner: white ground with soft grey streaks, dark red + black accents, dark red sash
// Waistband: flat front panel inside the band (like Rival's) with the CAGECRAFT emblem; crown/spear
// band either side; CAGECRAFT wordmark large on the back waistband. No external drawstring.
// Front: big WAR FC crest across the upper front; AX Carpentry horizontal wordmark up the outer side of
// one leg and the AX emblem beside the sash on the other. Back: wide WAR FC wordmark below the
// waistband, Your Automotive Centre (sponsor, one colour) on the open leg; the WAR crown that sat there
// before is kept behind BACK_SPONSOR = false.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';
import { W, H, f, frame, baseDefs, shadingPass, stitch, flatlock, fold, crease, glow, symOutline, mirrorD, both } from './kit.mjs';
import { warLogo, axLogo, axWordmark, axEmblem, axStacked, yacLogo, cagecraftLogo, emblemLogo, place, heightAt, CROWN_D, CROWN_BOX, WAR_RED, WHITE } from './brand.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const SAIRA = fs.readFileSync(path.join(here, '../assets/fonts/saira-italic-latin.woff2')).toString('base64');
const FONT_CSS = `<style>@font-face{font-family:'Saira WAR';font-style:italic;font-weight:100 900;src:url(data:font/woff2;base64,${SAIRA}) format('woff2');}</style>`;
// sash lettering as outlines (scripts/outline_text.mjs): print files carry paths, not an embedded font
const SASH_TEXT = JSON.parse(fs.readFileSync(path.join(here, '../assets/sash_text.json'), 'utf8'));
const sashText = (x, y, size, fill) => `<path d="${SASH_TEXT.d}" fill="${fill}" transform="translate(${f(x)} ${f(y)}) scale(${(size / 1000).toFixed(5)})"/>`;

// ---------------------------------------------------------------------------- production build
// BUILD.supplier = true puts the approved design on the supplier's templates (Dec 2026 order):
//  - Fight Short: NON VELCRO SHORTER CUT, 6" inseam (Rev F; Rev E used the 7.5" CURVED CUT, Revs A-D the
//    4.5" CURVED SHORTER CUT). The pitch was drawn on the 7.5" curved cut, so the legs below the crotch
//    are scaled to 80 %. Square hem corners; the template has no side splits, so a straight slit of about
//    3" (7.5 cm) is added up each side seam (client: "small cuts in the side, just a few inches").
//    No J-stitch faux fly.
//  - Compression: FRONT BACK 2 SEAM SHORTER CUT, 7.4" inseam. The pitch drawing is about 8.6", so the
//    legs below the crotch are scaled to 86 %. Curved front and back panel seams replace the
//    centre-front and side flatlocks; the CAGECRAFT emblem is printed straight on the waistband.
// BUILD.print = true renders print layers only (no shading, stitching or seam rendering), with bleed
// past the outline and the outline / seams as a cyan guide layer.
export const BUILD = { supplier: false, print: false };
// drawing scale, size M: the pitch fight short's 7.5" inseam is 428 px; the compression's 8.6" is 540 px
export const PX_PER_CM = { 'fight-short': 22.5, compression: 24.7 };
export const BLEED = 45; // px, about 2 cm
export const GUIDE = '#00AEEF';
// supplier legs: below the crotch line, y is scaled toward it (rise and waistband unchanged)
export const LEGS = { 'fight-short': { crotch: 1432, k: 6 / 7.5 }, compression: { crotch: 1290, k: 7.4 / 8.6 } };
const legY = (cut, y) => { const g = LEGS[cut]; return BUILD.supplier && y > g.crotch ? g.crotch + (y - g.crotch) * g.k : y; };
const legD = (cut, d) => (BUILD.supplier ? d.replace(/(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/g, (m, x, y) => `${x},${f(legY(cut, +y))}`) : d);
const legHalf = (cut, half) => ({ start: half.start, segs: half.segs.map(([c, ...n]) => [c, ...n.map((v, i) => (i % 2 ? Math.round(legY(cut, v) * 10) / 10 : v))]) });
// data-part tags let the tech pack measure each print placement from the rendered artwork
const tag = (part, svg) => `<g data-part="${part}">${svg}</g>`;
const fy = (y) => legY('fight-short', y), fyD = (d) => legD('fight-short', d);
// supplier 2-seam compression: curved panel seams from the waistband into the crotch (front narrower)
const CP2 = {
  front: 'M826,816 C823,960 826,1080 846,1150 C872,1236 940,1282 1000,1292',
  back: 'M764,816 C758,960 768,1090 806,1160 C850,1240 930,1284 1000,1292',
};
// print-file frame: art clipped to the outline grown by the bleed, waistband on top with its own bleed,
// cyan guides. The bleed outline is a real offset path (scripts/bleed_offset.py), not an SVG mask: Chromium
// writes masked content to PDF as a bitmap, and the supplier needs the artwork as vectors.
const BLEED_CACHE = new Map();
function bleedPath(sil) {
  if (!BLEED_CACHE.has(sil)) {
    const py = path.join(path.dirname(new URL(import.meta.url).pathname), 'bleed_offset.py');
    BLEED_CACHE.set(sil, execFileSync('python3', ['-I', py], { input: JSON.stringify({ d: sil, r: BLEED }), encoding: 'utf8' }));
  }
  return BLEED_CACHE.get(sil);
}
function printFrame(body, wbArt, sil, wbBleed, guides, extraDefs = '') {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>${baseDefs()}${extraDefs}
    <clipPath id="bleed"><path d="${bleedPath(sil)}"/></clipPath>
    <clipPath id="wbb"><path d="${wbBleed}"/></clipPath></defs>
  <rect width="${W}" height="${H}" fill="#fff"/>
  <g clip-path="url(#bleed)">${body}</g>
  ${wbArt ? `<g clip-path="url(#wbb)"><path d="${wbBleed}" fill="#0f0f0f"/>${wbArt}</g>` : ''}
  <g fill="none" stroke="${GUIDE}" stroke-width="3" id="guides">${guides}</g>
  </svg>`;
}
// waistband print area with bleed above and to the sides, ending on the waistband seam
const wbBleedPath = (xl, xr, top, side, bottomQ) => `M${xl - BLEED},${top - BLEED} L${xr + BLEED},${top - BLEED} L${xr + BLEED},${side} L${xr},${side} ${bottomQ} L${xl - BLEED},${side} Z`;

export const CONCEPTS = {
  black: {
    key: 'black', label: 'Black Corner', name: 'War Streaks', sub: 'Black ground, tonal claw streaks, red and white brushed accents',
    base: '#121212', tones: ['#1b1b1b', '#202020', '#262626', '#2c2c2c'], accent: WAR_RED, accent2: WHITE,
    sash: '#0b0b0b', keyline: WAR_RED, spear: WAR_RED, logo: { red: WAR_RED, white: WHITE }, ax: WHITE,
    warBand: { fill: '#0b0b0b', keyline: WAR_RED },
    light: false, shade: 1, splitFill: '#050505', stitch: '#3a3a3a', seamOp: 0.6,
  },
  white: {
    key: 'white', label: 'White Corner', name: 'War Streaks (white)', sub: 'White ground, soft grey streaks, dark red brushed accents',
    base: '#EEEEEC', tones: ['#e2e2e0', '#dadad8', '#e7e7e5', '#d3d3d1'], accent: '#8E0B13', accent2: '#151515',
    sash: '#8E0B13', keyline: '#151515', spear: WHITE, logo: { red: WAR_RED, white: '#151515' }, ax: '#151515',
    warBand: { fill: '#151515', keyline: '#8E0B13' },
    light: true, shade: 0.42, splitFill: '#c9c9c7', stitch: '#a2a2a0', seamOp: 0.2,
  },
};

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

// ---------------------------------------------------------------------------- brand band
// crest bar from the WAR FC logo: crown centred, spear bars pointing out to each end, red rules
function crownBand(x0, x1, yc, h = 30) {
  const cw = h * 1.9, s = cw / (CROWN_BOX[2] - CROWN_BOX[0]), ch = (CROWN_BOX[3] - CROWN_BOX[1]) * s;
  const cx = (x0 + x1) / 2, gap = h * 0.45, t = h * 0.14;
  const crown = `<path transform="translate(${f(cx - cw / 2)} ${f(yc - ch / 2)}) scale(${s.toFixed(4)}) translate(${-CROWN_BOX[0]} 0)" d="${CROWN_D}" fill="${WHITE}"/>`;
  // spear: blunt inner end, long taper to a point at the outer end
  const spear = (a, b) => {
    const dir = Math.sign(b - a), L = Math.abs(b - a);
    return `<path d="M${f(a)},${f(yc - t)} L${f(a + dir * L * 0.55)},${f(yc - t)} L${f(b)},${f(yc)} L${f(a + dir * L * 0.55)},${f(yc + t)} L${f(a)},${f(yc + t)} Z" fill="${WAR_RED}"/>`;
  };
  const rule = (y) => `<rect x="${x0}" y="${f(y)}" width="${x1 - x0}" height="${f(h * 0.12)}" fill="${WAR_RED}"/>`;
  return rule(yc - h * 1.05) + rule(yc + h * 0.93) + crown + spear(cx - cw / 2 - gap, x0 + 6) + spear(cx + cw / 2 + gap, x1 - 6);
}

// flat waistband panel (inside the band, like the Rival shorts) carrying the CAGECRAFT emblem
function flatPanel(x0, x1, y0, y1, emblemW) {
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  if (BUILD.print) return `<rect x="${x0}" y="${y0 - 20}" width="${x1 - x0}" height="${y1 - y0 + 40}" fill="#141414"/>${place(emblemLogo(WHITE), cx, cy, emblemW)}`;
  return `<rect x="${x0}" y="${y0 - 20}" width="${x1 - x0}" height="${y1 - y0 + 40}" fill="#141414"/>
    <path d="M${x0},${y0 - 20} L${x0},${y1 + 20} M${x1},${y0 - 20} L${x1},${y1 + 20}" stroke="#050505" stroke-width="4"/>
    <path d="M${x0},${y0} L${x0},${y1}" stroke="#000" stroke-width="14" opacity="0.5" filter="url(#b6)" transform="translate(-6 0)"/>
    <path d="M${x1},${y0} L${x1},${y1}" stroke="#000" stroke-width="14" opacity="0.5" filter="url(#b6)" transform="translate(6 0)"/>
    ${stitch(`M${x0 + 10},${y0 + 4} L${x0 + 10},${y1 - 4} M${x1 - 10},${y0 + 4} L${x1 - 10},${y1 - 4}`, { color: '#333' })}
    ${place(emblemLogo(WHITE), cx, cy, emblemW)}`;
}

// ---------------------------------------------------------------------------- streak artwork
// dry-brush streak: a bundle of bristle marks along an angled axis (echoes the WAR logo streaks)
function brush(x, y, angle, len, width, color, seed, op = 1) {
  const r = rng(seed);
  const n = Math.max(3, Math.round(width / 5));
  const ca = Math.cos((angle * Math.PI) / 180), sa = Math.sin((angle * Math.PI) / 180);
  let d = '';
  for (let i = 0; i < n; i++) {
    const off = (i / (n - 1) - 0.5) * width;
    const bx = x - sa * off, by = y + ca * off;
    const edge = 1 - Math.abs(i / (n - 1) - 0.5) * 2;
    let s = r() * len * 0.25 * (1 - edge * 0.6);
    const end = len * (0.55 + 0.45 * edge) - r() * len * 0.2;
    while (s < end) {
      const seg = Math.min(end - s, len * (0.15 + r() * 0.6));
      const t = (width / n) * (0.45 + r() * 0.6);
      const x1 = bx + ca * s, y1 = by + sa * s, x2 = bx + ca * (s + seg), y2 = by + sa * (s + seg);
      d += `M${f(x1 - sa * t * 0.15)},${f(y1 + ca * t * 0.15)} L${f(x1 + ca * seg * 0.12 - sa * t * 0.5)},${f(y1 + sa * seg * 0.12 + ca * t * 0.5)} L${f(x2)},${f(y2)} L${f(x1 + ca * seg * 0.12 + sa * t * 0.5)},${f(y1 + sa * seg * 0.12 - ca * t * 0.5)} Z `;
      s += seg + r() * len * 0.08;
    }
  }
  return `<path d="${d}" fill="${color}" opacity="${op}"/>`;
}
// slim streak: a single long tapered hairline stroke (clean accent)
function slim(x, y, angle, len, t, color, op) {
  const ca = Math.cos((angle * Math.PI) / 180), sa = Math.sin((angle * Math.PI) / 180);
  const x2 = x + ca * len, y2 = y + sa * len;
  return `<path d="M${f(x)},${f(y)} L${f(x + ca * len * 0.3 - sa * t)},${f(y + sa * len * 0.3 + ca * t)} L${f(x2)},${f(y2)} L${f(x + ca * len * 0.3 + sa * t)},${f(y + sa * len * 0.3 - ca * t)} Z" fill="${color}" opacity="${op}"/>`;
}

// logo marks per cut and view: [logo, cx, cy, width, rotation]
//  crest   WAR FC full crest            | warWide  WAR + FIGHTING CHAMPIONSHIPS (wide, no crown)
//  crown   WAR crown emblem             | ax       AX Carpentry stacked logo
//  axWord  AX Carpentry horizontal wordmark (AX monogram + CARPENTRY), run up the outer side of the leg
//  yac     Your Automotive Centre (car + lettering), one colour, same colour as AX
// Front directions (round 11, after the diagonal WAR band was rejected):
//  A Fight Night  : full WAR crest, big and level on the lower left leg (UFC / PFL event-short convention)
//  B Vertical     : long WAR wordmark up the outer edge of the left leg, red crown on the leg
//  C Back-matched : mirrors the approved back - long wordmark on the upper leg, crown lower, white streaks
export const FRONT_OPTIONS = {
  A: { key: 'A', label: 'Option A', name: 'Fight Night', sub: 'Full WAR crest, big and level on the lower leg, the event-shorts convention' },
  B: { key: 'B', label: 'Option B', name: 'Vertical', sub: 'Long WAR wordmark up the outer edge of the leg, red crown beside it' },
  C: { key: 'C', label: 'Option C', name: 'Back-matched', sub: 'Mirrors the back layout: long wordmark on the upper leg, crown lower, claw streaks' },
  // FINAL (Dec 2026): WAR FC chose the round-8 front, the full crest big across the front centre
  D: { key: 'D', label: 'Final', name: 'Centre Crest', sub: 'Full WAR crest, big across the front centre: the hero of the kit' },
};
export const REC = 'D'; // the chosen front, used on the product boards (A/B/C kept for reference)
// round 12: the Your Automotive Centre logo takes the open back leg (where the WAR crown was).
// The back already carries WAR twice (wordmark + sash), so the crown was the one mark to give up.
export const BACK_SPONSOR = true;
// final: Your Automotive Centre also takes the wearer's right side (in place of the AX wordmark);
// AX keeps the sash side, framed by the sash's spear tips. false = AX on both sides (round 9).
export const SIDE_SPONSOR = true;
const MARKS = {
  'fight-short': {
    'front-D': [['crest', 1000, 1000, 800]],
    'front-A': [['crest', 712, 1530, 480]],
    'front-B': [['warWide', 574, 1250, 720, -83.4], ['crown', 806, 1520, 200]],
    'front-C': [['warWide', 748, 960, 450], ['crown', 700, 1420, 210]],
    back: [['warWide', 1000, 905, 560], BACK_SPONSOR ? ['yac', 1282, 1232, 330] : ['crown', 1272, 1250, 230]],
  },
  compression: {
    'front-D': [['crest', 1000, 990, 560]],
    'front-A': [['crest', 790, 1480, 340]],
    'front-B': [['warWide', 690, 1280, 560, -87], ['crown', 852, 1560, 150]],
    'front-C': [['warWide', 808, 960, 340], ['crown', 790, 1430, 160]],
    back: [['warWide', 1000, 885, 420], BACK_SPONSOR ? ['yac', 1178, 1168, 244] : ['crown', 1172, 1180, 180]],
  },
};
// supplier cuts (Dec 2026 production): the lower wearer's-right leg carries a sponsor under the claw streaks
// (client sketch; the streaks move up to make room). Centred on the leg. Front: AX Carpentry stacked lockup, weighted (presenting partner, the
// WAR owner's call); back: Your Automotive Centre, which keeps the right side too
const MARKS_SUP = {
  'fight-short': {
    'front-D': [['crest', 1000, 1000, 800], ['axStack', 704, 1617, 260]],
    back: [['warWide', 1000, 905, 560], ['yac', 1296, 1656, 250]],
  },
  compression: {
    'front-D': [['crest', 1000, 990, 560], ['axStack', 763, 1608, 230]],
    back: [['warWide', 1000, 885, 420], ['yac', 1237, 1626, 210]],
  },
};
export const STREAK_UP = { 'fight-short': 105, compression: 130 }; // supplier cuts: claw streaks raised (px)
const marksFor = (cut, view) => (BUILD.supplier && MARKS_SUP[cut][view]) || MARKS[cut][view];
// white claw-streak origins on the front per option (null = none)
const FRONT_STREAKS = {
  'fight-short': { A: [470, 1170], B: null, C: [460, 1660], D: [452, 1560] },
  compression: { A: [650, 1180], B: null, C: [650, 1580], D: [676, 1500] },
};
// red hip swipe per front option where it differs from ART.hipR (round 8 sat lower, under the crest)
const FRONT_HIP = { 'fight-short': { D: [1455, 1185] }, compression: { D: [1336, 1110] } };
const ART = {
  'fight-short': { sideL: [452, 1560], hipR: [1440, 1000] },
  compression: { sideL: [676, 1500], hipR: [1330, 1020] },
};
function logoOf(c, k) {
  switch (k) {
    case 'crest': return warLogo(c.logo, ['Crown', 'WAR', 'FIGHTING_CHAMPIONSHIPS']);
    case 'warWide': return warLogo(c.logo, ['WAR', 'FIGHTING_CHAMPIONSHIPS']);
    case 'crown': return warLogo(c.logo, ['Crown']);
    case 'axWord': return axWordmark(c.ax);
    case 'axEmblem': return axEmblem(c.ax);
    case 'axStack': return axStacked(c.ax, { bold: 2.2 });
    case 'yac': return yacLogo(c.ax);
    default: return axLogo(c.ax);
  }
}
function marks(c, cut, view) {
  return marksFor(cut, view).map(([k, x, y, w, rot = 0]) => tag(k, place(logoOf(c, k), x, y, w, rot))).join('');
}
function avoidBoxes(c, cut, view, m = 34) {
  return marksFor(cut, view).map(([k, x, y, w, rot = 0]) => {
    const h = heightAt(logoOf(c, k), w), a = (rot * Math.PI) / 180;
    const bw = Math.abs(w * Math.cos(a)) + Math.abs(h * Math.sin(a)), bh = Math.abs(w * Math.sin(a)) + Math.abs(h * Math.cos(a));
    return [x - bw / 2 - m, y - bh / 2 - m, x + bw / 2 + m, y + bh / 2 + m];
  });
}
// longest length (<= len) a straight streak can run before entering any box
function clearLen(x, y, angle, len, boxes) {
  const ca = Math.cos((angle * Math.PI) / 180), sa = Math.sin((angle * Math.PI) / 180);
  for (let s = 0; s <= len; s += 4) {
    const px = x + ca * s, py = y + sa * s;
    if (boxes.some(([a, b, c2, d]) => px > a && px < c2 && py > b && py < d)) return Math.max(0, s - 8);
  }
  return len;
}
function art(c, cut, view) {
  const r = rng(view === 'back' ? 77 : 41);
  let ground = '';
  for (let i = 0; i < 150; i++) {
    const x = 300 + r() * 1500, y = 560 + r() * 1400;
    ground += brush(x, y, -28 + (r() - 0.5) * 10, 180 + r() * 420, 26 + r() * 60, c.tones[i % 4], 1000 + i);
  }
  const mir = view === 'back';
  const X = (x) => (mir ? W - x : x);
  const A = (a) => (mir ? 180 - a : a);
  const hipR = (!mir && FRONT_HIP[cut][view.split('-')[1]]) || ART[cut].hipR;
  const sl0 = mir ? ART[cut].sideL : FRONT_STREAKS[cut][view.split('-')[1]];
  const sideL = sl0 ? [sl0[0], legY(cut, sl0[1]) - (BUILD.supplier ? STREAK_UP[cut] : 0)] : sl0;
  const boxes = avoidBoxes(c, cut, view);
  // brushed accent at the outer hip (red on black / black on red), kept clear of the logos
  let accent = '';
  const ay = hipR[1] + (mir ? 100 : 0);
  // front only: on the back the sash already carries the red, and a swipe there crosses the sash
  for (let i = 0; i < 9; i++) { const b = brush(X(hipR[0] - r() * 110), ay + i * 30 + r() * 24, A(-30 + (r() - 0.5) * 6), 200 + r() * 260, 20 + r() * 30, c.accent, 3000 + i, 0.95); if (!mir) accent += b; }
  // clean white accents: slim tapered streaks coming off the outer side of the lower leg opposite the
  // sash (one diagonal gesture with the hip swipe), stopping short of every logo
  let lines = '';
  for (let i = 0; i < 6; i++) {
    if (!sideL) { r(); r(); r(); r(); r(); r(); continue; }
    const x = X(sideL[0] + r() * 16 - 8), y = sideL[1] + i * 30 + r() * 10, ang = A(-30 + (r() - 0.5) * 4);
    const L = clearLen(x, y, ang, 240 + r() * 260, boxes);
    if (L > 120) lines += slim(x, y, ang, L, 3 + r() * 5, c.accent2, 0.55 + r() * 0.3);
  }
  return `<rect width="${W}" height="${H}" fill="${c.base}"/>${ground}${accent}${lines}`;
}

// diagonal PROVE YOU BELONG sash across the lower outer leg; text sized to the visible stretch
const SASH = {
  'fight-short': { x0: 1080, y0: 1960, ang: -58, w: 112, mid: 525, font: 0.42, spear: 110 },
  compression: { x0: 1090, y0: 1850, ang: -72, w: 90, mid: 345, font: 0.42, spear: 96 },
};
export const SASH_UP = { 'fight-short': 75, compression: 70 }; // supplier cuts: sash raised (px) with the higher hem
function sash(c, cut, view) {
  const s = BUILD.supplier ? { ...SASH[cut], y0: SASH[cut].y0 - SASH_UP[cut] } : SASH[cut];
  const mir = view === 'back';
  const len = 1100, w = s.w, fs_ = w * s.font, textW = fs_ * 11.4; // measured in Chromium: Saira 900 italic, 0.12em tracking
  const sp = (x, dir) => `<path d="M${f(x)},0 L${f(x + dir * s.spear * 0.12)},${f(-w * 0.07)} L${f(x + dir * s.spear)},0 L${f(x + dir * s.spear * 0.12)},${f(w * 0.07)} Z" fill="${c.spear}"/>`;
  const inner = `<g data-label="1">${sashText(s.mid, fs_ * 0.36, fs_, WHITE)}</g>
      ${sp(s.mid - textW / 2 - 18, -1)}${sp(s.mid + textW / 2 + 18, 1)}`;
  return `<g data-part="sash" transform="translate(${mir ? W - s.x0 : s.x0} ${s.y0}) rotate(${mir ? -180 - s.ang : s.ang})">
      <rect x="0" y="${-w / 2}" width="${len}" height="${w}" fill="${c.sash}"/>
      <rect x="0" y="${-w / 2 - 13}" width="${len}" height="6" fill="${c.keyline}"/>
      <rect x="0" y="${w / 2 + 7}" width="${len}" height="6" fill="${c.keyline}"/>
      <g transform="${mir ? `translate(${s.mid} 0) rotate(180) translate(${-s.mid} 0)` : ''}">${inner}</g>
    </g>`;
}

// the sash as a straight strip (logo export): same band, keylines, lettering and spears, unrotated
export function sashStrip(c, cut, len = 1100) {
  const s = SASH[cut], w = s.w, fs_ = w * s.font, textW = fs_ * 11.4, top = w / 2 + 13;
  const mid = len / 2;
  const sp = (x, dir) => `<path d="M${f(x)},0 L${f(x + dir * s.spear * 0.12)},${f(-w * 0.07)} L${f(x + dir * s.spear)},0 L${f(x + dir * s.spear * 0.12)},${f(w * 0.07)} Z" fill="${c.spear}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${len}" height="${top * 2}" viewBox="0 ${-top} ${len} ${top * 2}">${FONT_CSS}
    <rect x="0" y="${-w / 2}" width="${len}" height="${w}" fill="${c.sash}"/>
    <rect x="0" y="${-w / 2 - 13}" width="${len}" height="6" fill="${c.keyline}"/>
    <rect x="0" y="${w / 2 + 7}" width="${len}" height="6" fill="${c.keyline}"/>
    ${sashText(mid, fs_ * 0.36, fs_, WHITE)}
    ${sp(mid - textW / 2 - 18, -1)}${sp(mid + textW / 2 + 18, 1)}</svg>`;
}

// WAR band on the front's left leg: the PROVE YOU BELONG sash mirrored (together a V), a little wider,
// carrying the long WAR FC wordmark (WAR + FIGHTING CHAMPIONSHIPS), reading downward toward the crotch
const WARBAND = {
  'fight-short': { x0: 920, y0: 1960, ang: -122, w: 140, mid: 505, logoH: 0.78 },
  compression: { x0: 910, y0: 1850, ang: -108, w: 108, mid: 450, logoH: 0.78 },
};
function warBand(c, cut) {
  const s = WARBAND[cut], b = c.warBand, w = s.w, len = 1300;
  const logo = warLogo({ red: WAR_RED, white: WHITE }, ['WAR', 'FIGHTING_CHAMPIONSHIPS']);
  const lw = (w * s.logoH * (logo.box[2] - logo.box[0])) / (logo.box[3] - logo.box[1]);
  return `<g transform="translate(${s.x0} ${s.y0}) rotate(${s.ang})">
      <rect x="-60" y="${-w / 2}" width="${len}" height="${w}" fill="${b.fill}"/>
      <rect x="-60" y="${-w / 2 - 14}" width="${len}" height="6" fill="${b.keyline}"/>
      <rect x="-60" y="${w / 2 + 8}" width="${len}" height="6" fill="${b.keyline}"/>
      <g transform="translate(${s.mid} 0) rotate(180)">${place(logo, 0, 0, lw)}</g>
    </g>`;
}

// repeat stripe on the front's other leg (superseded by the WAR band; kept for reference): echoes the sash (mirrored angle), narrower, no lettering,
// finishing in a WAR spear tip toward the outer side
const STRIPE2 = {
  'fight-short': { x0: 846, y0: 1960, ang: -122, w: 58, len: 560 },
  compression: { x0: 930, y0: 1850, ang: -108, w: 46, len: 420 },
};
function stripe2(c, cut) {
  const s = STRIPE2[cut], w = s.w, tip = w * 2.2;
  return `<g transform="translate(${s.x0} ${s.y0}) rotate(${s.ang})">
      <path d="M-40,${-w / 2} L${s.len},${-w / 2} L${s.len + tip},0 L${s.len},${w / 2} L-40,${w / 2} Z" fill="${c.sash}"/>
      <path d="M-40,${-w / 2 - 12} L${s.len},${-w / 2 - 12} L${s.len + tip + 20},0" fill="none" stroke="${c.keyline}" stroke-width="5"/>
      <path d="M-40,${w / 2 + 12} L${s.len},${w / 2 + 12} L${s.len + tip + 20},0" fill="none" stroke="${c.keyline}" stroke-width="5"/>
    </g>`;
}

// ---------------------------------------------------------------------------- FIGHT SHORT
const FS_HALF = {
  start: [1000, 640],
  segs: [
    ['Q', 760, 644, 520, 632],
    ['C', 519, 690, 519, 750, 522, 792],
    ['C', 500, 1050, 452, 1360, 432, 1604],
    ['L', 394, 1818],
    ['L', 472, 1832],
    ['Q', 708, 1846, 944, 1860],
    ['C', 962, 1700, 986, 1520, 1000, 1432],
  ],
};
const FS_SIL = symOutline(FS_HALF);
// supplier 6" NON VELCRO SHORTER CUT: the side seam runs straight down to a square hem corner, with a
// straight slit of FS_SLIT_CM added up the side seam. Drawn in pitch coordinates; legs scaled by legY().
export const FS_SLIT_CM = 7.5;
const FS_HALF_SUP = {
  start: [1000, 640],
  segs: [
    ['Q', 760, 644, 520, 632],
    ['C', 519, 690, 519, 750, 522, 792],
    ['C', 500, 1050, 448, 1390, 414, 1828],   // side seam down to the square hem corner
    ['L', 944, 1860],                         // straight hem
    ['C', 962, 1700, 986, 1520, 1000, 1432],  // inseam up to the crotch
  ],
};
// a cubic (monotonic in y) cut at a given y: the first part's control points, ending on that y
function cubicToY(p0, p1, p2, p3, y) {
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const split = (t) => { const a = lerp(p0, p1, t), b = lerp(p1, p2, t), c = lerp(p2, p3, t), d = lerp(a, b, t), e = lerp(b, c, t); return [a, d, lerp(d, e, t)]; };
  let lo = 0, hi = 1;
  for (let i = 0; i < 50; i++) { const m = (lo + hi) / 2; if (split(m)[2][1] < y) lo = m; else hi = m; }
  return split((lo + hi) / 2).map((q) => q.map((v) => Math.round(v * 10) / 10));
}
function fsSupGeo() {
  const half = legHalf('fight-short', FS_HALF_SUP);
  const [, , out, hem] = half.segs;
  const corner = [out[5], out[6]], hemEnd = [hem[1], hem[2]];
  const hemY = (x) => corner[1] + ((x - corner[0]) * (hemEnd[1] - corner[1])) / (hemEnd[0] - corner[0]);
  const [, , apex] = cubicToY([522, 792], [out[1], out[2]], [out[3], out[4]], corner, corner[1] - FS_SLIT_CM * PX_PER_CM['fight-short']);
  const front = [corner[0] + 44, Math.round(hemY(corner[0] + 44) * 10) / 10];
  return { sil: symOutline(half), corner, hemEnd, hemY, apex, front };
}
const FS_WB = symOutline({ start: [1000, 640], segs: [['Q', 760, 644, 520, 632], ['C', 519, 690, 519, 750, 522, 792], ['Q', 760, 802, 1000, 802]] });

export function fightShort(c, view = 'front') {
  if (view.startsWith('side')) return sideView(c, 'fight-short', view);
  if (view === 'front') view = `front-${REC}`;
  const back = view === 'back';
  const G = BUILD.supplier ? fsSupGeo() : null;
  const sil = G ? G.sil : symOutline(legHalf('fight-short', FS_HALF));

  const gathers = Array.from({ length: 26 }, (_, i) => {
    const x = 540 + i * 36 + ((i * 37) % 11);
    const len = 36 + ((i * 53) % 5) * 12;
    return fold(`M${x},806 L${x + (i % 2 ? 5 : -5)},${806 + len}`, { color: i % 2 ? '#000' : '#fff', op: i % 2 ? (c.light ? 0.16 : 0.4) : 0.05, w: 9, blur: 6 });
  }).join('');
  const folds = [
    gathers,
    glow(720, 1400, 170, 400, 0.07, 70, 6), glow(1280, 1400, 170, 400, 0.07, 70, -6),
    glow(1000, 980, 380, 120, 0.035, 70),
    fold('M1000,820 L1000,1420', { color: '#000', op: 0.22, w: 50, blur: 26 }),
    both(crease, 'M996,1440 C950,1350 900,1270 868,1180', { w: 20, dx: -8, dy: 0, dark: 0.5 }),
    both(crease, fyD('M770,1380 C786,1500 792,1650 784,1800'), { w: 16, dx: 8, dy: 0, dark: 0.4 }),
    both(crease, fyD('M560,1150 C592,1350 584,1560 552,1720'), { w: 12, dx: 9, dy: 0, dark: 0.3, light: 0.06 }),
    both(crease, 'M640,890 C760,915 880,912 960,885', { w: 16, dark: 0.3, light: 0.05, blur: 10 }),
  ].join('');

  // side opening: pitch = curved-cut split; supplier = straight slit up the side seam from the square corner
  const split = G ? `M${G.apex} L${G.corner} L${G.front} Z` : fyD('M432,1604 L394,1818 L472,1832 Z');
  const frontEdge = G ? `M${G.apex} L${G.front}` : fyD('M432,1604 L472,1832');
  const hemStitch = G ? `M${f(G.front[0] + 8)},${f(G.hemY(G.front[0] + 8) - 22)} L936,${f(G.hemY(936) - 22)}` : fyD('M478,1808 Q708,1822 936,1836');
  const [tabX, tabY] = G ? [G.apex[0] - 6, G.apex[1] - 12] : [420, fy(1592)];

  const band = back
    ? `${tag('crownBand', crownBand(536, 820, 716, 34))}${tag('crownBand', crownBand(1180, 1464, 716, 34))}${tag('ccWord', place(cagecraftLogo(WHITE), 1000, 716, 320))}`
    : `${tag('crownBand', crownBand(536, 846, 716, 34))}${tag('crownBand', crownBand(1154, 1464, 716, 34))}${tag('ccPanel', flatPanel(862, 1138, 632, 800, 172))}`;

  if (BUILD.print) {
    const wbSeam = 'M522,794 Q760,804 1000,804 Q1240,804 1478,794';
    const guides = `<path d="${sil}"/><path d="${wbSeam}"/>
      <path d="M1000,804 L1000,${LEGS['fight-short'].crotch}" stroke-dasharray="14 10"/>
      ${G ? both((d) => `<path d="${d}" stroke-dasharray="14 10"/>`, `M${G.apex} L${G.corner}`) + both((d) => `<path d="${d}"/>`, `M${G.apex[0] - 6},${G.apex[1]} L${G.apex[0] + 40},${G.apex[1]}`)
        : `<path d="${split}" stroke-dasharray="14 10"/><path d="${mirrorD(split)}" stroke-dasharray="14 10"/>`}
      ${back ? '' : '<rect x="862" y="632" width="276" height="168" stroke-dasharray="6 6"/>'}`;
    return printFrame(`${art(c, 'fight-short', view)}${sash(c, 'fight-short', view)}${marks(c, 'fight-short', view)}`,
      band, sil, wbBleedPath(522, 1478, 632, 794, 'Q1240,804 1000,804 Q760,804 522,794'), guides, FONT_CSS);
  }

  const inner = `
  <g clip-path="url(#sil)">
    ${art(c, 'fight-short', view)}${sash(c, 'fight-short', view)}
    <path d="${split}" fill="${c.splitFill}"/><path d="${mirrorD(split)}" fill="${c.splitFill}"/>
    ${marks(c, 'fight-short', view)}
    <g clip-path="url(#wb)">
      <path d="${FS_WB}" fill="#0f0f0f"/>
      ${band}
      <path d="M522,794 Q760,804 1000,804 Q1240,804 1478,794" fill="none" stroke="#000" stroke-width="18" opacity="0.5" filter="url(#b6)"/>
    </g>
  </g>
  ${shadingPass(sil, { folds: `<g opacity="${c.shade}">${folds}</g>`, light: c.light })}
  <g clip-path="url(#sil)">
    <path d="M522,796 Q760,806 1000,806 Q1240,806 1478,796" fill="none" stroke="#060606" stroke-width="4"/>
    ${stitch('M524,652 Q760,660 1000,658 Q1240,660 1476,652', { color: '#3a3a3a' })}
    ${stitch('M524,782 Q760,790 1000,790 Q1240,790 1476,782', { color: '#3a3a3a' })}
    <path d="M1000,808 L1000,1432" stroke="#000" stroke-width="3.5" opacity="${c.seamOp}"/>
    ${stitch('M990,812 L990,1420', { color: c.stitch, op: 0.6 })}
    <path d="${frontEdge}" stroke="#000" stroke-width="14" opacity="${c.light ? 0.18 : 0.5}" filter="url(#b6)" transform="translate(4 0)"/>
    <path d="${frontEdge}" stroke="${c.light ? '#8c8c8a' : '#000'}" stroke-width="3"/><path d="${mirrorD(frontEdge)}" stroke="${c.light ? '#8c8c8a' : '#000'}" stroke-width="3"/>
    <path d="${mirrorD(frontEdge)}" stroke="#000" stroke-width="14" opacity="${c.light ? 0.18 : 0.5}" filter="url(#b6)" transform="translate(-4 0)"/>
    <rect x="${f(tabX)}" y="${f(tabY)}" width="26" height="10" rx="3" fill="#2e2e2e" transform="rotate(10 ${f(tabX + 13)} ${f(tabY + 5)})"/>
    <rect x="${f(W - tabX - 26)}" y="${f(tabY)}" width="26" height="10" rx="3" fill="#2e2e2e" transform="rotate(-10 ${f(W - tabX - 13)} ${f(tabY + 5)})"/>
    ${both(stitch, hemStitch, { color: c.stitch })}
  </g>`;
  return frame(inner, sil, `${FONT_CSS}<clipPath id="wb"><path d="${FS_WB}"/></clipPath>`);
}

// ---------------------------------------------------------------------------- COMPRESSION
const CP_HALF = {
  start: [1000, 700],
  segs: [
    ['Q', 800, 704, 612, 694],
    ['C', 611, 740, 611, 780, 613, 806],
    ['C', 594, 940, 570, 1100, 564, 1290],
    ['C', 560, 1480, 566, 1660, 574, 1800],
    ['Q', 760, 1816, 946, 1830],
    ['C', 958, 1640, 980, 1420, 1000, 1290],
  ],
};
const CP_SIL = symOutline(CP_HALF);
const CP_WB = symOutline({ start: [1000, 700], segs: [['Q', 800, 704, 612, 694], ['C', 611, 740, 611, 780, 613, 806], ['Q', 800, 814, 1000, 814]] });
const CP_SIDE = 'M652,812 L632,1000 L614,1250 L606,1500 L608,1830';

export function compression(c, view = 'front') {
  if (view.startsWith('side')) return sideView(c, 'compression', view);
  if (view === 'front') view = `front-${REC}`;
  const back = view === 'back';
  const sil = symOutline(legHalf('compression', CP_HALF));
  const cy = (d) => legD('compression', d);

  const folds = [
    glow(780, 1200, 120, 330, 0.09, 70, 4), glow(1220, 1200, 120, 330, 0.09, 70, -4),
    glow(700, 1000, 60, 200, 0.07, 40, 10), glow(1300, 1000, 60, 200, 0.07, 40, -10),
    fold('M1000,830 L1000,1280', { color: '#000', op: 0.25, w: 50, blur: 26 }),
    glow(770, legY('compression', 1560), 110, 220, 0.07, 70, 2), glow(1230, legY('compression', 1560), 110, 220, 0.07, 70, -2),
    both(crease, 'M992,1300 C950,1220 900,1160 860,1090', { w: 16, dx: -6, dy: 0, dark: 0.45 }),
    both(crease, 'M640,880 C740,900 860,900 950,880', { w: 12, dark: 0.3, light: 0.05, blur: 10 }),
    both(crease, cy('M600,1660 C700,1680 800,1688 900,1700'), { w: 12, dark: 0.3, light: 0.06, blur: 10 }),
    both(crease, cy('M640,1380 C720,1392 800,1394 900,1404'), { w: 10, dark: 0.25, light: 0.05, blur: 10 }),
  ].join('');
  const hemBand = cy('M572,1764 Q760,1780 950,1794');
  // supplier 2-seam cut: no separate waistband panel, the emblem is printed on the band
  const frontWb = BUILD.supplier ? tag('ccEmblem', place(emblemLogo(WHITE), 1000, 754, 122)) : flatPanel(892, 1108, 698, 810, 122);
  const band = back
    ? `${tag('crownBand', crownBand(622, 858, 754, 28))}${tag('crownBand', crownBand(1142, 1378, 754, 28))}${tag('ccWord', place(cagecraftLogo(WHITE), 1000, 754, 262))}`
    : `${tag('crownBand', crownBand(622, 878, 754, 28))}${tag('crownBand', crownBand(1122, 1378, 754, 28))}${frontWb}`;
  const panelSeam = back ? CP2.back : CP2.front;

  if (BUILD.print) {
    const wbSeam = 'M613,806 Q800,814 1000,814 Q1200,814 1387,806';
    const guides = `<path d="${sil}"/><path d="${wbSeam}"/>
      <path d="${panelSeam}" stroke-dasharray="14 10"/><path d="${mirrorD(panelSeam)}" stroke-dasharray="14 10"/>
      <path d="${hemBand}" stroke-dasharray="14 10"/><path d="${mirrorD(hemBand)}" stroke-dasharray="14 10"/>`;
    return printFrame(`${art(c, 'compression', view)}${sash(c, 'compression', view)}${marks(c, 'compression', view)}`,
      band, sil, wbBleedPath(613, 1387, 694, 806, 'Q1200,814 1000,814 Q800,814 613,806'), guides, FONT_CSS);
  }

  const seams = BUILD.supplier
    ? `${flatlock(panelSeam, 6, c.light)}${flatlock(mirrorD(panelSeam), 6, c.light)}`
    : `${flatlock('M1000,822 L1000,1290', 6, c.light)}${flatlock(CP_SIDE, 6, c.light)}${flatlock(mirrorD(CP_SIDE), 6, c.light)}`;
  const inner = `
  <g clip-path="url(#sil)">
    ${art(c, 'compression', view)}${sash(c, 'compression', view)}
    ${marks(c, 'compression', view)}
    <g clip-path="url(#wb)">
      <path d="${CP_WB}" fill="#0f0f0f"/>
      ${band}
      <path d="M613,808 Q800,816 1000,816 Q1200,816 1387,808" fill="none" stroke="#000" stroke-width="18" opacity="0.5" filter="url(#b6)"/>
    </g>
  </g>
  ${shadingPass(sil, { folds: `<g opacity="${c.shade}">${folds}</g>`, light: c.light })}
  <g clip-path="url(#sil)">
    <path d="M613,810 Q800,818 1000,818 Q1200,818 1387,810" fill="none" stroke="#060606" stroke-width="4"/>
    ${stitch('M615,714 Q800,722 1000,720 Q1200,722 1385,714', { color: '#3a3a3a' })}
    ${stitch('M615,798 Q800,806 1000,806 Q1200,806 1385,798', { color: '#3a3a3a' })}
    ${seams}
    ${flatlock(hemBand, 5, c.light)}${flatlock(mirrorD(hemBand), 5, c.light)}
  </g>`;
  return frame(inner, sil, `${FONT_CSS}<clipPath id="wb"><path d="${CP_WB}"/></clipPath>`);
}


// ===========================================================================================
// SIDE VIEWS (turned 90°): show the side panels.
//  'side-wordmark' = wearer's right side: Your Automotive Centre runs up the side (SIDE_SPONSOR);
//                    the AX Carpentry wordmark with SIDE_SPONSOR = false.
//  'side-sash'     = wearer's left side: the PROVE YOU BELONG sash wraps round, the AX emblem sits
//                    on the side panel below it (outside the sash), the red hip swipe continues.
// Base geometry has the front of the body facing LEFT (the sash side); the wordmark side mirrors it.
// ===========================================================================================
const SIDE = {
  'fight-short': {
    sil: 'M741,646 A262,24 0 0 1 1265,646 C1270,700 1274,740 1278,778 C1352,850 1418,960 1414,1110 C1410,1220 1392,1300 1384,1370 C1380,1520 1396,1680 1408,1830 Q1036,1868 662,1848 C686,1660 712,1500 722,1380 C726,1340 716,1310 712,1270 C704,1120 720,930 742,800 C742,740 741,690 741,646 Z',
    wb: 'M741,646 A262,24 0 0 0 1265,646 C1270,700 1274,740 1278,778 Q1010,832 742,800 C742,740 741,690 741,646 Z',
    opening: [1003, 646, 262, 24],
    wbBottom: 'M742,800 Q1010,832 1278,778',
    rules: ['M743,690 Q1003,716 1270,682', 'M744,752 Q1005,780 1276,742'],
    crown: [1008, 734, 62],
    seam: 'M1012,812 C1022,1000 1030,1300 1035,1640',
    split: 'M1035,1640 L980,1854 L1092,1850 Z',
    hemStitch: 'M676,1826 Q1036,1846 1396,1810',
    word: [1105, 1230, 730],
    yac: [1135, 1230, 600], // sponsor on the right side: kept off the side seam and split
    sash: { x: 700, y: 1300, ang: -19, len: 1040, w: 112, a: 300, b: 560 },
    swipe: { x: 724, y: 1000, n: 7, len: [150, 220] },
    streaks: { x: 900, y: 1480, n: 6, len: [170, 250] },
    folds: (M, X, s) => [
      glow(X(860), 1320, 130, 460, 0.07, 70, s * 3), glow(X(1300), 1000, 110, 220, 0.07, 70, s * -18),
      fold(M('M1360,1060 C1300,1180 1230,1260 1140,1300'), { color: '#000', op: 0.35, w: 40, blur: 26 }),
      fold(M('M760,830 C900,846 1100,836 1280,808'), { color: '#000', op: 0.3, w: 26, blur: 16 }),
      crease(M('M1380,1150 C1300,1260 1220,1330 1120,1380'), { w: 14, dx: 0, dy: -9, dark: 0.35 }),
      crease(M('M730,1420 C780,1520 806,1630 820,1770'), { w: 14, dx: 8 * s, dy: 0, dark: 0.32 }),
      crease(M('M1200,1420 C1215,1560 1215,1680 1205,1800'), { w: 12, dx: 8 * s, dy: 0, dark: 0.25, light: 0.05 }),
    ].join(''),
  },
  compression: {
    sil: 'M782,706 A219,20 0 0 1 1220,706 C1222,740 1224,770 1226,798 C1300,860 1338,980 1326,1120 C1318,1190 1300,1240 1290,1280 C1284,1450 1272,1620 1264,1792 Q1008,1818 752,1802 C744,1640 742,1470 744,1330 C746,1300 738,1280 736,1250 C734,1100 752,930 782,814 C782,770 782,740 782,706 Z',
    wb: 'M782,706 A219,20 0 0 0 1220,706 C1222,740 1224,770 1226,798 Q1004,834 782,814 C782,770 782,740 782,706 Z',
    opening: [1001, 706, 219, 20],
    wbBottom: 'M782,814 Q1004,834 1226,798',
    rules: ['M784,742 Q1003,764 1222,736', 'M784,792 Q1004,812 1224,782'],
    crown: [1003, 768, 50],
    seams: ['M912,826 C906,1100 900,1450 898,1806', 'M1118,812 C1140,1050 1132,1450 1118,1798'],
    hemBand: 'M752,1764 Q1008,1780 1264,1756',
    word: [1012, 1285, 690],
    yac: [1020, 1285, 560], // sponsor on the right side: between the two flatlock seams
    sash: { x: 745, y: 1028, ang: -5, len: 620, w: 90, a: 140, b: 410 },
    swipe: { x: 790, y: 905, n: 5, len: [110, 160] },
    streaks: { x: 892, y: 1430, n: 4, len: [110, 150] },
    folds: (M, X, s) => [
      glow(X(1010), 1300, 95, 430, 0.08, 70, 0), glow(X(1250), 980, 70, 200, 0.07, 40, s * -14),
      fold(M('M1300,1060 C1250,1150 1200,1210 1130,1240'), { color: '#000', op: 0.3, w: 34, blur: 26 }),
      fold(M('M790,838 C900,848 1100,842 1222,822'), { color: '#000', op: 0.3, w: 22, blur: 16 }),
      crease(M('M752,1350 C796,1420 816,1520 824,1640'), { w: 12, dx: 7 * s, dy: 0, dark: 0.3 }),
    ].join(''),
  },
};

// supplier cuts: the fight short's side seam ends in a straight ~3" slit (drawn just open) on the shorter
// 6" leg (pitch y 1640 -> 1600 after scaling, 7.5 cm above the hem); the hem stitch stops either side of
// it. The compression logos are shortened and centred higher so they clear its higher hem band
const SIDE_SUP = {
  'fight-short': {
    seam: 'M1012,812 C1022,1000 1030,1300 1035,1640', split: 'M1035,1640 L1016,1857 L1054,1856 Z',
    hemStitch: ['M676,1826 Q850,1840 1006,1842', 'M1064,1841 Q1230,1834 1396,1810'],
  },
  compression: { word: [1012, 1250, 640], yac: [1020, 1250, 540] },
};
function sideView(c, cut, view) {
  const g = BUILD.supplier ? { ...SIDE[cut], ...SIDE_SUP[cut] } : SIDE[cut], mir = view === 'side-wordmark';
  const X = (x) => (mir ? W - x : x), A = (a) => (mir ? 180 - a : a), M = (d) => legD(cut, mir ? mirrorD(d) : d), s = mir ? -1 : 1;
  const sil = M(g.sil);
  const r = rng(mir ? 913 : 517);
  // tonal streak ground (same language as the front and back)
  let ground = '';
  for (let i = 0; i < 70; i++) {
    const x = 620 + r() * 760, y = 600 + r() * 1300;
    ground += brush(X(x), y, A(-28 + (r() - 0.5) * 10), 160 + r() * 340, 24 + r() * 50, c.tones[i % 4], 5000 + i);
  }
  let prints = '';
  // band pieces: come round from the front and back, stop in spear tips either side of the side panel
  const pieces = (fill, keyline) => {
    const b = g.sash, hw = b.w / 2, tip = b.w * 1.1, end = b.len + 160;
    const body = `<g transform="translate(${b.x} ${b.y}) rotate(${b.ang})">
        <path d="M-160,${-hw} L${b.a - tip},${-hw} L${b.a},0 L${b.a - tip},${hw} L-160,${hw} Z" fill="${fill}"/>
        <path d="M${end},${-hw} L${b.b + tip},${-hw} L${b.b},0 L${b.b + tip},${hw} L${end},${hw} Z" fill="${fill}"/>
        <path d="M-160,${-hw - 10} L${b.a - tip},${-hw - 10} L${b.a + 22},0 L${b.a - tip},${hw + 10} L-160,${hw + 10}" fill="none" stroke="${keyline}" stroke-width="6"/>
        <path d="M${end},${-hw - 10} L${b.b + tip},${-hw - 10} L${b.b - 22},0 L${b.b + tip},${hw + 10} L${end},${hw + 10}" fill="none" stroke="${keyline}" stroke-width="6"/></g>`;
    return mir ? `<g transform="translate(${W} 0) scale(-1 1)">${body}</g>` : body;
  };
  if (mir) {
    // wearer's right: white streaks continue from the back; AX wordmark runs the full side
    for (let i = 0; i < g.streaks.n; i++) {
      const L = g.streaks.len[0] + r() * (g.streaks.len[1] - g.streaks.len[0]);
      prints += slim(X(g.streaks.x + r() * 10), legY(cut, g.streaks.y) + i * 30 + r() * 10, A(210 + (r() - 0.5) * 4), L, 3 + r() * 4, c.accent2, 0.55 + r() * 0.3);
    }
    if (SIDE_SPONSOR) {
      const [yx, yy, yw] = g.yac;
      prints += tag('yac', place(yacLogo(c.ax), X(yx), yy, yw, -90));
    } else {
      const [wx, wy, ww] = g.word;
      prints += place(axWordmark(c.ax), X(wx), wy, ww, -90);
    }
  } else {
    // wearer's left: red hip swipe continues from the front; the PROVE YOU BELONG sash wraps round
    for (let i = 0; i < g.swipe.n; i++) {
      const L = g.swipe.len[0] + r() * (g.swipe.len[1] - g.swipe.len[0]);
      prints += brush(g.swipe.x + r() * 60, g.swipe.y + i * 22 + r() * 16, -30 + (r() - 0.5) * 6, L, 18 + r() * 26, c.accent, 6000 + i, 0.95);
    }
    prints += tag('sashSide', pieces(c.sash, c.keyline));
    const [wx, wy, ww] = g.word;
    prints += tag('axWord', place(axWordmark(c.ax), wx, wy, ww, -90));
  }
  const [kx, ky, kw] = g.crown;
  const band = `<path d="${M(g.wb)}" fill="#0f0f0f"/>
    ${g.rules.map((d) => `<path d="${M(d)}" fill="none" stroke="${WAR_RED}" stroke-width="4.5"/>`).join('')}
    ${place(warLogo({ red: WHITE, white: WHITE }, ['Crown']), X(kx), ky, kw)}
    <path d="${M(g.wbBottom)}" fill="none" stroke="#000" stroke-width="18" opacity="0.5" filter="url(#b6)"/>`;
  const [ox, oy, orx, ory] = g.opening;
  const opening = `<ellipse cx="${X(ox)}" cy="${oy}" rx="${orx}" ry="${ory}" fill="#090909"/>
    <ellipse cx="${X(ox)}" cy="${oy - ory * 0.35}" rx="${orx * 0.94}" ry="${ory * 0.55}" fill="#1c1c1c"/>
    <ellipse cx="${X(ox)}" cy="${oy}" rx="${orx}" ry="${ory}" fill="none" stroke="#2b2b2b" stroke-width="3"/>`;

  if (BUILD.print) {
    const guides = `<path d="${sil}"/><path d="${M(g.wbBottom)}"/>${cut === 'compression'
      ? `<path d="${M(g.hemBand)}" stroke-dasharray="14 10"/>`
      : `<path d="${M(g.seam)}" stroke-dasharray="14 10"/><path d="${M(g.split)}" stroke-dasharray="14 10"/>`}`;
    const wbArt = `${g.rules.map((d) => `<path d="${M(d)}" fill="none" stroke="${WAR_RED}" stroke-width="4.5"/>`).join('')}${tag('sideCrown', place(warLogo({ red: WHITE, white: WHITE }, ['Crown']), X(kx), ky, kw))}`;
    return printFrame(`<rect width="${W}" height="${H}" fill="${c.base}"/>${ground}${prints}`, wbArt, sil, M(g.wb), guides, FONT_CSS);
  }
  const seams = cut === 'compression'
    ? `${BUILD.supplier ? '' : g.seams.map((d) => flatlock(M(d), 6, c.light)).join('')}${flatlock(M(g.hemBand), 5, c.light)}`
    : `<path d="${M(g.seam)}" fill="none" stroke="#000" stroke-width="3.5" opacity="${c.seamOp}"/>
       ${stitch(M(g.seam), { color: c.stitch, op: 0.6 })}
       <path d="${M(g.split)}" fill="${c.splitFill}"/>
       <path d="${M(g.split)}" fill="none" stroke="${c.light ? '#8c8c8a' : '#000'}" stroke-width="3"/>
       ${[].concat(g.hemStitch).map((d) => stitch(M(d), { color: c.stitch })).join('')}`;

  const inner = `
  <g clip-path="url(#sil)">
    <rect width="${W}" height="${H}" fill="${c.base}"/>${ground}${prints}
    <g clip-path="url(#wb)">${band}</g>
    ${opening}
  </g>
  ${shadingPass(sil, { folds: `<g opacity="${c.shade}">${g.folds(M, X, s)}</g>`, light: c.light })}
  <g clip-path="url(#sil)">
    <path d="${M(g.wbBottom)}" fill="none" stroke="#060606" stroke-width="4"/>
    ${seams}
  </g>`;
  return frame(inner, sil, `${FONT_CSS}<clipPath id="wb"><path d="${M(g.wb)}"/></clipPath>`);
}

export const PRODUCTS = {
  'fight-short': { key: 'fight-short', label: 'Fight Short', sub: 'Loose fit · side splits', fn: fightShort },
  compression: { key: 'compression', label: 'Compression Short', sub: 'Tight fit · vale-tudo cut', fn: compression },
};
