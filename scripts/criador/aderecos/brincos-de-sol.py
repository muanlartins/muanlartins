from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, secoes, tubo

ADERECO = dict(
    slot="brincos",
    nome="Brincos de cartas do sol",
    cores=["#faf1d2", "#ae3835", "#353646"],
    ponto="orelhaE",
    par=True,
)


def modelar(m):
    elo = tubo(
        m,
        "Elo",
        [(0, -0.08, -0.12), (0.025, -0.12, -0.22), (0.025, -0.12, -0.29)],
        [0.025, 0.015, 0.018],
        2,
    )

    def carta(nome, lado, topo, base, y, cor):
        return secoes(
            m,
            nome,
            [
                [
                    (0.025 - lado, y, z),
                    (0.025 + lado, y, z),
                    (0.025 + lado, y + 0.023, z),
                    (0.025 - lado, y + 0.023, z),
                ]
                for z in (base, topo)
            ],
            cor,
            suave=False,
        )

    moldura = carta("Moldura", 0.111, -0.25, -0.68, -0.13, 2)
    papel = carta("Carta", 0.094, -0.27, -0.66, -0.139, 0)
    sol = oval(m, "Sol", (0.025, -0.147, -0.381), (0.068, 0.012, 0.067), 1)
    raios = [
        tubo(
            m,
            "Raio",
            [(0.025 + dx * 0.34, -0.151, -0.445), (0.025 + dx, -0.150, -0.61)],
            [0.008, 0.009],
            2,
            6,
        )
        for dx in (-0.078, 0, 0.078)
    ]
    return [m.colocar(o) for o in [elo, moldura, papel, sol, *raios]]
