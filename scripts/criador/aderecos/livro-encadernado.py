from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import secoes

ADERECO = dict(
    slot="mao",
    nome="Livro encadernado",
    cores=["#823f37", "#ebd9ab", "#d9ab68"],
    ponto="maoE",
    pegada="punho",
)


def modelar(m):
    def volume(nome, x1, x2, y1, y2, z1, z2, cor):
        return secoes(
            m,
            nome,
            [[(x1, y1, z), (x2, y1, z), (x2, y2, z), (x1, y2, z)] for z in (z1, z2)],
            cor,
            suave=False,
        )

    # The grip closes around the narrow spine. The page block opens away from the thumb.
    return [
        m.colocar(o)
        for o in [
            volume("Páginas", 0.012, 0.36, -0.05, 0.066, -0.12, 0.39, 1),
            volume("Lombada", -0.052, 0.025, -0.078, 0.09, -0.14, 0.414, 0),
            volume("Capa", -0.025, 0.38, -0.084, -0.05, -0.14, 0.414, 0),
            volume("Quarta capa", -0.025, 0.38, 0.066, 0.097, -0.14, 0.414, 0),
            volume("Título", 0.095, 0.272, -0.09, -0.083, 0.16, 0.222, 2),
        ]
    ]
