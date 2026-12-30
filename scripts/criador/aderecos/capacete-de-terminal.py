from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes, tubo, oval
from _blocos import curva

ADERECO = dict(nome="Capacete de terminal", slot="chapeu", ponto="topo", cabelo="aperta",
               cores=["#f3fbff", "#2976ed", "#11235f"])


def modelar(m):
    aneis = []
    for z, r in [(-.56, 1.035), (-.53, 1.1), (-.38, 1.145), (.03, 1.10), (.26, .91), (.39, .62), (.45, .22)]:
        aneis.append([(r*cos(a), r*sin(a), z - max(0, sin(a))*.55*r) for a in angulos(32)])
    partes = [secoes(m, "Casco", aneis),
              tubo(m, "Borda", aneis[0], [.045]*32, 2, lados=6, guia=(0, 0, 1), fechado=True)]
    # Curved readout above the fringe. In the local frame the screen faces -Y.
    painel = []
    for y, r in [(-.85, .79), (-1.05, 1), (-1.18, 1), (-1.22, .89), (-1.232, .6), (-1.235, .33), (-1.235, .05)]:
        painel.append([(.83*r*curva(cos(a), 3.5), y+.19*(r*curva(cos(a), 3.5))**2, -.115+.385*r*curva(sin(a), 3.5))
                       for a in angulos(32)])
    partes.append(secoes(m, "Visor", painel, 1))
    for s in (-1, 1):
        partes.append(oval(m, "Auricular", (s*1.03, .02, -.86), (.20,.345,.37), 2, 12, 6))
        partes.append(oval(m, "Fone", (s*1.16, .02, -.86), (.128,.275,.29), 1, 12, 6))
        partes.append(oval(m, "Luz", (s*1.277, .02, -.86), (.026,.135,.145), 0, 12, 5))
    for pts in [[(-.36,-1.22,.075),(-.15,-1.258,-.115),(-.36,-1.22,-.305)],
                [(.035,-1.264,-.27),(.39,-1.216,-.27)]]:
        partes.append(tubo(m, "Tecla", pts, [.063]*len(pts), lados=8))
        for p in [pts[0], pts[-1]]:
            partes.append(oval(m, "Ponta", p, (.063,)*3, 0, 8, 4))
    return [m.colocar(p) for p in partes]
