// Supplier zips (run after production.mjs, logos.mjs and techpack.mjs):
//   out/production/Rival-Gym-Fightwear_Production-Files_<REF_FW>.zip      fightwear supplier
//   out/production/Rival-Gym-Training-Tee_Production-Files_<REF_TEE>.zip  tee supplier
// No prices, costs or client contact details go in either zip.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { DATE, REV, REF_FW, REF_TEE, FW_STYLES, TEE_STYLE, TEE_PRINT, SIZES, DISPATCH } from './supplier.mjs';
import { SLIT_CM } from './garments.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PROD = path.join(ROOT, 'out/production');
const STAGE = path.join(PROD, 'zip-stage');
fs.rmSync(STAGE, { recursive: true, force: true });
const TEE_SIZES = JSON.parse(fs.readFileSync(path.join(PROD, 'tee-art/sizes.json'), 'utf8'));
const jpg = (src, out, q = 90) => execFileSync('python3', ['-c', `
import sys
from PIL import Image
Image.open(sys.argv[1]).convert('RGB').save(sys.argv[2], quality=int(sys.argv[3]))
`, src, out, String(q)]);
const sizeLine = (s) => SIZES.map((z, i) => `${z} ${s.sizes[i]}`).join(', ');
const zipUp = (top) => {
  const zipPath = path.join(PROD, `${top}.zip`);
  fs.rmSync(zipPath, { force: true });
  execFileSync('zip', ['-r', '-q', '-X', zipPath, top], { cwd: STAGE });
  console.log('zip:', path.basename(zipPath), (fs.statSync(zipPath).size / 1e6).toFixed(1), 'MB');
};

// ================================================================== fightwear
{
  const TOP = `Rival-Gym-Fightwear_Production-Files_${REF_FW}`, D = path.join(STAGE, TOP);
  for (const d of ['00_Order-Form-Tech-Pack', '01_Print-Artwork', '02_Logos', '03_Mockups']) fs.mkdirSync(path.join(D, d), { recursive: true });
  fs.copyFileSync(path.join(PROD, 'Rival-Gym-Fightwear_Order-Form-Tech-Pack.pdf'), path.join(D, '00_Order-Form-Tech-Pack', `Rival-Gym-Fightwear_Order-Form-Tech-Pack_${REF_FW}.pdf`));
  for (const f of fs.readdirSync(path.join(PROD, 'print')).sort()) {
    const style = f.split('_')[0], dir = path.join(D, '01_Print-Artwork', style);
    fs.mkdirSync(dir, { recursive: true });
    if (f.endsWith('_ART.png')) jpg(path.join(PROD, 'print', f), path.join(dir, f.replace('_ART.png', '_ART-preview.jpg')), 88);
    else fs.copyFileSync(path.join(PROD, 'print', f), path.join(dir, f));
  }
  for (const f of fs.readdirSync(path.join(PROD, 'logos')).sort()) fs.copyFileSync(path.join(PROD, 'logos', f), path.join(D, '02_Logos', f));
  for (const s of FW_STYLES) for (const v of ['Front', 'Back']) jpg(path.join(PROD, 'mockups', `${s.code}_${v}.png`), path.join(D, '03_Mockups', `${s.code}_${v}.jpg`));
  const [rg, ms] = FW_STYLES;
  fs.writeFileSync(path.join(D, 'README.txt'), `RIVAL GYM FIGHTWEAR - PRODUCTION FILES
Order ref ${REF_FW} (Rev ${REV.fw}, ${DATE}) - prepared by CAGECRAFT Fightwear
${rg.qty + ms.qty} pieces, full sublimation, on your standard templates and size charts (no custom sizing).
Order form (sizes, quantities) and full specification are in the tech pack PDF.

STYLES
  ${rg.code}  Rashguard   your standard short-sleeve rashguard (our Legacy rashguard)   ${rg.qty} pcs
              ${sizeLine(rg)}
  ${ms.code}  MMA shorts  NON VELCRO SHORTER CUT (6" inseam), ADD straight side slits  ${ms.qty} pcs
              ${sizeLine(ms)}

FOLDERS
  00_Order-Form-Tech-Pack  Order form + tech pack PDF (4 pages): order and sizes, print positions in cm,
                           build notes, colours. Please fill in and return the "Supplier to confirm" box.
  01_Print-Artwork         One folder per style. Views: Front, Back.
                           <style>_<view>_ART.pdf    PRINT FILE. Full vector, 1:1 at size M, 2 cm bleed past the outline
                           <style>_<view>_ART.svg    the same artwork as SVG (opens in Illustrator / CorelDRAW)
                           <style>_<view>_GUIDE.pdf  same artwork + CYAN guide lines (outline, seams, slits) + label
                           <style>_<view>_ART-preview.jpg  preview only (150 dpi), not for print
  02_Logos                 Each logo on its own, vector PDF + SVG (white / red on a transparent background):
                           Rival Gym oval, rashguard back lockup (Rival oval x CAGECRAFT), shorts back lockup
                           (CAGECRAFT x RIVAL GYM). Also the hem pattern strips, 1:1 at size M on black, in case
                           you prefer to lay the pattern onto your own pattern pieces.
  03_Mockups               Flat-lay mockups of both styles, front and back (preview only).

VECTOR FILES
  Every _ART.pdf / _ART.svg and every file in 02_Logos is 100% vector: no embedded images, no fonts
  (all lettering is outlines). The hem pattern fades from red into the black with solid colour stops
  (no transparency). Only the _ART-preview.jpg files and 03_Mockups are images, for reference only.

IMPORTANT
  - CYAN LINES ARE GUIDES ONLY. DO NOT PRINT THEM. Produce from the _ART files.
  - Artwork is drawn at size M. Grade it with your pattern for XS-3XL and keep logos on their
    landmarks (CF / CB, neck seam, waistband seam). Positions in cm are in the tech pack.
  - MMA shorts: NON VELCRO SHORTER CUT, 6" inseam (Rev B: replaces the 4.5" curved cut in Rev A).
    CHANGE TO THE TEMPLATE: add a straight side slit - keep the square hem corners and open each side
    seam about ${SLIT_CM} cm up from the hem (finished like your NON VELCRO STRAIGHT CUT), bar-tack at the top. Waistband solid black, no
    print. No J-stitch (it would stitch through the RIVAL oval). The oval crosses the CF seam: line it
    up within 3 mm.
  - Rashguard: 85% polyester / 15% spandex like our Legacy, mesh underarm panels and sleeves plain black,
    anti-slip gripper at the hem.
  - No logo may fall into a seam allowance or the hem turn.
  - Target: ${DISPATCH.toLowerCase()}. Please send a digital proof, a strike-off and one sewn
    sample of each style before bulk.
`);
  zipUp(TOP);
}

