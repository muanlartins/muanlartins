from math import cos, sin, pi
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes, tubo

ADERECO = dict(slot="cintura", nome="Bússola de cinto", cores=["#51372b", "#bf9656", "#dfcc9e"], ponto="cintura")


def modelar(m):
    partes = []
    def contorno(a, n):
        return (.378*cos(a), .255 + .355*sin(a), .08+.09*cos(a)+n)
    partes.append(secoes(m, "Correia", [[contorno(a, n) for a in angulos(40)] for n in (-.032,.032)]))
    def frente(nome, x, y, z, w, h, esp, lados, material):
        rings = [[(x + w*cos(a+pi/4), depth, z + h*sin(a+pi/4)) for a in angulos(lados)]
                 for depth in (y + esp, y)]
        partes.append(secoes(m, nome, rings, material, suave=False))
    frente("Fivela", .006, -.111, .08, .066, .055, .016, 4, 1)
    frente("Centro da fivela", .006, -.115, .08, .042, .031, .008, 4, 0)
    partes.append(tubo(m, "Alça", [(-.21,-.045,.07),(-.20,-.07,-.005),(-.18,-.08,-.07)],
                       [.019,.015,.012]))
    frente("Estojo oitavado", -.18,-.113,-.13,.073,.076,.045,8,0)
    frente("Aro", -.18,-.119,-.13,.058,.060,.009,8,1)
    frente("Mostrador", -.18,-.125,-.13,.046,.048,.009,8,2)
    frente("Agulha", -.18,-.130,-.13,.012,.043,.006,4,0)
    return [m.colocar(p) for p in partes]
