from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes

ADERECO = dict(slot="chapeu", nome="Chapéu de palha", cores=["#e3be69", "#a92f35", "#c79c53"], ponto="topo")


def modelar(m):
    perfil = [
        (0.77, -0.45),
        (1.13, -0.55),
        (1.51, -0.49),
        (1.60, -0.43),
        (1.60, -0.393),
        (1.51, -0.408),
        (1.18, -0.445),
        (1.02, -0.424),
        (1.015, -0.39),
        (0.996, -0.21),
        (0.98, -0.193),
        (0.917, -0.045),
        (0.79, 0.091),
        (0.58, 0.169),
        (0.30, 0.202),
        (0.025, 0.210),
    ]
    chap = secoes(
        m,
        "Palha e fita de gorgurão",
        [
            [(r * cos(a), r * sin(a), z + 0.11 + 0.038 * r * r * cos(2 * a)) for a in angulos(48)]
            for r, z in perfil
        ],
    )
    for i in (1, 2):
        chap.data.materials.append(m.material(i))
    for f in chap.data.polygons:
        faixa = f.index // 48
        f.material_index = 1 if faixa in (8, 9) else 2 if faixa in (2, 3) else 0
    return [m.colocar(chap)]
