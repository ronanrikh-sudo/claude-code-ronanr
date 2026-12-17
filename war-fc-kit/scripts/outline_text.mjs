// Outlines the sash lettering (PROVE YOU BELONG, Saira 900 italic, 0.12em tracking) so the print files
// carry it as paths, not as an embedded font. Chromium lays the string out (so spacing matches the
// approved artwork exactly); scripts/glyph_paths.py draws each glyph there. Writes assets/sash_text.json.
//   node scripts/outline_text.mjs
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { chromium } from './pw.mjs';

const here = path.dirname(new URL(import.meta.url).pathname);
const FONT = path.join(here, '../assets/fonts/saira-italic-latin.woff2');
const TEXT = 'PROVE YOU BELONG';
const css = `<style>@font-face{font-family:'Saira WAR';font-style:italic;font-weight:100 900;src:url(data:font/woff2;base64,${fs.readFileSync(FONT).toString('base64')}) format('woff2');}</style>`;
const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(`<!doctype html><html><body style="margin:0">${css}<svg xmlns="http://www.w3.org/2000/svg" width="12000" height="2000" viewBox="-6000 -1000 12000 2000">
  <text id="t" x="0" y="0" text-anchor="middle" font-family="'Saira WAR'" font-style="italic" font-weight="900" font-size="1000" letter-spacing="120" fill="#000">${TEXT}</text></svg></body></html>`);
await page.evaluate(() => document.fonts.ready);
const chars = await page.evaluate(() => {
  const t = document.getElementById('t');
  return [...t.textContent].map((ch, i) => { const p = t.getStartPositionOfChar(i); return [ch, p.x, p.y]; });
});
const live = await page.evaluate(() => { const b = document.getElementById('t').getBBox(); return [b.x, b.y, b.x + b.width, b.y + b.height]; });
await browser.close();
const d = execFileSync('python3', ['-I', path.join(here, 'glyph_paths.py')], { input: JSON.stringify({ font: FONT, wght: 900, chars }), encoding: 'utf8' });
fs.writeFileSync(path.join(here, '../assets/sash_text.json'), JSON.stringify({ text: TEXT, size: 1000, tracking: 0.12, chars, textBBox: live, d }, null, 1));
console.log('outlined', TEXT, chars.length, 'chars,', d.length, 'bytes');
