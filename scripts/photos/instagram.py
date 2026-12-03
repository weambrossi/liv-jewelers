"""Retouch the Instagram product photos to match the studio stills.

Same look as process.py (piece cut off its stand, graded, on white at 1200x1500 with a soft
shadow), plus a transparent cut-out for the coloured shapes on the home grid.

usage: python3 -I instagram.py <photos_dir> <masks_dir> <out_dir> [only_slug ...]
  roi (x0, y0, x1, y1, 0-1): only look for the piece inside this box; exclude: boxes to skip;
  keep: hand-traced polygons that are always part of the piece.
  photos_dir: upright JPGs named <slug>-<n>.jpg (photos/raw/instagram, EXIF-rotated)
  masks_dir:  Vision masks from masks.swift, <slug>-<n>-i<k>.png
  out_dir:    writes <slug>.webp (still on white) and <slug>-cut.webp (transparent)

Modes per photo:
  vision: Vision already isolates the piece (it sits on a plain table/background).
  dark:   Vision finds stand + piece together (velvet cone, bust, box, glove); the piece is
          keyed out as what's brighter than the stand (process.matte, "dark").
  pad:    the piece lies on a white foam pad; keyed as what differs from the pad.
"""
import glob
import os
import sys

import numpy as np
from PIL import Image, ImageFilter

sys.path.insert(0, os.path.dirname(__file__))
from cleanup import drop_dark, fill_holes, trim_dark  # noqa: E402
from process import H_OUT, components, W_OUT, from_pil_l, grade, masked_blur, matte, morph, smoothstep, solid, to_pil_l  # noqa: E402

MAX_SIDE = 2000  # work size; the output is 1200x1500 anyway

# slug: photo, mode, metal, fit (axis, fraction of the frame), extra
JOBS = {
    "flower-cluster-studs": dict(photo=1, mode="vision", metal="silver", fit=("w", 0.62), gain=1.15, gamma=1.0),
    "cross-necklace": dict(photo=1, mode="vision", metal="silver", fit=("h", 0.7), gain=1.15, gamma=1.0, max_hole=11),
    "tennis-bracelet": dict(photo=1, mode="dark", metal="silver", fit=("w", 0.72), roi=(0.05, 0.47, 0.92, 0.6), join=5, max_hole=7),
    "marquise-ring": dict(photo=2, mode="dark", metal="silver", fit=("w", 0.46), roi=(0.34, 0.46, 0.425, 0.61), max_side=4032,
                          exclude=[(0.33, 0.4, 0.377, 0.49), (0.33, 0.4, 0.365, 0.5)], trim=0.32, close=21),
    "curb-chain": dict(photo=1, mode="dark", metal="silver", fit=("h", 0.84), roi=(0.1, 0.16, 0.8, 0.95), join=5, max_hole=9, trim=0.4),
    "heart-solitaire-ring": dict(photo=2, mode="dark", metal="gold", fit=("w", 0.52), roi=(0.3, 0.45, 0.66, 0.6)),
    "radiant-halo-ring": dict(photo=2, mode="dark", metal="silver", fit=("w", 0.52)),
    "cushion-halo-ring": dict(photo=1, mode="dark", metal="silver", fit=("w", 0.52), roi=(0.4, 0.5, 0.68, 0.7), gamma=2.4),
    "double-halo-ring": dict(photo=1, mode="dark", metal="silver", fit=("w", 0.52), roi=(0.36, 0.52, 0.66, 0.74), gamma=2.4, trim=0.3),
    "pave-eternity-ring": dict(photo=1, mode="dark", metal="silver", fit=("w", 0.56), roi=(0.3, 0.49, 0.76, 0.62), key=(0.35, 0.55), gamma=2.2, fill=31, trim=0.42),
    "cross-pendant": dict(photo=1, mode="pad", metal="silver", fit=("h", 0.7), roi=(0.15, 0.22, 0.75, 0.98),
                          exclude=[(0.15, 0.22, 0.75, 0.36)],  # the pad tab behind the bail is the same grey as the bail:
                          keep=[[(0.433, 0.267), (0.49, 0.265), (0.488, 0.29), (0.48, 0.31), (0.476, 0.36),  # so the bail
                                 (0.452, 0.36), (0.446, 0.31), (0.436, 0.29)]]),  # is traced by hand
}


