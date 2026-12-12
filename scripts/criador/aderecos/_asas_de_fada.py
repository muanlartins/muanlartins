from math import cos, pi, sin
from _formas import secoes, tubo


def asas(m, lobos):
    """A wing grows from the shoulder blades, with a raised vein on each side of the membrane."""
    partes = []
    for lado in (-1, 1):
        for x, z, largura, curva in lobos:
            anel, veia = [], []
            for i in range(32):
                a = 2*pi*i/32
                t = (1-cos(a))/2
                ondula = largura*sin(a)*(1+.28*t)
                anel.append((lado*(.045+x*t-z*ondula), .065+.27*t, .12+z*t+x*ondula+curva*sin(pi*t)))
            for i in range(9):
                t = i/8
                veia.append((lado*(.045+x*t), .065+.27*t, .12+z*t+curva*sin(pi*t)))
            partes.append(secoes(m, "Membrana", [[(a,b+offset,c) for a,b,c in anel] for offset in (-.013,.013)]))
            partes.append(tubo(m, "Borda", anel, [.019]*len(anel), 1, lados=6, fechado=True))
            for offset in (-.018,.018):
                partes.append(tubo(m, "Nervura", [(a,b+offset,c) for a,b,c in veia],
                                   [.009]*(len(veia)-1)+[.003], 2, lados=5))
    return [m.colocar(p) for p in partes]
