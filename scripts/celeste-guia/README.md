# MuanlartinsGuia: the guide inside Celeste

An [Everest](https://everestapi.github.io/) code mod for Luan's Celeste (Steam, Everest 1.6696 on .NET 8), asked for on
2026-12-30 for the roadmap's "Os segredos": for him Celeste's difficulty is in getting through the rooms, not in
finding the ones with the missing hearts. It points at what his save still misses and changes nothing else: no level,
no physics, no save. It's apart from `../celeste-mod/` (the link to the stream), which stays a reporter only.

- **The compass**, in an A side: an arrow where the way leaves the screen, a ring on the item once it's in sight, and
  a card with how many rooms are left. By itself it takes the current checkpoint's section first (heart, tape and gems
  before strawberries), then the sections ahead, then the ones behind. **N** turns it on and off.
- **The map**, with **M** or "Mapa do que falta" in the pause menu: the chapter's rooms, her, what's missing and the way
  to the one picked, its trick and the checkpoint to start from. Confirm follows it (the compass stays on it until it's
  collected or the chapter is left).
- **The chapter's card**, while picking the checkpoint: what's still missing from each one.
- Mod options, "Guia do que falta": the compass, whether strawberries count, and the keys (a controller has none set).

Goldens, the winged golden, the moon berry and the B and C sides are left out: there, finishing the side is the thing.

## How it knows

- What's missing: `SaveData.Areas_Safe`, read twice a second, so a collected item goes away by itself.
- Where: the game's maps, through `MapData` (nothing of theirs is copied here).
- The checkpoint: the game's own (`checkpointID`, `CassetteCheckpointIndex`); for the hearts, `SECAO_DO_CORACAO`.
- The way (`src/Rotas.cs`): Dijkstra over 8×8 tiles across the rooms. **It knows walls, not moves**: which rooms to
  cross, never that a jump is possible. Key doors cost more, so ways around them win.
- The tricks (`src/Itens.cs`) come from the game's code and maps: `ForsakenCitySatellite.Code` (1),
  the room above `start` (2), `redBlocks` in 11-b's hidden tunnel and `ClutterDoor.IsLocked` (3), `WhiteBlock` (4), b-06's
  ceiling passage and b-14's `lockBlock` (5), `ReflectionHeartStatue` (6), `SummitGemManager` reading the save (7).

## Build and install

    scripts/celeste-guia/construir.sh                 # build and copy into the game's Mods/MuanlartinsGuia/
    scripts/celeste-guia/construir.sh --so-compilar   # build only

It loads on the game's next start. To take it out, delete `Mods/MuanlartinsGuia` by hand or disable it in Everest.

## Testing

Only in the isolated copy (`../celeste-tas/README.md`, its safety rules apply): build with
`-p:Teste=true -p:OutputPath=bin/Teste/`, put it in the copy's `Mods/`, and start the copy with `GUIA_TESTE=<folder>`.
`src/Teste.cs` makes up a save, takes pictures of every screen, presses the keys and writes `relatorio.txt`: every item
of every A side with the rooms from its checkpoint (`SEM CAMINHO` is a bug); `GUIA_CURTO=1` does only the menus. Take
the mod out of the copy afterwards, or its compass shows in the site's demonstrations. On 2026-12-30: all 175
strawberries, the hearts, tapes and gems had a way. No route was played by hand.
