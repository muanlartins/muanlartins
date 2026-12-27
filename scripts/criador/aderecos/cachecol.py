from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes


ADERECO = dict(slot="pescoco", nome="Cachecol de torcida", cores=["#e03131", "#f4f5f7"],
               ponto="pescoco")


def modelar(m):
    # Um rolo de malha dobrada. Por dentro fica aberto para o pescoço.
    aneis = []
    for a in angulos(48):
        f = cos(a)
        anel = []
        for raio, altura in [(.74, .11), (.84, .08), (.95, -.04), (1, -.19),
                              (.99, -.26), (.90, -.29), (.69, -.18), (.65, .04)]:
            anel.append((.94 * raio * sin(a), -raio * f * (1.25 if f > 0 else .64),
                         altura - .15 * max(f, 0)))
        aneis.append(anel)
    gola = secoes(m, "Volta dobrada", aneis, fechado=True)
    gola.data.materials.append(m.material(1))
    for face in gola.data.polygons:
        face.material_index = int(face.index // 8 % 12 in (4, 5, 6))
    partes = [gola]

    for s, comprimento in [(-1, 1.02), (1, 1.34)]:
        def ponto(t, u, d=0):
            # As duas pontas abrem sobre o peito, cada uma com uma dobra rasa.
            return (s * (.34 + .23 * t) + 1.16 * u, -1.04 - .50 * (1 - (1 - t) ** 2)
                    + .45 * u * u + s * .13 * u + d,
                    -.29 - comprimento * t + s * .13 * u)

        contorno = [(-.202, -.035), (-.182, -.058), (0, -.070), (.182, -.058),
                    (.202, -.035), (.202, .030), (.18, .045), (-.18, .045), (-.202, .030)]
        # De baixo para cima para orientar a malha. As cores dividem a mesma face de tecido.
        ponta = secoes(m, "Ponta listrada", [[ponto(i / 8, u, d) for u, d in contorno]
                                              for i in reversed(range(9))])
        ponta.data.materials.append(m.material(1))
        for face in ponta.data.polygons:
            face.material_index = int(face.index // len(contorno) in (1, 2, 5, 6))
        partes.append(ponta)
        for i in range(3):
            u = (i - 1) * .147
            x, y, z = ponto(1, u)
            partes.append(secoes(m, "Franja", [[(x + t * u * .20 + r * cos(a), y + .66 * r * sin(a),
                                                  z - t * (.197 + .035 * (i % 2)))
                                                 for a in angulos(8)]
                                                for t, r in [(1, .032), (.83, .041), (-.06, .048)]], 1))
    return [m.colocar(p) for p in partes]
