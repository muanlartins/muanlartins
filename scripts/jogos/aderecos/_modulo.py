"""The creator's shapes (scripts/criador/aderecos/_formas.py) for the games' own props."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "criador" / "aderecos"))
from _formas import angulos, oval, secoes, tubo  # noqa: E402,F401
