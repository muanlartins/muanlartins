from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo, secoes

ADERECO = {
    "slot": "mao",
    "nome": "Lâmina da fera",
    "ponto": "maoE",
    "cores": ["#d1c5b4", "#95a3ab", "#424854"],
    "pegada": "punho",
}


def modelar(m):
    punho = tubo(m, "Ataduras", [(0, 0, -0.28), (0, 0, 0.14)], [0.052, 0.064])
    aneis = []
    for i in range(25):
        u = i / 24
        z = 0.14 + 1.32 * u
        x = 0.065 * u * u
        w = (0.077 if i % 3 != 1 else 0.030) * (1 - u**8)
        aneis.append(
            [
                (x - 0.048 * (1 - u**8), 0, z),
                (x, -0.021, z),
                (x + w + 0.001, 0, z),
                (x, 0.021, z),
            ]
        )
    a = secoes(m, "Gume irregular", aneis, 1, suave=False)
    return [m.colocar(o) for o in [a, punho]]
