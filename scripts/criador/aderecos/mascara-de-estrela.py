from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _estrela import PERFIL, frente
from _formas import angulos, oval, secoes, tubo

ADERECO = dict(
    nome="Máscara de estrela-do-mar",
    slot="chapeu",
    ponto="topo",
    cores=["#ff999e", "#fffefe", "#291c27"],
)


def modelar(m):
    aneis = [[(dx + r*cos(a), d*sin(a), z) for a in angulos(32)] for z, r, d, dx in PERFIL]
    partes = [secoes(m, "Estrela", aneis)]
    for lado in (-1, 1):
        x = lado * .298
        pupila = x - lado * .05
        partes.extend([
            oval(m, "Contorno", (x, -.962, -.775), (.322, .194, .44), 2, 18, 8),
            oval(m, "Olho", (x, -.996, -.775), (.304, .21, .421), 1, 20, 9),
            oval(m, "Pupila", (pupila, -1.195, -.79), (.089, .047, .119), 2, 12, 6),
            oval(m, "Brilho", (pupila-.023, -1.238, -.748), (.025, .01, .029), 1, 9, 4),
        ])
        for j in range(2):
            z = -.09 - .074*j
            pontos = [frente(lado*x, z-dz, .01) for x, dz in [(.15, 0), (.245, .032), (.34, .11)]]
            partes.append(tubo(m, "Sobrancelha", pontos, [.016, .042, .012], 2, 7))
    return [m.colocar(o) for o in partes]
