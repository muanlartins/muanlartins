from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _asas_de_fada import asas

ADERECO = dict(nome="Asas de libélula", slot="costas", ponto="costas", cores=['#b9edf4', '#5796be', '#f0fdff'])


def modelar(m):
    return asas(m, [(1.29, 0.65, 0.115, 0.09), (0.98, 0.05, 0.1, -0.04)])
