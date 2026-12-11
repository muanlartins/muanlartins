from math import radians
from pathlib import Path
import sys

from mathutils import Matrix

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import secoes, tubo

ADERECO = dict(slot="mao", nome="Skate", cores=["#ffd23f", "#2b2f38"], ponto="maoE", pegada="punho")


def prancha(m):
    # Shape visto de cima: duas meias-elipses nas pontas da parte reta.
    perfil = [(-.748, .018), (-.733, .085), (-.692, .150), (-.635, .193),
              (-.555, .209), (-.47, .211), (-.26, .201), (0, .200),
              (.26, .201), (.47, .211), (.555, .209), (.635, .193),
              (.692, .150), (.733, .085), (.748, .018)]

    def superficie(x, z):
        subida = max(0, (abs(z) - .46) / .29)
        return -.073 * subida ** 1.5 - .018 * (x / .211) ** 2

    def deck(nome, escala, cor, espessura, altura):
        aneis = []
        for z, largura in perfil:
            anel = []
            z *= escala
            w = largura * escala
            # Oito pontos por face descrevem também o côncavo ao longo do shape.
            for face in [-1, 1]:
                for i in range(9):
                    x = -face * w * (i / 4 - 1)
                    anel.append((x, superficie(x, z) + altura + face * espessura / 2, z))
            aneis.append(anel)
        return secoes(m, nome, aneis, cor, suave=False)

    partes = [deck("Shape", 1, 0, .032, 0), deck("Lixa", .94, 1, .003, -.018)]
    for z in [-.45, .45]:
        partes.append(tubo(m, "Base do truck", [(0, .013, z), (0, .047, z), (0, .080, z)],
                           [.068, .057, .035], 1, 12, guia=(0, 0, 1)))
        partes.append(tubo(m, "Eixo", [(-.161, .088, z), (.161, .088, z)], [.027, .027], 1))
        for s in [-1, 1]:
            secoes_roda = [(.132, .050), (.141, .063), (.18, .063), (.193, .053)]
            partes.append(tubo(m, "Roda", [(s * x, .088, z) for x, r in secoes_roda],
                               [r for x, r in secoes_roda], 1, 16))
            partes.append(tubo(m, "Porca", [(s * .192, .088, z), (s * .197, .088, z)],
                               [.020, .017], 0, 6))
    return partes


def modelar(m):
    # A mão envolve a borda da ponta levantada, com o restante abaixo dela.
    giro = Matrix.Rotation(radians(168), 4, 'Z')
    pega = Matrix.Translation((0, .063, -.714))
    partes = prancha(m)
    for p in partes:
        p.data.transform(giro @ pega)
    return [m.colocar(p) for p in partes]
