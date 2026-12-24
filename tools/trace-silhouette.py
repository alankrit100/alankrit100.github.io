"""Turn a portrait into the site's silhouette.

    python3 tools/trace-silhouette.py photo.jpg

Works best with a plain backdrop, facing the camera, with hair and shoulders in frame.
Writes public/silhouette.png (a distance field, no facial detail) and lib/silhouette-path.ts.
"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd

ROOT = Path(__file__).resolve().parent.parent
N = 768
im = Image.open(sys.argv[1]).convert("RGB")
s = min(im.size)
im = im.crop(((im.width - s) // 2, 0, (im.width + s) // 2, s)).resize((N, N), Image.LANCZOS)
a = nd.gaussian_filter(np.asarray(im, float), (1.2, 1.2, 0))

# Model the backdrop as a smooth surface, fitted to the strips beside the head.
yy, xx = np.mgrid[0:N, 0:N] / N - 0.5
terms = np.stack([np.ones_like(xx), xx, yy, xx * xx, yy * yy, xx * yy, yy**3, xx * yy * yy, xx * xx * yy, xx**4], -1)
strip = np.zeros((N, N), bool)
strip[: int(N * 0.5), : int(N * 0.22)] = strip[: int(N * 0.5), -int(N * 0.22) :] = True
strip[: int(N * 0.03)] = True
# Then grow outward from those strips so shading lower down is learned too.
fit = strip
low = terms[..., :3]
for step in range(14):
    basis = low if step < 2 else terms
    coef, *_ = np.linalg.lstsq(basis[fit], a[fit], rcond=None)
    diff = np.abs(a - basis @ coef).max(-1)
    noise = np.percentile(diff[strip], 99.5)
    near = nd.binary_dilation(fit, iterations=24)
    fit = strip | nd.binary_opening(near & (diff < max(noise * 1.3, 7)), iterations=3)
mask = diff > max(noise * 1.35, 9)

mask = nd.binary_closing(np.pad(mask, 40, mode="edge"), iterations=9)[40:-40, 40:-40]
sealed = np.pad(mask, 1); sealed[-1] = True
mask = nd.binary_fill_holes(sealed)[1:-1, 1:-1]
mask = nd.binary_opening(mask, iterations=5)
lab, n = nd.label(mask)
mask = lab == 1 + np.argmax(nd.sum(mask, lab, range(1, n + 1)))
mask = nd.gaussian_filter(mask.astype(float), 3.6, mode="nearest") > 0.5

# Extend the shoulders off the sides and bottom so the bust never ends in mid-air.
P = 256
ext = np.pad(mask, ((P, P), (P, P)))
ext[P + N :, :] = ext[P + N - 1]
dist = nd.distance_transform_edt(ext) - nd.distance_transform_edt(~ext)
dist = nd.gaussian_filter(dist, 1.0)
RANGE = 48  # keep in step with the 0.075 in MASK_FRAG (2 * RANGE / 1280)
sdf = np.clip(dist / RANGE * 0.5 + 0.5, 0, 1)
Image.fromarray((sdf * 255).round().astype("uint8")).resize((640, 640), Image.LANCZOS).save(ROOT / "public/silhouette.png", optimize=True)

# Outline for the icon and share image, in a 100 x 100 box.
left, right, top = [], [], np.argmax(mask.any(1))
for y in range(top, N, 8):
    xs = np.flatnonzero(mask[y])
    left.append((xs[0], y)); right.append((xs[-1], y))
pts = [(x / N * 100, y / N * 100) for x, y in left[::-1] + right]
d = "M" + "L".join(f"{x:.1f} {y:.1f}" for x, y in pts) + f"L{pts[-1][0]:.1f} 100L{pts[0][0]:.1f} 100Z"
(ROOT / "lib/silhouette-path.ts").write_text(f'/** Written by tools/trace-silhouette.py. Fits a 100 x 100 box. */\nexport const SILHOUETTE = "{d}";\n')

head = mask[: int(N * 0.45)]
ys, xs = np.nonzero(head)
print("backdrop noise", round(noise, 1), "head x", xs.min() / N, xs.max() / N, "top", top / N, "coverage", mask.mean())
if len(sys.argv) > 2:
    Image.fromarray(np.hstack([np.asarray(im), np.repeat((mask * 255).astype("uint8")[..., None], 3, 2)])).save(sys.argv[2])
