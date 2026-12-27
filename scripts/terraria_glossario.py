"""Terraria's glossary: what the guide names, in a card (Luan, 2026-12-07: reading "num altar do mal do mundo" he
couldn't tell what that was; he wanted to rest the pointer on a name and see it, or open its page, without the site
becoming the wiki). Every name the guide marks (a `Name`'s `en="…"`, a stage summary's `en: "…"`, content/terraria.ts)
gets the game's own words for it and how it's had, and nothing more: the depth stays in the wiki, one link away.

  uv run --no-project --with dnfile --with json5 python3 -I scripts/terraria_glossario.py          (a dry run)
  uv run --no-project --with dnfile --with json5 python3 -I scripts/terraria_glossario.py --apply

Where each part comes from:
  the installed game (1.4.6, read-only, never run): the names in Portuguese and the text the game shows for each, from
  Terraria.exe's embedded Localization files: an item's tooltip, a creature's bestiary entry, a buff's description, a
  biome's or an invasion's bestiary text, a block's map name;
  terraria.wiki.gg's data tables (Cargo, the 1.4.5 PC numbers; CC BY-SA): an item's recipes (Recipes), the creatures
  that drop it (Drops, Classic's), who sells it and whether it's found in chests (Items' tags), its damage or defense.
  The answers are cached in ~/.local/share/muanlartins/terraria-extract/wiki/ (a week); --fresh asks again.

What it writes: content/terraria-glossario.json, `termos` by the guide's English name (what the game calls it, its text,
recipes, drops, sellers, the guide's pages that name it) and `nomes`, the Portuguese of every other name a card shows (an
ingredient, a station, a creature). The guide's own notes on a term (the places and ideas the game has no text for)
are written by hand in content/terraria-glossario.ts, not here. Then scripts/terraria_arte.py, which also reads this
file, draws the icons the cards need.
"""

import hashlib
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

import dnfile
import json5

TERRARIA = Path("/mnt/c/Program Files (x86)/Steam/steamapps/common/Terraria")
ROOT = Path(__file__).resolve().parent.parent
GUIDE = ROOT / "components/site/terraria/guia"
OUT = ROOT / "content/terraria-glossario.json"
CACHE = Path.home() / ".local/share/muanlartins/terraria-extract"
API = "https://terraria.wiki.gg/api.php"
# A generic client name: the wiki asks bots to say what they are, not who runs them.
AGENT = "Mozilla/5.0 (compatible; terraria-guide-glossary)"

