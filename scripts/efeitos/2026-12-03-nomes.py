"""Other players' names blurred on the game's half of a reel, frame by frame (AGENTS.md: never show them).

museu.py's reading, through destaque.py's `antes` (before the captions and titles, so they're never read), in three
steps, since one reading takes about a second and a reel has thousands of frames:

    NOMES=coletar scripts/.venv/bin/python scripts/destaque.py <roteiro>      # saves the game's half every 3 frames
    scripts/.venv/bin/python scripts/efeitos/2026-12-03-nomes.py ler <roteiro> # RapidOCR on them, 6 at a time
    scripts/.venv/bin/python scripts/destaque.py <roteiro>                     # blurs from the readings

Each frame blurs the names of the reading before it and the one after (grown for a tag moving between them), plus
the near tags found by their look on every frame (`museu.close_tags`) but those OCR read as a name that may show.
Luan's and Panzer IV.'s (duoiinggoo, in aliados.json) may show. A roteiro changed after the readings needs them again
(the frames are counted from the reel's start).

RapidOCR isn't in scripts/.venv: it's installed apart, in ~/.cache/muanlartins/ocr-lib
(`uv pip install --python scripts/.venv/bin/python --target ~/.cache/muanlartins/ocr-lib --no-deps
rapidocr-onnxruntime onnxruntime pyclipper shapely pyyaml`).
"""
import json
import os
import sys
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path.home() / ".cache" / "muanlartins" / "ocr-lib"))
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import museu  # noqa: E402

museu.MAY_SHOW += ["PANZERIV", "PANZER"]
museu.ALLOWED = sorted(museu.MAY_SHOW + museu.HUD, key=len, reverse=True)

EVERY = 3  # frames between readings
BASE = Path.home() / ".cache" / "muanlartins" / "nomes"
S = {}


def folder(name):
    return BASE / Path(name).stem


def setup(ctx):
    d = folder(ctx.roteiro.get("nome", "reel"))
    S.update(n=0, dir=d, coletar=os.environ.get("NOMES") == "coletar")
    if S["coletar"]:
        (d / "quadros").mkdir(parents=True, exist_ok=True)
        return
    f = d / "leituras.json"
    if not f.exists():
        sys.exit(f"sem leituras de nomes em {f}: rode NOMES=coletar e depois `ler` (veja {__file__})")
    S["leituras"] = {int(k): v for k, v in json.loads(f.read_text()).items()}


def grown(b):
    x, y, w, h = b
    mx, my = max(40, 2 * h), max(10, h)
    return (x - mx, y - my, w + 2 * mx, h + 2 * my)


def overlaps(a, b):
    x, y, w, h = a
    ox, oy, ow, oh = b
    shared = max(0, min(x + w, ox + ow) - max(x, ox)) * max(0, min(y + h, oy + oh) - max(y, oy))
    return shared >= 0.5 * min(w * h, ow * oh)


def antes(f, o, ctx):
    n = S["n"]
    S["n"] += 1
    g = cv2.cvtColor(f[ctx.CAM_H:], cv2.COLOR_RGB2BGR)
    if S["coletar"]:
        if n % EVERY == 0:
            cv2.imwrite(str(S["dir"] / "quadros" / f"{n:06d}.png"), g)
        return f
    L = S["leituras"]
    before, after = n - n % EVERY, n - n % EVERY + (EVERY if n % EVERY else 0)
    names, ok = [], []
    for k in {before, after, before - EVERY}:
        if k in L:
            names += L[k][0]
            ok += L[k][1]
    boxes = [grown(b) for b in names]
    boxes += [b for b in museu.close_tags(g) if not any(overlaps(b, k) for k in ok)]
    if not boxes:
        return f
    for b in boxes:
        museu.blur(g, b, pad=4)
    f[ctx.CAM_H:] = cv2.cvtColor(g, cv2.COLOR_BGR2RGB)
    return f


def _read(path):
    global ENGINE
    if "ENGINE" not in globals():
        from rapidocr_onnxruntime import RapidOCR
        ENGINE = RapidOCR(intra_op_num_threads=2)
    found, _ = ENGINE(cv2.imread(str(path)), use_cls=False)
    names, ok = [], []
    for quad, text, _ in found or []:
        b = [int(v) for v in cv2.boundingRect(np.array(quad, np.float32))]
        if b[3] > 80:  # the arena's own signs
            continue
        if museu.is_name(text):
            names.append(b)
        elif museu.may_show(text):
            ok.append(b)
    return int(path.stem), [names, ok]


if __name__ == "__main__" and sys.argv[1:2] == ["ler"]:
    from multiprocessing import Pool
    roteiro = json.loads(Path(sys.argv[2]).read_text())
    d = folder(roteiro.get("nome", "reel"))
    frames = sorted((d / "quadros").glob("*.png"))
    out = {}
    with Pool(6) as pool:
        for i, (k, v) in enumerate(pool.imap_unordered(_read, frames, chunksize=4)):
            out[k] = v
            if i % 100 == 0:
                print(f"{i}/{len(frames)}", flush=True)
    (d / "leituras.json").write_text(json.dumps(out))
    print(f"{len(out)} leituras, {sum(bool(v[0]) for v in out.values())} com nomes: {d / 'leituras.json'}")
