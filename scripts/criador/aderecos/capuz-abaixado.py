from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes, tubo

ADERECO = dict(slot="pescoco", ponto="pescoco", nome="Capuz abaixado",
               cores=["#ac2326", "#641d2a", "#ffe5b3"])


def modelar(m):
    # The back of each ring falls over the shoulder blades.
    perfil = [(.55,.45,-.19,.04), (1.02,.96,-.25,.35), (1.2,1.09,-.04,.46),
              (1.13,1.07,.17,.4), (.94,1.05,.27,.27), (.72,.92,.21,.2), (.58,.65,.05,.17)]
    partes = []
    aneis = []
    for rx, ry, z, y in perfil:
        aneis.append([(rx*cos(a), y+ry*sin(a), z+.24*sin(a)-1.47*max(0,sin(a))**4) for a in angulos(32)])
    capuz = secoes(m, "Moletom", aneis, fechado=True)
    capuz.data.materials.append(m.material(1))
    for f in capuz.data.polygons:
        f.material_index = int(f.index // 32 in (4,5))
    partes.append(capuz)
    for s in (-1,1):
        pontos = [(.39,-.68,.017), (.42,-1.041,-.44), (.39,-1.38,-1.04), (.44,-1.46,-1.61+s*.19)]
        partes.append(tubo(m, "Cordão", [(s*x,y,z) for x,y,z in pontos], [.043]*4, 2, lados=8))
    return [m.colocar(p) for p in partes]
