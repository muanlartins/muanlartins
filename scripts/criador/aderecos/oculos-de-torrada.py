from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, tubo, secoes

ADERECO = dict(nome="Óculos escuros com sorriso",slot="oculos",ponto="topo",cores=["#30282b","#fff1ce","#db6c4a"])


def modelar(m):
    partes=[]
    for s in (-1,1):
        x=s*.49
        partes.append(oval(m,"Lente escura",(x,-1.19,-.91),(.427,.106,.344),0,18,7))
        partes.append(tubo(m,"Haste",[(s*.83,-1.21,-.86),(s*1.08,-1.09,-.82),(s*1.075,.03,-.91)],
                           [.039,.035,.023],0,7))
        partes.append(tubo(m,"Reflexo diagonal",[(x-.16,-1.265,-1.085),(x+.014,-1.294,-.90),(x+.14,-1.264,-.74)],
                           [.022,.031,.015],1,6))
    partes.append(tubo(m,"Ponte",[(-.11,-1.235,-.87),(0,-1.24,-.835),(.11,-1.235,-.87)],[.027,.041,.027],0,8))
    sorriso=[(-.32,-1.34),(-.22,-1.48),(-.09,-1.57),(.055,-1.59),(.19,-1.54),(.29,-1.43),(.34,-1.30),(.13,-1.335),(-.12,-1.35)]
    partes.append(secoes(m,"Sorriso aberto",[[(x,y,z) for x,z in sorriso] for y in (-1.153,-1.185)],0,suave=False))
    partes.append(oval(m,"Língua",(.035,-1.187,-1.51),(.146,.011,.049),2,14,5))
    return [m.colocar(p) for p in partes]
