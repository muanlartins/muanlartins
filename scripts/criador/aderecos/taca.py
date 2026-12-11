from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes, tubo


ADERECO = dict(slot="mao", nome="Taça", cores=["#ffd166", "#253354"],
               ponto="maoE", pegada="punho")


def modelar(m):
    # A seção volta por dentro do bojo até o fundo da taça. O cálice e a haste
    # são uma peça só, com o centro da haste no punho.
    perfil = [(-.16, .11), (-.145, .117), (-.123, .078), (-.098, .044),
              (.10, .040), (.127, .059), (.151, .060), (.163, .048),
              (.183, .060), (.213, .105), (.27, .152), (.36, .192), (.453, .210),
              (.507, .218), (.518, .226), (.536, .226), (.541, .202),
              (.51, .199), (.44, .189), (.36, .171), (.283, .131),
              (.231, .078), (.216, .032)]
    partes = [secoes(m, "Cálice", [[(r * cos(a), r * sin(a), z) for a in angulos(24)]
                                    for z, r in perfil])]
    for s in [-1, 1]:
        arco = [(.203, .469), (.249, .484), (.29, .479), (.31, .455), (.312, .423),
                (.298, .385), (.266, .345), (.220, .314), (.173, .298), (.16, .292)]
        partes.append(tubo(m, "Asa da taça", [(s * x, 0, z) for x, z in arco],
                           [.025, .031, .031, .029, .026, .025, .024, .023, .025, .029], lados=10))
    # Base quadrada de cantos quebrados, para a taça poder ficar em pé.
    base = []
    for z, r in [(-.252, .119), (-.242, .137), (-.198, .137), (-.183, .124),
                 (-.169, .118), (-.15, .106)]:
        base.append([(r * x, r * y, z) for x, y in [(-.8, -1), (.8, -1), (1, -.8), (1, .8),
                                                     (.8, 1), (-.8, 1), (-1, .8), (-1, -.8)]])
    partes.append(secoes(m, "Base", base, 1, suave=False))
    return [m.colocar(p) for p in partes]
