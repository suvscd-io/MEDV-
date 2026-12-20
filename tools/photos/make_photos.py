"""Crops and lightly grades the product photos for the app.
Source: Open Images Dataset (Google), photos from Flickr under CC BY 2.0. Each photo keeps its author credit in js/photos.js.
Usage: python3 make_photos.py SRC_DIR OUT_DIR   (SRC_DIR holds <OpenImagesID>.jpg files)"""
import sys, os, json
from PIL import Image, ImageOps, ImageEnhance, ImageFilter
SRC, OUT = sys.argv[1], sys.argv[2]
# product: (Open Images ID, crop box as fractions x0, y0, x1, y1, white padding to 4:3 for packshots)
P = {
 'para':    ('15eece3f93c56839', (0.435, 0.285, 1.00, 0.709), False),
 'plaster': ('d4ec9e9caf3f1f5d', (0.00, 0.13, 1.00, 0.995), True),
 'sun':     ('304362777c25c730', (0.00, 0.035, 1.00, 0.94), True),
 'gel':     ('5b7958387ad80410', (0.00, 0.10, 1.00, 0.68), False),
 'thermo':  ('a089a07ce643290e', (0.00, 0.43, 0.66, 1.00), False),
 'vitc':    ('6499cb19105ede69', (0.40, 0.12, 0.98, 0.775), False),
 'aloe':    ('357940bf79238348', (0.00, 0.125, 1.00, 0.875), False),
 'multi':   ('fceb738b90959fe7', (0.05, 0.00, 0.94, 1.00), False),
}
os.makedirs(OUT, exist_ok=True)
info = {}
for k, (iid, (x0, y0, x1, y1), pad) in P.items():
    im = ImageOps.exif_transpose(Image.open(os.path.join(SRC, iid + '.jpg'))).convert('RGB')
    W, H = im.size
    im = im.crop((round(x0 * W), round(y0 * H), round(x1 * W), round(y1 * H)))
    if pad:  # packshot on white: extend the white sides to 4:3
        w, h = im.size; nw = round(h * 4 / 3)
        bg = Image.new('RGB', (max(nw, w), h), (255, 255, 255)); bg.paste(im, ((bg.width - w) // 2, 0)); im = bg
    w, h = im.size
    # exact 4:3 centre trim
    if abs(w / h - 4 / 3) > .01:
        if w / h > 4 / 3: nw = round(h * 4 / 3); im = im.crop(((w - nw) // 2, 0, (w - nw) // 2 + nw, h))
        else: nh = round(w * 3 / 4); im = im.crop((0, (h - nh) // 2, w, (h - nh) // 2 + nh))
    im = ImageOps.autocontrast(im, cutoff=0.4, preserve_tone=True)
    im = ImageEnhance.Color(im).enhance(1.05)
    for name, size in (('', 960), ('-s', 480)):
        o = im.copy()
        if o.width > size: o = o.resize((size, round(size * 3 / 4)), Image.LANCZOS)
        o = o.filter(ImageFilter.UnsharpMask(radius=1.1, percent=45, threshold=2))
        o.save(os.path.join(OUT, f'{k}{name}.webp'), 'WEBP', quality=80, method=6)
    info[k] = {'id': iid, 'size': im.size}
    print(k, im.size, os.path.getsize(os.path.join(OUT, f'{k}.webp')) // 1024, 'KB')
