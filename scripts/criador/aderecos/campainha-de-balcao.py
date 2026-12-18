from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes

ADERECO = dict(slot="mao", ponto="maoE", nome="Campainha de balcão",
               cores=["#eed9a2", "#362a30", "#ae7549"])


def modelar(m):
    partes = []
    for nome, cor, perfil in [
        ("Punho", 1, [(-.145,.052),(-.11,.043),(.106,.044),(.137,.072)]),
        ("Base", 1, [(.119,.154),(.129,.192),(.156,.197),(.17,.179)]),
        ("Aro", 2, [(.166,.178),(.177,.19),(.192,.178)]),
        ("Cúpula", 0, [(.186,.167),(.204,.177),(.23,.171),(.276,.15),(.31,.109),(.328,.061),(.33,.024)]),
        ("Botão", 2, [(.32,.021),(.371,.02),(.38,.059),(.393,.066),(.407,.049)])]:
        partes.append(secoes(m,nome,[[(r*cos(a),r*sin(a),z) for a in angulos(20)] for z,r in perfil],cor))
    return [m.colocar(p) for p in partes]
