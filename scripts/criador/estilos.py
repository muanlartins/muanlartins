#!/usr/bin/env python3
"""The creator's styles: a ready-made look (clothes, their colours and props) the editor puts on in one click.

    python3 scripts/criador/estilos.py [<kit>]

Writes `estilos` into <kit>/catalogo.json: [{ id, nome, pecas: { <slot>: { id, cores } } }]. Putting a style on
(criador.tsx) replaces its clothes and takes the props it has none for off, keeping the body, the face and the hair
(the person's). The first four are the four ready-made characters (elenco.js's PADROES) made of the kit's parts:
their props come from them (aderecos.py), their clothes are the kit's closest. Every part named must be in the
catalogue (the script refuses otherwise), so run it after pecas.py and aderecos.py, then miniaturas.py for the
pictures (`estilo-<id>.webp`).
"""
import json, pathlib, sys

KIT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path.home() / ".local/share/muanlartins/criador/kit")

# TODO(Luan): the names are drafts.
ESTILOS = {
    "mamae-noel": dict(nome="Mamãe Noel", manter=["orelhas"], pecas={
        "cima": ("vestido-de-inverno", ["#ab3046", "#fff1dd", "#573937"]),
        "baixo": ("calca", ["#523746", "#523746"]), "pes": ("tenis", ["#533d40", "#382d34"]),
        "pescoco": ("pelerine", ["#f6ebd7", "#dfb75c"]), "oculos": ("oculos-redondos", ["#b08d4e"])}),
    "cozinheiro": dict(nome="Cozinheiro", pecas={
        "cima": ("manga-longa", ["#f2f2ee", "#e03131"]), "baixo": ("calca", ["#2b2f38", "#2b2f38"]),
        "pes": ("tenis", ["#2b2f38", "#f2f2ee"]), "chapeu": ("chapeu-cozinheiro", ["#f4f5f7"]),
        "pescoco": ("lenco-pescoco", ["#e03131"]), "mao": ("espatula", ["#c08b5c", "#8a5a36"])}),
    "pescadora": dict(nome="Pescadora", pecas={
        "cima": ("camiseta", ["#3f6fb5", "#f2f2ee"]), "baixo": ("bermuda", ["#c9b48a", "#c9b48a"]),
        "pes": ("tenis", ["#f2f2ee", "#3f6fb5"]), "oculos": ("oculos-redondos", ["#b5462b"]),
        "mao": ("vara-de-pesca", ["#8a5a36", "#ff9f43", "#f4f5f7"])}),
    "pirata": dict(nome="Pirata", pecas={
        "cima": ("regata", ["#f2f2ee", "#2f3442"]), "baixo": ("calca", ["#3b2a20", "#3b2a20"]),
        "pes": ("tenis", ["#2b2f38", "#2b2f38"]), "chapeu": ("bandana-pirata", ["#e03131"]),
        "orelhas": ("argolas", ["#ffd23f"])}),
    "skatista": dict(nome="Skatista", pecas={
        "cima": ("camiseta-gola-v", ["#2b2f38", "#ff5c9a"]), "baixo": ("bermuda", ["#5b6b8c", "#5b6b8c"]),
        "pes": ("tenis", ["#f2f2ee", "#ff5c9a"]), "chapeu": ("bone", ["#ff5c9a", "#f4f5f7"]),
        "orelhas": ("fone-microfone", ["#f4f5f7", "#001447"]), "mao": ("skate", ["#ffd23f", "#2b2f38"])}),
    # 2026-12-10, from the parts there are (TODO(Luan): which stay, and the list once lote 3 brings more)
    "arquibancada": dict(nome="Arquibancada", pecas={
        "cima": ("camiseta", ["#002fa7", "#f2f2ee"]), "baixo": ("calca", ["#24364f", "#24364f"]),
        "pes": ("tenis", ["#f2f2ee", "#002fa7"]), "chapeu": ("bone", ["#f4f5f7", "#002fa7"]),
        "pescoco": ("lenco-pescoco", ["#002fa7"])}),
    "gamer": dict(nome="Gamer", pecas={
        "cima": ("manga-longa", ["#2b2f38", "#3fd0ff"]), "baixo": ("calca", ["#1f2430", "#1f2430"]),
        "pes": ("tenis", ["#2b2f38", "#3fd0ff"]), "oculos": ("oculos-redondos", ["#17181d"]),
        "orelhas": ("fone-microfone", ["#2b2f38", "#3fd0ff"])}),
    "praia": dict(nome="Praia", pecas={
        "cima": ("regata", ["#ffd23f", "#f2f2ee"]), "baixo": ("bermuda", ["#4fa3b8", "#4fa3b8"]),
        "pes": ("tenis", ["#f2f2ee", "#4fa3b8"]), "chapeu": ("bandana-pirata", ["#ff5c9a"]),
        "orelhas": ("argolas", ["#e0b23c"]), "costas": ("skate-costas", ["#4fa3b8", "#2b2f38"])}),
}