// ================================================================== tee
{
  const TOP = `Rival-Gym-Training-Tee_Production-Files_${REF_TEE}`, D = path.join(STAGE, TOP);
  for (const d of ['00_Order-Form-Tech-Pack', '01_Print-Artwork', '02_Mockups']) fs.mkdirSync(path.join(D, d), { recursive: true });
  fs.copyFileSync(path.join(PROD, 'Rival-Gym-Training-Tee_Order-Form-Tech-Pack.pdf'), path.join(D, '00_Order-Form-Tech-Pack', `Rival-Gym-Training-Tee_Order-Form-Tech-Pack_${REF_TEE}.pdf`));
  for (const f of fs.readdirSync(path.join(PROD, 'tee-art')).sort()) if (!f.endsWith('.json')) fs.copyFileSync(path.join(PROD, 'tee-art', f), path.join(D, '01_Print-Artwork', f));
  for (const v of ['Front', 'Back']) jpg(path.join(PROD, 'mockups', `${TEE_STYLE.code}_${v}.png`), path.join(D, '02_Mockups', `${TEE_STYLE.code}_${v}.jpg`));
  const fr = TEE_SIZES.front, bk = TEE_SIZES.back;
  fs.writeFileSync(path.join(D, 'README.txt'), `RIVAL GYM TRAINING TEE - PRODUCTION FILES
Order ref ${REF_TEE} (Rev ${REV.tee}, ${DATE}) - prepared by CAGECRAFT Fightwear
${TEE_STYLE.qty} black training tees, white print front chest + back neck.
  ${TEE_STYLE.code}  ${sizeLine(TEE_STYLE)}
Order form and print positions are in the tech pack PDF. Please fill in and return the
"Supplier to confirm" box (blank, print method, price, lead time, ship date).

PRINTS (one colour: white; same size on every size XS-3XL)
  1 Front chest  ${fr.file}.pdf / .svg
                 ${fr.w} x ${fr.h.toFixed(1)} cm. ${TEE_PRINT.front.pos}.
  2 Back neck    ${bk.file}.pdf / .svg
                 ${bk.w} x ${bk.h.toFixed(1)} cm. ${TEE_PRINT.back.pos}.

FOLDERS
  00_Order-Form-Tech-Pack  Order form + print placements PDF (2 pages).
  01_Print-Artwork         Print files: full vector (no images, no fonts), at actual print size, white artwork
                           on a TRANSPARENT background (it looks blank on a white screen: that is expected).
                           _preview-on-black.jpg files show how each print looks (preview only).
  02_Mockups               Front and back mockups (preview only).

NOTES
  - Opaque white on black (underbase as needed), soft hand, must survive repeated washing.
  - Finest line: about ${bk.minLineMm} mm (thin side of the oval ring in the back-neck print). Tell us before
    printing if your screens can't hold it.
  - Please send a photo of one printed sample (size M, front and back) before the run.
  - Target: ${DISPATCH.toLowerCase()}.
`);
  zipUp(TOP);
}
