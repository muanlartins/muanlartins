"""Prepare the hat bodies for adereco.py in the kit's working directory."""
import argparse
import sys
from pathlib import Path
HERE = Path(__file__).resolve().parent

sys.path.insert(0, str(HERE.parent))
from pagina import IMPORTS, rodar

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("kit", type=Path)
    kit = parser.parse_args().kit.expanduser().resolve()
    js = (HERE / "mini.js").read_text()
    dados = rodar(f'<!doctype html><head>{IMPORTS}</head><script type="module">{js}</script>', kit)
    (kit.parent / "carros.json").write_text(dados)
