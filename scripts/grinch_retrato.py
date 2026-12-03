"""Puts the Grinch's portrait into the camera filters' Grinch (public/stream/filtros/grinch/): the picture as
retrato.webp, its face's 478 points (MediaPipe's Face Landmarker, the same model the page tracks Luan with) as
retrato.json, and mascaras.png, what the page animates on the still:

  R  the stolen lights' glow: each bulb on his shoulders and the light it throws on the fur round it
  G  each bulb's own number (0..1, the same all over one bulb and its glow), so each twinkles on its own
  B  the lights out of focus behind him

The picture (2026-12-03, Luan's pick of three, leila_m_30's idea): an original green, furry Christmas grump, not any
film's, made by OpenAI's image model through Codex from a text prompt alone (no picture of Luan went to it), with a
string of stolen Christmas lights round his neck. A 3:2 still, his face in the middle; the page frames it to fill the
camera's 16:9 box.

  ~/.cache/muanlartins/venv-mediapipe/bin/python -I scripts/grinch_retrato.py <retrato.png>

MediaPipe is held at 0.10.14 (newer wheels need libGLESv2, which WSL lacks), and PyPI no longer serves that wheel:
the venv above was made from uv's cached copy (its site-packages, with numpy<2, protobuf<5, opencv-contrib-python,
jax, matplotlib, pillow). On the whole 3:2 picture the face detector finds no face in fur, so it looks in square
crops round the middle first. It refuses a picture where it finds none.
"""

import json
import sys
import urllib.request
from pathlib import Path

import mediapipe as mp
import numpy as np
from mediapipe.tasks import python as mp_python
from mediapipe.tasks.python import vision
from PIL import Image, ImageFilter

AQUI = Path(__file__).resolve().parent.parent / "public" / "stream" / "filtros" / "grinch"
MODELO = Path.home() / ".cache" / "muanlartins" / "modelos" / "face_landmarker.task"
URL = "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task"
LARGURA_MASCARAS = 768
# Below this line (a fraction of the height) are his shoulders, where the string of lights hangs; above it, out of
# his fur, the lights behind him.
OMBROS = 0.62
# His head and hair, across: this far each side of the middle (a fraction of the width).
CABECA = 0.25


def pontos_do_rosto(imagem: Image.Image) -> list[list[float]] | None:
    """The face's points as fractions of the whole picture, from the first square crop where the detector finds it."""
    w, h = imagem.size
    if not MODELO.exists():
        MODELO.parent.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(URL, MODELO)
    opcoes = vision.FaceLandmarkerOptions(base_options=mp_python.BaseOptions(model_asset_path=str(MODELO)), num_faces=1)
    with vision.FaceLandmarker.create_from_options(opcoes) as marcador:
        for lado in (1.0, 0.9, 0.7, 0.55):
            for cy in (0.5, 0.42, 0.35):
                s = lado * h
                x0, y0 = w / 2 - s / 2, max(0.0, min(h - s, cy * h - s / 2))
                recorte = np.ascontiguousarray(np.asarray(imagem.crop((round(x0), round(y0), round(x0 + s), round(y0 + s)))))
                r = marcador.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=recorte))
                if r.face_landmarks:
                    return [[round((x0 + p.x * s) / w, 5), round((y0 + p.y * s) / h, 5)] for p in r.face_landmarks[0]]
    return None


