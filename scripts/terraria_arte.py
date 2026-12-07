"""Terraria's guide in pictures (Luan, 2026-12-07: "faltaram imagens e elementos visuais nos guias"; the sprites come
from the installed game, his call): every item, NPC, buff and boss the guide names, as the game draws it, read-only
from the installed game into public/terraria/ with content/terraria-arte.json, which the guide's `Name` and `Boss`, the
trail and the world map read.

  uv run --no-project --with dnfile --with json5 --with pillow python3 scripts/terraria_arte.py          (a dry run)
  uv run --no-project --with dnfile --with json5 --with pillow python3 scripts/terraria_arte.py --apply

What it reads, all from the installed game (never written to):
  Terraria.exe's metadata, never run: the ids by internal name (ItemID, NPCID, BuffID's constants), the game's own
  English text (its embedded Localization files) to find a name's internal name, and Main.npcFrameCount (a static
  array the compiler keeps as a data blob) to cut an NPC's sheet into frames;
  Content/Images' XNB textures (Item_<id>, NPC_<id>, Buff_<id>, NPC_Head_Boss_<n>, the bestiary's composed portraits
  UI/Bestiary/NPCs/NPC_<id>), converted to PNG by scripts/terraria_xnb.mjs (xnb.js, installed outside the repository:
  `npm install --prefix ~/.local/share/muanlartins/terraria-extract xnb@1.3.0-a`).

The names are every `en="…"` (a Name or a Termo), every name the glossary's cards show (content/terraria-glossario.json) and `en: "…"` (a stage summary) of components/site/terraria/guia/*.tsx and every `en:`/`art:` of content/terraria.ts,
found in the game's text as a boss's map head first (HEADS), then an item, an NPC, a buff (ALIASES for the guide's names that aren't one, like an
armour set). A boss's inline icon is its map head (HEADS). What it writes:
  public/terraria/icones/<kind>-<id>.png   the icon, an NPC's first frame, cut to what's drawn
  public/terraria/chefes/<slug>.png        a boss's portrait (PORTRAITS): its frames one under the other, cut alike
  content/terraria-arte.json              `icons` by English name ({ src, w, h }) and `portraits` ({ src, w, h, frames })
A name the game doesn't have is listed and left without a picture. Cache: ~/.local/share/muanlartins/terraria-extract/.
"""

import json
import re
import shutil
import struct
import subprocess
import sys
from pathlib import Path

import dnfile
import json5
from PIL import Image

TERRARIA = Path("/mnt/c/Program Files (x86)/Steam/steamapps/common/Terraria")
IMAGES = TERRARIA / "Content/Images"
ROOT = Path(__file__).resolve().parent.parent
CACHE = Path.home() / ".local/share/muanlartins/terraria-extract/cache"
OUT = ROOT / "public/terraria"
MAP = ROOT / "content/terraria-arte.json"

# The guide's names that aren't an item, an NPC or a buff of the game, by what stands for them (None: no picture).
ALIASES = {
    "Beetle armor": "Beetle Helmet",
    "Crystal Assassin armor": "Crystal Assassin Hood",
    "Shroomite armor": "Shroomite Headgear",
    "Spectre armor": "Spectre Hood",
    "Tiki armor": "Tiki Mask",
    "Pylons": "Forest Pylon",
    "Teleportation Pylon": "Forest Pylon",
    # A place by its block: the Temple by its brick.
    "Jungle Temple": "Lihzahrd Brick",
    "Locked Gold Chest": "Gold Chest",
    "Goblin Army": "Goblin Battle Standard",
    "Frost Legion": "Snow Globe",
    "Martian Madness": "head:9",
    "The Twins": "head:15",
    "Celestial Pillars": "head:27",
    "Drunk": "Tipsy",
    "Sharknado": None,  # Duke Fishron's attack, not the Tempest Staff's minion the game names so too
}

