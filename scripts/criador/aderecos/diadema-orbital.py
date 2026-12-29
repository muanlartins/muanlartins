from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, tubo

ADERECO = dict(nome="Diadema orbital", slot="chapeu", ponto="topo",
               cores=["#1c1b26", "#fffaf4", "#9298ad"])


def modelar(m):
    partes = []
    # The near arc sweeps diagonally across the fringe, behind the high temple on the far side.
    for z, raio, cor in [(0, .093, 0), (.012, .044, 1)]:
        pts = [((1.41+.077*cor)*cos(a), (1.20+.077*cor)*sin(a), z-.275+.61*cos(a)-.075*sin(a)) for a in angulos(40)]
        partes.append(tubo(m, "Órbita", pts, [raio]*40, cor, lados=6, guia=(0,0,1), fechado=True))
    for s in (-1,1):
        pts = [(s*1.03,0,-1), (s*1.09,0,-.6+s*.2), (s*1.38,0,-.27+s*.60)]
        partes.append(tubo(m, "Suporte", pts, [.074,.065,.035], 2, lados=8))
        partes.append(oval(m, "Concha", pts[0], (.21,.285,.293), 0, 16, 6))
        partes.append(oval(m, "Aro", (s*1.175,0,-1), (.08,.21,.21), 1, 12, 5))
        partes.append(oval(m, "Centro", (s*1.231,0,-1), (.06,.145,.145), 0, 12, 5))
    partes.append(oval(m, "Planeta", (.79,-.90,.15), (.412,.384,.421), 0, 16, 8))
    arco = [(.79+.394*cos(t), -1.05, .15+.4*sin(t)) for t in angulos(24)]
    partes.append(tubo(m, "Luz", arco, [.052]*24, 1, lados=6, fechado=True))
    partes.append(tubo(m, "Rastro", [(.24,-1.155,-.32), (.77,-1.415,.13), (1.35,-1.16,.64)], [.01,.085,.01], 1))
    return [m.colocar(p) for p in partes]
