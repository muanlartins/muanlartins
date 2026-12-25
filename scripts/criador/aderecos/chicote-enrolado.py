from math import cos, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo

ADERECO = dict(slot="mao", ponto="maoE", nome="Chicote enrolado", pegada="punho",
               cores=["#211931", "#594576", "#f7bd55"])


def modelar(m):
    def cabo(z, altura, raio, cor):
        return tubo(m, "Cabo", [(0, 0, z), (0, 0, z + altura)], [raio]*2, cor, 12)

    partes = [cabo(-.19, .442, .036, 0), cabo(-.194, .039, .047, 2), cabo(.19, .055, .049, 2)]
    for i in range(4):
        partes.append(cabo(.092 + .025 * i, .011, .041, 1))

    # One continuous cord, gathered in two loops beside the wrist.
    pontos = [(0, 0, .232), (.02, 0, .319), (.089, 0, .372), (.183, 0, .35)]
    for i in range(53):
        a = tau * i / 26
        r = .249 - .00118 * i
        pontos.append((.32 + r * sin(a), -.035 * i / 26, -.034 + (r + .119) * cos(a)))
    pontos += [(.457, -.068, .245), (.59, -.07, .156), (.644, -.07, .026),
               (.65, -.07, -.13), (.63, -.07, -.242), (.65, -.07, -.35), (.72, -.069, -.435)]
    partes.append(tubo(m, "Voltas", pontos, [.025 - .012 * i / len(pontos) for i in range(len(pontos))], 0, 8))
    partes.append(tubo(m, "Ponteira", pontos[-2:], [.022, .008], 2, 8))
    return [m.colocar(p) for p in partes]
