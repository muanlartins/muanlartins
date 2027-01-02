from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _estrela import frente
from _formas import oval, secoes, tubo

ADERECO = dict(
    nome="Sorriso de estrela-do-mar",
    slot="face",
    ponto="topo",
    cores=["#47202b", "#fa737f", "#d56063"],
)


def curva(m, nome, largura, topo, fundo, cor, relevo):
    # Seções verticais finas aderem à superfície arredondada da máscara.
    aneis = []
    for i in range(29):
        t = (i - 14) / 14
        a, b = topo(t), fundo(t)
        aneis.append([frente(t*largura, a + (b-a)*j/5, y)
                      for y, ordem in [(relevo, range(6)), (relevo-.018, range(5, -1, -1))]
                      for j in ordem])
    return secoes(m, nome, aneis, cor)


def modelar(m):
    partes = [
        curva(m, "Sorriso", .593, lambda t: -1.291+.204*t*t,
              lambda t: -1.749+.632*abs(t)**2.4, 0, .021),
        curva(m, "Língua", .366, lambda t: -1.525-.113*t*t+.047*abs(t),
              lambda t: -1.704+.094*t*t, 1, .044),
    ]
    for lado in (-1, 1):
        partes.append(tubo(m, "Covinha", [frente(lado*x, z, .025) for x, z in
                           [(.532, -1.045), (.593, -1.098), (.646, -1.16)]],
                           [.009, .028, .007], 0, 7))
    for x, z, r in [(-.32, .554, .038), (.186, .091, .022), (-.791, -1.24, .041),
                     (-.74, -1.31, .019), (.809, -1.199, .029), (.714, -1.294, .037)]:
        partes.append(oval(m, "Sarda", frente(x, z), (.78*r, .77*r, 1.24*r), 2, 8, 4))
    return [m.colocar(o) for o in partes]
