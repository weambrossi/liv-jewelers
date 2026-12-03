# Product photo retouching

Turns a phone/studio shot of a piece on a display stand into a clean 1200 × 1500 still life on white:
the stand is removed, the piece is brightened, and a soft shadow is added down-right.

Originals live in `photos/raw/`. Output goes to `public/images/pieces/`.

```bash
# 1. Find the display stand in each photo (macOS Vision, built in)
swiftc -O scripts/photos/masks.swift -o /tmp/liv-masktool
mkdir -p /tmp/liv-masks /tmp/liv-out
for n in 1 2 3 4 5 6 7 8; do /tmp/liv-masktool photos/raw/$n.jpg /tmp/liv-masks/$n; done

# 2. Cut out, retouch, compose (needs Pillow + numpy)
python3 scripts/photos/process.py photos/raw /tmp/liv-masks /tmp/liv-out "#FFFFFF"
```

Then convert `/tmp/liv-out/<n>.jpg` to WebP under the piece's slug in `public/images/pieces/`.

Per-photo settings are in `JOBS` at the top of `process.py`:

- `stand`: `"dark"` for black velvet, `"light"` for white foam pads (always a pair of studs)
- `metal`: `"silver"` or `"gold"` (sets the color grade)
- `fit`: how much of the frame the piece fills
- `gamma`, `key`, `join`, `unmix`: chain-specific overrides (thin, overexposed chains need a deeper tone)

The last argument is the background color. Use `"#F4F1EC"` to match the site's bone background instead of white.

For best results on new shoots: one piece per photo, plain stand, no price tags, and the piece in focus.

## Instagram photos

Originals from @houseoflivylux (full resolution) and their captions are in `photos/raw/instagram/`
(`<slug>-<n>.jpg`, `captions.json`). `instagram.py` gives them the same look and also writes the
transparent cut-out used on the home grid:

```bash
# upright copies (the phone shots carry EXIF rotation), then Vision masks
mkdir -p /tmp/liv-ig/up /tmp/liv-ig/masks /tmp/liv-ig/out
python3 -c "import glob,os;from PIL import Image,ImageOps;[ImageOps.exif_transpose(Image.open(f)).convert('RGB').save('/tmp/liv-ig/up/'+os.path.basename(f)) for f in glob.glob('photos/raw/instagram/*.jpg')]"
for f in /tmp/liv-ig/up/*.jpg; do /tmp/liv-masktool $f /tmp/liv-ig/masks/$(basename $f .jpg); done
python3 scripts/photos/instagram.py /tmp/liv-ig/up /tmp/liv-ig/masks /tmp/liv-ig/out [slug ...]
```

Copy `<slug>.webp` to `public/images/pieces/` and `<slug>-cut.webp` to `public/images/pieces-cut/`.
Per-photo settings (which shot, stand type, crop box around the piece, brightness) are in `JOBS`.

## Cut-outs for the home grid

The home grid shows each piece on a coloured shape, so it needs a transparent version
(`public/images/pieces-cut/<slug>-cut.webp`). `instagram.py` writes these for its pieces; for the
studio stills run:

```bash
python3 scripts/photos/cutouts.py public/images/pieces public/images/pieces-cut [slug ...]
```

Keying a piece off its background drops whatever looks like the background (a white stone on
white, a facet reflecting black velvet), so both scripts fill enclosed holes back in
(`cleanup.py`). Chains are the exception: the space inside links and loops stays open.
