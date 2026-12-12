from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import nariz

ADERECO = dict(
    nome="Nariz triangular",
    slot="face",
    ponto="topo",
    relevoFacial=True,
    cores=["#efc399"],
)


def modelar(m):
    # A aresta desce em diagonal até uma ponta curta com a base quase horizontal.
    niveis = [
        (-1.324, 0.125, 0.940),
        (-1.306, 0.235, 1.170),
        (-1.276, 0.255, 1.350),
        (-1.245, 0.255, 1.360),
        (-1.149, 0.203, 1.190),
        (-1.050, 0.144, 1.026),
        (-0.984, 0.064, 0.865),
    ]
    contorno = [
        (1, 0), (-1, 0), (-1, 0.43),
        (-0.71, 0.69), (-0.1, 1), (0.1, 1),
        (0.71, 0.69), (1, 0.43),
    ]
    return nariz(m, "Cunha", niveis, contorno)
