from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes, tubo

ADERECO = dict(slot="face", ponto="topo", nome="Mandíbula com presas",
               cores=["#208e64", "#ee5363", "#fffbe5"])


def modelar(m):
    def volume(nome, perfil, cor=0):
        return secoes(m, nome, [[(w*cos(a), y, z+h*sin(a)) for a in angulos(20)]
                                for y, z, w, h in perfil], cor)

    partes = [
        volume("Mandíbula", [(.25, -1.2, .79, .51), (-.47, -1.35, .88, .432),
                             (-.89, -1.49, .73, .29), (-1.22, -1.56, .504, .161),
                             (-1.49, -1.565, .324, .105), (-1.56, -1.54, .245, .065)]),
        volume("Boca", [(-.61, -1.23, .86, .18), (-.99, -1.32, .743, .175),
                        (-1.29, -1.392, .552, .144), (-1.54, -1.376, .349, .121),
                        (-1.582, -1.368, .27, .116)], 1),
    ]
    for s in (-1,1):
        partes.append(tubo(m,"Presa",[(s*.316,-1.562,-1.23),(s*.307,-1.567,-1.442)],
                           [.065,.005],2))
    return [m.colocar(p) for p in partes]
