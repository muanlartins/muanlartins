from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, tubo

ADERECO = dict(nome="Tiara de laços", slot="chapeu", ponto="topo",
               cores=["#0f9c82", "#e8fff9", "#064f4d"])


def modelar(m):
    partes = []
    # A pair of plaits wrapping the hair, with a six-loop rosette pinned over the part.
    for s in (-1, 1):
        pts = []
        for a in angulos(48):
            r = 1.061 + s*.048*sin(10*a)
            pts.append((r*cos(a), r*sin(a), -.52 - .16*sin(a) + s*.070*cos(10*a)))
        partes.append(tubo(m, "Trança", pts, [.093]*48, 0 if s==1 else 2, lados=6, guia=(0,0,1), fechado=True))
    # The rosette leans back against the crown rather than hanging in front of the forehead.
    partes.append(oval(m, "Suporte", (0,-.895,-.12), (.658,.296,.622), 2, 18, 7))
    for a in angulos(6):
        pts = []
        for t in angulos(16):
            u = .388 + .215*cos(t)
            v = .258*sin(t) + .39*u
            h = u*sin(a) + v*cos(a)
            pts.append((u*cos(a)-v*sin(a), -1.16 + .28*h + .076*sin(t), -.09 + .94*h))
        partes.append(tubo(m, "Laço", pts, [.073]*16, 1, lados=6, fechado=True))
    partes += [oval(m, "Botão", (0,-1.21,-.09), (.145,.095,.145), 0, 12, 6),
               oval(m, "Pérola", (0,-1.29,-.09), (.070,.050,.070), 1, 12, 5)]
    return [m.colocar(p) for p in partes]
