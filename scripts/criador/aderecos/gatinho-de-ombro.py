"""Gatinho rajado deitado sobre o ombro esquerdo, na escala da gola."""
from math import cos, sin
from pathlib import Path
import sys
from mathutils import Matrix

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, oval, secoes, tubo

ADERECO = dict(slot="ombro", ponto="golaE", nome="Gatinho de ombro",
               cores=["#f49536", "#ffedcb", "#562b26"])


def modelar(m):
    partes = []

    def bola(nome, p, r, cor=0, n=9, h=4):
        partes.append(oval(m, nome, p, r, cor, n, h))

    def fio(nome, pontos, raios, cor, n=6):
        partes.append(tubo(m, nome, pontos, raios, cor, n, guia=(0, 1, .08)))

    # Peso no ombro, cauda espessa contornando a parte de trás do braço.
    bola("Dorso", (.30, .04, .145), (.53, .665, .408), 0, 14, 6)
    bola("Anca", (.23, .405, .065), (.39, .38, .32))
    cauda = [(.36,.54,.19), (.30,.77,.07), (.31,.88,-.16), (.40,.91,-.40),
             (.62,.91,-.57), (.84,.87,-.68), (1.09,.77,-.67), (1.29,.67,-.51),
             (1.38,.62,-.32), (1.38,.61,-.22), (1.36,.61,-.18)]
    pelos = tubo(m, "Cauda", cauda, [.135,.16,.175,.19,.195,.19,.17,.15,.117,.069,.016], 0, 9)
    pelos.data.materials.append(m.material(1))
    pelos.data.materials.append(m.material(2))
    for p in pelos.data.polygons:
        faixa = p.index // 9
        if faixa in (2, 5):
            p.material_index = 2
        if 7 <= faixa < 10 or p.index == 91:
            p.material_index = 1
    partes.append(pelos)
    bola("Peitilho", (.48,-.49,.105), (.32,.235,.31), 1)
    for x, h in [(.186,-.42), (.61,-.34)]:
        fio("Pata", [(x,-.32,.19), (x,-.55,.02), (x,-.63,h+.08)], [.125,.137,.108], 0, 8)
        bola("Meia", (x,-.665,h+.056), (.134,.16,.114), 1, 8, 4)

    # Rosto com testa larga, focinho branco e tufos laterais.
    inicio = len(partes)
    bola("Cabeça", (0,0,0), (.578,.475,.473), 0, 16, 7)
    for s in [-1,1]:
        fio("Tufo",[(s*.38,0,-.056),(s*.56,.01,-.13),(s*.665,.045,-.125)],[.194,.096,.005],0)
        fio("Bochecha",[(s*.32,0,-.165),(s*.49,.024,-.236),(s*.557,.044,-.274)],[.168,.079,.006],0)
        for cor, dados in [(0,[(.155,.353,.248,.175,0),(.36,.395,.171,.105,0),
                                (.627,.494,.051,.045,.018),(.665,.50,.014,.015,.02)]),
                           (1,[(.29,.386,.135,.051,-.104),(.55,.475,.024,.019,-.06)])]:
            partes.append(secoes(m,"Orelha", [[(s*x+rx*cos(a), y+ry*sin(a), z)
                for a in angulos(8)] for z,x,rx,ry,y in dados],cor))
        olho = oval(m,"Olho",(0,0,0),(.092,.043,.118),2,12,6)
        olho.location = (s*.232,-.430,-.018)
        olho.rotation_euler[1] = s * .17
        olho.rotation_euler[2] = s * .35
        partes.append(olho)
        bola("Luz",(s*.232-.014,-.469,.023),(.03,.014,.033),1,6,3)
        bola("Focinho",(s*.091,-.432,-.182),(.14,.09,.112),1,9,4)
        for z in [-.078,-.177]:
            fio("Risca",[(s*.512,-.167,z+.068),(s*.46,-.28,z+.014),(s*.403,-.338,z-.019)],
                [.013,.031,.003],2,5)
        for h in (0,1):
            fio("Bigode",[(s*.146,-.487,-.19-h*.035),(s*.363,-.455,-.155-h*.096),
                         (s*.655,-.404,-.126-h*.17)],[.012,.011,.003],1,4)
    for s in (-1,0,1):
        fio("Testa",[(s*.182,-.168,.409),(s*.143,-.294,.327),
                     (s*.118,-.395,.213),(s*.107,-.441,.128+.041*abs(s))],[.012,.043,.032,.003],2)
    bola("Nariz",(0,-.524,-.116),(.069,.04,.047),2,8,3)
    for s in (-1,1):
        fio("Sorriso",[(0,-.523,-.138),(s*.009,-.526,-.188),(s*.061,-.526,-.212),(s*.111,-.523,-.188)],
            [.012,.014,.011,.003],2,5)
    pose = Matrix.Translation((.82,-.535,.60)) @ Matrix.Rotation(-.14,4,'Z') @ Matrix.Rotation(.105,4,'Y')
    for o in partes[inicio:]:
        o.matrix_world = pose @ o.matrix_basis
    return [m.colocar(p) for p in partes]
