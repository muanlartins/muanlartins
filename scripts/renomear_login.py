#!/usr/bin/env python3
"""A viewer changed their Twitch login: the repo's own records follow them, as the APIs already did.

The Σ API moves everything of theirs by itself (infra/sigma/renomear.mjs, by their Twitch id), and the profile and Pix
APIs with it. What the repo keeps by login doesn't move by itself: the matches they played (content/matches, what their
page on the site lists), the lives' and videos' data, the in-game names that are theirs (public/stream/aliados.json, or
the dock and the after-live keep tagging the old login), their special character (public/stream/torcedor3d/elenco.js,
which the profile API also reads), and the screens' sample data. Duolingo's duoiinggoo → duolinggoo (2026-12-17) did
just that: the APIs had him whole, the site and the docks didn't.

Changed, as in the APIs: only a value that is exactly the old login (a "quoted" string, or an object's key), never a
text that only shows the name as it was ("Time duoiinggoo", a chapter's title). The after-lives' render scripts and
reels (scripts/efeitos, scripts/roteiros) were made with the name of their day and stay as they are.

    python3 scripts/renomear_login.py <old> <new>            # what would change
    python3 scripts/renomear_login.py <old> <new> --apply    # change it
"""

import argparse
import re
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
LOGIN = re.compile(r"^[a-z0-9_]{1,25}$")
# Where the repo names viewers by login.
ONDE = [("content", ("*.json",)), ("public/stream", ("*.json", "*.js", "*.html"))]


def arquivos():
    for pasta, padroes in ONDE:
        for padrao in padroes:
            yield from sorted((RAIZ / pasta).rglob(padrao))


def trocar(texto: str, de: str, para: str) -> tuple[str, int]:
    # A quoted value or key ("de", 'de'), or a JS object's bare key (de: ...).
    citado = re.compile(rf"""(["'`]){re.escape(de)}\1""")
    chave = re.compile(rf"(?<![\w$.\-/@#]){re.escape(de)}(?=\s*:)")
    texto, a = citado.subn(lambda m: f"{m[1]}{para}{m[1]}", texto)
    texto, b = chave.subn(para, texto)
    return texto, a + b


def main():
    p = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    p.add_argument("de")
    p.add_argument("para")
    p.add_argument("--apply", action="store_true")
    a = p.parse_args()
    de, para = a.de.lower().lstrip("@"), a.para.lower().lstrip("@")
    if not (LOGIN.match(de) and LOGIN.match(para)) or de == para:
        sys.exit("Dois logins da Twitch, diferentes.")
    total = 0
    for f in arquivos():
        texto = f.read_text(encoding="utf-8")
        if de not in texto:
            continue
        novo, n = trocar(texto, de, para)
        if n:
            total += n
            print(f"{f.relative_to(RAIZ)}: {n}")
            if a.apply:
                f.write_text(novo, encoding="utf-8")
        resto = novo.count(de)
        if resto:
            print(f"  (fica: {resto} em textos que mostram o nome como era)")
    print(f"{total} trocas{'' if a.apply else ' (nada mudou: --apply pra trocar)'}")


if __name__ == "__main__":
    main()
