#!/usr/bin/env python3
"""Puts characters on the site: zips their folders to a prerelease, which personagens.yml copies to the bucket.

    python3 scripts/torcedor/publicar_personagens.py padroes            # the four defaults and December's hats
    python3 scripts/torcedor/publicar_personagens.py especiais          # the specials (elenco.js ESPECIAIS)
    python3 scripts/torcedor/publicar_personagens.py kit                # the creator's kit (scripts/criador/README.md)
    python3 scripts/torcedor/publicar_personagens.py <nome> <id> [<id>…] # any characters, as personagens-<nome>
    … --ver                                                              # only lists what would go

The files are the local site's (public/personagens/<id>/, gitignored: links into Codex's package), never git's: about
3 MB a character. Each release is the prerelease personagens-<nome>, made as a draft, given the zip and published,
which runs .github/workflows/personagens.yml; an existing one gets the zip again and the workflow by hand. The copy
adds to the bucket's pt/personagens/ and deletes nothing, so a release carries only its own characters.
A file whose name has a "+" stays out: S3 reads "+" in a path as a space, and the site asks for none of them.
"""
import argparse, json, os, re, subprocess, sys, tempfile, zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PASTA = ROOT / "public" / "personagens"
ELENCO_JS = ROOT / "public" / "stream" / "torcedor3d" / "elenco.js"
PACOTE = ("torcedor.glb", "cabeca.glb", "personagem.json", "folha.json", "bola.webp")
# the creator's kit: the mannequin, the moves, the catalogue (and its parts in pecas/, the editor's pictures in miniaturas/)
PACOTE_KIT = ("base.glb", "base.json", "acoes.glb", "movimentos.glb", "catalogo.json")


def elenco():
    js = "import(process.argv[1]).then(E => console.log(JSON.stringify({padroes: E.PADROES, especiais: E.ESPECIAIS})))"
    out = subprocess.run(["node", "-e", js, str(ELENCO_JS)], capture_output=True, text=True, check=True).stdout
    return json.loads(out)


def arquivos(pasta):
    """A folder's files, by their path inside it; the kit's subfolders (pecas/, miniaturas/) too."""
    for f in sorted(pasta.iterdir()):
        if f.is_file() and "+" not in f.name:
            yield f, f.name
        elif f.is_dir() and pasta.name == "kit":
            for g in sorted(f.iterdir()):
                if g.is_file() and "+" not in g.name:
                    yield g, f"{f.name}/{g.name}"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("nome", help="padroes, especiais, or a name for the release of the ids given")
    ap.add_argument("ids", nargs="*")
    ap.add_argument("--ver", action="store_true")
    a = ap.parse_args()
    if not re.fullmatch(r"[a-z0-9-]+", a.nome):
        sys.exit(f"name: lowercase letters, digits and dashes only ({a.nome})")
    e = elenco()
    pastas = {"padroes": [*e["padroes"], "acessorios"], "especiais": list(e["especiais"].values()), "kit": ["kit"]}.get(a.nome, a.ids)
    if not pastas:
        sys.exit("which characters? padroes, especiais, or a name followed by ids")
    faltam = []
    for p in pastas:
        d = PASTA / p
        if not d.is_dir():
            faltam.append(f"{p}: no folder")
        elif p != "acessorios":
            faltam += [f"{p}: no {f}" for f in (PACOTE_KIT if p == "kit" else PACOTE) if not (d / f).is_file()]
    if faltam:
        sys.exit("incomplete:\n  " + "\n  ".join(faltam))
    tag = f"personagens-{a.nome}"
    total = 0
    for p in pastas:
        fs = list(arquivos(PASTA / p))
        total += sum(f.stat().st_size for f, _ in fs)
        print(f"{p}: {len(fs)} files")
    print(f"{tag}: {total / 1e6:.1f} MB")
    if a.ver:
        return
    gh = lambda *x, **k: subprocess.run(["gh", *x], cwd=ROOT, check=True, **k)
    with tempfile.TemporaryDirectory() as tmp:
        z = Path(tmp) / f"{tag}.zip"
        with zipfile.ZipFile(z, "w", zipfile.ZIP_STORED) as out:
            for p in pastas:
                for f, nome in arquivos(PASTA / p):
                    out.write(f, f"{p}/{nome}")
        existe = subprocess.run(["gh", "release", "view", tag], cwd=ROOT, capture_output=True).returncode == 0
        if not existe:
            gh("release", "create", tag, "--prerelease", "--draft", "--title", f"Personagens: {a.nome}",
               "--notes", f"Os personagens {', '.join(pastas)} (scripts/torcedor/publicar_personagens.py), copiados pro site por personagens.yml.")
        gh("release", "upload", tag, str(z), "--clobber")
    if not existe:
        gh("release", "edit", tag, "--draft=false")  # published: personagens.yml copies it
    else:
        gh("workflow", "run", "personagens.yml", "--ref", "main", "-f", f"tag={tag}")
    print(f"{tag} published; personagens.yml copies it to /personagens/")


if __name__ == "__main__":
    main()
