"""Turn a photo into a density map for the hologram particles.

Usage:
  python3 scripts/hologram/make_map.py IN.jpg OUT.png [--mode dark|light] [--height 720]

Current maps:
  public/hologram/hand.png  from "Hand, fingers - back.jpg" (Wikimedia Commons, 960px)
    --mode dark --threshold 26
  public/hologram/head.png  from photos/hologram/2330cfbdb5f6a4ffd53fd187e29a80db.jpg (236x317)
    --mode dark --threshold 38 --crop 0,0,1,0.93
  public/hologram/bust.png  from photos/hologram/bust-front.png (1018x1024)
    --mask photos/hologram/bust-front-mask.png --crop 0.1,0,0.87,0.88
    (mask traced by scripts/hologram/bust_mask.py)

The output PNG packs everything the browser needs:
  R  brightness inside the subject, contrast-stretched (more dots where it's lit)
  G  soft "depth": the blurred silhouette, highest in the middle of the shape
  A  the silhouette mask

Background removal is a simple threshold against the background color, so the
photo should have a plain, even background.
  --mode dark   subject darker than the background (e.g. a hand on a light wall)
  --mode light  subject lighter than the background (e.g. a pale bust on grey)
  --mask PATH   skip the threshold and use this silhouette (same size as IN)
"""

import argparse

from PIL import Image, ImageDraw, ImageFilter, ImageOps


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("src")
    ap.add_argument("out")
    ap.add_argument("--mode", choices=["dark", "light"], default="dark")
    ap.add_argument("--height", type=int, default=720)
    ap.add_argument("--threshold", type=int, default=38)
    ap.add_argument("--mask", help="silhouette PNG to use instead of the threshold")
    ap.add_argument("--crop", help="keep this box, as fractions: left,top,right,bottom")
    args = ap.parse_args()

    im = Image.open(args.src).convert("RGB")
    given = Image.open(args.mask).convert("L") if args.mask else None
    if args.crop:
        l, t, r, b = (float(v) for v in args.crop.split(","))
        box = (round(l * im.width), round(t * im.height), round(r * im.width), round(b * im.height))
        im = im.crop(box)
        given = given.crop(box) if given else None
    w = round(im.width * args.height / im.height)
    im = im.resize((w, args.height), Image.LANCZOS)
    lum = ImageOps.grayscale(im)
    if given:
        mask = given.resize((w, args.height), Image.LANCZOS)
    else:
        mask = threshold_mask(im, lum, args)

    # Brightness inside the subject, stretched to the full range.
    vals = sorted(v for v, m in zip(lum.tobytes(), mask.tobytes()) if m > 128)
    lo, hi = vals[len(vals) // 50], vals[-len(vals) // 100 - 1]
    span = max(1, hi - lo)
    r = lum.point(lambda v: max(0, min(255, round((v - lo) * 255 / span))))

    depth = mask.filter(ImageFilter.GaussianBlur(args.height / 30))
    depth = ImageOps.autocontrast(depth)

    out = Image.merge("RGBA", (r, depth, Image.new("L", lum.size, 0), mask))
    out.save(args.out, optimize=True)
    print(f"{args.out}: {out.size[0]}x{out.size[1]}")


def threshold_mask(im: Image.Image, lum: Image.Image, args: argparse.Namespace) -> Image.Image:
    """Separate the subject from a plain background by tone and colour."""
    w = im.width
    # Background color per row, from the median of the left and right edges.
    edge = max(4, w // 40)
    rgb = im.load()
    rows = []
    for y in range(im.height):
        samples = [rgb[x, y] for x in range(edge)] + [rgb[x, y] for x in range(w - edge, w)]
        rows.append(tuple(sorted(c[i] for c in samples)[len(samples) // 2] for i in range(3)))

    # Distance from the background: brightness in the expected direction, plus
    # color difference (so pale nails on a pale wall still count as the hand).
    lp = lum.load()
    diff = Image.new("L", lum.size)
    dp = diff.load()
    sign = -1 if args.mode == "dark" else 1
    for y in range(im.height):
        br, bgc, bb = rows[y]
        bl = 0.299 * br + 0.587 * bgc + 0.114 * bb
        for x in range(w):
            r_, g_, b_ = rgb[x, y]
            tone = max(0.0, sign * (lp[x, y] - bl))
            chroma = ((r_ - br) ** 2 + (g_ - bgc) ** 2 + (b_ - bb) ** 2) ** 0.5
            dp[x, y] = min(255, round(max(tone, chroma * 0.8)))

    mask = diff.point(lambda v: 255 if v > args.threshold else 0)
    # Close small gaps and drop specks.
    mask = mask.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
    mask = mask.filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(3))
    # Fill holes: anything not connected to the border is part of the subject.
    padded = ImageOps.expand(mask, border=1, fill=0)
    ImageDraw.floodfill(padded, (0, 0), 128)
    mask = padded.crop((1, 1, w + 1, im.height + 1)).point(lambda v: 0 if v == 128 else 255)
    return mask.filter(ImageFilter.GaussianBlur(1))


if __name__ == "__main__":
    main()
