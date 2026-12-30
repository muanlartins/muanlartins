"""Pingente inclinado sobre o peito, com a corrente embutida na gola."""
from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, tubo

ADERECO = dict(nome="Medalhão de prata", slot="peito", ponto="peito", cores=["#657083", "#e7ecff"])


def modelar(m):
    aro = [(.084*cos(a), -.017, .084*sin(a)) for a in angulos(28)]
    partes = [
        oval(m, "Disco", (0, 0, 0), (.101, .03, .101), lados=24, faixas=9),
        tubo(m, "Aro", aro, [.01]*28, 1, fechado=True),
        oval(m, "Centro", (0, -.032, 0), (.045, .013, .045), 1),
    ]
    for p in partes:
        p.rotation_euler.x = -.59
        p.location = (0, .022, .019)
    for lado in (-1, 1):
        pontos = [(lado*(.015+.147*t), .048+.095*t+.093*t**6, .091+.165*t)
                  for t in (i/10 for i in range(11))]
        partes.append(tubo(m, "Corrente", pontos, [.009]*11))
        for p in pontos:
            partes.append(oval(m, "Conta", p, (.016, .016, .016), 1, lados=6, faixas=3))
    return [m.colocar(p) for p in partes]
