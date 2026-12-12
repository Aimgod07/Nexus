"""Render the original course artwork and app icon, without remote assets."""

from PIL import Image, ImageDraw, ImageFilter
import math, random
from pathlib import Path

out = Path(__file__).resolve().parents[1] / "web"
scale = 2
w, h = 850, 360
im = Image.new("RGB", (w * scale, h * scale))
d = ImageDraw.Draw(im)


def line(points, color, width=1):
    d.line(
        [(int(x * scale), int(y * scale)) for x, y in points],
        fill=color,
        width=width * scale,
    )


for y in range(h):
    for x in range(w):
        v = math.exp(-(((x - 590) / 410) ** 2) - ((y - 175) / 190) ** 2)
        d.rectangle(
            (x * 2, y * 2, x * 2 + 1, y * 2 + 1),
            fill=(int(11 + 4 * v), int(24 + 28 * v), int(21 + 19 * v)),
        )
r = random.Random(19)
for i in range(650):
    x, y = r.randrange(w), r.randrange(h)
    d.point((x * 2, y * 2), fill=(71, 112, 91))


def surface(x, z):
    height = 0
    for a, b, c, k in [
        (0.3, 0.28, 1.45, 0.2),
        (-0.7, -0.3, 0.68, 0.48),
        (0.93, -0.55, 0.87, 0.25),
        (-0.28, 0.96, 0.65, 0.22),
    ]:
        height += c * math.exp(-((x - a) ** 2 + (z - b) ** 2) / k)
    height += 0.055 * math.sin(7 * x + 3 * z) * math.cos(5 * z) + 0.038 * math.cos(
        12 * z + 2 * x
    )
    return 560 + x * 130 + z * 68, 228 + z * 47 - x * 24 - height * 112, height


for j in range(91):
    z = -1.65 + j * 0.037
    pts = [surface(-1.65 + i * 0.035, z) for i in range(96)]
    poly = [(int(x * 2), int(y * 2)) for x, y, v in pts]
    nxt = [surface(-1.65 + i * 0.035, z + 0.037) for i in reversed(range(96))]
    d.polygon(poly + [(int(x * 2), int(y * 2)) for x, y, v in nxt], fill=(16, 46, 35))
    for p, q in zip(pts, pts[1:]):
        t = min(1, max(0.07, (p[2] + 0.12) * 0.7))
        fade = min(1, (j + 3) / 17, (94 - j) / 17)
        line(
            [p[:2], q[:2]],
            (
                int(26 + 164 * t * fade),
                int(77 + 164 * t * fade),
                int(55 + 124 * t * fade),
            ),
        )
    for i in range(0, 96, 3):
        p = pts[i]
        q = surface(-1.65 + i * 0.035, z + 0.037)
        line([p[:2], q[:2]], (33, 78 + int(max(0, p[2]) * 24), 55))
for x, z in [(0.3, 0.28), (-0.72, -0.31), (0.95, -0.55)]:
    xx, yy, _ = surface(x, z)
    line([(xx, yy), (xx, yy - 22)], (96, 153, 116))
    d.ellipse((xx * 2 - 3, yy * 2 - 3, xx * 2 + 3, yy * 2 + 3), fill=(183, 252, 189))
im.resize((1275, 540), Image.Resampling.LANCZOS).save(out / "terrain.webp", quality=94)
im = Image.new("RGB", (512, 512), "#142820")
d = ImageDraw.Draw(im)
for points in [
    [(94, 344), (94, 152), (144, 120), (289, 319), (248, 375), (144, 233), (144, 310)],
    [
        (222, 187),
        (262, 133),
        (368, 277),
        (368, 199),
        (418, 165),
        (418, 356),
        (367, 390),
    ],
]:
    d.polygon(points, fill="#a5eac2")
im.save(out / "icon.png")
im.resize((1024, 1024), Image.Resampling.LANCZOS).save(
    out.parent / "ios/Nexus/Assets.xcassets/AppIcon.appiconset/Icon.png"
)