def orange_tag(rgb):
    mx, mn = rgb.max(-1), rgb.min(-1)
    sat = (mx - mn) / (mx + 1e-4)
    tag = (sat > 0.45) & (rgb[..., 0] > rgb[..., 2] + 0.25) & (rgb[..., 0] > 0.45)
    return morph(tag.astype(np.float32), 21, "dilate") > 0.5


def vision_mask(masks, name, shape):
    m = np.zeros(shape, np.float32)
    for f in glob.glob(f"{masks}/{name}-i*.png"):
        m = np.maximum(m, from_pil_l(Image.open(f).convert("L").resize(shape[::-1], Image.BILINEAR)))
    return m


def pad_matte(rgb, region):
    """Piece on a light pad: what differs from a smooth estimate of the pad around it."""
    lum = rgb @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    inner = morph(region, 9, "erode")
    rough = np.abs(rgb - masked_blur(rgb, inner, 30)).max(-1)
    bg = masked_blur(rgb, inner * (rough < 0.05), 22)
    diff = np.abs(rgb - bg).max(-1)
    a = smoothstep(diff, 0.08, 0.2) * (inner > 0.5)
    # keep the main body (the pendant), drop pad seams and the price tag
    a = a * (~orange_tag(rgb))
    core = morph(morph((a > 0.5).astype(np.float32), 9, "dilate"), 9, "erode")
    return np.maximum(a * core, solid(core > 0.5)), bg


