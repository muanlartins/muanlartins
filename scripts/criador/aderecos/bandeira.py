from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes

ADERECO = dict(slot="mao", nome="Bandeira", cores=["#002fa7", "#f4f5f7", "#8a5a36"],
               ponto="maoE", pegada="punho")


def modelar(m):
    # O pano sai para o lado dos nós dos dedos. Na outra mão esse eixo espelha.
    # Uma seção por coluna, com a mesma costura no meio das duas faces.
    aneis = []
    for i in range(19):
        t = i / 18
        x = .012 + .76 * t
        y = .11 * sin(2 * pi * t) - .055 * t
        topo = .65 - .078 * t + .032 * sin(2 * pi * t)
        anel = []
        for altura, face in [(0, 1), (.5, 1), (1, 1), (1, -1), (.5, -1), (0, -1)]:
            z = topo - .43 * (1 - altura)
            anel.append((x, y + .012 * face + .032 * t * cos(pi * altura), z))
        aneis.append(anel)
    pano = secoes(m, "Pano de duas faixas", aneis)
    pano.data.materials.append(m.material(1))
    for face in pano.data.polygons:
        if len(face.vertices) == 4:
            # A costura acompanha a onda da coluna, inclusive na beirada de baixo.
            face.material_index = int(face.index % 6 in (0, 4, 5))
    # O remate e o pé são torneados na mesma haste.
    perfil = [(-.17, .024), (-.16, .039), (-.145, .042), (-.12, .039),
              (.15, .039), (.63, .025), (.65, .037), (.668, .038), (.684, .022)]
    mastro = secoes(m, "Mastro", [[(r * cos(a), r * sin(a), z) for a in angulos(14)]
                                    for z, r in perfil], 2)
    return [m.colocar(p) for p in (pano, mastro)]