def borrar(a: np.ndarray, raio: float) -> np.ndarray:
    img = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
    return np.asarray(img.filter(ImageFilter.GaussianBlur(raio))).astype(np.float32) / 255


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    origem = Path(sys.argv[1])
    imagem = Image.open(origem).convert("RGB")
    w, h = imagem.size
    pontos = pontos_do_rosto(imagem)
    if not pontos:
        sys.exit(f"Nenhum rosto em {origem}.")

    # Work at the masks' size: the bulbs are a few dozen pixels across there.
    mw, mh = LARGURA_MASCARAS, round(h * LARGURA_MASCARAS / w)
    rgb = np.asarray(imagem.resize((mw, mh), Image.LANCZOS)).astype(np.float32) / 255
    mx = rgb.max(axis=2)
    mn = rgb.min(axis=2)
    sat = (mx - mn) / np.maximum(mx, 1e-4)
    v = np.mgrid[0:mh, 0:mw][0] / mh
    # A bulb is much brighter than what's round it and saturated (the fur is bright too, but evenly).
    contraste = mx - borrar(mx, 9)
    nucleo = np.clip((contraste - 0.06) / 0.12, 0, 1) * np.clip((mx - 0.55) / 0.2, 0, 1) * np.clip((sat - 0.35) / 0.2, 0, 1)
    nucleo *= np.clip((v - (OMBROS - 0.04)) / 0.05, 0, 1)
    nucleo = np.asarray(Image.fromarray((nucleo * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.MaxFilter(9))).astype(np.float32) / 255
    # Its glow: the core spread out over the fur round it.
    brilho = np.clip(nucleo * 1.0 + borrar(nucleo, 6) * 1.6 + borrar(nucleo, 16) * 1.2, 0, 1)

    # Each bulb's number: the cores grouped by touching (a flood fill), the number spread to the glow round it.
    ids = np.zeros((mh, mw), np.int32)
    marcado = nucleo > 0.5
    n = 0
    for y0, x0 in zip(*np.nonzero(marcado)):
        if ids[y0, x0]:
            continue
        n += 1
        pilha = [(y0, x0)]
        ids[y0, x0] = n
        while pilha:
            y, x = pilha.pop()
            for yy, xx in ((y + 1, x), (y - 1, x), (y, x + 1), (y, x - 1)):
                if 0 <= yy < mh and 0 <= xx < mw and marcado[yy, xx] and not ids[yy, xx]:
                    ids[yy, xx] = n
                    pilha.append((yy, xx))
    rng = np.random.default_rng(7)
    fase = np.concatenate([[0], rng.uniform(0.02, 1, n)])
    numero = Image.fromarray((fase[ids] * 255).astype(np.uint8))
    # Out over the glow: the brightest number near each pixel (a few max filters), so a bulb's glow shares its number.
    for k in (9, 15, 25):
        numero = Image.fromarray(np.maximum(np.asarray(numero), np.asarray(numero.filter(ImageFilter.MaxFilter(k)))))
    # Softened, so where two bulbs' glows meet their twinkles blend instead of meeting at a seam.
    numero = np.asarray(numero.filter(ImageFilter.GaussianBlur(5))).astype(np.float32) / 255

    # The lights behind him: round bright blobs in the dark above his shoulders, off his fur.
    u = np.mgrid[0:mh, 0:mw][1] / mw
    fundo = np.clip((borrar(mx, 3) - 0.14) / 0.2, 0, 1) * np.clip((0.35 - borrar(mx, 40)) / 0.15, 0, 1)
    fundo *= np.clip(((OMBROS + 0.05) - v) / 0.05, 0, 1)
    # (Not his hair, lit against the dark: nothing within CABECA of the middle.)
    fundo *= np.clip((np.abs(u - 0.5) - CABECA) / 0.03, 0, 1)
    fundo = borrar(fundo, 3)

    AQUI.mkdir(parents=True, exist_ok=True)
    canais = [Image.fromarray((np.clip(c, 0, 1) * 255).astype(np.uint8)) for c in (brilho, numero, fundo)]
    Image.merge("RGB", canais).save(AQUI / "mascaras.png", optimize=True)
    imagem.save(AQUI / "retrato.webp", quality=88, method=6)
    (AQUI / "retrato.json").write_text(json.dumps({"w": w, "h": h, "pontos": pontos}, separators=(",", ":")) + "\n")
    # The dock's picture: the face, square.
    xs = [p[0] * w for p in pontos]
    ys = [p[1] * h for p in pontos]
    cx, cy, lado = (min(xs) + max(xs)) / 2, (min(ys) + max(ys)) / 2, (max(ys) - min(ys)) * 1.25
    imagem.crop((round(cx - lado / 2), round(cy - lado / 2), round(cx + lado / 2), round(cy + lado / 2))).resize((96, 96), Image.LANCZOS).save(AQUI / "rosto.webp", quality=85)
    olhos = [((pontos[a][0] + pontos[b][0]) / 2, (pontos[a][1] + pontos[b][1]) / 2) for a, b in ((33, 133), (362, 263))]
    print(f"{n} lâmpadas; olhos em {olhos[0][0]:.3f},{olhos[0][1]:.3f} e {olhos[1][0]:.3f},{olhos[1][1]:.3f}")
    for nome in ("retrato.webp", "mascaras.png", "retrato.json", "rosto.webp"):
        print(f"{AQUI / nome} ({(AQUI / nome).stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
