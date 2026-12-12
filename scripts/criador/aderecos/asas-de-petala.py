from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _asas_de_fada import asas

ADERECO = dict(nome="Asas de pétala", slot="costas", ponto="costas", cores=['#efc1ef', '#bc6ea9', '#fff2ba'])


def modelar(m):
    return asas(m, [(1.04, 0.76, 0.19, 0.09), (0.85, -0.28, 0.17, -0.07)])