# The bosses' heads as the map draws them (Content/Images/NPC_Head_Boss_<n>), by the NPC's internal name.
HEADS = {
    "KingSlime": 7,
    "EyeofCthulhu": 0,
    "EaterofWorldsHead": 2,
    "BrainofCthulhu": 23,
    "QueenBee": 14,
    "SkeletronHead": 19,
    "Deerclops": 39,
    "WallofFlesh": 22,
    "QueenSlimeBoss": 38,
    "TheDestroyer": 25,
    "Retinazer": 15,
    "Spazmatism": 20,
    "SkeletronPrime": 18,
    "Plantera": 11,
    "Golem": 5,
    "DukeFishron": 4,
    "HallowBoss": 37,
    "CultistBoss": 24,
    "LunarTowerSolar": 27,
    "LunarTowerVortex": 28,
    "LunarTowerNebula": 29,
    "LunarTowerStardust": 30,
    "MoonLordCore": 8,
    "MoonLordHead": 8,
    "MartianSaucerCore": 9,
}

# Each boss's portrait on its sheet (`Boss`), by the guide's English: an NPC's frames (`npc`, which frames, and how
# many columns and rows its sheet has, where the game counts them in its code), the bestiary's composed portrait of a boss in pieces (`bestiario`), several side by
# side (`lado`), or its map head made bigger (`cabeca`) where the game composes it in its shaders.
PORTRAITS = {
    "King Slime": {"npc": "KingSlime", "coroa": "Extra_39"},
    "Eye of Cthulhu": {"npc": "EyeofCthulhu", "frames": (0, 3)},
    "Eater of Worlds": {"bestiario": "EaterofWorldsHead"},
    "Brain of Cthulhu": {"npc": "BrainofCthulhu", "frames": (0, 4)},
    "Queen Bee": {"npc": "QueenBee", "frames": (4, 8)},
    "Skeletron": {"npc": "SkeletronHead", "frames": (0, 1)},
    "Deerclops": {"npc": "Deerclops", "colunas": 5, "filas": 5, "frames": (0, 5)},
    "Wall of Flesh": {"bestiario": "WallofFlesh"},
    "Queen Slime": {"cabeca": "QueenSlimeBoss"},
    "The Destroyer": {"bestiario": "TheDestroyer"},
    "The Twins": {"lado": ["Retinazer", "Spazmatism"]},
    "Skeletron Prime": {"bestiario": "SkeletronPrime"},
    "Plantera": {"npc": "Plantera", "frames": (0, 4)},
    "Golem": {"bestiario": "Golem"},
    "Duke Fishron": {"npc": "DukeFishron", "frames": (0, 6)},
    "Empress of Light": {"cabeca": "HallowBoss"},
    "Lunatic Cultist": {"npc": "CultistBoss", "frames": (0, 1)},
    "Celestial Pillars": {"metade": True, "lado": ["LunarTowerSolar", "LunarTowerNebula", "LunarTowerVortex", "LunarTowerStardust"]},
    "Moon Lord": {"bestiario": "MoonLordCore"},
}

# Items the game animates (Main.itemAnimations, set in its code): how many frames their icon's sheet holds.
ITEM_FRAMES = {
    "SoulofLight": 4, "SoulofNight": 4, "SoulofFlight": 4, "SoulofFright": 4, "SoulofMight": 4, "SoulofSight": 4,
}


