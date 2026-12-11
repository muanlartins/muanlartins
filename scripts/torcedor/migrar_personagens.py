#!/usr/bin/env python3
"""The migration to made-to-measure characters, as a dry run: whose profile gets a character written, and how everyone
else will be drawn.

    python3 scripts/torcedor/migrar_personagens.py <pasta do elenco> [--fontes <pasta>] [--saida plano.json]

<pasta do elenco> is the art's active cast (catalogo.json: `padrao`, `especiais`, `nomes`; personagens/<id>/).
--fontes is a snapshot of the profiles (aparencias.json: login → aparencia; logins.json: the logins), by default the
migration's `fontes/` beside the cast folder. Nothing is written to any profile: it prints the counts and writes the
plan, each login with what it has now (`antes`), what it gets (`depois`) and why, which is also the way back
(`dar_personagem.py --plano plano.json --desfazer`). Applying it to the real profiles is Luan's call, a separate step.

The rules (Luan's call, 2026-12-08, the handoff HANDOFF-CLAUDE-ELENCO-ATIVO.md):
  1. only the four `especiais` are written: each login gets its character;
  2. nobody else is written: whoever has no character of their own is drawn as one of `padroes`, picked from the
     login on every reading (public/stream/torcedor3d/elenco.js), never a copy in their profile;
  3. a profile whose saved character they may not use (unpublished, or someone else's special) is listed
     (`foraDoElenco`): it shows their default.
Every character in the cast must have its package (torcedor.glb, cabeca.glb, personagem.json, folha.json, bola.webp),
and the cast must be the site's (elenco.js's ELENCO and PADRAO).
"""
import argparse, json, os, re, subprocess, sys
from collections import Counter

ID = re.compile(r"^[a-z0-9]{4,16}$")
PACOTE = ("torcedor.glb", "cabeca.glb", "personagem.json", "folha.json", "bola.webp")
ELENCO_JS = os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../public/stream/torcedor3d/elenco.js")


def elenco_do_site():
    """elenco.js's PADROES and ESPECIAIS, read by Node itself."""
    js = f"import(process.argv[1]).then(E => console.log(JSON.stringify({{padroes: E.PADROES, especiais: E.ESPECIAIS}})))"
    r = json.loads(subprocess.run(["node", "-e", js, os.path.abspath(ELENCO_JS)], capture_output=True, text=True, check=True).stdout)
    return r["padroes"], r["especiais"]


def padrao_de(login):
    js = "import(process.argv[1]).then(E => console.log(E.padraoDe(process.argv[2])))"
    return subprocess.run(["node", "-e", js, os.path.abspath(ELENCO_JS), login], capture_output=True, text=True, check=True).stdout.strip()


def planejar(pasta, fontes):
    cat = json.load(open(f"{pasta}/catalogo.json"))
    aparencias = json.load(open(f"{fontes}/aparencias.json")) if fontes else {}
    logins = json.load(open(f"{fontes}/logins.json")) if fontes else []
    padroes = cat.get("padroes") or [cat["padrao"]]
    elenco = set(padroes) | set(cat["especiais"].values())

    def salvo(login):
        a = aparencias.get(login)
        return a.get("personagem") if isinstance(a, dict) else None

    plano = {login.lower(): {"antes": salvo(login.lower()), "depois": pid, "motivo": "especial"} for login, pid in cat["especiais"].items()}
    padroes_site, especiais_site = elenco_do_site()
    dono = {pid: l for l, pid in especiais_site.items()}
    exibe = lambda login, tem: tem if tem in padroes_site or dono.get(tem) == login else padrao_de(login)
    exibidos, fora = Counter(), []
    for login in sorted(set(logins) | set(plano)):
        tem = plano[login]["depois"] if login in plano else salvo(login)
        if isinstance(tem, str) and ID.match(tem) and exibe(login, tem) != tem: fora.append(login)
        exibidos[exibe(login, tem)] += 1
    faltam = {i: sem for i in sorted(elenco) if (sem := [f for f in PACOTE if not os.path.exists(f"{pasta}/personagens/{i}/{f}")])}
    divergencias = []
    if set(padroes_site) != set(padroes): divergencias.append(f"padrões: site {padroes_site}, catálogo {padroes}")
    if especiais_site != {l.lower(): i for l, i in cat["especiais"].items()}: divergencias.append(f"especiais: site {especiais_site}, catálogo {cat['especiais']}")
    return {
        "elenco": pasta, "padroes": padroes, "plano": plano,
        "exibidos": {f"{cat['nomes'].get(i, i)} ({i})": n for i, n in exibidos.most_common()},
        "foraDoElenco": fora, "pacotesIncompletos": faltam, "divergencias": divergencias,
    }


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("elenco")
    ap.add_argument("--fontes")
    ap.add_argument("--saida")
    a = ap.parse_args()
    pasta = os.path.abspath(a.elenco)
    fontes = a.fontes or os.path.join(os.path.dirname(pasta), "fontes")
    if not os.path.exists(f"{fontes}/aparencias.json"): fontes = None
    r = planejar(pasta, fontes)
    print(f"Gravações: {len(r['plano'])} (só os especiais)")
    for login, p in r["plano"].items(): print(f"  {login}: {p['antes'] or '—'} → {p['depois']}")
    print(f"Como cada um aparece ({'instantâneo ' + fontes if fontes else 'sem instantâneo de perfis'}):")
    for nome, n in r["exibidos"].items(): print(f"  {n:3d}  {nome}")
    if r["foraDoElenco"]: print(f"Salvaram um personagem fora do elenco (aparecem como o padrão): {', '.join(r['foraDoElenco'])}")
    for i, sem in r["pacotesIncompletos"].items(): print(f"FALTA no pacote {i}: {', '.join(sem)}")
    for d in r["divergencias"]: print(f"DIVERGE do site: {d}")
    if a.saida:
        json.dump(r, open(a.saida, "w"), ensure_ascii=False, indent=1)
        print(f"Plano em {a.saida}")
    sys.exit(1 if r["pacotesIncompletos"] or r["divergencias"] else 0)


if __name__ == "__main__":
    main()