# The guide's names that are a set, a group or the wiki's name for a thing the game names otherwise: what stands for them.
SAME = {
    "Teleportation Pylon": "Forest Pylon",
    "Pylons": "Forest Pylon",
    "Locked Gold Chest": "Gold Chest",
    "Nebula Pillar": "Nebula Pillar",
}
# The guide's names for a block of the world that the game also has as an item of the same name (an altar, an orb,
# the bulb): the card speaks of the block, by its map name.
BLOCKS = {"Demon Altar": "DemonAltar", "Crimson Altar": "CrimsonAltar", "Shadow Orb": "ShadowOrb", "Crimson Heart": "CrimsonHeart", "Plantera's Bulb": "PlanterasBulb", "Larva": "Larva", "Lihzahrd Altar": "LihzahrdAltar"}
# The guide's places and events by their bestiary key (Bestiary_Biomes, _Events, _Invasions), where the names differ.
PLACES = {"Jungle Temple": "TheTemple", "Dungeon": "TheDungeon", "Jungle": "Jungle", "Snow biome": "Snow", "Goblin Army": "Goblins", "Underworld": "TheUnderworld"}
# Bosses the bestiary writes about under another piece's key.
BOSSES = {"Moon Lord": "MoonLordCore", "The Twins": "Retinazer"}
# Groups of creatures or chests the wiki lists a drop under.
GROUPS = {"Mimics": "Mímicos", "Slimes": "Geleias", "Ghouls": "Carniçais", "Gold Chest (Dungeon)": "Baú de Ouro trancado (Calabouço)", "Placed Bottle": "Garrafa no chão", "Any Stone Block": "Qualquer Bloco de Pedra"}
# The game's damage classes, as the cards say them.
DAMAGE = {"Melee": "corpo a corpo", "Ranged": "à distância", "Magic": "mágico", "Summon": "de invocação", "Throwing": "de arremesso"}
# A recipe group the wiki writes as "Any …": how the card says it.
ANY = {
    "Any Wood": "Qualquer Madeira",
    "Any Iron Bar": "Barra de Ferro ou de Chumbo",
    "Any Copper Bar": "Barra de Cobre ou de Estanho",
    "Any Silver Bar": "Barra de Prata ou de Tungstênio",
    "Any Gold Bar": "Barra de Ouro ou de Platina",
    "Any Cobalt Bar": "Barra de Cobalto ou de Paládio",
    "Any Mythril Bar": "Barra de Mithril ou de Oricalco",
    "Any Adamantite Bar": "Barra de Adamantita ou de Titânio",
    "Any Demonite Bar": "Barra de Demonita ou de Carminita",
    "Any Sand": "Qualquer Areia",
    "Any Pressure Plate": "Qualquer Placa de Pressão",
    "Any Butterfly": "Qualquer Borboleta",
    "Any Firefly": "Qualquer Vagalume",
    "Any Bird": "Qualquer Pássaro",
    "Any Scorpion": "Qualquer Escorpião",
    "Any Squirrel": "Qualquer Esquilo",
    "Any Bug": "Qualquer Inseto",
    "Any Duck": "Qualquer Pato",
    "Any Fragment": "Qualquer Fragmento",
    "Any Turtle": "Qualquer Tartaruga",
    "Any Jungle Bug": "Qualquer Inseto da Selva",
    "Any Snail": "Qualquer Caracol",
    "Any Fruit": "Qualquer Fruta",
    "Any Balloon": "Qualquer Balão",
    "Any Cloud Balloon": "Qualquer Balão de Nuvem",
    "Any Tombstone": "Qualquer Lápide",
    "Any Dragonfly": "Qualquer Libélula",
    "Any Golf Ball": "Qualquer Bola de Golfe",
    "Any Lavafly": "Qualquer Vagalume de Lava",
    "Any Shellphone": "Qualquer Concha",
    "Any Ice Block": "Qualquer Bloco de Gelo",
}
# A station that isn't an item: its name in the cards. The wiki's "Demon Altar" is either altar, its "Iron Anvil" either anvil.
STATIONS = {
    "By Hand": "à mão",
    "Demon Altar": "Altar Demoníaco ou Altar de Carmim",
    "Iron Anvil": "Bigorna de Ferro ou de Chumbo",
    "Mythril Anvil": "Bigorna de Mithril ou de Oricalco",
    "Adamantite Forge": "Forja de Adamantita ou de Titânio",
    "Water": "perto da água",
    "Lava": "perto da lava",
    "Honey": "perto do mel",
    "Shimmer": "jogando no Brilho",
    "Ecto Mist": "na névoa do Cemitério",
    "Snow Biome": "na Neve",
    "Placed Bottle only": "Garrafa no chão",
    "Table and Chair": "Mesa e Cadeira",
}


def game_text() -> dict:
    """Every Localization section of the game, by language ("en-US", "pt-BR"), cached by the executable's size and date."""
    exe = TERRARIA / "Terraria.exe"
    stat = exe.stat()
    cached = CACHE / "cache" / f"texto-{stat.st_size}-{int(stat.st_mtime)}.json"
    if cached.exists():
        return json.loads(cached.read_text())
    out: dict = {"en-US": {}, "pt-BR": {}}
    for res in dnfile.dnPE(str(exe)).net.resources:
        name = str(res.name)
        for lang in out:
            if name.startswith(f"Terraria.Localization.Content.{lang}") and name.endswith(".json"):
                for section, entries in json5.loads(bytes(res.data).decode("utf-8-sig")).items():
                    if isinstance(entries, dict):
                        out[lang].setdefault(section, {}).update(entries)
    cached.parent.mkdir(parents=True, exist_ok=True)
    cached.write_text(json.dumps(out, ensure_ascii=False))
    return out


def resolve(text: str, lang: dict, depth: int = 0) -> str:
    """The game's text as it shows it: its references to other entries filled in, its colour tags and blanks taken out."""
    def ref(m):
        section, _, key = m.group(1).partition(".")
        found = lang.get(section, {}).get(key)
        return resolve(found, lang, depth + 1) if isinstance(found, str) and depth < 4 else ""

    text = re.sub(r"\{\$([A-Za-z_]+\.[A-Za-z0-9_.]+)\}", ref, text)
    text = re.sub(r"\[c/[0-9A-Fa-f]+:([^\]]*)\]", r"\1", text)
    text = re.sub(r"\[i(?:/[^:\]]*)?:\d+\]", "", text)
    lines = [line.strip() for line in text.split("\n")]
    # A line with a number the game fills in at play ({0}) means nothing on its own.
    return "\n".join(line for line in lines if line and not re.search(r"\{\d\}|\{[A-Za-z]+\}", line))


