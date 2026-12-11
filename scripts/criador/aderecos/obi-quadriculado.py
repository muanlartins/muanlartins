from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes

ADERECO = dict(
    slot="cintura",
    nome="Obi quadriculado",
    ponto="cintura",
    cores=["#b34755", "#eed9c4", "#71936c"],
)


def modelar(m):
    perfil = [
        (-0.015, 0.405),
        (0.010, 0.412),
        (0.088, 0.414),
        (0.162, 0.413),
        (0.192, 0.414),
        (0.215, 0.412),
    ]
    faixa = secoes(
        m,
        "Obi",
        [
            [(r * cos(a), 0.23 + r * 0.85 * sin(a), z) for a in angulos(32)]
            for z, r in perfil
        ],
    )
    for i in (1, 2):
        faixa.data.materials.append(m.material(i))
    for f in faixa.data.polygons:
        linha, coluna = divmod(f.index, 32)
        f.material_index = 2 if linha in (0, 4) else (linha + coluna // 2) % 2
    return [m.colocar(faixa)]