def read_game(exe: Path) -> dict:
    """The ids, the English names and the NPCs' frame counts, from the executable's metadata (cached by its size and date)."""
    stat = exe.stat()
    cached = CACHE / f"jogo-{stat.st_size}-{int(stat.st_mtime)}.json"
    if cached.exists():
        return json.loads(cached.read_text())
    pe = dnfile.dnPE(str(exe))
    md = pe.net.mdtables
    wanted = {"ItemID": "item", "NPCID": "npc", "BuffID": "buff"}
    owner = {}
    for t in md.TypeDef.rows:
        if str(t.TypeNamespace) == "Terraria.ID" and str(t.TypeName) in wanted:
            for ref in t.FieldList:
                owner[ref.row_index] = wanted[str(t.TypeName)]
    ids = {kind: {} for kind in wanted.values()}
    fields = md.Field.rows
    for c in md.Constant.rows:
        kind = owner.get(c.Parent.row_index) if c.Parent.table.name == "Field" else None
        fmt = {0x04: "<b", 0x05: "<B", 0x06: "<h", 0x07: "<H", 0x08: "<i"}.get(c.Type)
        if kind and fmt:
            raw = c.Value.value if hasattr(c.Value, "value") else c.Value
            ids[kind][str(fields[c.Parent.row_index - 1].Name)] = struct.unpack(fmt, bytes(raw))[0]
    english = {}
    for res in pe.net.resources:
        name = str(res.name)
        if name.startswith("Terraria.Localization.Content.en-US") and name.endswith(".json"):
            for section, entries in json5.loads(bytes(res.data).decode("utf-8-sig")).items():
                if section in ("ItemName", "NPCName", "BuffName") and isinstance(entries, dict):
                    english.setdefault(section, {}).update(entries)
    # Main.npcFrameCount's first values: the one blob of NPC-count ints that has the Eye's 6 and the King Slime's 6.
    count = max(ids["npc"].values()) + 1
    found = []
    for row in md.FieldRva.rows:
        off = pe.get_offset_from_rva(row.Rva)
        values = struct.unpack(f"<{count}i", pe.__data__[off : off + count * 4])
        if all(0 <= v <= 40 for v in values) and values[4] == 6 and values[50] == 6 and values.count(0) < 20:
            found.append(values)
    if len(found) != 1:
        sys.exit(f"Main.npcFrameCount: {len(found)} candidates in the executable; the reading needs another look.")
    game = {"ids": ids, "english": english, "npcFrames": list(found[0])}
    CACHE.mkdir(parents=True, exist_ok=True)
    cached.write_text(json.dumps(game))
    return game


def textures(paths: list[Path]) -> dict[Path, Path]:
    """Each XNB as a PNG in the cache (converted once per file)."""
    pngs = {p: CACHE / "png" / p.relative_to(IMAGES).with_suffix(".png") for p in paths}
    missing = [p for p, png in pngs.items() if not png.exists()]
    by_folder: dict[Path, list[Path]] = {}
    for p in missing:
        by_folder.setdefault(pngs[p].parent, []).append(p)
    for folder, files in by_folder.items():
        for i in range(0, len(files), 200):
            subprocess.run(["node", str(ROOT / "scripts/terraria_xnb.mjs"), str(folder), *map(str, files[i : i + 200])], check=True, stdout=subprocess.DEVNULL)
    return pngs


def trim(images: list[Image.Image]) -> list[Image.Image]:
    """Frames cut to the box of what any of them draws, so they stay aligned."""
    boxes = [im.getbbox() for im in images if im.getbbox()]
    box = (min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes))
    return [im.crop(box) for im in images]


def frames_of(sheet: Image.Image, count: int, columns: int = 1) -> list[Image.Image]:
    w, h = sheet.width // columns, sheet.height // count
    return [sheet.crop((0, i * h, w, (i + 1) * h - 2 if count > 1 else h)) for i in range(count)]


def names() -> list[str]:
    found = set()
    for f in sorted((ROOT / "components/site/terraria/guia").glob("*.tsx")):
        # A Name's `en="…"`, and a stage summary's `en: "…"`.
        found.update(re.findall(r'\ben(?:=|: )"([^"]+)"', f.read_text()))
    found.update(re.findall(r'\b(?:en|art): "([^"]+)"', (ROOT / "content/terraria.ts").read_text()))
    # The glossary's cards (scripts/terraria_glossario.py): an ingredient, a station, who drops or sells it; a group
    # ("Any Iron Bar", "A|B") by its first member.
    glossary = ROOT / "content/terraria-glossario.json"
    if glossary.exists():
        for name in json.loads(glossary.read_text())["nomes"]:
            found.add(name.removeprefix("Any "))
    return sorted(found)


