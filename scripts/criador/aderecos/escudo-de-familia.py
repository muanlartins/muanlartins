from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import secoes

ADERECO = dict(
    slot="costas", nome="Escudo de família", cores=["#a17848", "#e4c78a", "#b74738"], ponto="costas"
)


def modelar(m):
    borda = [
        (-0.28, 0.30),
        (-0.12, 0.32),
        (0, 0.39),
        (0.12, 0.32),
        (0.28, 0.30),
        (0.254, -0.16),
        (0.15, -0.31),
        (0, -0.42),
        (-0.15, -0.31),
        (-0.254, -0.16),
    ]

    def placa(nome, contorno, fundo, frente, cor):
        return secoes(
            m, nome, [[(x, y, z) for x, z in contorno] for y in (fundo, frente)], cor, suave=False
        )

    aro = placa("Aro", borda, 0.015, 0.091, 1)
    tabua = placa("Escudo", [(0.86 * x, 0.87 * z) for x, z in borda], 0.085, 0.107, 0)
    ave = [
        (-0.18, 0.15),
        (-0.08, 0.10),
        (0, 0.145),
        (0.08, 0.10),
        (0.18, 0.15),
        (0.125, 0.044),
        (0.055, 0.009),
        (0, -0.16),
        (-0.055, 0.009),
        (-0.125, 0.044),
    ]
    return [m.colocar(o) for o in (aro, tabua, placa("Ave", ave, 0.105, 0.12, 2))]
