"""Silhouette mask for the front-facing bust photo (photos/hologram/bust-front.png).

A white bust on a grey wall is too close in tone for make_map.py's threshold,
so the outline is traced by hand instead: half-widths either side of the
centre line, read off the photo row by row. The bust is symmetric.

Usage:
  python3 scripts/hologram/bust_mask.py photos/hologram/bust-front-mask.png
  python3 scripts/hologram/make_map.py photos/hologram/bust-front.png public/hologram/bust.png \
    --mask photos/hologram/bust-front-mask.png --crop 0.1,0,0.87,0.88
"""

import sys

from PIL import Image, ImageDraw, ImageFilter

W, H = 1018, 1024
CENTRE = 494

# (y, half-width) in photo pixels, top of the head down to the shoulders.
PROFILE = [
    (32, 0), (40, 30), (50, 62), (60, 86), (80, 103), (100, 125), (120, 138), (140, 146),
    (160, 151), (180, 152), (200, 150), (230, 147), (260, 147), (280, 154), (300, 155),
    (320, 150), (340, 138), (360, 122), (380, 112), (400, 104), (420, 94), (440, 82),
    (460, 77), (490, 77), (520, 80), (560, 85), (600, 92), (630, 99), (660, 112),
    (680, 128), (700, 160), (720, 215), (740, 282), (760, 320), (780, 342), (800, 355),
    (830, 366), (860, 372), (900, 372), (960, 372),
]


def main() -> None:
    out = sys.argv[1]
    mask = Image.new("L", (W, H), 0)
    right = [(CENTRE + hw, y) for y, hw in PROFILE]
    left = [(CENTRE - hw, y) for y, hw in reversed(PROFILE)]
    ImageDraw.Draw(mask).polygon(right + left, fill=255)
    mask.filter(ImageFilter.GaussianBlur(2)).save(out)
    print(out)


if __name__ == "__main__":
    main()
