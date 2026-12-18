from math import cos, sin, pi
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes

ADERECO = dict(slot="costas", ponto="costas", nome="Bulbo de folhas", cores=["#63ae58","#91d766","#377e51"])


def modelar(m):
    # The lobes share a root and taper at different heights around the bud.
    partes = []
    for i in range(7):
        aneis = []
        for z, r, largura in [(-.85,.058,.08),(-.755,.346,.27),(-.56,.545,.309),
                              (-.29,.621,.344),(-.012,.592,.337),(.221,.468,.283),
                              (.44,.261,.17),(.62,.095,.097),(.78,.073,.006)]:
            t = (z+.85)/1.63
            a = 2*pi*i/7 + t*.42
            y = .396 + t*.268 + .23*t**5
            aneis.append([((r+.57*largura*cos(b))*cos(a)-largura*sin(b)*sin(a),
                           y+(r+.57*largura*cos(b))*sin(a)+largura*sin(b)*cos(a),
                           z+.135*sin(i*2.7)*t**5) for b in angulos(10)])
        partes.append(secoes(m,"Folha",aneis,[0,1,0,2,0,1,0][i]))
    return [m.colocar(p) for p in partes]
