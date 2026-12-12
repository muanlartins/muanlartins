from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import secoes, angulos
from math import cos, sin

ADERECO = dict(nome="Cauda anelada", slot="costas", ponto="costas", cores=["#937e6b","#413d3c"])


def modelar(m):
    niveis = [(0,.10),(.13,.17),(.26,.22),(.40,.26),(.54,.27),(.67,.24),(.80,.20),(.91,.14),(1,.018)]
    aneis = [[(.83*t+r*cos(a), -.26+1.34*t, -.43-.27*sin(t*3.3)+.26*t+r*sin(a))
              for a in angulos(14)] for t,r in niveis]
    cauda = secoes(m,"Pelagem anelada",aneis)
    cauda.data.materials.append(m.material(1))
    for f in cauda.data.polygons:
        f.material_index = (f.index//14)%2
    return [m.colocar(cauda)]
