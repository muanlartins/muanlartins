from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo

ADERECO = dict(
    nome="Urso de pelúcia",
    slot="mao",
    ponto="maoE",
    cores=["#a47651", "#d6b390", "#3a302b"],
    pegada="punho",
)


def modelar(m):
    partes = [
        oval(m, "Barriga", (0, 0, 0.03), (0.157, 0.114, 0.171)),
        oval(m, "Cabeça", (0, 0, 0.255), (0.18, 0.13, 0.157)),
        oval(m, "Focinho", (0, -0.116, 0.221), (0.087, 0.032, 0.052), 1),
        oval(m, "Nariz", (0, -0.149, 0.238), (0.027, 0.009, 0.017), 2, 12, 5),
    ]
    partes.append(
        oval(
            m, "Remendo de veludo", (0, -0.107, 0.034), (0.091, 0.014, 0.105), 1, 12, 5
        )
    )
    for z in (-0.012, 0.031, 0.074):
        partes.append(
            tubo(
                m,
                "Ponto da costura",
                [(-0.018, -0.124, z), (0.018, -0.124, z + 0.015)],
                [0.007, 0.007],
                2,
                6,
            )
        )
    for s in [-1, 1]:
        for n, xyz, r, cor in [
            ("Orelha", (s * 0.147, 0.004, 0.374), (0.065, 0.046, 0.067), 0),
            ("Olho", (s * 0.073, -0.121, 0.285), (0.021, 0.010, 0.026), 2),
            ("Braço", (s * 0.165, 0, 0.067), (0.068, 0.072, 0.099), 0),
            ("Pé", (s * 0.083, -0.027, -0.098), (0.077, 0.087, 0.073), 1),
        ]:
            partes.append(oval(m, n, xyz, r, cor, 12, 5))
    return [m.colocar(p) for p in partes]
