"""The creator's shapes (scripts/criador/aderecos/_formas.py) for the VIP box's own props, exported as the creator's are:

    P=~/.local/share/muanlartins/camarote/pecas     # kit/catalogo.json ({"pecas": []}) and molde/ (the creator's)
    blender -b --factory-startup --python scripts/criador/adereco.py -- $P/kit oculos-escuros binoculo --de scripts/camarote/aderecos
    cp $P/kit/pecas/*.glb public/stream/camarote/      # and their entries into public/stream/camarote/pecas.json
"""
import sys
from math import copysign, cos, pi, sin
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "criador" / "aderecos"))
from _formas import oval, secoes, tubo  # noqa: E402,F401


def torno(m, nome, x, perfil, cor=0, n=24):
    """Turned round an axis along y at (x, 0): perfil is [(radius, y)], from the face outwards."""
    return secoes(m, nome, [[(x + r * cos(2 * pi * i / n), y, r * sin(2 * pi * i / n)) for i in range(n)] for r, y in perfil], cor)


def quina(v, e=.62):
    return copysign(abs(v) ** e, v)
