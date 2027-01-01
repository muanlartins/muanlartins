from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, secoes

ADERECO = dict(slot="ombro", ponto="golaD", nome="Ombreira de arena",
               cores=["#60311f", "#d6a258", "#a5552f"])


def modelar(m):
    def placa(nome, perfil, cor):
        return secoes(m, nome, [
            [(-.32+r*cos(a), .02+.96*r*sin(a), z+.34*r*cos(a)) for a in angulos(20)]
            for z,r in perfil], cor, suave=False)
    partes = [placa("Couro", [(-.45,.83),(-.19,.86),(.04,.73),(.19,.46),(.22,.16)], 0),
              placa("Aro", [(-.47,.85),(-.41,.89),(-.34,.89)], 1),
              placa("Friso", [(-.13,.85),(-.08,.84)], 2)]
    for a in angulos(12):
        partes.append(oval(m,"Rebite",(-.32+.85*cos(a),.02+.82*sin(a),-.235+.289*cos(a)),
                           (.053,.053,.053),1,8,4))
    return [m.colocar(p) for p in partes]
