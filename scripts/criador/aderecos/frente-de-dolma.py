from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, secoes

ADERECO = dict(
    nome="Lapelas e botões duplos",
    slot="peito",
    ponto="peito",
    cores=["#242630", "#8caac6", "#d4ad66"],
)


def modelar(m):
    partes = []

    def placa(nome, contorno, cor):
        return secoes(
            m,
            nome,
            [[(x, y, z) for x, z in contorno] for y in [-0.055, -0.073]],
            cor,
            False,
        )

    partes.append(placa("Camisa", [(-0.13, 0.13), (0.13, 0.13), (0, -0.15)], 1))
    for s in [-1, 1]:
        partes.append(
            placa(
                "Lapela",
                [
                    (s * 0.12, 0.135),
                    (s * 0.19, 0.09),
                    (s * 0.125, 0.036),
                    (s * 0.163, 0.012),
                    (s * 0.015, -0.19),
                ],
                0,
            )
        )
        for z in [-0.14, -0.23, -0.32]:
            partes.append(
                oval(
                    m,
                    "Botão dourado",
                    (s * 0.094, -0.073, z),
                    (0.023, 0.013, 0.023),
                    2,
                    lados=12,
                    faixas=5,
                )
            )
    partes.append(
        placa(
            "Gravata",
            [
                (-0.027, 0.105),
                (0.026, 0.105),
                (0.014, 0.06),
                (0.03, -0.06),
                (0, -0.10),
                (-0.029, -0.06),
                (-0.012, 0.06),
            ],
            0,
        )
    )
    return [m.colocar(o) for o in partes]
