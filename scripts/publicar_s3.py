#!/usr/bin/env python3
"""Publish a folder of the build to the site's bucket, sending only what changed.

`aws s3 sync` decides by size and date, and every CI checkout and build gives every file a new date, so it sent the
whole site on every release (~2,600 PUTs, most of November's S3 bill). This compares each file's MD5 with the
object's ETag (an S3 single-part upload's ETag is its MD5; CI raises the CLI's multipart threshold so every file of
ours is one part), uploads only the ones that differ through one `aws s3 cp --recursive`, and with --delete removes
the objects the build no longer has. A file whose content didn't change keeps its object, metadata included.

    publicar_s3.py out-pt/_next/static s3://BUCKET/pt/_next/static --cache-control "public, max-age=31536000, immutable"
    publicar_s3.py out-pt s3://BUCKET/pt --delete --exclude _next/static/ --exclude musicas/ --cache-control "..."

--exclude takes path prefixes relative to the folder, left alone on both sides (never uploaded, never deleted).
--dry-run only prints what it would do (it still lists the bucket, which needs read access).
"""

import argparse
import hashlib
import json
import os
import shutil
import subprocess
import sys
import tempfile


def aws(*args, input=None):
    return subprocess.run(["aws", *args], check=True, text=True, capture_output=True, input=input).stdout


def md5(path):
    h = hashlib.md5()
    with open(path, "rb") as f:
        for bloco in iter(lambda: f.read(1 << 20), b""):
            h.update(bloco)
    return h.hexdigest()


def main():
    p = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    p.add_argument("pasta")
    p.add_argument("destino", help="s3://bucket/prefix")
    p.add_argument("--cache-control", required=True)
    p.add_argument("--exclude", action="append", default=[])
    p.add_argument("--delete", action="store_true")
    p.add_argument("--dry-run", action="store_true")
    a = p.parse_args()

    if not a.destino.startswith("s3://"):
        sys.exit("destino: s3://bucket/prefix")
    bucket, _, prefixo = a.destino[5:].partition("/")
    prefixo = prefixo.strip("/") + "/"
    fora = lambda rel: any(rel.startswith(e) for e in a.exclude)

    locais = {}
    for raiz, _, arquivos in os.walk(a.pasta):
        for nome in arquivos:
            caminho = os.path.join(raiz, nome)
            rel = os.path.relpath(caminho, a.pasta).replace(os.sep, "/")
            if not fora(rel):
                locais[rel] = caminho

    listado = aws("s3api", "list-objects-v2", "--bucket", bucket, "--prefix", prefixo,
                  "--query", "Contents[].[Key,ETag]", "--output", "json")
    remotos = {k[len(prefixo):]: e.strip('"') for k, e in (json.loads(listado) or [])}
    remotos = {rel: e for rel, e in remotos.items() if rel and not fora(rel)}

    enviar = sorted(rel for rel, c in locais.items() if remotos.get(rel) != md5(c))
    apagar = sorted(rel for rel in remotos if rel not in locais) if a.delete else []
    print(f"{a.destino}: {len(locais)} arquivos, {len(enviar)} a enviar, {len(apagar)} a apagar")
    for rel in enviar[:20]:
        print(f"  enviar {rel}")
    if len(enviar) > 20:
        print(f"  … e mais {len(enviar) - 20}")
    for rel in apagar[:20]:
        print(f"  apagar {rel}")
    if len(apagar) > 20:
        print(f"  … e mais {len(apagar) - 20}")
    if a.dry_run:
        return

    if enviar:
        with tempfile.TemporaryDirectory() as tmp:
            for rel in enviar:
                alvo = os.path.join(tmp, rel)
                os.makedirs(os.path.dirname(alvo), exist_ok=True)
                shutil.copyfile(locais[rel], alvo)
            subprocess.run(["aws", "s3", "cp", tmp, f"s3://{bucket}/{prefixo}", "--recursive", "--only-show-errors",
                            "--cache-control", a.cache_control], check=True)
    for i in range(0, len(apagar), 1000):
        lote = {"Objects": [{"Key": prefixo + rel} for rel in apagar[i:i + 1000]], "Quiet": True}
        aws("s3api", "delete-objects", "--bucket", bucket, "--delete", json.dumps(lote))


if __name__ == "__main__":
    main()
