"""Par de pérolas preso aos lóbulos do manequim."""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval

ADERECO = dict(nome="Brincos de pérola", slot="brincos", ponto="orelhaE", par=True,
               cores=["#f5f8ff", "#667492"])


def modelar(m):
    base = oval(m, "Engaste", (-.047, -.085, -.118), (.058, .052, .054), 1)
    perola = oval(m, "Pérola", (-.044, -.125, -.122), (.048, .045, .048))
    return [m.colocar(p) for p in (base, perola)]
