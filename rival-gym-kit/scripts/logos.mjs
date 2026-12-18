// Supplier artwork on its own (run after production.mjs, before techpack.mjs):
//   out/production/logos/    fightwear logos (vector PDF + SVG, white/red on transparent) and the hem
//                            pattern strips (1:1 at size M on the supplier cuts, black ground)
//   out/production/tee-art/  tee print files at actual print size, one colour (white), vector PDF + SVG,
//                            plus previews on black (JPG) and sizes.json for the tech pack
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from './pw.mjs';
import { emblem, topsLockup, shortsLockup, IDEAS } from './emblem.mjs';
import { hemPatternStrip } from './garments.mjs';
import { TEE_STYLE, TEE_PRINT } from './supplier.mjs';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const PROD = path.join(ROOT, 'out/production');
const LOGOS = path.join(PROD, 'logos'), TEE = path.join(PROD, 'tee-art');
for (const d of [LOGOS, TEE]) { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d, { recursive: true }); }

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
// tight bounds of the artwork in its own units
const bounds = async (body) => {
  await page.setContent(`<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="-3000 -3000 6000 6000"><g id="a">${body}</g></svg>`);
  return page.evaluate(() => { const b = document.getElementById('a').getBBox(); return [b.x, b.y, b.width, b.height]; });
};
const pure = (name, svg) => { if (/<image|<text|url\(data:|mask=|filter=/.test(svg)) throw new Error(`not pure vector: ${name}`); return svg; };
const toPdf = async (svg, wcm, hcm, file) => {
  const pg = await browser.newPage();
  await pg.setContent(`<!doctype html><html><head><style>@page{size:${wcm}cm ${hcm}cm;margin:0}html,body{margin:0}svg{display:block}</style></head><body>${svg}</body></html>`);
  await pg.pdf({ path: file, width: `${wcm}cm`, height: `${hcm}cm`, printBackground: true, preferCSSPageSize: true });
  await pg.close();
};
const preview = async (svg, wpx, file) => {
  const pg = await browser.newPage({ viewport: { width: wpx + 120, height: 1600 }, deviceScaleFactor: 1 });
  await pg.setContent(`<!doctype html><html><body style="margin:0;background:#151515;display:inline-block;padding:60px">${svg.replace(/width="[^"]*cm" height="[^"]*cm"/, `width="${wpx}"`)}</body></html>`);
  await pg.locator('body').screenshot({ path: file, type: 'jpeg', quality: 90 });
  await pg.close();
};
// write one piece of artwork, wcm wide, as SVG + PDF
const write = async (dir, name, body, wcm) => {
  const [x, y, w, h] = await bounds(body);
  const hcm = +((wcm * h) / w).toFixed(3);
  const svg = pure(name, `<svg xmlns="http://www.w3.org/2000/svg" width="${wcm}cm" height="${hcm}cm" viewBox="${x.toFixed(2)} ${y.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}">${body}</svg>`);
  fs.writeFileSync(path.join(dir, `${name}.svg`), `<?xml version="1.0" encoding="UTF-8"?>\n${svg}`);
  await toPdf(svg, wcm, hcm, path.join(dir, `${name}.pdf`));
  return { svg, w: wcm, h: hcm, units: w };
};

// ------------------------------------------------------------------ fightwear logos (Idea A)
const A = IDEAS.A;
await write(LOGOS, 'RVL-Rival-Gym-Oval_Red-White', emblem(A), 30);
await write(LOGOS, 'RVL-Back-Lockup-Rashguard_Rival-x-CAGECRAFT', topsLockup(A).svg, 12);
await write(LOGOS, 'RVL-Back-Lockup-Shorts_CAGECRAFT-x-Rival-Gym', shortsLockup(A, 500).svg, 23);
for (const [product, tagName] of [['rashguard', 'Rashguard'], ['shorts', 'MMA-Shorts']]) {
  const s = hemPatternStrip(product, A);
  const wcm = +(s.w / s.k).toFixed(2), hcm = +(s.h / s.k).toFixed(2);
  const name = `RVL-Hem-Pattern_${tagName}_1to1-size-M`;
  const svg = pure(name, s.svg.replace(/width="[^"]*" height="[^"]*"/, `width="${wcm}cm" height="${hcm}cm"`));
  fs.writeFileSync(path.join(LOGOS, `${name}.svg`), `<?xml version="1.0" encoding="UTF-8"?>\n${svg}`);
  await toPdf(svg, wcm, hcm, path.join(LOGOS, `${name}.pdf`));
}

// ------------------------------------------------------------------ tee prints (Idea B.2, white)
const B2 = IDEAS.B2, sizes = {};
for (const [view, body] of [['front', emblem(B2)], ['back', topsLockup(B2).svg]]) {
  const p = TEE_PRINT[view];
  const name = `${TEE_STYLE.code}_${p.name}_PRINT_${p.w}cm`;
  const r = await write(TEE, name, body, p.w);
  await preview(r.svg, 900, path.join(TEE, `${TEE_STYLE.code}_${p.name}_preview-on-black.jpg`));
  // finest line: the thin side of the oval ring is 5 emblem units (5 units per oval unit in the back lockup too)
  sizes[view] = { file: name, w: r.w, h: r.h, minLineMm: +((5 * p.w * 10) / r.units).toFixed(2) };
}
fs.writeFileSync(path.join(TEE, 'sizes.json'), JSON.stringify(sizes, null, 1));
await browser.close();
console.log(sizes);
