from math import cos, sin, tau
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, secoes

ADERECO = dict(slot="cintura", ponto="cintura", nome="Cinturão de tiras",
               cores=["#583128", "#d2974d", "#8e2b1f"])


def modelar(m):
    partes = []

    def ponto(a, r, z):
        return (.92*r*sin(a), .26-.85*r*cos(a), z)

    def aro(z, raio, altura, cor):
        return secoes(m, "Cinta", [[ponto(a, r, z+h) for a in angulos(32)]
                                   for h,r in [(0,raio-.018),(.01,raio),(altura,raio)]], cor)

    partes.extend([aro(.054,.449,.18,0), aro(.05,.46,.025,1), aro(.211,.455,.024,1)])
    for i in range(16):
        a = i*tau/16
        ponta = -.295 if i%2==0 else -.24
        if i == 0:
            ponta = -.45
        aneis = []
        for z, r, w in [(ponta,.55,.102), (ponta+.054,.54,.183), (.07,.433,.189)]:
            aneis.append([ponto(a+b, r+dr, z) for b,dr in
                          [(-w,0),(0,.012),(w,0),(w,-.021),(-w,-.021)]])
        partes.append(secoes(m, "Tira", aneis, 2 if i%2==0 else 0, suave=False))
        partes.append(oval(m, "Rebite", ponto(a,.48,-.023), (.021,.021,.021), 1, 8, 4))
    for z in (-.12,-.23,-.34):
        y = -.15 + .21*z
        partes.append(secoes(m, "Divisa", [[(x, y+dy, z+h) for x,h in
                                               [(-.07,.03),(0,0),(.07,.03),(.07,0),(0,-.03),(-.07,0)]]
                                            for dy in (-.01,.01)], 1, suave=False))
    partes.append(oval(m, "Fivela", (0,-.13,.143), (.115,.043,.111), 1, 14, 6))
    partes.append(oval(m, "Miolo", (0,-.169,.143), (.071,.022,.067), 2, 10, 4))
    return [m.colocar(p) for p in partes]
