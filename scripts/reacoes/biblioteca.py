"""Luan's reaction library for thumbnails: each photo retouched and cut out, named by its reaction.

    ~/.cache/muanlartins/venv-mediapipe/bin/python scripts/reacoes/marcos.py <tmp>/marcos.json FOTOS…
    ~/.cache/muanlartins/venv-matting/bin/python scripts/reacoes/biblioteca.py <pasta das fotos> <tmp>/marcos.json
    ~/.cache/muanlartins/venv-matting/bin/python scripts/reacoes/biblioteca.py --indice   # only indice.jpg

Writes D:\\Videos\\Partes\\Reacoes\\ (never git: his photos stay out of the repository):
  <reação>.png         the retouched cutout (RGBA, the photo's full size)
  originais/<reação>.jpg  the photo as he shot it
  marcos.json          per reaction: the face's 478 points (or null), the face box and the cutout's box, in pixels
  indice.jpg           every reaction with its name, over Klein
The photos of 2026-12-13 are named in NOMES by their file number; a new batch adds its own lines.
"""
import json
import os
import re
import shutil
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import recortar  # noqa: E402
import retocar  # noqa: E402
from windows import VIDEOS  # noqa: E402

PASTA = Path(os.environ.get("REACOES", VIDEOS / "Partes" / "Reacoes"))  # REACOES: build elsewhere, copy after (D: is a USB HD that drops out)
FONT = Path(__file__).resolve().parent.parent.parent / "brand" / "fonts" / "SpaceGrotesk.ttf"

# 2026-12-13's shoot (Telegram's photo_<n>): white wall, black tee, no glasses. Each reaction was shot twice or three
# times; the repeats (near-identical, the softer or flatter one) were set aside the same day (Luan: "tem foto repetida,
# então pode descartar") into Reacoes\\descartadas\\ with their marcos.json: None here skips them.
NOMES = {
    1: "careta", 2: "rezando", 3: None, 4: "maos-na-cabeca", 5: "choque", 6: None,
    7: "roendo-unha", 8: "desconfiado", 9: "gata-1", 10: "gata-2", 11: None, 12: None,
    13: None, 14: None, 15: "raca", 16: None, 17: None, 18: "foi-mal",
    19: None, 20: "apontando", 21: "pensando", 22: None, 23: None, 24: "risada",
    25: None,
}


def numero(path):
    return int(re.search(r"photo_(\d+)_", path.name).group(1))


def box(mask):
    ys, xs = np.where(mask)
    return [int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1]


def main():
    fotos = sorted(Path(sys.argv[1]).glob("photo_*.jpg"), key=numero)
    marcos_dir = Path(sys.argv[2]).parent
    marcos = json.loads(Path(sys.argv[2]).read_text())
    (PASTA / "originais").mkdir(parents=True, exist_ok=True)
    indice = {}
    for f in fotos:
        nome = NOMES[numero(f)]
        if nome is None:
            continue
        image, a, fg = recortar.cut(f)
        pele = np.asarray(Image.open(marcos_dir / f"{f.name}.pele.png").convert("RGB"))
        m = marcos.get(f.name)
        pts = m["pontos"] if m else None
        out, skin, teeth = retocar.retouch(fg.astype(np.float32), a, pele, pts)
        rgba = np.dstack([(out * 255).round(), (a * 255).round()]).clip(0, 255).astype(np.uint8)
        Image.fromarray(rgba, "RGBA").save(PASTA / f"{nome}.png", optimize=True)
        shutil.copy2(f, PASTA / "originais" / f"{nome}.jpg")
        face = None
        if pts:
            p = np.array(pts)
            face = [round(p[:, 0].min()), round(p[:, 1].min()), round(p[:, 0].max()), round(p[:, 1].max())]
        indice[nome] = {"foto": f.name, "w": image.width, "h": image.height, "rosto": face,
                        "recorte": box(a > 0.5), "pontos": pts}
        # the masks, for the before/after sheet
        np.savez_compressed(marcos_dir / f"{nome}.mascaras.npz", skin=skin.astype(np.float16),
                            teeth=teeth.astype(np.float16))
        print(nome, "rosto" if pts else "sem rosto (sem dentes)", flush=True)
    (PASTA / "marcos.json").write_text(json.dumps(indice, separators=(",", ":")))
    sheet(indice)


def sheet(indice):
    names = list(indice)
    cols, cw, ch = 7, 300, 533
    rows = -(-len(names) // cols)
    s = Image.new("RGB", (cols * cw, rows * (ch + 44)), (0, 22, 84))
    d = ImageDraw.Draw(s)
    font = ImageFont.truetype(str(FONT), 26)
    font.set_variation_by_name("Bold")
    for i, n in enumerate(names):
        im = Image.open(PASTA / f"{n}.png").resize((cw, ch), Image.LANCZOS)
        x, y = (i % cols) * cw, (i // cols) * (ch + 44)
        s.paste(Image.new("RGB", (cw, ch), (0, 47, 167)), (x, y))
        s.paste(im, (x, y), im)
        d.text((x + 10, y + ch + 6), n, font=font, fill=(244, 245, 247))
    s.save(PASTA / "indice.jpg", quality=88)


if __name__ == "__main__":
    if sys.argv[1:] == ["--indice"]:  # only the sheet, from marcos.json
        sheet(json.loads((PASTA / "marcos.json").read_text()))
    else:
        main()