def guide_terms() -> tuple[dict[str, set[str]], dict[str, str]]:
    """The names the guide marks, with the pages that name each and the Portuguese the guide uses most for it."""
    pages: dict[str, set[str]] = {}
    labels: dict[str, dict[str, int]] = {}
    for f in sorted(GUIDE.glob("*.tsx")):
        source = f.read_text()
        for en in re.findall(r'\ben(?:=|: )"([^"]+)"', source):
            pages.setdefault(en, set()).add(f.stem)
        for en, label in re.findall(r'<Name en="([^"]+)">([^<{]+)</Name>', source):
            labels.setdefault(en, {}).setdefault(label.strip(), 0)
            labels[en][label.strip()] += 1
    for en in re.findall(r'\b(?:en|art): "([^"]+)"', (ROOT / "content/terraria.ts").read_text()):
        pages.setdefault(en, set())
    usual = {en: max(counts, key=counts.get) for en, counts in labels.items()}
    return pages, usual


def cargo(table: str, fields: str, where_field: str, names: list[str], fresh: bool) -> list[dict]:
    """A Cargo table's rows for these names, 40 at a time, cached (a week) so a rerun asks the wiki nothing."""
    rows = []
    folder = CACHE / "wiki"
    folder.mkdir(parents=True, exist_ok=True)
    for start in range(0, len(names), 40):
        chunk = names[start : start + 40]
        key = f"{table}-{hashlib.sha1(json.dumps([fields, where_field, chunk]).encode()).hexdigest()[:16]}.json"
        cached = folder / key
        if cached.exists() and not fresh and time.time() - cached.stat().st_mtime < 7 * 86400:
            rows += json.loads(cached.read_text())
            continue
        listed = ",".join('"' + n.replace('"', "") + '"' for n in chunk)
        query = {"action": "cargoquery", "format": "json", "tables": table, "fields": fields, "where": f"{where_field} IN ({listed})", "limit": "500"}
        request = urllib.request.Request(f"{API}?{urllib.parse.urlencode(query)}", headers={"User-Agent": AGENT})
        with urllib.request.urlopen(request, timeout=60) as response:
            data = json.loads(response.read())
        if "error" in data:
            sys.exit(f"The wiki refused a {table} query: {data['error'].get('info', data['error'])}")
        found = [r["title"] for r in data.get("cargoquery", [])]
        cached.write_text(json.dumps(found))
        rows += found
        time.sleep(1)
    return rows


def plain(markup: str) -> str:
    """A wiki link's target, from the markup a Drops row keeps its creature in."""
    m = re.search(r"\[\[([^|\]]+)", markup)
    return (m.group(1) if m else re.sub(r"<[^>]+>", "", markup)).strip()


def chance(rate: str) -> tuple[str, float] | None:
    """The wiki's rate as the cards say it ("1 em 24", "33%") and its value to rank by; None for a rate that isn't
    Classic's (Expert or Master only, a secret seed's)."""
    m = re.search(r'class="m-normal[^"]*">([^<]*)<', rate)
    if m:
        rate = m.group(1)
    elif "Expert Mode|" in rate or "Master Mode|" in rate or "worlds)" in rate:
        return None
    rate = re.sub(r"<[^>]+>", " ", rate.split("<br")[0])
    rate = re.sub(r"\(\s*\(?[A-Za-z\"].*$", "", rate).strip()
    m = re.match(r"(\d+)/(\d+)(?:\s*\(([\d.]+)%\))?$", rate)
    if m:
        top, bottom = int(m.group(1)), int(m.group(2))
        value = float(m.group(3)) if m.group(3) else 100 * top / bottom
        return (f"1 em {bottom}" if top == 1 else f"{top} em {bottom}"), value
    m = re.match(r"([\d.]+)%", rate)
    if m:
        value = float(m.group(1))
        shown = f"{value:.0f}" if value >= 10 or value == int(value) else f"{value:.2g}".replace(".", ",")
        return f"{shown}%", value
    return None


