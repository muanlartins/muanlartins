from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval

ADERECO = dict(slot="chapeu", nome="Crista", cores=["#b93830"], ponto="topo", cabelo="pousa")


def modelar(m):
    partes = []
    for y, largura, altura, inclinacao in [(-.40,.32,.34,-.48),(-.01,.25,.44,-.12),(.37,.18,.36,.29),(.66,.13,.25,.50)]:
        p = oval(m,"Lóbulo",(0,0,0),(largura,.31,altura))
        p.location = (0,y,altura*.36-.05)
        p.rotation_euler.x = inclinacao
        partes.append(m.colocar(p))
    return partes
