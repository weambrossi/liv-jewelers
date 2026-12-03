"""Transparent cut-outs of the studio stills (pieces on white), for the home grid's coloured shapes.

usage: python3 -I cutouts.py <stills_dir> <out_dir> [slug ...]
  stills_dir: public/images/pieces (<slug>.webp, 1200x1500 on white, from process.py)
  out_dir:    writes <slug>-cut.webp
"""
import os
import sys

import numpy as np
from PIL import Image

sys.path.insert(0, os.path.dirname(__file__))
from cleanup import fill_holes  # noqa: E402
from process import smoothstep  # noqa: E402
from instagram import drop_specks  # noqa: E402

# chains keep the space inside their links open; everything else is filled solid
CHAINS = {"figaro-chain": 9, "charm-bracelet": 9}
# white stones on the outer edge read as background and leave notches; close them per piece
CLOSE = {"heart-pave-studs": 31, "halo-ring": 17, "heart-eternity-band": 13, "emerald-cut-studs": 11}
STUDIO = [
    "figaro-chain", "charm-bracelet", "halo-ring", "heart-pave-studs", "heart-eternity-band",
    "emerald-cut-studs", "baguette-cushion-studs", "solitaire-studs",
]


def cut(rgb, slug):
    # distance from white: darker or more coloured than the paper. 0.09 skips the soft shadow.
    d = np.maximum(1 - rgb.min(-1), rgb.max(-1) - rgb.min(-1))
    a = smoothstep(d, 0.09, 0.17)
    a = drop_specks(a)
    a = fill_holes(a, close=CLOSE.get(slug, 7), max_hole=CHAINS.get(slug))
    A = a[..., None]
    fg = np.where(A > 0.85, rgb, np.clip((rgb - (1 - A)) / np.maximum(A, 0.05), 0, 1))  # no white fringe
    return np.dstack([fg, a])


def main():
    src, out = sys.argv[1:3]
    for slug in sys.argv[3:] or STUDIO:
        rgb = np.asarray(Image.open(f"{src}/{slug}.webp").convert("RGB"), np.float32) / 255
        rgba = cut(rgb, slug)
        Image.fromarray((np.clip(rgba, 0, 1) * 255).astype(np.uint8), "RGBA").save(
            f"{out}/{slug}-cut.webp", "WEBP", quality=86, method=6
        )
        print("done", slug)


if __name__ == "__main__":
    main()
