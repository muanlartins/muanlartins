import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _modulo import tubo

ADERECO = dict(slot="mao", ponto="maoE", nome="Pincel", pegada="punho", cores=["#c9303c", "#ccd4e6", "#2f6bff"])


def modelar(m):
    t = lambda nome, zs, rs, c: m.colocar(tubo(m, nome, [(0, 0, -z) for z in zs], rs, c, 10))
    return [
        t("Cabo", [-0.34, -0.32, -0.05, 0.2, 0.38], [0.012, 0.03, 0.045, 0.05, 0.036], 0),
        t("Virola", [0.37, 0.38, 0.53, 0.54], [0.04, 0.05, 0.056, 0.05], 1),
        t("Cerdas", [0.53, 0.6, 0.72, 0.84, 0.9], [0.05, 0.072, 0.07, 0.036, 0.006], 2),
    ]
