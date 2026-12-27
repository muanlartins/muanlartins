from pathlib import Path
import sys
sys.path.insert(0, str(Path(__file__).resolve().parent))
from _bones_da_vila import copa, viseira
from _formas import oval

ADERECO=dict(slot="chapeu",ponto="topo",nome="Gorro xadrez com orelheiras",cabelo="aperta",
             cores=["#808652","#495d43","#a0a376"])


def modelar(m):
    perfil=[(-.44,1.035),(-.32,1.04),(-.16,1.04),(.00,1.01),(.15,.91),(.28,.73),(.37,.48),(.40,.14)]
    def tecido(faixa,coluna):
        escuro=coluna%4==0 or faixa in (1,5)
        return 1 if escuro else 2 if (coluna//4+faixa)%2 else 0
    partes=[copa(m,perfil,tecido),viseira(m,1)]
    for s in (-1,1):
        aba=oval(m,"Orelheira",(s*.997,.03,-.62),(.09,.46,.43),0,18,8)
        aba.rotation_euler.x=-.15
        partes.append(aba)
        partes.append(oval(m,"Costura",(s*1.068,.026,-.62),(.022,.33,.29),1,16,6))
    return [m.colocar(p) for p in partes]
