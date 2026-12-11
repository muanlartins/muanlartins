from math import copysign, cos, sin
from pathlib import Path
import sys

from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes, tubo


ADERECO = dict(slot="costas", nome="Mochila", cores=["#3f5f9e", "#2b2f38"], ponto="costas")


def acolchoado(m, nome, perfil, cor=0):
    aneis = []
    for z, largura, meio, fundo in perfil:
        anel = []
        for a in angulos(24):
            x, y = cos(a), sin(a)
            anel.append((largura * copysign(abs(x) ** .58, x),
                         meio + fundo * copysign(abs(y) ** .58, y), z))
        aneis.append(anel)
    return secoes(m, nome, aneis, cor)


def modelar(m):
    partes = [acolchoado(m, "Corpo acolchoado", [
        (-.47, .18, .091, .080), (-.45, .25, .092, .109), (-.40, .28, .093, .123),
        (-.16, .29, .094, .124), (.02, .273, .095, .118), (.10, .225, .092, .097),
        (.132, .15, .087, .075), (.144, .068, .083, .047)]),
        acolchoado(m, "Bolso externo", [(-.414, .136, .206, .054), (-.396, .204, .208, .073),
                                       (-.35, .218, .209, .080), (-.22, .212, .213, .079),
                                       (-.18, .188, .214, .064), (-.166, .145, .210, .051)])]
    z = -.214
    ziper = [(-.212, .222, z - .046), (-.20, .259, z - .018), (-.15, .286, z),
             (0, .294, z + .005), (.15, .286, z), (.20, .259, z - .018), (.212, .222, z - .046)]
    partes.append(tubo(m, "Zíper do bolso", ziper, [.012] * len(ziper), 1, 8, guia=(0, 0, 1)))
    partes.append(tubo(m, "Puxador", [(.138, .288, z), (.147, .30, z - .023), (.165, .30, z - .071)],
                       [.013, .016, .019], 1, 8))

    # A fita abre da costura até o ombro e arredonda a ponta logo após a curva.
    # Cada seção tem centro, meia largura e meia espessura nas unidades das costas.
    perfil = [
        ((.171, .081, .092), .043, .016),
        ((.200, .055, .165), .038, .016),
        ((.224, .012, .225), .034, .015),
        ((.241, -.056, .289), .031, .015),
        ((.243, -.087, .311), .028, .014),
        ((.244, -.113, .316), .026, .013),
        ((.241, -.170, .312), .024, .013),
        ((.238, -.222, .301), .025, .013),
        ((.237, -.276, .281), .027, .014),
        ((.235, -.326, .263), .028, .014),
        ((.229, -.365, .247), .029, .014),
        ((.222, -.394, .219), .031, .015),
        ((.218, -.411, .187), .034, .016),
        ((.215, -.419, .160), .032, .014),
        ((.214, -.422, .146), .017, .009),
        ((.214, -.423, .142), .005, .003),
    ]
    centros = [Vector(p) for p, _, _ in perfil]
    for s in [-1, 1]:
        aneis = []
        for i, (_, largura, espessura) in enumerate(perfil):
            t = (centros[min(i + 1, len(centros) - 1)] - centros[max(i - 1, 0)]).normalized()
            n = t.cross(Vector((1, 0, 0))).normalized()
            w = n.cross(t)
            anel = []
            for a in angulos(10):
                p = centros[i] + largura * cos(a) * w + espessura * sin(a) * n
                anel.append((s * p.x, p.y, p.z))
            aneis.append(anel if s == 1 else anel[::-1])
        partes.append(secoes(m, "Alça acolchoada", aneis, 1))
    return [m.colocar(p) for p in partes]
