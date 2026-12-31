from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _capas import capa

ADERECO = dict(slot="pescoco", ponto="pescoco", nome="Capa de gala", cores=['#223675', '#ddb85c', '#f1dfbb'])


def modelar(m):
    return capa(m, "gala")
