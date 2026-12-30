import sys
from math import cos, pi, sin
from pathlib import Path

from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _modulo import angulos, secoes, tubo

# the grip runs along z through the fist (+z the index finger), the barrel towards the knuckles (+x)
ADERECO = dict(slot="mao", ponto="maoE", nome="Revólver", pegada="punho", cores=["#c9d2ea", "#5b341c", "#ffc94d"])
K = 1.25


# Quaternius's aim bends the wrist: this turn has the barrel point ahead and the grip hang down in that pose (measured
# on the mannequin in arma_mira: the character's front and up in the fist's frame)
FRENTE, CIMA = Vector((0.244, -0.635, -0.733)).normalized(), Vector((0.516, -0.555, 0.652))
LADO = CIMA.cross(FRENTE).normalized()
CIMA = FRENTE.cross(LADO)


def modelar(m):
    p = lambda *q: tuple((FRENTE * q[0] + LADO * q[1] + CIMA * q[2]) * K)
    t = lambda nome, ps, rs, cor=0, n=12: tubo(m, nome, [p(*x) for x in ps], [r * K for r in rs], cor, n, guia=LADO)
    partes = [
        t("Cabo", [(-0.075, 0, -0.15), (-0.035, 0, -0.09), (0.0, 0, -0.01), (0.0, 0, 0.06)], [0.05, 0.043, 0.036, 0.038], 1),
        t("Base", [(-0.085, 0, -0.165), (-0.073, 0, -0.147)], [0.05, 0.053], 2),
        t("Armação", [(-0.05, 0, 0.105), (-0.01, 0, 0.105), (0.17, 0, 0.105), (0.19, 0, 0.105)], [0.03, 0.05, 0.05, 0.04]),
        t("Tambor", [(0.025, 0, 0.11), (0.035, 0, 0.11), (0.135, 0, 0.11), (0.145, 0, 0.11)], [0.06, 0.074, 0.074, 0.06], 0, 12),
        t("Cano", [(0.17, 0, 0.135), (0.50, 0, 0.135), (0.50, 0, 0.135), (0.515, 0, 0.135)], [0.036, 0.033, 0.041, 0.041]),
        t("Boca", [(0.513, 0, 0.135), (0.518, 0, 0.135)], [0.022, 0.022], 1),
        t("Vareta", [(0.18, 0, 0.085), (0.38, 0, 0.09)], [0.018, 0.016]),
        t("Mira", [(0.485, 0, 0.165), (0.475, 0, 0.20)], [0.012, 0.007], 2, 6),
        t("Cão", [(-0.03, 0, 0.13), (-0.055, 0, 0.175), (-0.085, 0, 0.185)], [0.02, 0.014, 0.017], 0, 8),
        t("Guarda", [(0.09, 0, 0.06), (0.095, 0, 0.015), (0.06, 0, -0.01), (0.02, 0, 0.0)], [0.011] * 4, 2, 6),
        t("Gatilho", [(0.055, 0, 0.06), (0.062, 0, 0.022)], [0.01, 0.007], 0, 6),
    ]
    return [m.colocar(o) for o in partes]
