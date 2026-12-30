"""Outlined shapes for the neck size labels (no live fonts in the print files).
Writes assets/neck_label_shapes.json: Archivo Expanded glyph outlines (1000 units/em, y down),
the seven size pills with the letters knocked out, and the care icons (mm, stroke already outlined).
Run once: python3 scripts/neck_label_shapes.py"""
import json, math, os
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.recordingPen import RecordingPen
from shapely.geometry import LineString, Polygon, Point
from shapely.ops import unary_union
from shapely import affinity

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, 'assets/fonts/archivo-latin-wdth-normal.woff2')
CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789% /°&."
SIZES = ['XS', 'S', 'M', 'L', 'XL', '2XL', '3XL']
STYLES = {'black': 900, 'bold': 750}

fonts = {k: instantiateVariableFont(TTFont(SRC), {'wght': w, 'wdth': 125}) for k, w in STYLES.items()}
out = {'glyphs': {}, 'pills': {}, 'icons': {}}
for k, f in fonts.items():
    gs, cmap, s = f.getGlyphSet(), f.getBestCmap(), 1000 / f['head'].unitsPerEm
    g = {}
    for c in CHARS:
        n = cmap[ord(c)]
        pen = SVGPathPen(gs, ntos=lambda v: f'{v:.1f}'.rstrip('0').rstrip('.'))
        gs[n].draw(TransformPen(pen, (s, 0, 0, -s, 0, 0)))
        g[c] = {'d': pen.getCommands(), 'adv': round(gs[n].width * s, 1)}
    out['glyphs'][k] = {'cap': f['OS/2'].sCapHeight * s, 'chars': g}

def flat(style, ch):
    """glyph as a shapely polygon in em/1000 units, y down"""
    f = fonts[style]; gs = f.getGlyphSet(); s = 1000 / f['head'].unitsPerEm
    rec = RecordingPen(); gs[f.getBestCmap()[ord(ch)]].draw(rec)
    rings, cur = [], []
    for op, a in rec.value:
        if op == 'moveTo': cur = [a[0]]
        elif op == 'lineTo': cur.append(a[0])
        elif op == 'qCurveTo':
            p0, off, end = cur[-1], list(a[:-1]), a[-1]
            for i, c in enumerate(off):
                e = end if i == len(off) - 1 else ((c[0] + off[i + 1][0]) / 2, (c[1] + off[i + 1][1]) / 2)
                cur += [((1-t)**2*p0[0]+2*(1-t)*t*c[0]+t*t*e[0], (1-t)**2*p0[1]+2*(1-t)*t*c[1]+t*t*e[1]) for t in (j / 10 for j in range(1, 11))]
                p0 = e
        elif op == 'closePath': rings.append(cur)
    # TrueType winding: clockwise = solid, counter-clockwise = hole
    area = lambda r: sum(r[i-1][0]*r[i][1] - r[i][0]*r[i-1][1] for i in range(len(r))) / 2
    solid = unary_union([Polygon(r).buffer(0) for r in rings if area(r) < 0])
    holes = [Polygon(r).buffer(0) for r in rings if area(r) > 0]
    p = solid.difference(unary_union(holes)) if holes else solid
    return affinity.scale(p, s, -s, origin=(0, 0)), gs[f.getBestCmap()[ord(ch)]].width * s

def path(geom, nd=3):
    d = ''
    for p in (geom.geoms if hasattr(geom, 'geoms') else [geom]):
        for r in [p.exterior, *p.interiors]:
            d += 'M' + 'L'.join(f'{x:.{nd}f},{y:.{nd}f}' for x, y in list(r.coords)[:-1]) + 'Z'
    return d

# size pills, centred on 0,0 (mm); the letters are cut out, so the fabric shows through
CAP = 2.0
k = CAP / out['glyphs']['black']['cap']
for z in SIZES:
    x, parts = 0, []
    for c in z:
        p, adv = flat('black', c)
        parts.append(affinity.translate(p, x, 0)); x += adv + 20
    word = unary_union(parts); a, b, c2, d = word.bounds
    word = affinity.scale(affinity.translate(word, -(a + c2) / 2, out['glyphs']['black']['cap'] / 2), k, k, origin=(0, 0))
    w = (c2 - a) * k
    R = 1.95; half = max(w / 2 + 1.25 - R, 0.55)
    pill = LineString([(-half, 0), (half, 0)]).buffer(R, quad_segs=24)
    out['pills'][z] = {'d': path(pill.difference(word)), 'solid': path(pill), 'letters': path(word), 'w': round(2 * (half + R), 3)}

# care icons in a 7.2 x 6 mm box centred on 0,0
T = 0.36
def line(*pts): return LineString(pts).buffer(T / 2, join_style='round', quad_segs=10)
def ring(*pts): return LineString([*pts, pts[0]]).buffer(T / 2, join_style='round', quad_segs=10)
X = [line((-2.9, -2.6), (2.9, 2.6)), line((-2.9, 2.6), (2.9, -2.6))]
wave = [(-3.3 + 6.6 * i / 60, -1.55 + 0.32 * math.sin(i / 60 * math.pi * 6)) for i in range(61)]
def digits(t, cap, cx, cy):
    q = cap / out['glyphs']['bold']['cap']; x, ps = 0, []
    for c in t:
        p, adv = flat('bold', c); ps.append(affinity.translate(p, x, 0)); x += adv
    u = unary_union(ps); a, b, c2, d = u.bounds
    return affinity.translate(affinity.scale(affinity.translate(u, -(a + c2) / 2, -(b + d) / 2), q, q, origin=(0, 0)), cx, cy)
ICONS = {
    'wash': [line((-3.6, -2.5), (-2.75, 2.5), (2.75, 2.5), (3.6, -2.5)), line(*wave), digits('30°', 1.75, 0.15, 0.75)],
    'bleach': [ring((0, -2.75), (3.1, 2.5), (-3.1, 2.5)), *X],
    'dry': [ring((-2.5, -2.5), (2.5, -2.5), (2.5, 2.5), (-2.5, 2.5)), line((0, -1.5), (0, 1.5))],
    'iron': [ring((-3.5, 1.9), (3.3, 1.9), (2.65, -0.45), (-1.0, -0.45), (-2.2, -0.1), (-3.0, 0.75)), line((2.65, -0.45), (2.25, -1.9), (-1.2, -1.9)), *X],
}
for n, g in ICONS.items(): out['icons'][n] = path(unary_union(g))
json.dump(out, open(os.path.join(ROOT, 'assets/neck_label_shapes.json'), 'w'), separators=(',', ':'))
print('written', {n: len(v) for n, v in out['icons'].items()}, {z: p['w'] for z, p in out['pills'].items()})
