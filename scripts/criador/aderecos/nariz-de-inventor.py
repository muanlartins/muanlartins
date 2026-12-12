from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import nariz

ADERECO = dict(
    nome="Nariz largo arredondado",
    slot="face",
    ponto="topo",
    relevoFacial=True,
    cores=["#efc399"],
)


def modelar(m):
    # O plano frontal largo e a borda inferior arredondada dão o formato de trapézio.
    niveis = [
        (-1.352, 0.145, 1.005),
        (-1.331, 0.237, 1.159),
        (-1.295, 0.275, 1.225),
        (-1.228, 0.268, 1.235),
        (-1.151, 0.231, 1.170),
        (-1.076, 0.169, 1.041),
        (-1.015, 0.095, 0.896),
    ]
    contorno = [
        (1, 0), (-1, 0), (-1, 0.59),
        (-0.9, 0.88), (-0.7, 0.985), (-0.44, 1),
        (0.44, 1), (0.7, 0.985), (0.9, 0.88),
        (1, 0.59),
    ]
    return nariz(m, "Nariz largo", niveis, contorno)
