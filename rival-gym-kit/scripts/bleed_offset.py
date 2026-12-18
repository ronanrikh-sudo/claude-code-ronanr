"""Offset a garment outline outward by the print bleed, as a plain vector path.

Reads JSON {"d": "<svg path>", "r": <bleed px>} on stdin and prints the offset outline as an SVG
path (absolute M/L/Z, round corners). The print files clip their artwork to this path instead of
an SVG mask, because Chromium flattens masked content to a bitmap when it writes a PDF.
Needs: pip install shapely svg.path
"""
import json
import sys

from shapely.geometry import Polygon
from shapely.ops import unary_union
from svg.path import Close, Line, Move, parse_path


def flatten(d, step=2.0):
    rings, ring = [], []
    for seg in parse_path(d):
        if isinstance(seg, Move):
            if len(ring) > 2:
                rings.append(ring)
            ring = [(seg.end.real, seg.end.imag)]
            continue
        if isinstance(seg, (Line, Close)):
            ring.append((seg.end.real, seg.end.imag))
            continue
        n = max(4, int(seg.length() / step))
        ring.extend((p.real, p.imag) for p in (seg.point(i / n) for i in range(1, n + 1)))
    if len(ring) > 2:
        rings.append(ring)
    return rings


def main():
    job = json.load(sys.stdin)
    shape = unary_union([Polygon(r).buffer(0) for r in flatten(job['d'])])
    grown = shape.buffer(job['r'], join_style='round', quad_segs=16).simplify(0.15)
    polys = list(getattr(grown, 'geoms', [grown]))
    out = []
    for p in polys:
        for ring in [p.exterior, *p.interiors]:
            pts = list(ring.coords)[:-1]
            out.append('M' + ' L'.join(f'{x:.2f},{y:.2f}' for x, y in pts) + ' Z')
    sys.stdout.write(' '.join(out))


main()