def main():
    apply = "--apply" in sys.argv
    game = read_game(TERRARIA / "Terraria.exe")
    ids, frames = game["ids"], game["npcFrames"]
    # By English name, per kind. A boss's pieces share its name (the Moon Lord's hands and head): the one with a map head wins.
    by_english = {"item": {}, "npc": {}, "buff": {}}
    for section, kind in (("ItemName", "item"), ("NPCName", "npc"), ("BuffName", "buff")):
        for internal, text in game["english"].get(section, {}).items():
            if internal in ids[kind] and by_english[kind].get(text) not in HEADS:
                by_english[kind][text] = internal

    def resolve(name: str):
        """A boss's map head, else the item, the NPC or the buff of that name."""
        target = ALIASES.get(name, name)
        if target is None:
            return None
        if target.startswith("head:"):
            return ("head", int(target[5:]))
        npc = by_english["npc"].get(target)
        if npc in HEADS:
            return ("head", HEADS[npc])
        for kind in ("item", "npc", "buff"):
            # A variant of a creature (a slime of another colour) has a negative id and no picture of its own.
            if target in by_english[kind] and ids[kind][by_english[kind][target]] >= 0:
                return (kind, by_english[kind][target])
        return None

    def source(kind, ref) -> Path:
        if kind == "head":
            return IMAGES / f"NPC_Head_Boss_{ref}.xnb"
        prefix = {"item": "Item", "npc": "NPC", "buff": "Buff"}[kind]
        return IMAGES / f"{prefix}_{ids[kind][ref]}.xnb"

    wanted = {name: resolve(name) for name in names()}
    missing = sorted(name for name, ref in wanted.items() if not ref)
    refs = {ref for ref in wanted.values() if ref}
    needed = [source(*ref) for ref in refs]
    for spec in PORTRAITS.values():
        for npc in spec.get("lado", []) + [spec[k] for k in ("npc",) if k in spec]:
            needed.append(IMAGES / f"NPC_{ids['npc'][npc]}.xnb")
        if "bestiario" in spec:
            needed.append(IMAGES / f"UI/Bestiary/NPCs/NPC_{ids['npc'][spec['bestiario']]}.xnb")
        if "coroa" in spec:
            needed.append(IMAGES / f"{spec['coroa']}.xnb")
        if "cabeca" in spec:
            needed.append(IMAGES / f"NPC_Head_Boss_{HEADS[spec['cabeca']]}.xnb")
    needed = sorted(set(p for p in needed if p.exists()))
    print(f"{len(wanted)} names: {len(refs)} pictures, {len(missing)} without one")
    if missing:
        print("  without:", ", ".join(missing))
    if not apply:
        print("Dry run: --apply converts and writes.")
        return
    pngs = textures(needed)

    def icon(kind, ref) -> Image.Image:
        sheet = Image.open(pngs[source(kind, ref)]).convert("RGBA")
        if kind == "npc":
            return trim(frames_of(sheet, max(1, frames[ids["npc"][ref]])))[0]
        if kind == "item" and ITEM_FRAMES.get(ref, 1) > 1:
            return trim(frames_of(sheet, ITEM_FRAMES[ref]))[0]
        return trim([sheet])[0]

    shutil.rmtree(OUT / "icones", ignore_errors=True)
    shutil.rmtree(OUT / "chefes", ignore_errors=True)
    (OUT / "icones").mkdir(parents=True)
    (OUT / "chefes").mkdir(parents=True)
    icons, written = {}, {}
    for name, ref in sorted(wanted.items()):
        if not ref:
            continue
        kind, key = ref
        file = f"{'cabeca' if kind == 'head' else kind}-{key if kind == 'head' else ids[kind][key]}.png"
        if file not in written:
            im = icon(kind, key)
            # An NPC bigger than a line of text keeps no icon; one up to twice that is drawn at the art's own pixels
            # (the game doubles each one).
            if max(im.size) > 80:
                written[file] = None
                continue
            if max(im.size) > 40:
                im = im.resize((max(1, im.width // 2), max(1, im.height // 2)), Image.NEAREST)
            im.save(OUT / "icones" / file, optimize=True)
            written[file] = im.size
        if written[file]:
            w, h = written[file]
            icons[name] = {"src": f"/terraria/icones/{file}", "w": w, "h": h}

    portraits = {}
    for name, spec in PORTRAITS.items():
        if "npc" in spec:
            npc = ids["npc"][spec["npc"]]
            sheet = Image.open(pngs[IMAGES / f"NPC_{npc}.xnb"]).convert("RGBA")
            columns = spec.get("colunas", 1)
            first, count = spec.get("frames", (0, frames[npc]))
            rows = spec.get("filas", frames[npc])
            shown = frames_of(sheet, rows, columns)[first : first + count]
            if "coroa" in spec:  # the King Slime's crown, which the game draws over its top (Content/Images/Extra_39)
                crown = Image.open(pngs[IMAGES / f"{spec['coroa']}.xnb"]).convert("RGBA")
                crowned = []
                for frame in shown:
                    left, top, right, _ = frame.getbbox()
                    canvas = Image.new("RGBA", (frame.width, frame.height + crown.height))
                    canvas.paste(frame, (0, crown.height))
                    canvas.alpha_composite(crown, ((left + right - crown.width) // 2, top + crown.height - crown.height + 8))
                    crowned.append(canvas)
                shown = crowned
            shown = trim(shown)
        elif "bestiario" in spec:
            shown = trim([Image.open(pngs[IMAGES / f"UI/Bestiary/NPCs/NPC_{ids['npc'][spec['bestiario']]}.xnb"]).convert("RGBA")])
        elif "cabeca" in spec:
            head = trim([Image.open(pngs[IMAGES / f"NPC_Head_Boss_{HEADS[spec['cabeca']]}.xnb"]).convert("RGBA")])[0]
            shown = [head.resize((head.width * 3, head.height * 3), Image.NEAREST)]
        else:
            parts = []
            for internal in spec["lado"]:
                npc = ids["npc"][internal]
                parts.append(trim(frames_of(Image.open(pngs[IMAGES / f"NPC_{npc}.xnb"]).convert("RGBA"), frames[npc]))[0])
            gap = 12
            row = Image.new("RGBA", (sum(p.width for p in parts) + gap * (len(parts) - 1), max(p.height for p in parts)))
            x = 0
            for p in parts:
                row.paste(p, (x, row.height - p.height))
                x += p.width + gap
            shown = [row]
        if spec.get("metade"):  # big enough at the art's own pixels (the game doubles each one)
            shown = [im.resize((im.width // 2, im.height // 2), Image.NEAREST) for im in shown]
        w, h = shown[0].size
        strip = Image.new("RGBA", (w, h * len(shown)))
        for i, frame in enumerate(shown):
            strip.paste(frame, (0, i * h))
        slug = re.sub(r"[^a-z0-9]+", "-", name.lower()).strip("-")
        strip.save(OUT / "chefes" / f"{slug}.png", optimize=True)
        portraits[name] = {"src": f"/terraria/chefes/{slug}.png", "w": w, "h": h, "frames": len(shown)}

    MAP.write_text(json.dumps({"icons": icons, "portraits": portraits}, ensure_ascii=False, indent=1) + "\n")
    print(f"Wrote {len(icons)} icons ({sum(1 for v in written.values() if v)} files) and {len(portraits)} portraits.")


if __name__ == "__main__":
    main()
