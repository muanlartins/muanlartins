from math import cos, sin, pi
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes, tubo

ADERECO = dict(slot="mao", ponto="maoE", nome="Guarda-chuva fechado", pegada="punho",
               cores=["#392758","#6c4099","#dfb25b"])


def modelar(m):
    cabo = [(0,0,-1.055),(0,0,-.186),(0,0,.13)]
    cabo.extend([(.119*(1-cos(a*pi/12)),0,.159+.117*sin(a*pi/12)) for a in range(14)])
    partes = [tubo(m,"Cabo curvo",cabo,[.019,.029]+[.037]*(len(cabo)-2),2,10)]
    aneis = []
    for z,r in [(-.953,.02),(-.825,.069),(-.416,.137),(-.388,.104),(-.343,.106),(-.228,.169),(-.216,.042)]:
        aneis.append([(r*cos(a)*(1+.16*cos(8*a)),r*sin(a)*(1+.16*cos(8*a)),
                       z+(.065*cos(8*a) if z==-.228 else 0)) for a in angulos(32)])
    pano = secoes(m,"Gomos",aneis,suave=False)
    pano.data.materials.append(m.material(1))
    for f in pano.data.polygons:
        f.material_index = int((f.index+2)//4 % 2)
    partes.extend([pano,tubo(m,"Cinta",[(0,0,-.412),(0,0,-.343)],[.148,.141],2,16)])
    return [m.colocar(p) for p in partes]
