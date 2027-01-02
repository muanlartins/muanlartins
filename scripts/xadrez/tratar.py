# uv run --no-project --with numpy --with pillow --with opencv-python-headless python3 scripts/xadrez/tratar.py [parte…]
# The chess square's bake (~/.cache/muanlartins/xadrez-praca, blender/construir.py --assar) graded into the page's
# pictures, public/stream/xadrez/assado/<praca|mesa|chao>-<tarde|noite>.webp, each part against the square's own light.
import os, sys
from concurrent.futures import ProcessPoolExecutor
import cv2
import numpy as np
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [os.path.join(AQUI, "blender"), os.path.join(AQUI, "..", "festa", "blender")]
from graduar import tonalizar, mediana_luz
from tons import TONS
CRU = os.path.expanduser("~/.cache/muanlartins/xadrez-praca")
SAIDA = os.path.join(AQUI, "..", "..", "public", "stream", "xadrez", "assado")

def uma(a):
    nome, estado = a
    le = lambda n: np.load(os.path.join(CRU, n + ".npy")).astype(np.float32)
    med = mediana_luz(np.load(os.path.join(CRU, f"praca-{estado}.npy"))[::4, ::4].astype(np.float32))
    luz = cv2.medianBlur(np.ascontiguousarray(le(f"{nome}-{estado}")), 5)
    # the lamps are off by day, their glass pale; their glow past white is the page's, over the lit ones
    img = tonalizar(le(nome + "-cor"), luz, brilho=le(nome + "-brilho") * (0.16 if estado == "tarde" else 1.0), med=med, **TONS[estado])
    im = Image.fromarray((np.flipud(img) * 255 + 0.5).astype(np.uint8))
    if estado == "noite" and nome != "mesa": im = im.resize((im.width // 2, im.height // 2), Image.LANCZOS)
    im.save(os.path.join(SAIDA, f"{nome}-{estado}.webp"), quality=88, method=4)
    return nome, estado, im.size

if __name__ == "__main__":
    partes = sys.argv[1:] or ["praca", "mesa", "chao"]
    with ProcessPoolExecutor(1) as ex:
        for r in ex.map(uma, [(p, e) for p in partes for e in TONS]): print(*r)
