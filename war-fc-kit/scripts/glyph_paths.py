"""Glyph outlines for outlined text (print files must not depend on fonts).

Reads JSON {"font": <woff2 path>, "wght": 900, "chars": [[char, x, y], ...]} on stdin, with each
character's start position at font size 1000 as Chromium laid it out (scripts/outline_text.mjs), and
prints one SVG path for the whole string (y down, font size 1000). Needs: pip install fonttools brotli
"""
import json
import sys

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

job = json.load(sys.stdin)
font = TTFont(job['font'])
if 'fvar' in font:
    font = instantiateVariableFont(font, {'wght': job['wght']})
k = 1000 / font['head'].unitsPerEm
cmap, glyphs = font.getBestCmap(), font.getGlyphSet()
out = []
for ch, x, y in job['chars']:
    name = cmap.get(ord(ch))
    if not name:
        continue
    pen = SVGPathPen(glyphs, ntos=lambda v: f'{v:.2f}'.rstrip('0').rstrip('.'))
    glyphs[name].draw(TransformPen(pen, (k, 0, 0, -k, x, y)))
    out.append(pen.getCommands())
sys.stdout.write(' '.join(c for c in out if c))
