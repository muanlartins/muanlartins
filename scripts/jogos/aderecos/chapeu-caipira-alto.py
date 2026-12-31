# The same hat for whoever's head is a prop itself (a sponge, a hood, a helmet): smaller, up on top of it.
import importlib.util
from pathlib import Path

spec = importlib.util.spec_from_file_location("chapeu", Path(__file__).with_name("chapeu-caipira.py"))
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)
ADERECO = {**base.ADERECO, "slot": "orelhas", "nome": "Chapéu de palha desfiado (alto)", "cabelo": "pousa"}


def modelar(m):
    return base.forma(m, sobe=0.5, k=0.8)
