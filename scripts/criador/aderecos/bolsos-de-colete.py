from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import secoes

ADERECO = dict(
    slot="peito", nome="Bolsos de colete", ponto="peito", cores=["#697957", "#505d43"]
)


def modelar(m):
    partes = []
    for lado in (-1, 1):
        for i in range(3):
            x = lado * (0.105 + i * 0.069)
            perfil = [
                (0.027, -0.13),
                (0.032, -0.11),
                (0.033, 0.01),
                (0.034, 0.046),
                (0.026, 0.058),
            ]
            bolso = secoes(
                m,
                "Bolso",
                [
                    [
                        (x - w, -0.065, z),
                        (x + w, -0.065, z),
                        (x + w, -0.012, z),
                        (x - w, -0.012, z),
                    ]
                    for w, z in perfil
                ],
                suave=False,
            )
            bolso.data.materials.append(m.material(1))
            for f in bolso.data.polygons:
                f.material_index = int(f.index // 4 == 2)
            partes.append(bolso)
    return [m.colocar(o) for o in partes]
