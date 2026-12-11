from pathlib import Path
import sys
from math import cos, sin, pi

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import tubo

ADERECO = dict(
    nome="Nove caudas de raposa",
    slot="costas",
    ponto="costas",
    cores=["#f5eae6", "#cbbecf"],
)


def modelar(m):
    partes = []
    # Fan in three depth planes. Broad guard hairs overlap the root and separate at the tips.
    for i in range(9):
        u = (i - 4) / 4
        lado = -1 if u < 0 else 1
        largura = abs(u)
        altura = 1.11 - 1.28 * largura**1.48 + 0.13 * sin(i * 2.2)
        fim = (1.67 * u + 0.10 * sin(i * 2), 0.43 + 0.25 * cos(i * 1.65), altura)
        # The haunches point down first; each brush then sweeps back up past its neighbour.
        centros = [
            (0.09 * u, 0.035, -0.77),
            (0.36 * u, 0.30, -0.80),
            (0.77 * u, 0.56 + 0.10 * sin(i), -0.63),
            (
                1.21 * u + 0.09 * lado,
                0.65 + 0.15 * cos(i),
                -0.38 + 0.22 * (1 - largura),
            ),
            (fim[0] - 0.16 * lado, fim[1] + 0.17, altura - 0.56),
            (fim[0] + 0.028 * lado, fim[1] + 0.07, altura - 0.24),
            fim,
        ]
        partes.append(
            tubo(
                m,
                "Cauda",
                centros,
                [0.075, 0.121, 0.167, 0.193, 0.172, 0.113, 0.009],
                0,
                lados=12,
            )
        )
        for sinal in (-1, 1):
            x, y, z = centros[4]
            partes.append(
                tubo(
                    m,
                    "Mecha de guarda",
                    [
                        (x + sinal * 0.064, y + 0.066, z - 0.16),
                        (x + sinal * 0.114, y + 0.091, z),
                        (x + sinal * 0.142 + 0.093 * lado, y + 0.046, z + 0.235),
                    ],
                    [0.099, 0.094, 0.006],
                    1 if sinal < 0 else 0,
                    lados=8,
                )
            )
    return [m.colocar(o) for o in partes]