def main():
    apply, fresh = "--apply" in sys.argv, "--fresh" in sys.argv
    text = game_text()
    en, pt = text["en-US"], text["pt-BR"]
    pages, usual = guide_terms()

    # The game's names by English, per section, to their keys.
    def index(section: str) -> dict[str, str]:
        return {value: key for key, value in en.get(section, {}).items() if isinstance(value, str)}

    items, npcs, buffs = index("ItemName"), index("NPCName"), index("BuffName")
    biomes, objects = index("Bestiary_Biomes"), index("MapObject")
    invasions = index("Bestiary_Invasions")
    events = index("Bestiary_Events")

    def name_pt(name: str) -> str | None:
        """Any name's Portuguese, as the game has it."""
        name = SAME.get(name, name)
        for section, found in (("ItemName", items), ("NPCName", npcs), ("BuffName", buffs), ("MapObject", objects), ("Bestiary_Biomes", biomes), ("Bestiary_Invasions", invasions), ("Bestiary_Events", events)):
            if name in found:
                return pt.get(section, {}).get(found[name])
        return None

    terms: dict[str, dict] = {}
    for term in sorted(pages):
        if "/" in term:
            continue
        look = SAME.get(term, term)
        entry: dict = {"paginas": sorted(pages[term])}
        if look in BLOCKS:
            entry |= {"tipo": "lugar", "pt": pt["MapObject"].get(BLOCKS[look])}
        elif look in items:
            key = items[look]
            entry |= {"tipo": "item", "pt": pt["ItemName"].get(key)}
            said = resolve(pt.get("ItemTooltip", {}).get(key, ""), pt)
            if said:
                entry["texto"] = said
        elif look in npcs or look in BOSSES:
            # A boss in pieces shares its name (the Eater's head, body and tail): the piece the bestiary writes about.
            keys = [BOSSES[look]] if look in BOSSES else [k for k, v in en["NPCName"].items() if v == look]
            flavor = [k for k in keys if pt.get("Bestiary_FlavorText", {}).get(f"npc_{k}")]
            key = (flavor or keys)[0]
            entry |= {"tipo": "npc", "pt": pt["NPCName"].get(key)}
            said = resolve(pt.get("Bestiary_FlavorText", {}).get(f"npc_{key}", ""), pt)
            if said:
                entry["texto"] = said
        elif look in buffs:
            key = buffs[look]
            entry |= {"tipo": "buff", "pt": pt["BuffName"].get(key)}
            said = resolve(pt.get("BuffDescription", {}).get(key, ""), pt)
            if said:
                entry["texto"] = said
        elif look in PLACES or look in biomes or f"The {look}" in biomes or look in events or look in invasions:
            key = PLACES.get(look) or biomes.get(look) or biomes.get(f"The {look}") or events.get(look) or invasions[look]
            said_pt = next((pt[s][key] for s in ("Bestiary_Biomes", "Bestiary_Events", "Bestiary_Invasions") if key in pt.get(s, {})), None)
            entry |= {"tipo": "evento" if key in events.values() or key in invasions.values() else "lugar", "pt": said_pt}
            flavour = pt.get("Bestiary_BiomeText", {})
            # A place the bestiary names twice (the Hallow): whichever of its keys has a text.
            keys = [key] + [k for k, v in en.get("Bestiary_Biomes", {}).items() if v == look]
            said = resolve(next((flavour[f"biome_{k}"] for k in keys if f"biome_{k}" in flavour), ""), pt)
            if said:
                entry["texto"] = said
        elif look in objects:
            entry |= {"tipo": "lugar", "pt": pt["MapObject"].get(objects[look])}
        else:
            entry["tipo"] = "outro"
        if not entry.get("pt"):
            entry["pt"] = usual.get(term, term)
        terms[term] = entry

    # The wiki's tables, for the items.
    item_names = sorted({SAME.get(t, t) for t, e in terms.items() if e["tipo"] == "item"})
    recipes = cargo("Recipes", "result,amount,station,args,version,legacy", "result", item_names, fresh)
    drops = cargo("Drops", "item,name,quantity,rate,normal", "item", item_names, fresh)
    facts = cargo("Items", "name,type,damage,damagetype,defense,tag,listcat", "name", item_names, fresh)

    by_result: dict[str, list] = {}
    for row in recipes:
        version = row.get("version") or ""
        if (version and "desktop" not in version) or row.get("legacy") == "1":
            continue
        ingredients = []
        for part in (row.get("args") or "").split("^"):
            name, _, amount = part.partition("¦")
            name = name.split("#")[0].strip()
            if name:
                ingredients.append([name, int(amount) if amount.strip().isdigit() else 1])
        recipe = {"estacao": row.get("station") or "By Hand", "itens": ingredients}
        if row.get("amount") and row["amount"] != "1":
            recipe["n"] = int(row["amount"]) if row["amount"].isdigit() else row["amount"]
        if recipe not in by_result.setdefault(row["result"], []):
            by_result[row["result"]].append(recipe)
    # Two recipes that differ in one ingredient (the gold or the platinum crown) are one, with that ingredient as "A|B".
    for result, found in by_result.items():
        merged: list = []
        for recipe in found:
            for other in merged:
                if other["estacao"] == recipe["estacao"] and len(other["itens"]) == len(recipe["itens"]) and other.get("n") == recipe.get("n"):
                    diff = [i for i, (a, b) in enumerate(zip(other["itens"], recipe["itens"])) if a != b]
                    if len(diff) == 1 and other["itens"][diff[0]][1] == recipe["itens"][diff[0]][1]:
                        other["itens"][diff[0]][0] += "|" + recipe["itens"][diff[0]][0]
                        break
            else:
                merged.append(recipe)
        by_result[result] = merged
    by_drop: dict[str, list] = {}
    for row in drops:
        if row.get("normal") == "0":
            continue
        source, odds = plain(row.get("name") or ""), chance(row.get("rate") or "")
        if source.startswith("seed:"):
            continue
        if source and odds and not any(d[0] == source for d in by_drop.setdefault(row["item"], [])):
            by_drop[row["item"]].append([source, *odds])
    by_item = {row["name"]: row for row in facts}

    referenced: set[str] = set()
    for term, entry in terms.items():
        if entry["tipo"] != "item":
            continue
        look = SAME.get(term, term)
        if look in by_result:
            entry["receitas"] = by_result[look][:3]
            for recipe in entry["receitas"]:
                referenced.update(part for name, _ in recipe["itens"] for part in name.split("|"))
                referenced.update(part.strip() for part in recipe["estacao"].split(" and "))
        if look in by_drop:
            # The likeliest first; the cards show a few.
            ranked = [[source, shown] for source, shown, _ in sorted(by_drop[look], key=lambda d: -d[2])]
            entry["solta"] = ranked[:4]
            if len(ranked) > 4:
                entry["maisFontes"] = len(ranked) - 4
            referenced.update(source for source, _ in entry["solta"])
        row = by_item.get(look)
        if row:
            tags = (row.get("tag") or "").split("^")
            sellers = sorted({tag.split(":", 1)[1] for tag in tags if tag.startswith("vendor:")})
            if sellers:
                entry["vende"] = sellers
                referenced.update(sellers)
            if "loot" in tags or "loot items" in (row.get("listcat") or "").split("^"):
                entry["baus"] = True
            if row.get("damage"):
                entry["dano"] = row["damage"] + (f" {DAMAGE[row['damagetype']]}" if row.get("damagetype") in DAMAGE else "")
            if row.get("defense"):
                entry["defesa"] = row["defense"]

    names: dict[str, str] = {}
    for name in sorted(referenced):
        if name in terms:
            continue
        said = ANY.get(name) or STATIONS.get(name) or GROUPS.get(name) or name_pt(name)
        if said:
            names[name] = said
    for station, said in STATIONS.items():
        names.setdefault(station, said)

    kinds: dict[str, int] = {}
    for entry in terms.values():
        kinds[entry["tipo"]] = kinds.get(entry["tipo"], 0) + 1
    unnamed = sorted(n for n in referenced if n not in terms and n not in names)
    silent = sorted(t for t, e in terms.items() if not any(k in e for k in ("texto", "receitas", "solta", "vende", "baus")))
    print(f"{len(terms)} names: {kinds}; {len(names)} other names in the cards.")
    print(f"Without text or a source ({len(silent)}): {', '.join(silent)}")
    if unnamed:
        print(f"Names the game has no Portuguese for ({len(unnamed)}): {', '.join(unnamed)}")
    if apply:
        OUT.write_text(json.dumps({"termos": terms, "nomes": names}, ensure_ascii=False, indent=1) + "\n")
        print(f"Wrote {OUT.relative_to(ROOT)}.")


if __name__ == "__main__":
    main()
