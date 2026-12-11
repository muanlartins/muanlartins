from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import secoes

ADERECO = {
    "slot": "peito",
    "nome": "Painel de comando",
    "ponto": "peito",
    "cores": ["#303744", "#b53239", "#b9c5c8"],
}


def modelar(m):
    def caixa(nome, x, y, z, w, h, d, cor):
        return secoes(
            m,
            nome,
            [
                [
                    (x - w, y - d, k),
                    (x + w, y - d, k),
                    (x + w, y + d, k),
                    (x - w, y + d, k),
                ]
                for k in (z - h, z + h)
            ],
            cor,
            suave=False,
        )

    partes = [caixa("Caixa", 0, -0.06, -0.10, 0.15, 0.13, 0.04, 0)]
    for j in range(3):
        partes.append(
            caixa(
                "Indicador",
                -0.075 + j * 0.074,
                -0.11,
                -0.06,
                0.022,
                0.040,
                0.006,
                1 if j == 0 else 2,
            )
        )
    partes.append(caixa("Teclas", 0, -0.11, -0.155, 0.10, 0.018, 0.006, 2))
    return [m.colocar(o) for o in partes]
