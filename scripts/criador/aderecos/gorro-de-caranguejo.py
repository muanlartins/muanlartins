from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _blocos import bloco

ADERECO = dict(nome="Gorro de caranguejo", slot="chapeu", ponto="topo", cabelo="aperta",
               cores=["#d97757", "#251d22", "#a64b38"])


def modelar(m):
    partes = [
        bloco(m, "Gorro", (0, .015, -.02), (1.075, 1.075, .50), 0, .20, 32, 5),
        bloco(m, "Nuca", (0, .61, -.635), (.91, .435, .29), 2, .21),
        bloco(m, "Barra", (0, .03, -.485), (1.07, 1.04, .07), 2, lados=24),
    ]
    for s in (-1, 1):
        partes.append(bloco(m, "Olho", (s*.61, -1.055, .075), (.089, .052, .19), 1, lados=12))
        partes.append(bloco(m, "Pinça", (s*1.21, -.12, -.235), (.205, .43, .155), 0, lados=16))
        for x in (.58, .91):
            partes.append(bloco(m, "Pata", (s*x, -.82 if x < .8 else -.69, -.602), (.09, .17, .16), 0, lados=12))
    return [m.colocar(p) for p in partes]
