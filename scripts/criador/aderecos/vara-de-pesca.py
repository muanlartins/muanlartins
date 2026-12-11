from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, tubo

ADERECO = dict(slot="mao", nome="Vara de pesca", cores=["#8a5a36", "#ff9f43", "#f4f5f7"],
               ponto="maoE", pegada="punho")


def modelar(m):
    # O cabo é reto no punho. A ponta arqueia sob o peso da boia.
    cabo = [(-.26, .036), (-.24, .047), (-.19, .045), (-.14, .038),
            (.12, .038), (.17, .045), (.22, .042), (.235, .032)]
    partes = [tubo(m, "Cabo", [(0, 0, z) for z, r in cabo], [r for z, r in cabo], lados=16)]
    # Curva contínua da haste: vertical junto ao cabo e quase horizontal na ponta.
    ponta = []
    raios = []
    for i in range(25):
        t = i / 24
        ponta.append((.66 * t ** 3.4, 0, .21 + 2.04 * (1 - (1 - t) ** 1.65)))
        raios.append(.034 - .023 * t)
    partes.append(tubo(m, "Haste", ponta, raios, lados=14))
    partes.append(tubo(m, "Pé do molinete", [(0, 0, .21), (.055, 0, .29), (.14, 0, .32)],
                       [.023, .028, .033], 1))
    # Carretel transversal com duas flanges e manivela.
    partes.append(tubo(m, "Carretel", [(.15, y, .33) for y in [-.091, -.077, -.060, .060, .077, .091]],
                       [.088, .10, .073, .073, .10, .088], 1, 20, guia=(0, 0, 1)))
    partes.append(tubo(m, "Manivela", [(.15, -.085, .33), (.15, -.13, .33), (.09, -.14, .25)],
                       [.024, .020, .016], 1, guia=(1, 0, 0)))
    partes.append(oval(m, "Pega da manivela", (.09, -.155, .25), (.028, .037, .028), 0, 12, 6))
    # A linha sai do carretel, atravessa o centro de cada passador e cai até a boia.
    linha = [(.20, 0, .39)]
    for i, raio in [(4, .052), (11, .043), (18, .032), (23, .021)]:
        x, _, z = ponta[i]
        centro = x + raio
        aro = [(centro + raio * cos(a), raio * sin(a), z) for a in angulos(12)]
        partes.append(tubo(m, "Passador", aro, [.009] * len(aro), lados=6, guia=(0, 0, 1), fechado=True))
        linha.append((centro, 0, z))
    linha.extend([ponta[-1], (.68, 0, 2.17), (.68, 0, 1.05)])
    partes.append(tubo(m, "Linha", linha, [.009] * len(linha), 2, 8))
    partes.extend([oval(m, "Boia", (.68, 0, 1.02), (.057, .057, .09), 1),
                   oval(m, "Antena", (.68, 0, 1.115), (.015, .015, .047), 2, 12, 6)])
    return [m.colocar(p) for p in partes]
