from math import cos, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import angulos, secoes

ADERECO = dict(slot="chapeu", nome="Chapéu de cozinheiro", cores=["#f4f5f7"],
               ponto="topo", cabelo="aperta")


def modelar(m):
    # Uma só peça: cinta, pregas que se abrem sobre a cinta e copa abaulada.
    perfil = [(-.24, .86, 0), (-.23, .88, 0), (-.18, .875, 0), (.16, .74, 0),
              (.19, .71, .01), (.22, .77, .04), (.31, .91, .085), (.47, .99, .09),
              (.62, .95, .085), (.74, .81, .062), (.83, .58, .039), (.87, .32, .018),
              (.89, .10, .004)]
    # justo no crânio: a cinta desce até a testa e abraça a cabeça (o cabelo vai para dentro, como num boné)
    DESCE, ABRE = .42, 1.26
    perfil = [(z - DESCE, raio * ABRE, prega) for z, raio, prega in perfil]
    aneis = []
    for z, raio, prega in perfil:
        anel = []
        for a in angulos(72):
            dobra = cos(9 * a + .55 * z)
            r = raio + prega * dobra
            anel.append((r * cos(a), .97 * r * sin(a), z + prega * .42 * dobra))
        aneis.append(anel)
    # O forro fecha sob a copa; a cinta permanece aberta para receber o cabelo.
    interior = [[(r * cos(a), .97 * r * sin(a), z) for a in angulos(72)]
                for z, r in [(.30 - DESCE, .13 * ABRE), (.24 - DESCE, .61 * ABRE), (.15 - DESCE, .71 * ABRE), (-.18 - DESCE, .844 * ABRE)]]
    return [m.colocar(secoes(m, "Toque plissado", interior + aneis))]
