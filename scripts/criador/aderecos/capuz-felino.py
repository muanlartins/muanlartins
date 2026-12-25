from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _capuzes import capuz
from _formas import angulos, oval, secoes, tubo

ADERECO = dict(slot="chapeu", ponto="topo", nome="Capuz felino", cabelo="aperta",
               ocupa=["orelhas", "oculos"], cores=["#211f33", "#b4b9d1", "#d81841"])


def modelar(m):
    def recorte(x):
        return -.41 - .23 * max(0, 1 - x / .46) - .89 * min(1, max(0, (x - .705) * 5))

    couro = capuz(m, recorte)
    # Bring the hem in towards the jaw below the ears.
    for v in couro.data.vertices:
        t = min(1, max(0, (-v.co.z - .98) / .66))
        v.co.x *= 1 - .135 * t
        v.co.y *= 1 - .13 * t
        v.co.z += .085 * t
    partes = [couro]
    for s in (-1, 1):
        # A broad, forward-facing ear with a folded inner rim.
        perfil = [(.656, -.12, -.42, .428, .42), (.735, -.125, -.18, .365, .306),
                  (.835, -.106, .076, .235, .203), (.979, -.052, .411, .05, .064),
                  (.993, -.04, .435, .017, .023)]
        partes.append(secoes(m, "Orelha", [[(s * x + rx * cos(a), y + ry * sin(a), z)
                                            for a in angulos(12)] for x, y, z, rx, ry in perfil]))
        dobra = [(.547, -.434, -.16), (.961, -.179, .315), (.972, -.369, -.129)]
        partes.append(secoes(m, "Dobra", [[(s * x, y + dy, z) for x, y, z in dobra]
                                           for dy in (.045, -.014)], 1, False))

        # Raised goggles. Recess the edges and lift the outer corner along the brow.
        def lente(escala, recuo):
            anel = []
            for a in angulos(22):
                x = .455 + .365 * escala * cos(a)
                z = -.367 + escala * (.223 * sin(a) + .093 * cos(a))
                y = -1.191 + .53 * x * x + .44 * (z + .43) + recuo
                anel.append((s * x, y, z))
            return anel

        partes.append(secoes(m, "Armação", [lente(r, y) for r, y in
                                           [(1, .172), (1.07, .045), (1, -.02), (.88, -.018)]], 1))
        partes.append(secoes(m, "Vidro", [lente(r, y) for r, y in
                                         [(.88, 0), (.87, -.033), (.62, -.071), (.24, -.086)]], 2))
        partes.append(oval(m, "Reflexo", (s * .355, -1.145, -.312), (.056, .038, .044), 1, 10, 4))
        partes.append(oval(m, "Brilho", (s * .449, -1.095, -.277), (.026, .026, .021), 1, 8, 4))
    partes.append(tubo(m, "Ponte", [(-.173, -1.173, -.445), (0, -1.211, -.413), (.173, -1.173, -.445)],
                       [.059, .045, .059], 1, 8))
    return [m.colocar(p) for p in partes]
