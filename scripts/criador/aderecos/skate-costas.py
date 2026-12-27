from math import cos, radians, sin
from pathlib import Path
import sys

from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes
from skate import ADERECO as SKATE, prancha

ADERECO = dict(slot="costas", nome="Skate nas costas", cores=SKATE["cores"], ponto="costas")


def modelar(m):
    partes = prancha(m)
    # Costado acolchoado entre a lixa e a roupa. As presilhas dão a volta no
    # shape e voltam ao costado, que toca o ponto medido nas costas.
    aneis = []
    for z, rx, ry in [(-.35, .12, .047), (-.31, .181, .070),
                      (.32, .181, .070), (.36, .12, .047)]:
        aneis.append([(rx * cos(a), -.078 + ry * sin(a), z) for a in angulos(20)])
    partes.append(secoes(m, "Costado", aneis, 1))
    for z in [-.28, .28]:
        caminho = [(-.15, -.080), (-.197, -.067), (-.213, -.040), (-.213, .010),
                   (-.200, .025), (0, .026), (.200, .025), (.213, .010),
                   (.213, -.040), (.197, -.067), (.15, -.080)]
        aneis = []
        for i, (x, y) in enumerate(caminho):
            t = (Vector(caminho[min(i + 1, len(caminho) - 1)]) - Vector(caminho[max(0, i - 1)])).normalized()
            aneis.append([(x - t.y * d, y + t.x * d, z + h)
                          for d, h in [(-.007, -.028), (.007, -.028), (.007, .028), (-.007, .028)]])
        partes.append(secoes(m, "Presilha", aneis, 1))
    montagem = Matrix.Rotation(radians(42), 4, 'Y') @ Matrix.Translation((0, .093, -.235))
    for p in partes:
        p.data.transform(montagem)
    return [m.colocar(p) for p in partes]
