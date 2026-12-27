from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo, secoes

ADERECO = {
    "slot": "mao",
    "nome": "Espada Nichirin",
    "ponto": "maoE",
    "cores": ["#34323c", "#acbdc9", "#bd864d"],
    "pegada": "punho",
}


def modelar(m):
    cabo = tubo(m, "Punho", [(0, 0, -0.29), (0, 0, 0.16)], [0.049, 0.046])
    guarda = oval(m, "Guarda", (0, 0, 0.16), (0.128, 0.10, 0.025), 2)
    aneis = []
    for z, x, w in [
        (0.17, 0, 0.068),
        (0.72, 0.017, 0.064),
        (1.28, 0.07, 0.052),
        (1.46, 0.15, 0.006),
    ]:
        aneis.append([(x - w, 0, z), (x, -0.023, z), (x + w, 0, z), (x, 0.023, z)])
    folha = secoes(m, "Lâmina", aneis, 1, suave=False)
    return [m.colocar(o) for o in [cabo, guarda, folha]]
