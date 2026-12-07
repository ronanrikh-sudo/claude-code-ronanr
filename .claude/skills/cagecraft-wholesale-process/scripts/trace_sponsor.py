"""Vectorise the Your Automotive Centre logo (raster PNG with transparency) -> assets/yac_paths.json.

The logo is a gold car silhouette over YOUR AUTOMOTIVE / CENTRE in yellow with a thick blue outline.
For the kit it runs one colour (like AX Carpentry), so we trace:
  car  : the alpha mask of the car (its body lines are transparent gaps, kept as holes)
  text : the yellow letter fills only (the blue outline is dropped), so letters keep their spacing
Coverage maps are upscaled 4x, thresholded, traced to pixel-edge loops, simplified and smoothed.
Usage: python3 trace_sponsor.py <src.png> <out.json>
"""
import json, sys
import numpy as np
from PIL import Image
import trace_logo as T

SRC, OUT = sys.argv[1], sys.argv[2]
U = 4  # upscale factor
rgba = np.asarray(Image.open(SRC).convert("RGBA")).astype(np.float32)
alpha = rgba[..., 3] / 255
h, w = alpha.shape
CAR_ROWS, TEXT_ROWS = (0, 196), (196, h)  # measured: car rows 0-164, text rows 227-414

car = np.zeros_like(alpha)
car[CAR_ROWS[0]:CAR_ROWS[1]] = alpha[CAR_ROWS[0]:CAR_ROWS[1]]
# yellow fill (R-B ~ +142) vs blue outline (R-B ~ -172): linear mix across the anti-aliased edge
rb = rgba[..., 0] - rgba[..., 2]
yel = np.clip((rb + 172) / (142 + 172), 0, 1) * alpha
text = np.zeros_like(alpha)
text[TEXT_ROWS[0]:TEXT_ROWS[1]] = yel[TEXT_ROWS[0]:TEXT_ROWS[1]]


def trace_cov(cov, eps, corner, iters, min_area):
    im = Image.fromarray((cov * 255).astype(np.uint8), "L").resize((w * U, h * U), Image.BICUBIC)
    up = np.asarray(im).astype(np.float32) / 255
    loops = T.trace(up > 0.5)
    polys = []
    for l in loops:
        p = T.simplify_closed(l, eps * U)
        if abs(T.signed_area(p)) < min_area * U * U:
            continue
        polys.append(T.smooth_curves(p, corner_deg=corner, iters=iters) / U)
    return polys


def to_d(polys):
    return " ".join("M" + " L".join(f"{x:.1f},{y:.1f}" for x, y in p) + "Z" for p in polys)


car_p = trace_cov(car, eps=0.45, corner=34, iters=3, min_area=6)
text_p = trace_cov(text, eps=0.45, corner=22, iters=1, min_area=6)
allp = np.concatenate(car_p + text_p)
bb = [float(allp[:, 0].min()), float(allp[:, 1].min()), float(allp[:, 0].max()), float(allp[:, 1].max())]
json.dump({"YAC": {"car": to_d(car_p), "text": to_d(text_p), "bbox": bb}}, open(OUT, "w"))
print("car loops", len(car_p), "text loops", len(text_p), "bbox", [round(v, 1) for v in bb])
