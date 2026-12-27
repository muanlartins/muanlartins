from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo, oval

ADERECO = dict(nome="Asas de circuito", slot="costas", ponto="costas", cores=["#a9e948", "#53934e"])


def modelar(m):
    partes = [oval(m, "Emissor", (0,.028,.09), (.12,.06,.13), 1)]
    for s in (-1, 1):
        for ponta, altura in [(1.21,.73), (.90,.29)]:
            vertices = [(s*x, .06 + .17*x, .09 + z) for x,z in
                        [(.045,0), (.49,altura*.57), (ponta*.94,altura), (ponta,altura*.77),
                         (ponta*.73,altura*.42), (.49,altura*.42)]]
            partes.append(tubo(m, "Trilha de luz", vertices, [.043]*len(vertices), lados=8, fechado=True))
    return [m.colocar(p) for p in partes]