def drop_specks(a, scale=4):
    """Drop small stray bits (velvet lint, box corners): keep pieces at least 4% of the largest."""
    h, w = a.shape
    small = np.asarray(to_pil_l(a).resize((w // scale, h // scale), Image.BOX)) > 60
    small = morph(small.astype(np.float32), 5, "dilate") > 0.5  # chain links and stud pairs stay joined
    keep_ids, labels = components(small, 0.04)
    keep = keep_ids[labels]
    keep = np.asarray(Image.fromarray(keep.astype(np.uint8) * 255).resize((w, h), Image.NEAREST)) > 0
    return a * (morph(keep.astype(np.float32), 9, "dilate") > 0.5)


def place_rgba(fg, alpha, fit):
    """process.place, but returns the scaled piece and its alpha on the 1200x1500 frame."""
    ys, xs = np.nonzero(alpha > 0.05)
    y0, y1, x0, x1 = ys.min(), ys.max(), xs.min(), xs.max()
    pad = 6
    y0, x0 = max(y0 - pad, 0), max(x0 - pad, 0)
    y1, x1 = min(y1 + pad, alpha.shape[0] - 1), min(x1 + pad, alpha.shape[1] - 1)
    crop_rgb, crop_a = fg[y0:y1, x0:x1], alpha[y0:y1, x0:x1]
    h, w = crop_a.shape
    axis, frac = fit
    s = (W_OUT * frac / w) if axis == "w" else (H_OUT * frac / h)
    s = min(s, W_OUT * 0.9 / w, H_OUT * 0.86 / h)
    nw, nh = max(int(w * s), 1), max(int(h * s), 1)
    piece = Image.fromarray((crop_rgb * 255).astype(np.uint8)).resize((nw, nh), Image.LANCZOS)
    am = Image.fromarray((crop_a * 255).astype(np.uint8), "L").resize((nw, nh), Image.LANCZOS)
    left, top = W_OUT // 2 - nw // 2, int(H_OUT * 0.47) - nh // 2
    full_fg = np.zeros((H_OUT, W_OUT, 3), np.float32)
    full_a = np.zeros((H_OUT, W_OUT), np.float32)
    full_fg[top : top + nh, left : left + nw] = np.asarray(piece, np.float32) / 255
    full_a[top : top + nh, left : left + nw] = from_pil_l(am)
    # soft shadow, down and to the right (as in process.place)
    sh = Image.new("L", (W_OUT, H_OUT), 0)
    sh.paste(am, (left + int(nw * 0.012) + 6, top + int(nh * 0.02) + 10))
    shadow = from_pil_l(sh.filter(ImageFilter.GaussianBlur(max(nw, nh) * 0.012 + 6)))
    return full_fg, full_a, shadow


def main():
    photos, masks, out = sys.argv[1:4]
    only = set(sys.argv[4:])
    for slug, job in JOBS.items():
        if only and slug not in only:
            continue
        name = f"{slug}-{job['photo']}"
        im = Image.open(f"{photos}/{name}.jpg").convert("RGB")
        im.thumbnail((job.get("max_side", MAX_SIDE),) * 2, Image.LANCZOS)
        rgb = np.asarray(im, np.float32) / 255
        vm = vision_mask(masks, name, rgb.shape[:2])
        if "roi" in job:  # keep only the area around the piece (drops box edges, gloves, tags)
            x0, y0, x1, y1 = job["roi"]
            h, w = vm.shape
            box = np.zeros_like(vm)
            box[int(y0 * h) : int(y1 * h), int(x0 * w) : int(x1 * w)] = 1
            for ex in job.get("exclude", []):  # boxes inside the roi that are not the piece
                box[int(ex[1] * h) : int(ex[3] * h), int(ex[0] * w) : int(ex[2] * w)] = 0
            vm = vm * box

        if job["mode"] == "vision":
            a = smoothstep(vm, 0.3, 0.7) * (~orange_tag(rgb))
            fg = rgb
        elif job["mode"] == "dark":
            a, bg = matte(rgb, vm, "dark", job)
            fg = rgb  # un-mixed below, once the matte is final
        else:
            a, bg = pad_matte(rgb, vm)
            padl = float(np.median((bg @ np.array([0.299, 0.587, 0.114], dtype=np.float32))[a > 0.5]))
            fg = np.clip(rgb * (0.95 / max(padl, 0.3)) ** 0.6, 0, 1)

        a = drop_specks(a)
        if job["mode"] == "dark":
            a = drop_dark(a, rgb)  # velvet edges and box corners that slipped through
        if "fill" in job:  # solid pieces shot on texture (a band on a glove): close gaps and fill
            k = job["fill"]
            closed = morph(morph((a > 0.4).astype(np.float32), k, "dilate"), k, "erode")
            a = np.maximum(a, solid(closed > 0.5))
        if "keep" in job:  # hand-traced parts the key can't separate from the background
            from PIL import ImageDraw
            h, w = a.shape
            poly = Image.new("L", (w, h), 0)
            for pts in job["keep"]:
                ImageDraw.Draw(poly).polygon([(x * w, y * h) for x, y in pts], fill=255)
            a = np.maximum(a, from_pil_l(poly.filter(ImageFilter.GaussianBlur(1.5))))
        if "trim" in job:
            a = trim_dark(a, rgb, job["trim"])
        # make the piece whole: stones that matched the stand come back (chains keep their links open)
        a = fill_holes(a, close=job.get("close", 9), max_hole=job.get("max_hole"))
        if job["mode"] == "dark":
            a_safe = np.maximum(a, 0.35)[..., None]
            fg = np.clip((rgb - (1 - a_safe) * bg) / a_safe, 0, 1)  # un-mix the velvet from soft edges
        fg = grade(np.clip(fg * job.get("gain", 1.0), 0, 1), job["metal"], job.get("gamma", 1.2))
        piece, alpha, shadow = place_rgba(fg, a, job["fit"])

        canvas = np.ones((H_OUT, W_OUT, 3), np.float32) * (1 - 0.13 * shadow[..., None])
        still = piece * alpha[..., None] + canvas * (1 - alpha[..., None])
        Image.fromarray((np.clip(still, 0, 1) * 255).astype(np.uint8)).filter(
            ImageFilter.UnsharpMask(radius=1.6, percent=70, threshold=2)
        ).save(f"{out}/{slug}.webp", "WEBP", quality=86, method=6)

        rgba = np.dstack([piece, alpha])
        Image.fromarray((np.clip(rgba, 0, 1) * 255).astype(np.uint8), "RGBA").save(
            f"{out}/{slug}-cut.webp", "WEBP", quality=86, method=6
        )
        print("done", slug)


if __name__ == "__main__":
    main()
