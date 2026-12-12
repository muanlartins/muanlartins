from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import nariz

ADERECO = dict(
    nome="Nariz adunco",
    slot="face",
    ponto="topo",
    relevoFacial=True,
    cores=["#efc399"],
)


def modelar(m):
    # O dorso convexo termina numa ponta baixa. O recuo por baixo abre o gancho de perfil.
    niveis = [
        (-1.374, 0.063, 1.235),
        (-1.349, 0.112, 1.321),
        (-1.292, 0.186, 1.355),
        (-1.230, 0.220, 1.317),
        (-1.137, 0.201, 1.228),
        (-1.040, 0.151, 1.086),
        (-0.935, 0.094, 0.947),
        (-0.877, 0.058, 0.875),
    ]
    contorno = [
        (1, 0), (-1, 0), (-0.98, 0.39),
        (-0.84, 0.59), (-0.52, 0.8), (-0.19, 0.98),
        (0, 1), (0.19, 0.98), (0.52, 0.8),
        (0.84, 0.59), (0.98, 0.39), (1, 0.39),
    ]
    return nariz(m, "Dorso adunco", niveis, contorno, queda_da_ponta=0.105)
