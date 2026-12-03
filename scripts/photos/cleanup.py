"""Alpha clean-up shared by the cut-out scripts.

Keying a piece off its background loses whatever looks like the background: a white stone
on white, a facet reflecting black velvet. These fill those holes back in and drop stray bits.
"""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

from process import components, from_pil_l, morph, smoothstep, to_pil_l

LUM = np.array([0.299, 0.587, 0.114], dtype=np.float32)


def outside(core):
    """True where a pixel can be reached from the image border without crossing the piece."""
    h, w = core.shape
    im = Image.new("L", (w + 2, h + 2), 0)
    im.paste(Image.fromarray(core.astype(np.uint8) * 255, "L"), (1, 1))
    ImageDraw.floodfill(im, (0, 0), 128)
    return np.asarray(im)[1:-1, 1:-1] == 128


def fill_holes(a, close=5, max_hole=None):
    """Make the piece whole.

    close: closes gaps up to about this many pixels (a hole open by a sliver still counts).
    max_hole: for chains, only fill holes narrower than this (the space inside links and
    loops stays open); None fills every enclosed hole (studs, rings, pendants).
    """
    core = a > 0.5
    closed = morph(morph(core.astype(np.float32), close, "dilate"), close, "erode") > 0.5
    holes = ~outside(closed) & ~closed
    if max_hole:
        # a hole that survives eroding by max_hole is a real opening; keep it open
        big = morph(holes.astype(np.float32), max_hole, "erode") > 0.5
        big = morph(big.astype(np.float32), max_hole + 4, "dilate") > 0.5
        holes &= ~big
        closed = core | (closed & ~big)
    whole = closed | holes
    soft = from_pil_l(to_pil_l(whole.astype(np.float32)).filter(ImageFilter.GaussianBlur(1.2)))
    # inside the piece: solid; at the outer edge: keep the original soft matte
    inner = morph(whole.astype(np.float32), 5, "erode") > 0.5
    return np.where(inner, 1.0, np.maximum(a, soft)).astype(np.float32)


def drop_dark(a, rgb, thr=0.3, scale=4):
    """Drop separate bits that are mostly dark (velvet edges, box corners, glove folds)."""
    h, w = a.shape
    small = np.asarray(to_pil_l(a).resize((w // scale, h // scale), Image.BOX)) > 100
    if not small.any():
        return a
    lum = np.asarray(Image.fromarray((rgb @ LUM * 255).astype(np.uint8)).resize(small.shape[::-1], Image.BOX), np.float32) / 255
    keep_ids, labels = components(morph(small.astype(np.float32), 3, "dilate") > 0.5, 0.0)
    for i in np.nonzero(keep_ids)[0]:
        sel = (labels == i) & small
        if sel.any() and float(np.percentile(lum[sel], 75)) < thr:
            keep_ids[i] = False
    keep = np.asarray(Image.fromarray(keep_ids[labels].astype(np.uint8) * 255).resize((w, h), Image.NEAREST)) > 0
    return a * (morph(keep.astype(np.float32), 9, "dilate") > 0.5)


def trim_dark(a, rgb, lo):
    """Pull the matte back off dark background showing along the edge (a glove, a device)."""
    return a * smoothstep(rgb @ LUM, lo - 0.05, lo + 0.05)
