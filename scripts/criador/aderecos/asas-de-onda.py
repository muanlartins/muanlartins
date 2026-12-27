from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _asas_de_fada import asas

ADERECO = dict(nome="Asas de onda", slot="costas", ponto="costas", cores=['#c2edb0', '#7fbd81', '#fff1ac'])


def modelar(m):
    return asas(m, [(1.13, 0.82, 0.22, -0.09), (0.75, -0.34, 0.16, 0.12)])
