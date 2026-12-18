// Supplier production pack: logos on their own (vector PDF + SVG) and the zip for the supplier.
//   node scripts/production.mjs && node scripts/techpack.mjs && node scripts/pack.mjs
// Writes out/production/logos/ and out/production/WAR-FC-Fight-Shorts_Production-Files_<REF>.zip
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from './pw.mjs';
import { warLogo, yacLogo, axWordmark, axStacked, cagecraftLogo, emblemLogo, WAR_RED, WHITE } from './brand.mjs';
import { CONCEPTS, PRODUCTS, PX_PER_CM, sashStrip } from './shorts.mjs';
import { REF } from './techpack-ref.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PROD = path.join(ROOT, 'out/production');
const LOGOS = path.join(PROD, 'logos');
fs.rmSync(LOGOS, { recursive: true, force: true });
fs.mkdirSync(LOGOS, { recursive: true });

const NEAR_BLACK = '#151515';
const standalone = (logo) => {
  const [x0, y0, x1, y1] = logo.box, w = x1 - x0, h = y1 - y0;
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${w.toFixed(1)}" height="${h.toFixed(1)}" viewBox="${x0} ${y0} ${w} ${h}">${logo.svg}</svg>`, w, h };
};
const LOGO_SET = [
  ['WAR-FC-Crest_Red-White', warLogo({ red: WAR_RED, white: WHITE }, ['Crown', 'WAR', 'FIGHTING_CHAMPIONSHIPS'])],
  ['WAR-FC-Crest_Red-Black', warLogo({ red: WAR_RED, white: NEAR_BLACK }, ['Crown', 'WAR', 'FIGHTING_CHAMPIONSHIPS'])],
  ['WAR-FC-Wordmark_Red-White', warLogo({ red: WAR_RED, white: WHITE }, ['WAR', 'FIGHTING_CHAMPIONSHIPS'])],
  ['WAR-FC-Wordmark_Red-Black', warLogo({ red: WAR_RED, white: NEAR_BLACK }, ['WAR', 'FIGHTING_CHAMPIONSHIPS'])],
  ['WAR-Crown_White', warLogo({ red: WHITE, white: WHITE }, ['Crown'])],
  ['Your-Automotive-Centre_White', yacLogo(WHITE)],
  ['Your-Automotive-Centre_Black', yacLogo(NEAR_BLACK)],
  ['AX-Carpentry-Wordmark_White', axWordmark(WHITE)],
  ['AX-Carpentry-Wordmark_Black', axWordmark(NEAR_BLACK)],
  ['AX-Carpentry-Stacked-Bold_White', axStacked(WHITE, { bold: 2.2 })],
  ['AX-Carpentry-Stacked-Bold_Black', axStacked(NEAR_BLACK, { bold: 2.2 })],
  ['CAGECRAFT-Emblem_White', emblemLogo(WHITE)],
  ['CAGECRAFT-Wordmark_White', cagecraftLogo(WHITE)],
];

