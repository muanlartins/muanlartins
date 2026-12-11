from math import cos, pi, sin
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))
from _formas import oval, secoes, tubo

ADERECO = dict(slot="orelhas", nome="Fone com microfone", cores=["#f4f5f7", "#001447"],
               ponto="topo", cabelo="contorna")


def modelar(m):
    # Seção achatada com cantos chanfrados. A fita passa de uma têmpora à outra.
    perfil = [(-.035, -.080), (-.024, -.108), (.024, -.108), (.035, -.080),
              (.035, .080), (.024, .108), (-.024, .108), (-.035, .080)]
    aneis = []
    for i in range(33):
        a = pi * i / 32
        aneis.append([((1.085 + dr) * cos(a), .185 + dy, -.94 + (1.01 + dr) * sin(a))
                      for dr, dy in perfil])
    partes = [secoes(m, "Arco", aneis)]
    for s in [-1, 1]:
        partes.extend([oval(m, "Almofada", (s * 1.025, .20, -1.04), (.13, .27, .225), 1),
                       oval(m, "Concha", (s * 1.12, .20, -1.04), (.15, .26, .23)),
                       oval(m, "Botão", (s * 1.253, .20, -1.04), (.026, .119, .10), 1, 16, 6)])
    haste = [(1.19, .05, -1.09), (1.22, -.11, -1.18), (1.14, -.37, -1.33),
             (.98, -.61, -1.42), (.74, -.80, -1.46), (.44, -.91, -1.46)]
    partes.extend([tubo(m, "Haste", haste, [.032] * len(haste), 1, guia=(0, 0, 1)),
                   oval(m, "Microfone", haste[-1], (.123, .070, .062), 1, 16, 6)])
    return [m.colocar(p) for p in partes]
