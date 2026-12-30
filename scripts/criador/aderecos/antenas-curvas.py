from math import sin, pi
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo

ADERECO = dict(nome="Antenas curvas", slot="chapeu", ponto="topo", cores=["#83cb36", "#b2e364"])


def modelar(m):
    partes = []
    for lado in (-1, 1):
        pontos, raios = [], []
        for i in range(17):
            t = i / 16
            pontos.append((lado*(.25+.58*t), -.74-.62*t, -.67+.22*sin(pi*t)-.035*t))
            raios.append(.052-.026*t)
        partes.append(tubo(m, "Haste", pontos, raios, guia=(0, 0, 1)))
        partes.append(oval(m, "Ponta", pontos[-1], (.041,.043,.041), 1))
    return [m.colocar(o) for o in partes]
