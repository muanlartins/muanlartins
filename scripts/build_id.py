#!/usr/bin/env python3
"""Give a static build an id taken from its own JS, after the fact.

Next.js writes a random build id into every page (`"b":"…"` in each .html and .txt) and names the folder
`_next/static/<id>/` after it, so every release changed every page and S3 got the whole site again. CI builds with a
placeholder id instead (BUILD_ID_PROVISORIO, see next.config.ts) and this swaps it for a hash of everything else under
`_next/static`, whose chunk names are hashes of their content: a release whose code didn't change gets the same id as
the one before, so its pages come out byte for byte the same and only the pages that did change are uploaded
(publicar_s3.py); a release that changed the code gets a new id, which is how Next.js tells a page open since before
to reload instead of mixing old and new code.

    BUILD_ID_PROVISORIO=… pnpm build && python3 scripts/build_id.py out

It refuses (and CI stops) if the placeholder isn't where it should be or turns up inside a hashed chunk, whose
content must never change under the same name.
"""

import hashlib
import os
import re
import sys


def main():
    pasta = sys.argv[1] if len(sys.argv) > 1 else "out"
    provisorio = os.environ.get("BUILD_ID_PROVISORIO", "")
    if not re.fullmatch(r"[A-Za-z0-9_-]{16,64}", provisorio):
        sys.exit("BUILD_ID_PROVISORIO: 16 to 64 letters, digits, - or _")
    estatico = os.path.join(pasta, "_next", "static")
    if not os.path.isdir(os.path.join(estatico, provisorio)):
        sys.exit(f"{estatico}/{provisorio} is missing: was the build made with BUILD_ID_PROVISORIO?")

    h = hashlib.sha256()
    for raiz, dirs, arquivos in os.walk(estatico):
        dirs.sort()
        if os.path.relpath(raiz, estatico).split(os.sep)[0] == provisorio:
            continue
        for nome in sorted(arquivos):
            caminho = os.path.join(raiz, nome)
            with open(caminho, "rb") as f:
                conteudo = f.read()
            if provisorio.encode() in conteudo:
                sys.exit(f"the placeholder id is inside {caminho}, a file named by its content: refusing")
            h.update(os.path.relpath(caminho, estatico).encode() + b"\0" + hashlib.md5(conteudo).digest())
    definitivo = h.hexdigest()[: len(provisorio)]

    trocados = 0
    for raiz, _, arquivos in os.walk(pasta):
        for nome in arquivos:
            caminho = os.path.join(raiz, nome)
            with open(caminho, "rb") as f:
                conteudo = f.read()
            if provisorio.encode() in conteudo:
                with open(caminho, "wb") as f:
                    f.write(conteudo.replace(provisorio.encode(), definitivo.encode()))
                trocados += 1
    if not trocados:
        sys.exit("the placeholder id is in no page: did Next.js change where it writes the build id?")
    os.rename(os.path.join(estatico, provisorio), os.path.join(estatico, definitivo))
    print(f"build id {definitivo} in {trocados} files")


if __name__ == "__main__":
    main()