const browser = await chromium.launch();
const toPdf = async (svgMarkup, wcm, hcm, file) => {
  const pg = await browser.newPage();
  const sized = svgMarkup.replace(/width="[^"]*" height="[^"]*"/, `width="${wcm}cm" height="${hcm}cm"`);
  await pg.setContent(`<!doctype html><html><head><style>@page{size:${wcm}cm ${hcm}cm;margin:0}html,body{margin:0}svg{display:block}</style></head><body>${sized}</body></html>`);
  await pg.pdf({ path: file, width: `${wcm}cm`, height: `${hcm}cm`, printBackground: true, preferCSSPageSize: true });
  await pg.close();
};
for (const [name, logo] of LOGO_SET) {
  const { svg, w, h } = standalone(logo);
  fs.writeFileSync(path.join(LOGOS, `${name}.svg`), svg);
  const wcm = 20, hcm = +((20 * h) / w).toFixed(3); // vector, scale freely
  await toPdf(svg, wcm, hcm, path.join(LOGOS, `${name}.pdf`));
}
// sash strips: the lettering is already outlined (assets/sash_text.json), so the SVG is written directly
for (const c of Object.values(CONCEPTS)) for (const p of Object.values(PRODUCTS)) {
  const svg = sashStrip(c, p.key);
  const [, vw, vh] = svg.match(/viewBox="0 [^ ]+ (\S+) (\S+)"/).map(Number);
  const k = PX_PER_CM[p.key], wcm = +(vw / k).toFixed(2), hcm = +(vh / k).toFixed(3);
  const name = `PROVE-YOU-BELONG-Sash_${p.key === 'fight-short' ? 'FS' : 'CP'}-${c.key === 'black' ? 'BLK' : 'WHT'}`;
  const pdf = path.join(LOGOS, `${name}.pdf`);
  const clean = svg.replace(/<style>@font-face[\s\S]*?<\/style>/g, '');
  if (/<image|<text|url\(data:/.test(clean)) throw new Error(`sash not pure vector: ${name}`);
  fs.writeFileSync(path.join(LOGOS, `${name}.svg`), clean);
  await toPdf(clean, wcm, hcm, pdf); // 1:1 at size M
}
await browser.close();

// ------------------------------------------------------------------ zip
const STAGE = path.join(PROD, 'zip-stage');
const TOP = `WAR-FC-Fight-Shorts_Production-Files_${REF}`;
const D = path.join(STAGE, TOP);
fs.rmSync(STAGE, { recursive: true, force: true });
for (const d of ['00_Tech-Pack', '01_Print-Artwork', '02_Logos', '03_Mockups']) fs.mkdirSync(path.join(D, d), { recursive: true });
fs.copyFileSync(path.join(PROD, 'WAR-FC-Fight-Shorts-Tech-Pack.pdf'), path.join(D, '00_Tech-Pack', `WAR-FC-Fight-Shorts-Tech-Pack_${REF}.pdf`));
for (const f of fs.readdirSync(path.join(PROD, 'print')).sort()) {
  const style = f.split('_')[0];
  fs.mkdirSync(path.join(D, '01_Print-Artwork', style), { recursive: true });
  if (!f.endsWith('_ART.png')) fs.copyFileSync(path.join(PROD, 'print', f), path.join(D, '01_Print-Artwork', style, f));
}
// the 150 dpi rasters are previews only: shipped as JPG to keep the zip small enough to email
execFileSync('python3', ['-c', `
import sys, os
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
for f in sorted(os.listdir(src)):
    if f.endswith('_ART.png'):
        style = f.split('_')[0]
        Image.open(os.path.join(src, f)).convert('RGB').save(os.path.join(out, style, f[:-4] + '-preview.jpg'), quality=88)
`, path.join(PROD, 'print'), path.join(D, '01_Print-Artwork')]);
for (const f of fs.readdirSync(LOGOS).sort()) fs.copyFileSync(path.join(LOGOS, f), path.join(D, '02_Logos', f));
// the sponsors' own vector files, untouched, for reference (Your Automotive Centre only ever sent a PNG)
const ORIG = path.join(D, '02_Logos', 'Originals-as-supplied');
fs.mkdirSync(ORIG);
for (const [src, out] of [['WarFC-Logo.svg', 'WAR-FC-Logo_as-supplied.svg'], ['ax-orange-over-black.pdf', 'AX-Carpentry_as-supplied.pdf'], ['ax-orange-over-black.svg', 'AX-Carpentry_as-supplied.svg']]) {
  fs.copyFileSync(path.join(ROOT, 'assets/src', src), path.join(ORIG, out));
}
execFileSync('python3', ['-c', `
import sys, os
from PIL import Image
src, out = sys.argv[1], sys.argv[2]
for f in sorted(os.listdir(src)):
    if f.endswith('.png'):
        Image.open(os.path.join(src, f)).convert('RGB').save(os.path.join(out, f[:-4] + '.jpg'), quality=90)
`, path.join(PROD, 'mockups'), path.join(D, '03_Mockups')]);
fs.writeFileSync(path.join(D, 'README.txt'), `WAR FC OFFICIAL FIGHT SHORTS - PRODUCTION FILES
Order ref ${REF} (Rev F, 18 December 2026) - prepared by CAGECRAFT Fightwear
Rev F: the fight shorts move to your NON VELCRO SHORTER CUT (6" inseam) with straight side slits
added; replaces Rev E (7.5" curved cut). Compression shorts unchanged. All print artwork is full vector.
68 pairs: 4 styles x 17 (S 3, M 8, L 4, XL 2 each). Full specification in the tech pack.

STYLES
  WFC-FS-BLK  Fight short, Black Corner        NON VELCRO SHORTER CUT (6" inseam), add side slits
  WFC-FS-WHT  Fight short, White Corner        NON VELCRO SHORTER CUT (6" inseam), add side slits
  WFC-CP-BLK  Compression short, Black Corner  FRONT BACK 2 SEAM SHORTER CUT (7.4" inseam)
  WFC-CP-WHT  Compression short, White Corner  FRONT BACK 2 SEAM SHORTER CUT (7.4" inseam)

FOLDERS
  00_Tech-Pack      Tech pack PDF (4 pages): order and sizes, logo positions in cm per cut, colours, notes.
  01_Print-Artwork  One folder per style. Views: Front, Back, Side-Right (wearer's right), Side-Left (wearer's left).
                    <style>_<view>_ART.pdf    PRINT FILE. Full vector, 1:1 at size M, bleed past the outline
                    <style>_<view>_ART.svg    the same artwork as SVG (opens in Illustrator / CorelDRAW)
                    <style>_<view>_GUIDE.pdf  same artwork + CYAN guide lines (template outline, seams) + label
                    <style>_<view>_ART-preview.jpg  preview only (150 dpi), not for print
  02_Logos          Each logo on its own, vector PDF + SVG, in the colourways used.
                    "_White" logos are white on a transparent background.
                    Sash strips are 1:1 at size M with the lettering outlined.
                    Originals-as-supplied: WAR FC's and AX Carpentry's own vector files, untouched.
  03_Mockups        Flat-lay mockups of every style and view (preview only).

VECTOR FILES
  Every _ART.pdf / _ART.svg is 100% vector: no embedded images and no fonts (all lettering is
  converted to outlines). Every file in 02_Logos is vector.
    WAR FC crest, wordmark, crown   from WAR FC's own vector logo file
    AX Carpentry                    from AX Carpentry's own vector logo file
    Your Automotive Centre          only ever supplied as a PNG, so redrawn as a clean vector (one colour)
    CAGECRAFT emblem and wordmark   redrawn as clean vectors
    PROVE YOU BELONG sash, streaks  drawn as vectors
  Only the _ART-preview.jpg files and 03_Mockups are images, and they are for reference only.

IMPORTANT
  - CYAN LINES ARE GUIDES ONLY. DO NOT PRINT THEM. Produce from the _ART files.
  - Artwork is drawn at size M. Grade it with your pattern for S, L and XL and keep logos on
    their landmarks (CF, waistband seam, side seam). Positions in cm are in the tech pack.
  - Fight short: NON VELCRO SHORTER CUT, 6" inseam (size M), square hem corners. CHANGE TO THE
    TEMPLATE: add a straight side slit - open each outer side seam about 3" (7.5 cm) up from the hem,
    bar-tack at the top. Anti-slip waistband (silicone gripper inside the band + internal drawcord),
    light 4-way stretch fabric. No J-stitch (it would cut through the WAR crest).
    The band gathers at the sides and back: fit the band print to your band strip so the crowns
    and CAGECRAFT read cleanly when worn.
  - Compression short: waistband in the same printed fabric as the shorts, over elastic, with a
    silicone anti-slip gripper inside. Not a woven elastic band.
  - Logos crossing seams (fight short crest at CF; compression crest at the front panel seams)
    must line up within 3 mm. No logo may fall into a seam allowance or the hem turn.
  - Please send a digital proof on your pattern pieces and a strike-off per colourway before bulk.
`);
const zipPath = path.join(PROD, `${TOP}.zip`);
fs.rmSync(zipPath, { force: true });
execFileSync('zip', ['-r', '-q', '-X', zipPath, TOP], { cwd: STAGE });
fs.rmSync(STAGE, { recursive: true, force: true });
console.log('zip:', zipPath, (fs.statSync(zipPath).size / 1e6).toFixed(1), 'MB');
