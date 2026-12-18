from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, tubo
from _mascotes import perfil

ADERECO = dict(slot="peito", ponto="peito", nome="Placas de dragão celeste",
               cores=["#218962", "#13524c", "#ffdf56"])


def modelar(m):
    partes = []
    for i in range(3):
        z = .198 - .346*i
        partes.append(perfil(m, "Placa", [
            (z-.425,.27,.306,.24), (z-.343,.365,.352,.24),
            (z-.266,.377,.359,.24), (z-.10,.356,.335,.24), (z,.316,.312,.24)]))
        aro = [(.368*cos(a), .24+.354*sin(a), z-.342) for a in angulos(24)]
        partes.append(tubo(m, "Junta", aro, [.021]*24, 1, lados=6, guia=(0,0,1), fechado=True))
        anel = [(.109*cos(a), -.115+.023*sin(a)+.017*cos(a)**2, z-.183+.098*sin(a)) for a in angulos(18)]
        partes.append(tubo(m, "Anel", anel, [.026]*18, 2, lados=7, fechado=True))
    return [m.colocar(p) for p in partes]
