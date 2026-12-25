# uv run --no-project --with numpy --with pillow python3 scripts/arbitro/blender/tratar.py [k=v …]
# The pitch's textures from the raw bake campo.py --assar leaves in ~/.cache/muanlartins/arbitro/campo.npz: the light
# denoised where it's only noise, graded into the toon's look (scripts/festa/blender/graduar.py) and written as WebP
# beside campo.glb. Run again with other k=v (graduar.PADRAO) to tune the look without baking.
import os, sys
import numpy as np
from PIL import Image
AQUI = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.join(AQUI, "..", "..", "festa", "blender"))
from graduar import tonalizar, mediana_luz
SAIDA = os.path.join(AQUI, "..", "..", "..", "public", "stream", "arbitro")
d = np.load(os.path.expanduser("~/.cache/muanlartins/arbitro/campo.npz"))
o = {"sombra": "0.36,0.44,0.78", "sol": "1.02,1.0,0.94", "mediana": 0.62, "claro": 1.05, "escuro": 0.04, **dict(a.split("=", 1) for a in sys.argv[1:])}
lin = lambda s: np.where(s <= 0.04045, s / 12.92, ((s + 0.055) / 1.055) ** 2.4)
def gravar(a, nome, q=88):
    Image.fromarray((np.clip(a, 0, 1) * 255 + 0.5).astype(np.uint8)).save(os.path.join(SAIDA, nome), quality=q, method=5)
    print(nome, os.path.getsize(os.path.join(SAIDA, nome)) // 1024, "KB")
gravar(np.flipud(tonalizar(d["cor"].astype(np.float32), d["luz"].astype(np.float32), brilho=d["brilho"].astype(np.float32), **o)), "campo.webp")
def borrar(a, r=6, s=2.2):
    """A Gaussian blur over a float picture (Pillow's takes none), its edges held."""
    k = np.exp(-0.5 * (np.arange(-r, r + 1) / s) ** 2); k /= k.sum()
    for eixo in (0, 1):
        p = np.pad(a, [(r, r) if e == eixo else (0, 0) for e in (0, 1)], mode="edge")
        a = np.apply_along_axis(lambda v: np.convolve(v, k, "valid"), eixo, p)
    return a.astype(np.float32)
med = mediana_luz(d["luz_longe"].astype(np.float32))
for k in ("perto", "longe"):
    g = d["grama_" + k]
    luz = np.flipud(d["luz_" + k].astype(np.float32))
    h, w = g.shape[:2]
    # the ground's light is smooth: the bake's grain blurred away, then laid over the painted grass
    L = np.stack([np.asarray(Image.fromarray(borrar(luz[..., c])).resize((w, h), Image.BICUBIC)) for c in range(3)], -1)
    gravar(tonalizar(lin(g), L, med=med, **{**o, "mediana": 0.8}), "gramado.webp" if k == "perto" else "gramado-longe.webp", 86)
