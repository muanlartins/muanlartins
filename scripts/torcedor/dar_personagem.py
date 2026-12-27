#!/usr/bin/env python3
"""Gives someone a made-to-measure character, as Luan does on their page: the profile API's /canal/torcedor/<login>.

    python3 scripts/torcedor/dar_personagem.py <login> <P1:id | id | K1:receita>      gives it (their badge and note: a gift)
    python3 scripts/torcedor/dar_personagem.py <login> --desfazer        back to what they had
    python3 scripts/torcedor/dar_personagem.py --plano plano.json        the migration's plan (migrar_personagens.py):
                                                                         every login whose character changes, no badge
    python3 scripts/torcedor/dar_personagem.py --plano plano.json --desfazer    the plan undone

The art's pipeline calls the first one as it publishes a character made for someone. Their fan's other choices stay
(the editor's look, team, line, stickers, celebration); undoing puts back the character they had, unless they've
changed it since.

It talks to the local API (http://localhost:8131, infra/perfil/local/servidor.mjs) unless told otherwise: the real
profiles take `--api <the real API's URL>` and the stream's key in CHAVE, on purpose, and that's Luan's call.
"""
import argparse, json, os, re, sys, urllib.error, urllib.request

LOCAL = "http://localhost:8131"
ID = re.compile(r"(?:^|P1:)([a-z0-9]{4,16})$", re.I)
LOGIN = re.compile(r"^[a-z0-9_]{1,25}$")


def pedir(api, chave, metodo, login, corpo=None):
    req = urllib.request.Request(f"{api}/canal/torcedor/{login}", method=metodo, headers={"x-chave": chave, "content-type": "application/json"},
                                 data=json.dumps(corpo).encode() if corpo is not None else None)
    try:
        with urllib.request.urlopen(req, timeout=20) as r:
            return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read() or b"{}")


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("login", nargs="?")
    ap.add_argument("codigo", nargs="?")
    ap.add_argument("--desfazer", action="store_true")
    ap.add_argument("--plano")
    ap.add_argument("--api", default=LOCAL)
    a = ap.parse_args()
    api = a.api.rstrip("/")
    chave = os.environ.get("CHAVE") or ("local" if api == LOCAL else None)
    if not chave: sys.exit("A API real pede a chave da live em CHAVE.")

    if a.plano:
        plano = json.load(open(a.plano))["plano"]
        pedidos = [(l, p["depois"]) for l, p in plano.items() if p.get("depois") and p.get("antes") != p["depois"]]
    else:
        if not a.login or not LOGIN.match(a.login.lower()): sys.exit("login?")
        if a.desfazer: pedidos = [(a.login.lower(), None)]
        else:
            codigo = (a.codigo or "").strip()
            if re.fullmatch(r"K1:[A-Za-z0-9_-]{8,6000}", codigo):
                pedidos = [(a.login.lower(), codigo)]
            else:
                m = ID.search(codigo)
                if not m: sys.exit("Esse código de personagem não abriu.")
                pedidos = [(a.login.lower(), m.group(1).lower())]

    falhas = 0
    for login, pid in pedidos:
        if a.desfazer: st, r = pedir(api, chave, "DELETE", login)
        else: st, r = pedir(api, chave, "PUT", login, {"personagem": pid, "origem": "migracao" if a.plano else "presente"})
        ok = st == 200 or (a.desfazer and st == 404)
        falhas += not ok
        print(f"{'ok ' if ok else 'ERRO'} {login}: " + ((r.get("aparencia") or {}).get("personagem") or ("(receita)" if (r.get("aparencia") or {}).get("receita") else "(padrão)") if st == 200 else f"{st} {r.get('erro', '')}"))
    print(f"{len(pedidos) - falhas} de {len(pedidos)} em {api}")
    sys.exit(1 if falhas else 0)


if __name__ == "__main__":
    main()