# Approved face overlays. The first slot carries the shell. Only its matching
# details come off with it, even if the wearer has customised other slots.
MASCARAS = {
    "personagem": {
        "kevin": ("chapeu", "oculos", "face"),
        "stuart": ("chapeu", "oculos", "face"),
        "bob-minion": ("chapeu", "oculos", "face"),
        "otto": ("chapeu", "oculos", "face"),
        "capitao-pinguim": ("chapeu", "face"),
        "kowalski": ("chapeu", "face"),
        "rico-pinguim": ("chapeu", "face"),
        "recruta": ("chapeu", "face"),
        "groot": ("chapeu", "oculos"),
        "rocket": ("chapeu", "oculos"),
        "30f93a09eb": ("face", "oculos"),  # Sr. Su keeps his hat.
        "perry": ("orelhas", "face"),
        "patrick-estrela": ("chapeu", "face"),
        "plankton": ("chapeu",),
        "torrada-coroada": ("face", "oculos"),
    },
    "figurino": {
        "vader": ("chapeu",),
        "inosuke": ("chapeu",),
        "senhor-das-estrelas": ("face",),
    },
}


def mascaras(bases):
    por_id = {b["id"]: b["receita"]["pecas"] for b in bases}
    grupos = {}
    for tipo, membros in MASCARAS.items():
        for personagem, (slot, *detalhes) in membros.items():
            pecas = por_id[personagem]
            principal = pecas[slot]["id"]
            if principal in grupos:
                sys.exit(f"{principal}: máscara repetida")
            grupos[principal] = dict(tipo=tipo, base=personagem, slot=slot,
                                     cobreCabelo=tipo == "personagem" or personagem == "inosuke",
                                     detalhes={s: pecas[s]["id"] for s in detalhes})
    return grupos


def main():
    caminho = KIT / "catalogo.json"
    cat = json.loads(caminho.read_text())
    # A saved K1 names individual parts, even after a preset changes. Keep the old
    # recipes as migration data only and retire the seven non-standard parts.
    anteriores = json.loads(pathlib.Path(__file__).with_name("receitas-anteriores.json").read_text())
    retiradas = {"cadeira-de-rodas"} | {
        p["id"] for r in anteriores.values() for p in r["pecas"].values()
        if r["pecas"].get("cima", {}).get("id", "").startswith("traje-de-")
        and p["id"].startswith(("mascara-de-", "traje-de-"))
    }
    cat["pecas"] = [p for p in cat["pecas"] if p["id"] not in retiradas]
    for p in cat["pecas"]:
        if set(p.get("tags", [])) & {"assento", "traje-integral", "mascara-integral"}:
            sys.exit(f'{p["id"]}: peça incompatível com o corpo Klein Toon Chibi')
    cat["anteriores"] = anteriores
    slot_de = {p["id"]: p["slot"] for p in cat["pecas"]}
    estilos = []
    for id_, e in ESTILOS.items():
        pecas = {}
        for slot, (peca, cores) in e["pecas"].items():
            if slot_de.get(peca) != slot:
                sys.exit(f"{id_}: a peça {peca} não está no catálogo no slot {slot}")
            pecas[slot] = {"id": peca, "cores": cores}
        estilos.append({"id": id_, "nome": e["nome"], "pecas": pecas, **({"manter": e["manter"]} if "manter" in e else {})})
    bases = json.loads(pathlib.Path(__file__).with_name("bases.json").read_text())
    for base in bases:
        if "pronto" in base:
            arquivo = pathlib.Path(__file__).with_name("prontos") / (base.pop("pronto") + ".json")
            base["receita"] = json.loads(arquivo.read_text())
        receita = base["receita"]
        for slot, p in receita["pecas"].items():
            if slot_de.get(p["id"]) != ("mao" if slot == "mao2" else slot):
                sys.exit(f"{base['nome']}: {p['id']} indisponível em {slot}")
        for camada, opcoes in cat["rosto"].items():
            escolha = receita["rosto"].get(camada, [])
            ids = {o["id"] for o in opcoes}
            for id_ in escolha if isinstance(escolha, list) else [escolha]:
                if id_ not in ids:
                    sys.exit(f"{base['nome']}: {id_} indisponível em {camada}")
    cat["mascaras"] = mascaras(bases)
    cat["bases"] = bases
    cat["estilos"] = estilos
    caminho.write_text(json.dumps(cat, ensure_ascii=False, indent=1))
    print(f"ok {len(estilos)} estilos em {caminho}")


if __name__ == "__main__":
    main()
