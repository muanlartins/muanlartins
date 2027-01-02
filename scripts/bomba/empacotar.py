# Packs a folder of PNGs into one file of WebP pictures for bomba/quadros.js: "BQ1\0", the count, the fps, each one's
# length (uint32, little-endian), then the pictures. A sheet (--folha 4x4) becomes a single WebP instead.
#   uv run --with pillow python scripts/bomba/empacotar.py <folder> <out> <fps> [quality] [--folha 4x4]
import sys, io, struct, glob
from PIL import Image
a = sys.argv[1:]; folha = a.pop(a.index("--folha") + 1) if "--folha" in a else None
if folha: a.remove("--folha")
fotos = [Image.open(f).convert("RGBA") for f in sorted(glob.glob(a[0] + "/*.png"))]; qual = int(a[3]) if len(a) > 3 else 78
if folha:
    c, l = map(int, folha.split("x")); w, h = fotos[0].size; im = Image.new("RGBA", (w * c, h * l))
    for i, f in enumerate(fotos[: c * l]): im.paste(f, (i % c * w, i // c * h))
    im.save(a[1], quality=qual, method=6); sys.exit()
b = []
for f in fotos: o = io.BytesIO(); f.save(o, "WEBP", quality=qual, method=4, alpha_quality=80); b.append(o.getvalue())
open(a[1], "wb").write(b"BQ1\0" + struct.pack("<II", len(b), int(a[2])) + struct.pack(f"<{len(b)}I", *map(len, b)) + b"".join(b))
print(len(b), "quadros", sum(map(len, b)) // 1024, "KB")
