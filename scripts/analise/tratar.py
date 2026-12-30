# uv run --no-project --with numpy --with pillow --with opencv-python-headless python3 scripts/analise/tratar.py
# The studio's bake (~/.cache/muanlartins/analise/estudio.npz, blender/construir.py --assar) graded into the page's
# pictures, as the podium's: estudio-acesa.webp, estudio-penumbra.webp and estudio-portao.webp (the table's own light
# alone, times the colour, which the page adds).
import os, sys
from concurrent.futures import ProcessPoolExecutor
import cv2
import numpy as np
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, "..", "festa", "blender"))
from graduar import tonalizar, mediana_luz
CRU = os.path.expanduser("~/.cache/muanlartins/analise")
SAIDA = os.path.join(AQUI, "..", "..", "public", "stream", "analise", "assado")

ACESA = dict(sombra="0.40,0.46,0.70", sol="1.10,1.00,0.86", escuro=0.03, claro=1.5, ganho=0.125, cor_luz=0.42, mediana=0.45, gama=0.85)
PENUMBRA = dict(ACESA, sombra="0.10,0.13,0.30", escuro=0.0, claro=1.7, cor_luz=0.75, gama=0.8)

def srgb(lin):
    lin = np.clip(lin, 0, 1)
    return np.where(lin <= 0.0031308, lin * 12.92, 1.055 * np.power(lin, 1 / 2.4) - 0.055)

def salvar(a, nome, tam):
    im = Image.fromarray((np.flipud(a) * 255 + 0.5).astype(np.uint8))
    if im.width != tam: im = im.resize((tam, tam), Image.LANCZOS)
    im.save(os.path.join(SAIDA, nome + ".webp"), quality=90, method=4)

def brilhar(b):
    """What glows; the orange a red's step deeper, or its green, lifted by the curve, turns it yellow."""
    b = b.copy(); lar = b[..., 0] > b[..., 1] * 2.2
    b[lar, 1] *= 0.5
    return b

def uma(args):
    nome, estado, med = args
    z = np.load(os.path.join(CRU, nome + ".npz"))
    cor, brilho, luz = (z[k].astype(np.float32) for k in ("cor", "brilho", estado))
    brilho = brilhar(brilho)
    luz = cv2.medianBlur(np.ascontiguousarray(luz), 5)  # the bake's speckle, where little light gets in
    t = cor.shape[0]
    if estado == "portao":
        salvar(srgb(cor * luz / med * 0.16), f"{nome}-portao", t // 2)
    else:
        k = ACESA if estado == "acesa" else PENUMBRA
        salvar(tonalizar(cor, luz, brilho=brilho * (1 if estado == "acesa" else 0.5), med=med, **k), f"{nome}-{estado}", t if estado == "acesa" else t // 2)

if __name__ == "__main__":
    # what glows, apart: the page draws it past white
    b = np.load(os.path.join(CRU, "estudio.npz"))["brilho"].astype(np.float32)
    b = brilhar(b)
    salvar(srgb(b / (1.0 + b)), "estudio-brilho", b.shape[0] // 2)
    nomes = [n for n in sys.argv[1:] if n != "ambiente"] or [f[:-4] for f in sorted(os.listdir(CRU)) if f.endswith(".npz")]
    amb = os.path.join(SAIDA, "ambiente.png")
    if os.path.exists(amb): Image.open(amb).convert("RGB").save(amb[:-3] + "webp", quality=88)
    med = mediana_luz(np.load(os.path.join(CRU, "estudio.npz"))["acesa"].astype(np.float32)[::4, ::4])
    with ProcessPoolExecutor(3) as ex:
        list(ex.map(uma, [(n, e, med) for n in nomes for e in ("acesa", "penumbra", "portao")]))
