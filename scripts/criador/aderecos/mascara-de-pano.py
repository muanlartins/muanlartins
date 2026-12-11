from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import secoes, angulos

ADERECO = {
    "slot": "face",
    "nome": "Máscara de tecido ninja",
    "ponto": "rosto",
    "cores": ["#2d394e", "#414c64"],
}


def modelar(m):
    # The fabric follows the bridge of the nose and tapers under the jaw.
    perfil = [
        (-0.25, 2.86, 0.54),
        (-0.55, 3.03, 0.62),
        (-1.35, 2.67, 0.78),
        (-2.03, 1.73, 0.04),
        (-2.35, 0.65, -0.50),
    ]
    partes = []
    aneis = []
    for z, largura, frente in perfil:
        aneis.append(
            [
                (
                    largura * cos(a),
                    0.88 - (frente + 1.3) * max(0, -sin(a)) + 0.95 * max(0, sin(a)),
                    z + 0.30 * abs(cos(a)),
                )
                for a in angulos(36)
            ]
        )
    partes.append(secoes(m, "Máscara", aneis))
    for o in partes:
        o.scale.x = 1.10
        o.scale.z = 1.23
        o.location.y -= 0.88
        o.location.z -= 0.60
    return [m.colocar(o) for o in partes]
