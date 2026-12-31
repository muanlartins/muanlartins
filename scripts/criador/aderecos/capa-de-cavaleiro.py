from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _capas import capa

ADERECO = dict(slot="pescoco", ponto="pescoco", nome="Capa curta de cavaleiro", cores=['#252331', '#d6ad62', '#ae4545'])


def modelar(m):
    return capa(m, "curta")
