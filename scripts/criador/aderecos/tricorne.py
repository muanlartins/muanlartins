"""Tricorne de couro sobre um lenço. A copa e a aba compartilham a mesma base."""
from math import cos, sin, pi
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval as detalhe, secoes, tubo

ADERECO = dict(slot="chapeu", nome="Tricorne com bandana", cores=["#923d39", "#55392e", "#b18a5b"],
               ponto="topo", cabelo="aperta")


def modelar(m):
    aa = angulos(48)
    def oval(z, r):
        return [(r * cos(a), 1.02 * r * sin(a), z + .036 * cos(a)) for a in aa]

    partes = [secoes(m, "Bandana", [oval(z, r) for z, r in [
        (-.75, 1.05), (-.72, 1.075), (-.63, 1.059), (-.57, 1.074), (-.41, 1.036), (-.35, .995)]])]
    # Um passador de latão prende a ponta estampada do lenço sobre a têmpora.
    for da in (-.12, .08):
        a = -.97 + da
        x, y = 1.07*cos(a), 1.09*sin(a)
        partes.append(detalhe(m, "Ponto do lenço", (x, y, -.62), (.035,.022,.038), 2, lados=10, faixas=4))
    partes.append(secoes(m, "Copa", [oval(z, r) for z, r in [
        (-.45, 1.04), (-.33, 1.04), (-.05, .94), (.17, .78), (.22, .59), (.14, .33), (.13, .04)]], 1))
    def aba(t, a):
        ponta = (.5 + .5 * cos(3 * (a + pi / 2))) ** 1.4
        r = 1.005 + (.10 + .48 * ponta) * t + .45 * sin(pi * t)
        z = -.41 + (.62 - .46 * ponta) * t ** 1.5 + .08 * sin(a + .45)
        return (r * cos(a), r * sin(a), z)
    partes.append(secoes(m, "Aba dobrada", [[aba(t, a) for a in aa] for t in (0, .22, .45, .68, .85, 1)]
                         + [[(x * .985, y * .985, z + .016) for x, y, z in [aba(t, a) for a in aa]]
                            for t in (1, .85, .68, .45, .22, 0)], 1, fechado=True))
    for a in (.42, .55, pi - .55, pi - .42):
        pts = [aba(t, a) for t in (.85, .92, 1)]
        partes.append(tubo(m, "Ponto de couro", [(x * 1.008, y * 1.008, z) for x,y,z in pts], [.019]*3, 2))
    return [m.colocar(p) for p in partes]
