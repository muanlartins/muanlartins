from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import secoes, oval, tubo

ADERECO = dict(nome="Fatia de torrada",slot="face",ponto="topo",cores=["#a45a2d","#f1c479","#ce9755"])


def modelar(m):
    # Front and back share the domed shoulders and the slight inward bend under the crust.
    contorno=[(-.92,-1.91),(.92,-1.91),(1.03,-1.84),(1.05,-1.69),(1.00,-.59),
              (1.18,-.51),(1.25,-.36),(1.23,-.19),(1.12,-.04),(.87,.083),(.52,.146),
              (0,.17),(-.52,.146),(-.87,.083),(-1.12,-.04),(-1.23,-.19),(-1.25,-.36),
              (-1.18,-.51),(-1.00,-.59),(-1.05,-1.69),(-1.03,-1.84)]
    def anel(y,esc):
        # Tuck the upper corners into the cap and round the side crust toward both faces.
        return [(x*esc, y*(1-.32*max(0,min(1,(z+.61)/.60))), (z+.87)*esc-.87)
                for x,z in contorno]
    partes=[secoes(m,"Casca assada",[anel(.99,.86),anel(.79,.98),anel(.38,1),anel(-.70,1),anel(-.99,.985),anel(-1.14,.94)],suave=False),
            secoes(m,"Miolo dourado",[anel(-1.135,.90),anel(-1.155,.88)],1,suave=False),
            secoes(m,"Miolo de trás",[anel(.987,.82),anel(.999,.81)],1,suave=False)]
    for lado in (-1,1):
        for x,z,tam in [(.69,-1.60,.04),(.79,-1.34,.032),(.51,-1.72,.028),(.87,-.80,.04),(.35,-.40,.032)]:
            partes.append(oval(m,"Bolha tostada",(x*lado,-1.16,z+(0.04 if lado==1 else 0)),(tam,.013,tam*.72),2,9,4))
    return [m.colocar(p) for p in partes]
