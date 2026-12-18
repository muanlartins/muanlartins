"""Cadeira manual no centro do quadril. A escala é a distância da bacia ao pescoço."""
from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes, tubo

ADERECO = dict(slot="cintura", nome="Cadeira de rodas", ponto="cintura", ocupa=["costas"],
               tags=["assento"], cores=["#262634", "#b7c4c9", "#38526a"])


def modelar(m):
    partes = []

    def placa(nome, x, y, z, w, d, h, cor=0):
        partes.append(secoes(m,nome,[[(x+i*w,y+j*d,z+k*h) for i,j in
                         [(-1,-1),(1,-1),(1,1),(-1,1)]] for k in (-1,1)],cor,False))

    def barra(p, r=.028, cor=1):
        direcao = (0,1,0) if p[0][1] == p[-1][1] else (1,0,0)
        partes.append(tubo(m,"Estrutura",p,[r]*len(p),cor,6,guia=direcao))

    def roda(x, y, z, r, largura, cor, n):
        # The tyre and push rim have separate radii.
        aneis = [[(x+largura*sin(b),y+(r+largura*cos(b))*cos(a),z+(r+largura*cos(b))*sin(a))
                  for b in angulos(6)] for a in angulos(n)]
        partes.append(secoes(m,"Aro",aneis,cor,fechado=True))

    placa("Assento",0,-.17,-.312,.533,.511,.069,2)
    placa("Encosto",0,.344,.227,.533,.059,.531,2)
    for s in (-1,1):
        x = s*.522
        barra([(x,-.66,-1.4),(x,-.66,-.36),(x,.34,-.36),(x,.354,.896),(x,.636,.896)],.04)
        barra([(x,.509,.896),(x,.728,.896)],.063,0)
        barra([(x,-.54,-.36),(x,-.54,.198),(x,.332,.198)],.031)
        placa("Apoio de braço",x,-.131,.222,.08,.427,.045)
        barra([(x,-.642,-.45),(x,-.819,-.609),(x,-.98,-1.457)],.032)
        placa("Pedal",s*.286,-1.016,-1.46,.22,.273,.032,1)
        roda(x,-.695,-1.358,.141,.054,0,12)
        barra([(x,-.695,-1.358),(x*1.12,-.695,-1.358),(x*1.12,-.623,-1.159)],.027)
        eixo = s*.672
        roda(eixo,.128,-.845,.642,.061,0,32)
        roda(s*.767,.128,-.845,.54,.025,1,26)
        barra([(x,.128,-.845),(s*.79,.128,-.845)],.096)
        for a in angulos(10):
            barra([(eixo,.128,-.845),(eixo,.128+.62*cos(a),-.845+.62*sin(a))],.013)
        for a in angulos(4):
            barra([(eixo,.128+.581*cos(a),-.845+.581*sin(a)),
                   (s*.767,.128+.535*cos(a),-.845+.535*sin(a))],.019)
        barra([(x,-.59,-1.035),(-x,-.59,-.357)])
    return [m.colocar(p) for p in partes]
