"""Estetoscópio com tubo flexível, hastes e auscultador na frente do jaleco."""
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo

ADERECO = dict(slot="pescoco", ponto="pescoco", nome="Estetoscópio",
               cores=["#184258", "#a2c1cf", "#29bab3"])


def modelar(m):
    itens = []

    def curva(nome, pontos, raio, cor=0):
        itens.append(tubo(m, nome, pontos, [raio]*len(pontos), cor, 10, guia=(.31,1,.08)))

    def bola(nome, ponto, forma, cor):
        itens.append(oval(m,nome,ponto,forma,cor,12,5))

    curva("Tubo", [
        (-.72,-1.26,-1.42),(-.77,-1.29,-1.26),(-.82,-1.28,-1.02),
        (-.86,-1.22,-.79),(-.83,-1.11,-.53),(-.73,-.93,-.26),
        (-.67,-.67,-.044),(-.68,-.34,.058),(-.66,.12,.076),
        (-.49,.46,.07),(0,.61,.056),(.49,.46,.07),(.66,.12,.076),
        (.68,-.34,.058),(.67,-.67,-.044),(.65,-.93,-.26),
        (.58,-1.15,-.57),(.48,-1.30,-.85),(.41,-1.33,-1.08)
    ],.067)
    bola("Junção",(.41,-1.33,-1.08),(.091,.087,.12),2)
    for lado in (-1,1):
        x=.41
        curva("Borracha",[(x,-1.32,-1.09),(x+lado*.104,-1.33,-1.29),
            (x+lado*.214,-1.32,-1.505)],.049)
        curva("Haste",[(x+lado*.214,-1.32,-1.5),(x+lado*.28,-1.32,-1.69),
            (x+lado*.289,-1.29,-1.865),(x+lado*.25,-1.28,-1.974),
            (x+lado*.161,-1.28,-2.02),(x+lado*.103,-1.28,-2.01)],.042,1)
        bola("Oliva",(x+lado*.102,-1.28,-2.01),(.084,.059,.063),0)
    curva("Conector",[(-.72,-1.26,-1.40),(-.64,-1.28,-1.64)],.07,1)
    for y,r,cor in [(-1.27,.245,0),(-1.337,.211,1),(-1.393,.158,2)]:
        bola("Auscultador",(-.622,y,-1.74),(r,.086,r),cor)
    for o in itens:
        for v in o.data.vertices:
            x,y,z = v.co
            if y < 0:
                v.co.y -= .205 * min(1, max(0, -z-.04))
                if x < 0:
                    v.co.x += .25 * min(1, max(0, -z))
    return [m.colocar(o) for o in itens]
