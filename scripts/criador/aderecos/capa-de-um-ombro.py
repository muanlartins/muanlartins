from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _capas import capa

ADERECO = dict(slot="pescoco", ponto="pescoco", nome="Capa de um ombro", cores=['#262430', '#cc9a56', '#865142'])


def modelar(m):
    return capa(m, "ombro")
