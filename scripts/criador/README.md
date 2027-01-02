# The character creator (Klein Toon Chibi)

Since 2026-12-10 (Luan) everyone on the stand is a character built on one mannequin, the **Klein Toon Chibi**: whoever
makes nothing is a plain default drawn from their login (all different, all "padrão"), whoever wants more builds theirs
on `/perfil` from fixed options (RPG-style) and free pieces. The identity, what makes it look like ours, is
[`brand/klein-toon-chibi.md`](../../brand/klein-toon-chibi.md). This file is how it works and how to add to it; agents
(Codex) read it before making a part, a face option or a character.

A character here is **data, not a model**: a recipe (a JSON, `public/stream/torcedor3d/receita.js`) of the mannequin's
sliders, a part per slot with its colours, a face option per layer and up to 12 free pieces. The site, OBS and the
oven build it in the browser from the **kit**, the mannequin and the parts made once in Blender by the scripts here.

## The pieces

| Where | What |
|---|---|
| `scripts/criador/preparar.py` | VRoid's CC0 female base (`Base_Female.vrm`) → `f.blend`: clothes and hair off, facing −Y, A pose. Once. |
| `scripts/criador/base.py` | `f.blend` → `base.glb` + `base.json`: the chibi head (1.7×) baked in, the body's and face's sliders as shape keys, the face's landmarks on the skin texture, each vertex's chain and coordinate (`comum.py`). Saves `base.blend` beside the kit for the parts' scripts. |
| `scripts/criador/acoes.py` | the moves (`acoes.glb`): a made-to-measure character's clips (today Leila's, an original) bound to the mannequin by bone name, only the hips' translation kept, the idle's arms lowered. |
| `scripts/criador/transferir.py`, `movimentos.json`, `ver_movimento.py` | the moves made by animators (`movimentos.glb`: walking, standing up and sitting down, a jump, sulking…): CC0 libraries' clips retargeted onto the mannequin in Blender, and the three-sided viewer to check one. How, and the rule (never key poses by hand), is [`ANIMACOES.md`](ANIMACOES.md). |
| `scripts/criador/pecas.py` | the clothes, each cut from the body's own skin (so it fits and follows the sliders): `pecas/<id>.glb` + its catalogue entry. |
| `scripts/criador/cabelos.py` | the hair styles, procedural (cap, locks, fringe, buns, curls) around the chibi head. |
| `scripts/criador/rosto.py` | the face options as data (`catalogo.json`'s `rosto`): eyes, irises, brows, lashes, noses, mouths, marks. |
| `scripts/criador/molde.py`, `adereco.py`, `prova.py`, `aderecos/` | the props (below): the mold with the body's points (from the runtime), each prop's script exported in its point's frame, its proof sheet. `pagina.py` runs a page of the runtime for them. |
| `scripts/criador/aderecos.py` | the old props, cut from the four ready-made characters, until each is remade on the mold. |
| `scripts/criador/estilos.py` | the styles: a ready-made look of clothes, colours and props (`catalogo.json`'s `estilos`), the four ready-made characters first. |
| `scripts/criador/miniaturas.py` | the editor's pictures of every option and style (below). |
| `public/stream/torcedor3d/receita.js` | the recipe's format, `normalizar`, the `K1:` code, `receitaPadrao` (the plain default) and the palettes. Shared with the profile API (`infra/perfil/receita.mjs` links it). |
| `public/stream/torcedor3d/kit.js` | builds a recipe in three.js: the parts on the skeleton, the skin hidden under them, the face's strokes painted on the skin, the free pieces, the sliders. |
| `public/stream/torcedor3d/personagem.js` | stages it as any character (`palco`, `fotos`, `montar`): a recipe goes wherever a character's id goes, by reference (below). |
| `components/site/profile/criador.tsx` | the editor on `/perfil` (Corpo, Rosto, Cabelo, Roupa, Adereços, Estilos, Sortear, codes). |
| `scripts/criador/exemplos/` | example recipes: `leila.json`, `neila.json` (Luan's mother and aunt, the channel's own: headset, elf ears, earrings and a necklace as free pieces). |
| `scripts/criador/prontos/` | the four ready-made characters as recipes, `<id>.json` (below: their ids are drawn as these). |
| `scripts/criador/receitas.py` | recipes (a JSON file, a `K1:` code, `KP:<login>`) drawn by the runtime, a row each: front, three quarters, profile, back and the stand's size; `--cor` a team's colour, `--natal` December's hat. |

## References: who is drawn as what

`elenco.js`'s `exibido(aparencia, login)` decides, everywhere (site, OBS, profile API):

1. `aparencia.personagem`, a published character they may use (the four ready-made ones, or their own special); a
   ready-made one is returned as its recipe (`PRONTOS`, below);
2. else `aparencia.receita`, a recipe they made, `"K1:<base64url of the JSON>"`;
3. else `"KP:<login>"`, their plain default, `receitaPadrao(login)`, never saved.

`K1:`/`KP:` refs pass wherever a character's id passes (`personagem.js`'s `carregar`, `fotos`, `palco`; the site's
`<Torcedor3D>`; the oven `fas3d-forno.js`, which bakes the stand's pictures in a worker). The regex is
`/^(K1:[A-Za-z0-9_-]{8,6000}|KP:[a-z0-9_]{1,25})$/`, repeated in `personagem.js`, `elenco.js` and `fas3d-forno.js`.
`PUT /eu` takes `receita` (a K1 code: stored canonical; `null` drops it; left out keeps it).

Since 2026-12-11 all eight former specials use the same mechanism. An equipped legacy id draws its recipe and opens
in the regular editor for its owner. The first edit moves it into their personal recipe on save. Everyone can start
from any of the eight under Estilos → Personagens famosos. Leila and Neila use the JSONs in `exemplos/`; the other six
use `prontos/<id>.json`. Only the four public defaults take a team shirt. Ship the kit for all eight.
For a small portrait use the `cabeca` frame. At up to 256 device pixels its internal lines are lighter. Objects held in a hand are outside the portrait. The podium still uses `inteiro`. For a recipe's marble, `personagem.js` captures the head in six directions from inside the skull. The outer surface along each direction paints the sphere with the face, hair, glasses and seasonal hat. Check the back of a bald head and the front of a layered fringe as it turns. The site, the OBS worker and its page fallback use the same map. Review the rendered ranking row and a ball at 22 px as well as an enlarged view.

New body traits and props belong in the shared catalogue. Livre on /perfil edits the primitives directly.

Frieren (`9pthekbh`) wears the catalogue's `vestido-de-maga`, `manto-de-maga` and folded boots. The dress carries the body morphs and the dark jacket bands. The open mantle, standing collar and garnet clasp share the neck attachment. The pointed ears, paired garnet earrings and lunar staff are independent catalogue pieces. The earrings use their own slot on the two ear anchors, so they can also be worn on the mannequin’s ordinary ears.

Jack Sparrow for `hartzws` uses `prontos/4a7697d9fd.json`. Its local preview is `/perfil#t=P1:4a7697d9fd`.
The [Academy's costume reference](https://www.oscars.org/sites/oscars/files/teachersguide-costumedesign-2015.pdf)
informed the three-cornered hat, headscarf, beaded hair and layered shirt. The six new catalogue parts are
`tricorne`, `cabelo-trancas-contas`, `cavanhaque-duplo`, `camisa-com-colete`, `bota-dobrada` and `bussola-de-cinto`.
The recipe uses the standard mannequin, eyes and animations. Rebuild the parts with the scripts under “Adding things”
and run `python3 receitas.py prontos/4a7697d9fd.json` from this directory for the four views and the small stand picture.

**The ready-made characters are recipes** (since 2026-12-10; Luan: the old four "não estão na modelagem que a gente
quer"). Their ids (`kt…`, `elenco.js`'s `PADROES`) stay public, in profiles and `P1:` links, and each is drawn as its
fixed `K1:` code, `elenco.js`'s `PRONTOS`: `exibido` returns the code, and `personagem.js`'s `carregar` turns the id
into it for whoever opens the id itself (the editor's panel, a `/t/` link). Their recipes are
`scripts/criador/prontos/<id>.json`; `scripts/criador.test.mjs` keeps `PRONTOS` equal to them (a changed recipe fails
it with the new code to paste). Previously saved ids open directly in the creator. Editing their appearance saves the recipe. Their old files (`/personagens/<id>/`) are no longer read.

**The team's colour.** A plain default and a ready-made character wear their team's colour on the shirt (`cima`'s
first colour); a recipe someone made keeps its own. Only a club of `TIMES` counts: `vestir.js`'s `corDoTime(look)` (a
look's own `cor`, with no team, is the 2D fan's shirt, drawn from the login). The stand's oven gets it on the look
(`corTime`, `fas3d.js`'s `comPersonagem`), the site's pictures in their key, the Aula and the Consultório by `vestir`.
A made-to-measure character's shirt mask still takes the look's `cor`.

## The recipe

```jsonc
{
  "v": 1,
  "pele": "#f2c9a8",                                  // any hex; PELES is the palette
  "corpo": { "feminino": 0–1, "forte": 0–1, "cheinho": 0–1, "altura": 0.9–1.1, "cabeca": 1, "barriga": 0–1, "quadril": 0–1, "pernas": 0–1, "compacto": 0–2.4 },
  "rosto": {
    "olhos": "<id>", "iris": "<id>", "sobrancelha": "<id>", "cilios": "<id>", "nariz": "<id>", "boca": "<id>",
    "marcas": ["<id>", …],                             // up to 4
    "corOlhos": "#…", "corSobrancelha": "#…",
    "olhosTam": -1–1, "narizTam": -1–1, "queixo": -1–1, "bochecha": -1–1
  },
  "pecas": { "<slot>": { "id": "<part id>", "cores": ["#T1", "#T2"] } },   // slots: cabelo cima baixo pes, and the props': chapeu oculos orelhas pescoco costas mao mao2 peito cintura ombro
  "livre": [ { "forma", "osso", "pos": [x,y,z], "rot": [x,y,z], "esc": [x,y,z], "cor", "espelho" } ]   // up to 12
}
```

`normalizar(r, catalogo)` makes anything whole: unknown ids, slots or colours fall back, numbers are clamped. Ids
in profiles and codes never change; names do.

### Free pieces (`livre`)

A primitive on a bone, in the toon: `forma` one of `esfera cubo cilindro cone capsula toro estrela coracao chifre
orelha` (each about 2 units across, so `esc` is its half-size in metres, 0.01–0.6), `osso` one of `cabeca pescoco
peito barriga quadril bracoE antebracoE maoE bracoD antebracoD maoD coxaE canelaE peE coxaD canelaD peD` (E is the
character's left, +x). `pos` is in the **body's** space at rest, metres from the bone (x to the character's left, y
up, z forward, ±0.4), `rot` degrees (XYZ), `espelho` adds the twin across the middle (on the twin bone for a side
one). The piece then follows its bone through every move.

Useful numbers on the mannequin (metres, model space, before the stand's scale): the head bone at y 1.388; the head's
centre about 0.16 over it, its radius about 0.18, its top at 1.724; the ears at x ±0.165, y +0.07–0.13 over the bone;
the mouth about z +0.15 in front of it. Leila's headset uses a `toro` over the head, mirrored `cilindro` cups, a `capsula` boom and an `esfera` mic.
Neila uses the catalogue’s paired elf ears with hoops, hood and belted tunic. The Mamãe Noel style keeps her ears
and equips the winter dress, capelet and round spectacles. Primitives are for accessories; a garment (a hood, a skirt, a
coat) is a part.

## The catalogue (`<kit>/catalogo.json`)

```jsonc
{
  "pecas": [
    { "id": "camiseta", "slot": "cima", "nome": "Camiseta", "arquivo": "pecas/camiseta.glb",
      "cores": ["#3f5f9e", "#f2f2ee"],                 // defaults for T1, T2
      "cobre": { "tronco": [0.111, 0.8], "braco": [0, 0.25] },   // skin hidden under it, per chain (comum.py);
                                                       // the trunk's start is moved down to the collar by pecas.py
      "padrao": true,                                  // may be drawn for a plain default
      "estilo": "feminino" }                           // optional: only drawn for a default of that build
  ],
  "rosto": { "<layer>": [ { "id", "nome", "padrao", "morfos": {…}, "ocultar": [ … ], "desenho": [ … ] } ] },
  "estilos": [ { "id": "cozinheiro", "nome": "Cozinheiro", "pecas": { "<slot>": { "id", "cores" } } } ]
}
```

`pecas.py` and `cabelos.py` merge their entries into it; `rosto.py` writes `rosto`. The editor lists whatever the
catalogue has, by slot and layer: a new part shows on `/perfil` with no change to the site.

**Materials of a part:** `T1` takes the recipe's first colour, `T2` the second (trims, a sole, the hair's
shadow), `T3` a third if a part needs it. A plain default's shirt takes their team's colour (`cor`).

**Chains** (`comum.py`): 1 pescoço, 2 tronco (0 at the neck's base, 1 at the crotch), 3 braço (0 shoulder, 0.5 elbow,
1 wrist), 4 perna (0 hip, 0.5 knee, 1 ankle, past 1 the foot). The head (0) is never hidden.

### Props and their points (`encaixe`)

A prop is a part with an `encaixe`: a rigid model (no skin, no shape keys) hung on a **point** of the body. Since
2026-12-10 the points work as Roblox's attachments (Luan's plan: `PLANO-ADERECOS.md` beside this file). The body has
named points, each measured on the recipe being built. A prop is modelled in its point's frame, so one model fits
every body, head and hair **with no number of its own**: if a prop only looks right with a number in the catalogue,
the contract is wrong, and the fix goes into the point.

`kit.js`'s `PONTOS` lists them, each with its bone. Its docstring defines each origin, the axes and the measure:

| Point | Bone | Origin | Measure (1 unit) | For |
|---|---|---|---|---|
| `topo` | head | the skull's top middle (skin only) | per axis: half width, top to eyes, half depth | hats, caps, bands, tiaras |
| `maxilar` | head | head bone at jaw height | skull half-width, uniform | beaks, beards (`face`) |
| `rosto` | head | the irises' middle | √(half their distance × half an iris), uniform | glasses, eye patch, masks |
| `orelhaE` / `orelhaD` | head | the ear's outermost point | top to eyes, uniform | earrings |
| `pescoco` | upper chest | the neck bone | half the shoulders' width, uniform | necklace, scarf, tie |
| `costas` | upper chest | the back's surface (clothes on) at that height | neck to hips, uniform | backpack, wings |
| `maoE` / `maoD` | hand | the closed hand's grip | neck to hips, uniform | what a hand holds |
| `peito` | upper chest | the chest's front surface (clothes on) at that height | neck to hips, uniform | brooch, badge |
| `cintura` | hips | the front surface at the hips' height | neck to hips, uniform | bum bag, tail |
| `golaE` / `golaD` | upper chest | the shoulder's top over the arm's joint (follows the chest, not the arm) | neck to the arm's joint, uniform | a pet on the shoulder |

The slots (`receita.js`'s `SLOTS`) and their points: `chapeu` `topo`, `oculos` `rosto`, `orelhas` `orelhaE/D`,
`pescoco`, `costas`, `mao` `maoE`, `peito`, `cintura`, `ombro` `golaE`. `mao2` is the other hand: it has no parts of
its own and takes `mao`'s, on `maoD` (`SLOT_DAS_PECAS`, `cabeNoSlot`; `kit.js`'s `naOutraMao`), so every hand prop
works in either hand, or one in each. A slot shows in the editor only once the catalogue has a part for it, so
`peito`, `cintura` and `ombro` wait for their first prop. What a hand holds is left out where the character sits or
lies (`userData.naMao`, `vivo.js`).

- **Sides.** E and D are the character's left and right (+x is its left). A D frame is its E twin's mirror image
  (negative determinant), so a model made for E fits D. `par: true` puts the mirror image on D too, for earrings.
- **What the head prop does to the hair**, `cabelo`:
  - **`pousa`** lets the prop down onto the hair under it, column by column over the head, then 5% into it
    (`folgaNaCabeca`, `AFUNDA_NO_CABELO`). A hat sits on any hair, an afro or a bun included.
  - **`aperta`** presses the hair in under the prop by the prop's own shape (`apertarNoAdereco`). For each direction
    round the head it takes how far down the prop comes and how far out its dome's inside is; the hair over that is
    brought inside (`APERTO`, room for its outline), and a little under its rim too, fading (`FAIXA`), so a big hair
    bulges out under it instead of making a shelf. This is for caps and beanies: spiky hair and an afro go in.
  - **`contorna`** is for what goes round the head to the ears (headphones), modelled on the bald mannequin
    (`contornar`):
    - what is below the ears' top moves out sideways, each side as one piece, by how much thicker the hair (or a prop)
      is than the skin there, so the cups sit on the hair over the ears;
    - the band over the head is pushed out from the skull's middle until it clears the hair and the props under it,
      smoothed, so it rounds over spikes;
    - a bun still lifts it into a peak.
  - `pousa` also rests on the props already on the head, in the slots' order (`chapeu` before `orelhas`): headphones
    sit over a cap.
- **Hands.** A prop on `maoE`/`maoD` closes its hand round it (`segurar`) over every move, the thumb over the fist
  (`fecharPolegar`). It also turns the wrist so the palm faces the thigh (`GIRO_DO_PUNHO`), then bends it so that in
  the idle the handle stands up, leaning a little forward (`erguer`, `INCLINACAO`). A flag, a spatula or a staff is
  held upright through the fist, the index's side up, and follows the hand in every other move. `pegada: "aberta"`
  leaves the hand open.
- **Two props wanting one place.** `ocupa` lists the other slots a prop takes (slot ids, never points: a helmet takes
  `oculos`). When drawn, the slots' fixed order wins (`receita.js`'s `semConflitos`, the same on the site and in the
  oven), and the recipe itself is never changed. In the editor the part just picked wins, and the editor says what came
  off (`tiradosPor`). Cap, headphones and skateboard together (the Skatista) take nothing from each other.
- **Measuring.** Every point is measured at rest, with the recipe's shape keys (bigger eyes, a fuller chest), and each
  vertex where it's drawn (`vertice`, through its skinning). The frame goes to the prop as a matrix, never decomposed:
  a per-axis measure under a turned bone is a shear.

**Making one** (Codex's job; Claude made the mechanism):

1. `uv run --no-project --with playwright python3 scripts/criador/molde.py`: the mold, `<kit>/../molde/molde.glb`. It
   is the bald mannequin in the default clothes at rest, both hands closed, every hair style (`cabelo:<id>:<n>`), and
   an empty per point (`ponto:<nome>`) whose scale is the point's measure. It's written by the runtime itself, so it
   can't drift from it. Run it again after the mannequin, the hair or a point changes, then export every prop again.
2. Write `scripts/criador/aderecos/<id>.py`: `ADERECO` (slot, name, colours, point, `cabelo`, `par`, `pegada`,
   `ocupa`, `tags`) and `modelar(m)`. The latter builds meshes with bpy, in the point's units (then `m.colocar(ob)`) or
   in the body's metres against the mold's meshes. Use `m.material(i)` for T1–T3.
3. `blender -b --python scripts/criador/adereco.py -- <kit> <id>` moves it into the point's frame, checks it (at most
   3000 triangles, only T1–T3), writes `pecas/<id>.glb` and merges the entry into the catalogue. `adereco.py`'s
   docstring has every field and each point's units, in Blender's axes.
4. `uv run --no-project --with playwright --with pillow python3 scripts/criador/prova.py <id>` makes the proof sheet,
   `<kit>/../provas/<id>.png`, drawn by the runtime:
   - on the head: six hairs (shaved, short, spiky, afro, long, bun);
   - elsewhere: three builds;
   - each row in four views, then eight plain defaults at the stand's 130 px;
   - a hand's prop adds a row of the hand up close;
   - `<a>+<b>` wears both (`bone+fone-microfone`), the rows going by the last;
   - `--fundo '#ff00ff'` shows holes.

   Lead with what's wrong. A prop goes into styles only once its sheet is right, then run `miniaturas.py`.

   Codex's sandbox can't start Chromium. Whoever runs Codex starts `scripts/criador/fila_de_provas.sh` outside it,
   and Codex asks for sheets by writing `~/.local/share/muanlartins/criador/provas/pedidos/<nome>.txt` (the script's
   header has the rest).

Keep each id's colours in the same order (T1 the main part, T2 the detail): a style or a saved code chose by that
order. Props are never in a plain default (`padrao: false`), and the editor lists them in Adereços by slot. A new
point is a branch in `medidor` (`kit.js`) plus its line in `PONTOS`, then `molde.py` again.

**The old props.** Until each is remade in the contract above, the props cut from the four ready-made characters keep
their old string `encaixe` (`cabeca`, `rosto`, `osso`). `aderecos.py` and `porAdereco` still read them; they go once
the last one is remade.

### Styles (`estilos`)

A style is a ready-made look: its clothes and props in their colours (`estilos.py`'s `ESTILOS`; every part it names
must be in the catalogue, in that slot). The editor's Estilos tab puts one on: its parts replace the clothes and the
props, a prop it has none for comes off, and the body, the face and the hair stay the person's. The first four are
the ready-made characters (Cozinheiro, Pescadora, Pirata, Skatista), their props theirs and their clothes the kit's
closest; Arquibancada, Gamer and Praia (2026-12-10) are drafts from the parts there are (TODO(Luan): the list). `python3 scripts/criador/estilos.py [<kit>]` after `pecas.py` and `aderecos.py`, then `miniaturas.py`.

### Personagens em Estilos → Personagens famosos

`bases.json` guarda o nome, o ID da miniatura e a receita editável de cada personagem público. O criador
copia a receita inteira para “O meu”. O perfil guarda o código K1 escolhido. Nenhum desses modelos precisa
de dono. Para incluir outro, gere as peças, execute `rosto.py` (se houver marcas), `estilos.py` e
`miniaturas.py`. O último gera também as fotos das bases antigas. A roupa e os adereços avulsos continuam no catálogo.

Referências da primeira leva:

- Uniforme escolar de Harry e Hermione, com cachecol, varinha e livro. [Harry](https://www.harrypotter.com/fact-file/characters-and-pets/harry-potter) e [Hermione](https://www.harrypotter.com/fact-file/characters-and-pets/hermione-granger).
- Naruto da primeira série, com a testeira de metal e a jaqueta laranja e azul. [Naruto Official](https://naruto-official.com/en/news/01_1429).
- Gon com cabelo em pontas altas, roupa verde e vara. [Nippon TV](https://www.ntv.co.jp/hunterhunter/character/gon.html).
- Luffy de East Blue, com chapéu de palha, colete sem mangas e sandálias. [One Piece](https://one-piece.com/character/luffy/index.html).
- Tanjiro com haori quadriculado, marca na testa e brincos de cartas. [Demon Slayer](https://demonslayer-anime.com/eda/character/?id=01).
- Link de The Wind Waker com gorro caído, túnica e escudo nas costas. [Nintendo](https://zelda.nintendo.com/amiibo/).

Na revisão, renderize cada receita em quatro vistas (por exemplo, `receitas.py base:naruto base:gon`), confira rosto e adereços na bolinha de
22 px e abra a base pela aba Estilos. Teste uma alteração e a leitura do K1 copiado no mesmo editor.

### Face options

Each option mixes the face's shape keys (`morfos`: `olho_puxado`, `olho_caido`, `olho_fino`, `iris_pequena`,
`iris_grande`, `sobrancelha_arco|grossa|fina|brava|preocupada|alta`, `boca_larga`, `boca_pequena`, VRoid's `Fcl_*`),
hides face materials (`ocultar`, e.g. `FaceEyelash`), and/or paints strokes on the skin (`desenho`), anchored to the
face's landmarks (`em`: `nariz narizBase boca testa bochechaL bochechaR olhoL olhoR olhoBaixoL olhoBaixoR`), in
centimetres of the face (`base.json`'s `uv.cm`):

- `{ "forma": "elipse", "em", "dx", "dy", "rx", "ry", "rot", "cor", "alfa", "modo", "borrar", "espelho" }`
- `{ "forma": "linha", "em", "pts": [[x, y], …], "largura", "fechado", "cor", "alfa", "espelho" }`
- `{ "forma": "pontos", "em", "raio", "n", "r", "semente", "cor", "alfa", "espelho" }`

Write the sizes as on a normal head; `rosto.py` scales them by the chibi head (`ESCALA`). `padrao: false` keeps an
option out of the plain defaults (the strong ones: no nose, a pout, anime blush, dark circles).

Para estender uma marca à pele visível dos braços, pernas e tronco, use `corpo: True` em `rosto.py`, como em `placas-de-rocha`. O kit repete o desenho duas vezes por eixo no mapa do corpo. Outras marcas na mesma receita continuam só no rosto.

### Máscaras removíveis

O Luan aprovou esta divisão dos 110 personagens da galeria em 18/12/2026.

- **93 com o rosto da casa**, incluindo Hector Salamanca em pé, Bulbasaur, Charmander, Squirtle e Rayquaza. Acessórios parciais como vendas e óculos podem esconder alguns traços.
- **14 com máscara de personagem** — Kevin, Stuart, Bob, Otto, Capitão, Kowalski, Rico, Recruta, Groot, Rocket, Sr. Su, Perry, Plankton e Torrada coroada.
- **3 com máscara de figurino** — Darth Vader, Inosuke Hashibira e Senhor das Estrelas.

A máscara pode esconder a expressão. O rosto por baixo continua editável e o corpo inteiro acompanha os gestos. Em **Rosto → Tirar máscara**, saem a cobertura e os detalhes que pertencem a ela. O gorro do Sr. Su, o chapéu do Perry e os acessórios que o torcedor trocou ficam. Trocar a cobertura na aba de adereços também solta os detalhes originais.

`MASCARAS` em `estilos.py` indica primeiro o encaixe da cobertura e depois os dos detalhes. O catálogo registra os IDs das peças para reconhecer também os códigos K1 já salvos. Ao conferir uma máscara, teste com e sem as peças, compare o rosto neutro, a piscada e o grito e rode a prova de corpo. Para novos personagens, prefira o rosto da casa. Reserve novas máscaras para releituras muito diferentes aprovadas pelo Luan.

Em 01/01/2027, o Patrick Estrela passou a usar uma máscara removível a pedido do Luan. A ponta inclinada e os olhos ficam na peça `mascara-de-estrela`. O sorriso, a língua e as sardas ficam em `sorriso-de-estrela`. Exporte as duas juntas com `adereco.py` ao editar o perfil de `aderecos/_estrela.py`. A `bermuda-florida` de `pecas.py` recorta as flores no próprio tecido para acompanhar a barriga e as pernas. Mantenha as peças anteriores disponíveis para os códigos K1 salvos.

## Adding things

**Regra do Luan para todo o elenco, desde 18/12/2026.** Faça uma releitura no corpo Klein Toon Chibi. Mantenha o rosto expressivo e as mãos, o quadril e as pernas articulados. Não substitua o corpo nem a cabeça com fantasias integrais. Não fixe uma pose na receita. Teste as ações comuns no kit gerado com `node scripts/criador/conferir-corpos.mjs <kit>` e confira os encaixes nas provas visuais.

Everything is made by script and checked on renders: nothing by hand in Blender.

- **A garment:** an entry in `PECAS` (`pecas.py`): the chains it's cut from, the cuts (`gola`, `gola_v`, `barra`,
  `manga`, `perna`, `cava`), how loose (`folga`, `solta`), its layer (`camada`, outer over inner) and `cobre`. A cut is
  one plane: a shape that isn't (a V) is two, each on its side. `cobre`'s trunk never starts above the collar's lowest
  point (`fundo_da_gola` moves it down): skin hidden over an open collar shows the background through. Then
  `cd ~/.local/share/muanlartins/criador && blender -b base.blend --python <repo>/scripts/criador/pecas.py -- kit <id>`.
- **A hair style:** a function in `cabelos.py` from its blocks (`calota`, `mecha`, `franja`, `coque`, `nuvem`,
  `costeletas`, `contorno`, `linha_padrao`), its entry in `ESTILOS`; same command with `cabelos.py`.
- **A face option:** an entry in `rosto.py`'s lists; `python3 scripts/criador/rosto.py <kit>`. A new shape needs a
  shape key in `base.py`'s `FORMAS_ROSTO` and a rebuild of the base (below).
- **The base** (rarely: a new slider or face shape): `cd ~/.local/share/muanlartins/torcedores-2/base && blender -b
  f.blend --python <repo>/scripts/criador/base.py -- ~/.local/share/muanlartins/criador/kit`, then every part again
  (they carry the body's shape keys) and `acoes.py`.
- **A prop:** a script in `scripts/criador/aderecos/<id>.py` on the mold, exported by `adereco.py` and checked on
  its proof sheet (`prova.py`), as "Props and their points" says; then `miniaturas.py`.
- **A style:** an entry in `estilos.py`'s `ESTILOS`; `python3 scripts/criador/estilos.py`, then `miniaturas.py`.
- **A character from a description or a picture** (Codex's job, Luan's call): the closest recipe from the
  catalogue, free pieces for its accessories, render it, fix, repeat; a part when primitives won't do. Save it under
  `scripts/criador/exemplos/` when it's an example; give its `K1:` code (`codigoDe`) to whoever pastes it in the editor.

**Check every change on renders** from front, three quarters, side and back, at the stand's size too, and lead with
what's wrong (`brand/klein-toon-chibi.md`'s checklist): `uv run --no-project --with playwright --with pillow python3
scripts/criador/receitas.py <receita>…` (a recipe's file or code; `-o` where), `prova.py` for a prop. Both run the
runtime in Playwright's headless Chromium on the GPU (`pagina.py`) and refuse while Luan is live (`motor.ao_vivo()`).

## The editor's pictures (`<kit>/miniaturas/`)

Every option in the editor shows a picture of itself over its name, so nobody has to click through them all:
`uv run --no-project --with playwright --with pillow python3 scripts/criador/miniaturas.py [<kit>]` builds each part
and face option alone on the plain mannequin and frames it on what it changes (a part's slot from three quarters; the
eyes up close, the pair in a 2:1 picture, for the eyes, irises, lashes and brows; the nose, the mouth, the face for its
marks; a prop on its own box, the head's whole for one on the head; a style, the mannequin in it down to the
shins), 192 px WebP with a transparent background, as `<group>-<id>.webp` (`<slot>-nenhum.webp` for "none",
`estilo-<id>.webp` for a style). The
editor finds them by that name (`Miniatura` in `criador.tsx`) and leaves out one the kit lacks, so the catalogue
doesn't list them: **run it again after adding or changing a part, a prop, a style or a face option**, before shipping the kit. Look
at them together (a contact sheet): two options whose pictures look alike are two options a viewer can't tell apart.
It refuses while OBS is live or recording.

## Shipping the kit

For the eight approved recipes, `ESPECIAIS` in `elenco.js` maps the owner’s login to their existing profile ID,
and `PRONTOS` maps that ID to the editable recipe. Check the eight `personagem` fields with the public profile
API’s `GET /torcedores?logins=…`. When they match, publishing the kit plus the site applies the new look.
Neila’s default is her classic red hood. Mamãe Noel is available in Estilos.

When replacing files at the same URLs, bump the kit revision in `receita.js`’s `urlDoKit` for browser caches.
Publish the assets first, verify the public catalogue and parts, then deploy the runtime and check the owner profiles.

The kit is out of git like the characters: locally `public/personagens/kit` links to
`~/.local/share/muanlartins/criador/kit/`; `scripts/torcedor/publicar_personagens.py` zips it to a prerelease and
`.github/workflows/personagens.yml` copies it to the bucket's `personagens/kit/`. A part's id, once published, is in
someone's profile: preserve existing ids. Retiring a part that violates the body standard requires a migration for saved codes, tested on the new catalogue before publication.

## Tests

`node --test scripts/criador.test.mjs`: `normalizar`, the catalogue filter, the K1 round trip, the plain default's
determinism and variety, `exibido`'s priorities. `infra/perfil/index.test.mjs` covers `PUT /eu`'s `receita`. CI runs both.


### Galeria e comemorações na live

Cada entrada de `bases.json` leva um `universo` para o filtro de Personagens famosos.
As antigas escolhas P1 abrem no criador com a receita que já tinham. Ao editar a aparência, o perfil salva a cópia K1.
As reações pertencem ao torcedor. Trocar de personagem preserva a comemoração, o time e o grito.

A aba Na live lê as ações públicas do palco. Rode `miniaturas.py` depois de acrescentar uma ação: a folha `acao-<id>.webp` tem oito quadros do gesto real e serve aos dois seletores de evento. Um clipe registrado no kit pode ser usado por qualquer receita.
Para revisar, escolha a ação em dois personagens com proporções diferentes e confira frente, perfil e mãos durante o movimento.
No campeonato, `t3.reacaoTitulo` escolhe o gesto que vem depois da taça. A Torcida lê `t3.reacaoGol` no mesmo perfil usado para a arquibancada. Confira o ciclo de entrada e saída em
`/stream/torcida.html?demo=gol&pessoas=1&narrador=0`. Em `?demo=parado`, G simula um gol nosso e C um gol deles.

Nos quartetos de Naruto, Demon Slayer e Star Wars, cada base indica sua comemoração em `assinatura`. A miniatura usa o personagem de origem. O seletor Na live permite combinar a mesma ação com qualquer receita. Para conferir uma base no kit, passe `base:<id>` a `receitas.py` e compare a silhueta de frente, em três quartos, de perfil e de costas. Confira o encaixe de itens altos e de rosto também no cartão vertical.

Referências de desenho dos três elencos. [Naruto Official](https://naruto-official.com/en/anime/naruto1) · [Shonen Jump — Kimetsu no Yaiba](https://sp.shonenjump.com/j/2019/01/28/190128_kimetsu001.html) · [Star Wars Databank](https://www.starwars.com/databank)

Em Hunter × Hunter, o filtro reúne Gon, Kurapika e Hisoka de `bases.json` e o Killua de `ESPECIAIS.o_jkxss`. A prancha de quatro vistas usa `base:gon scripts/criador/prontos/r503eghf.json base:kurapika base:hisoka`. A referência para as laterais abertas do tabardo, a franja do Kurapika, a maquiagem e os naipes do Hisoka são as folhas de personagem da versão de 2011. [Kurapika — Nippon TV](https://www.ntv.co.jp/hunterhunter/character/kurapika.html) · [Hisoka — Nippon TV](https://www.ntv.co.jp/hunterhunter/character/hisoka.html)

### Fila de produção da comunidade

- **`pao_919` — Torrada coroada, produzida.** Torrada sorridente no estilo Klein Toon Chibi. A receita combina fatia de casca dourada, óculos escuros, boné coroado e moletom escuro. A comemoração é Chuva de migalhas. A referência enviada está em `~/.local/share/muanlartins/criador/referencias/pao_919/torrada-coroada.png`.

### Fila de revisão local de 11 de dezembro

Naruto, Demon Slayer, Star Wars e Hunter × Hunter já têm quatro personagens e quatro assinaturas cada. Os lotes abaixo aguardam a revisão do Luan. A fila acumula os universos na ordem de produção. O índice local reúne quatro vistas de cada personagem e vídeos das assinaturas. Abra [a fila de revisão](http://localhost:3040/personagens/revisao-criador/index.html) ou [o criador no perfil](http://localhost:3040/perfil#torcedor).

| Universo | Personagens e assinaturas | Restante do elenco |
| --- | --- | --- |
| Harry Potter (prévia pronta) | Harry conjura o Patrono em forma de cervo. Hermione faz uma pena levitar. | Rony comanda um cavalo de xadrez gigante. Draco sopra um pássaro de papel que ganha voo. |
| One Piece | Luffy estica um braço para o alto e segura o chapéu com a outra mão. | Zoro faz a pose das três espadas. Nami faz chover de uma nuvem sobre a cabeça. Sanji gira com a perna em chamas. |
| The Legend of Zelda | Link rege uma rajada com a Batuta dos Ventos. | Tetra desenrola um mapa pirata. Medli toca a harpa e abre as asas. Ganondorf desembainha duas espadas. Usar o visual de *The Wind Waker* nos quatro. |
| Frieren | Frieren faz nascer um campo de flores aos pés da torcida. | Fern lança uma sequência de Zoltraak. Stark finca o machado e levanta poeira. Himmel posa como uma estátua heroica. |
| League of Legends | Gragas sacode o barril e toma um banho de espuma. | Ahri passa o orbe entre as mãos. O foguete da Jinx vira fogos de artifício. Lux abre um feixe de luz com o cajado. |
| Piratas do Caribe | Jack Sparrow consulta a bússola, cambaleia e muda de direção. | Elizabeth Swann ergue a bandeira pirata. Will Turner faz um floreio de espada e uma reverência. Davy Jones toca um órgão fantasma. |
| Tá Dando Onda | João Frango pega uma marola e faz um hang loose com a asa. | Cody faz uma manobra aérea de prancha. Lani desliza numa onda com a boia de resgate. Big Z cruza um tubo e sai de braços abertos. |

Para cada quarteto, usar as peças editáveis do criador, comparar quatro vistas com as referências e conferir as miniaturas no perfil. Testar cada assinatura também em outro corpo e rever em vídeo o contato das mãos com os objetos e o instante em que o efeito acompanha o gesto.


O uniforme da Grifinória, o cabelo ruivo e as sardas distinguem Rony. Draco usa as cores da Sonserina e a peça editável “Curto com risca lateral”. Para repetir a revisão, use `base:harry-potter base:hermione base:rony-weasley base:draco-malfoy` em `receitas.py`. [Referência de Rony](https://www.harrypotter.com/fact-file/characters-and-pets/ron-weasley) · [Referência de Draco](https://www.harrypotter.com/fact-file/characters-and-pets/draco-malfoy)

### Lotes da comunidade na mesma revisão

Os dois elencos abaixo são escolhas para a prévia local. O índice traz Sr. Su e Bob Esponja após os quartetos. A revisão de João Frango está junto dos outros surfistas.

1. **Universo de Shrek** — pedido do Roobz. Shrek, Fiona, Burro e Gato de Botas.
2. **Jujutsu Kaisen** — pedido do Duolingo. Yuji, Megumi, Nobara e Gojo.
3. **Cachorro Sr. Su** — usar a foto enviada no pedido. Pelagem caramelo com focinho e peito claros, trufa preta, olhos com contorno escuro e gorro de Natal vermelho com pompom branco. A referência original está em `~/.local/share/muanlartins/criador/referencias/sr-su/foto-do-pedido.png`.
4. **Bob Esponja** — pedido do Exp0nja.
5. **João Frango do Lufe** — revisar o personagem existente de *Tá Dando Onda* com olhos vermelhos e prancha de surfe. A prancha deve ser uma peça equipável do criador.

As referências de silhueta e figurino estão nas galerias de [One Piece](https://one-piece.com/character/), [The Wind Waker](https://zeldawiki.wiki/wiki/Gallery:The_Wind_Waker), [Frieren](https://frieren-anime.jp/character/), [League of Legends](https://www.leagueoflegends.com/en-us/champions/), [Piratas do Caribe](https://pirates.disney.com/characters), [Tá Dando Onda](https://www.sonypictures.com/movies/surfsup), [Shrek](https://www.dreamworks.com/movies/shrek) e [Jujutsu Kaisen](https://jujutsukaisen.jp/character/index_1st.php).

Para reproduzir o lote a partir do kit, exporte as peças novas com `adereco.py`, rode `estilos.py`, gere os clipes com `transferir.py` e as miniaturas com `miniaturas.py`. O catálogo expande as entradas `pronto` a partir da ficha histórica do dono. Assim Frieren, Gragas, Jack e João Frango têm uma única receita e um único cartão cada.

Para refazer as provas, use `uv run --no-project --with pillow --with playwright python scripts/criador/revisar_universos.py`. Um ou mais slugs (por exemplo `one-piece wind-waker`) restringem a renderização aos lotes escolhidos. As quatro vistas e os filmes saem em `public/personagens/revisao-criador/`. O segundo filme de cada lote aplica as ações a outros corpos em três quartos. A aprovação artística continua pendente até o Luan revisar.

### Segunda rodada de revisão e próximos universos

A fila local contém 49 personagens em 13 lotes. Na Fenda do Biquíni, o quarteto é Bob Esponja, Lula Molusco com clarinete, Plankton com seu plano e Patrick Estrela. O pacote conserva cada peça como opção do editor. [Elenco da Nickelodeon](https://www.nick.com/fan-hub/spongebob-squarepants)

Para os personagens parecidos, confira primeiro a silhueta no tamanho do cartão. Cody tem crista e bico estreito, Lani tem plumagem lisa, e Big Z tem peito largo, bico pesado e penas longas na nuca. Compare as quatro vistas lado a lado antes de contar com cores, acessórios e efeitos para distinguir o trio. A referência do Sr. Su é a foto original do pedido. Confira nela o comprimento do focinho, a ponte creme, a trufa e o contorno dos olhos. [Estudos de Tá Dando Onda](https://characterdesignreferences.com/art-of-animation-2/surfs-up)

Para uma assinatura nova, primeiro compare a preparação, a pose principal e a recuperação com o efeito desligado. Quando houver um instrumento equipado, reutilize a peça do editor e meça a ponta no encaixe da mão, da boca ou do rosto. Trilhas de corte usam as posições anteriores da lâmina. Para impactos, confira quadro a quadro a ponta no instante do contato e a origem da poeira. Repita em outro corpo, busque diretamente o instante de impacto e volte ao repouso para conferir se os acessórios retornaram ao lugar.

### Minions e Os Pinguins de Madagascar

As duas pranchas abrem com os quatro integrantes na mesma escala. Abaixo ficam as quatro vistas enquadradas individualmente. Compare primeiro o elenco no tamanho da miniatura, depois confira o encaixe dos olhos, bicos e objetos no perfil e no vídeo.

| Minion | Como reconhecer na miniatura | Comemoração |
| --- | --- | --- |
| Kevin | Alto, olhos duplos e feixe de cabelo em pé | Ergue a banana |
| Stuart | Monóculo e cabelo repartido de lado | Faz um solo de ukulele |
| Bob | Baixo e redondo, um olho castanho e outro verde | Abraça o ursinho Tim |
| Otto | Corpo largo, fios curtos e aparelho no sorriso | Apresenta a pedra de estimação |

As cápsulas, os óculos e as íris ocupam encaixes separados. O macacão tem uma blusa com mangas e um peitilho de jeans. A faixa de pernas curtas chega a 2.4 na receita. O cálculo das proporções dos códigos existentes continua o mesmo. [Minions na Illumination](https://www.illumination.com/movie/minions-the-rise-of-gru/)

| Pinguim | Como reconhecer na miniatura | Comemoração |
| --- | --- | --- |
| Capitão | Ombros largos, pálpebras baixas e bico achatado | Faz continência e sinaliza com a outra asa |
| Kowalski | Silhueta comprida e bico estreito | Traça a rota na prancheta |
| Rico | Crista, bico marcado e mandíbula aberta | Revela um desentupidor escondido |
| Recruta | Baixo, bochechas redondas e bico curto | Oferece um peixe e acena |

As nadadeiras acompanham ombro, cotovelo e pulso. As membranas dos pés acompanham tornozelo e dedos. As mãos continuam disponíveis para segurar peças do catálogo. [Os Pinguins de Madagascar na DreamWorks](https://www.dreamworks.com/movies/penguins-of-madagascar)

Os oito presets usam o manequim e o esqueleto compartilhados. Cada receita escolhe proporções, cores e peças do catálogo. A cápsula ou a plumagem define o desenho principal do rosto. O olhar da máscara acompanha a cabeça. O cabelo fica guardado no código K1 e reaparece ao tirar a máscara, junto com os olhos e a boca do criador. O ukulele, o urso e a prancheta têm pontos de contato no próprio adereço para que a outra mão acompanhe o objeto em corpos de alturas diferentes.

Na revisão, confira a faixa dos óculos do Otto de perfil e as alças do macacão de costas. No vídeo, pause quando o Bob apertar o urso, quando o Kowalski seguir o traçado e quando o Recruta erguer o peixe. Observe também o peito claro do Rico e do Recruta com as nadadeiras levantadas, quando a roupa sob a plumagem mais se desloca.

Para reproduzir, exporte as roupas com `pecas.py` (incluindo `blusa-de-macacao`, `asas-nadadeiras` e `pes-palmados`), os adereços da receita com `adereco.py` e o catálogo com `estilos.py`. Exporte `movimentos.glb` com `transferir.py` na pasta do `base.glb`, regenere as miniaturas com `miniaturas.py` e rode `revisar_universos.py minions pinguins-de-madagascar` para fotografar o kit e filmar os gestos nos corpos originais e alternativos.

### Guardiões da Galáxia

O Groot jovem da `leila_m_30` usa coroa de casca, olhos de semente e peitoral de raízes. Em **Broto na palma**, o galho cresce antes de a flor abrir. O Senhor das Estrelas dança com o toca-fitas, Gamora equilibra a espada e Rocket abre um mapa orbital no controle. Os cinco emotes, incluindo o da Torrada coroada, aparecem entre as ações de todos os torcedores. [Referências do Groot e do Rocket na Marvel](https://cdn.marvel.com/u/prod/marvel/i/pdf/MMRPG_MarvelRivals_20241220.pdf)

Para conferir o elenco e a torrada, rode `revisar_universos.py guardioes-da-galaxia torrada-coroada`. Confira o sorriso do Groot de frente, a conexão da cauda de Rocket de perfil e a aba do boné sobre a casca da torrada em três quartos.

### Winx Club

As seis receitas seguem a primeira transformação das fadas. A Tecna usa o cabelo magenta curto com a franja de lado. A receita usa `gorroAutomatico: false` para mostrar o penteado também em dezembro. O broche verde acompanha a frente do macacão violeta, e as quatro hastes vazadas formam as asas de circuito. Flor, libélula e onda têm nervuras nos dois lados para as asas serem legíveis quando a personagem gira. [Transformações da Tecna no canal oficial](https://www.youtube.com/watch?v=_h6D1X44KmA) · [Figurinos da transformação clássica](https://winx.fandom.com/wiki/Winx_%28Form%29)

Exporte as roupas com `pecas.py`, os cabelos com `cabelos.py` e as asas, o capacete, os fones e o broche com `adereco.py`. A fila `revisar_universos.py winx-club` mostra as seis de frente, em três quartos, de perfil e de costas. Verifique a franja da Tecna na testa e o contorno do cabelo na nuca, o cabelo comprido entre as asas e a fixação dos fones da Musa junto às orelhas. As seis ações usam clipes da biblioteca Quaternius em `movimentos.json` e efeitos em `gestos-de-winx.js`. O escudo da Tecna abre entre as mãos, uma célula por vez.

### Vila do Chaves

O universo **Chaves** reúne Seu Madruga, Chaves, Kiko e Chiquinha. O chapéu azul torto e o bigode fino distinguem Seu Madruga. O Chaves usa o gorro verde quadriculado com orelheiras e os dois tirantes sobre o mesmo ombro da camiseta listrada. O Kiko usa boné de gomos, gola de marinheiro e meias amarelas. As chiquinhas desencontradas, os óculos e o cardigã de uma manga identificam a Chiquinha. [Referência de figurino do Chaves](https://chespirito.com/quien-es-roberto-gomez-bolanos/?lang=es-es) · [Galeria do elenco](https://chavodel8.com/personajes/)

Use `adereco.py` para os chapéus e o bigode, `pecas.py` para as roupas e o meião, `cabelos.py` para as chiquinhas e `rosto.py` para a boca de bochechas infladas. Gere o catálogo com `estilos.py`, as ações com `transferir.py` e as fotos com `miniaturas.py`. Em `revisar_universos.py vila-do-chaves`, confira o bigode de perfil, as abas do gorro junto às orelhas e a bola quadrada entre as mãos do Kiko.

### Ocarina of Time

Na galeria **The Legend of Zelda**, Link do Tempo usa a túnica verde e a ocarina azul transversal. A ação **Tocar a Ocarina do Tempo** mira o bocal na boca e apoia a outra mão na cerâmica. A princesa Zelda usa o diadema com rubi, as ombreiras douradas e o tabardo real sobre o vestido rosa. **Luz da Sabedoria** forma a Triforce acima da mão erguida. A ocarina e os acessórios reais são peças independentes do criador. [Link com a ocarina, Nintendo](https://www.nintendo.com/us/amiibo/detail/link-ocarina-of-time-amiibo-30th-anniversary-series/) · [Figurinos e arte de Ocarina of Time](https://zeldawiki.wiki/wiki/Gallery:Ocarina_of_Time)

Exporte as quatro peças com `adereco.py`, o catálogo com `estilos.py` e os movimentos com `transferir.py`. Na revisão de Zelda (`revisar_universos.py wind-waker`), confira o bocal e a posição das mãos durante a música, o tabardo de perfil e a leitura do diadema de frente.

### Phineas e Ferb

Perry usa o fedora separado da cabeça, o bico arredondado e a cauda achatada com trama diagonal. Phineas tem o nariz em cunha, a camiseta listrada e as sardas. Ferb tem o cabelo verde, o nariz largo de frente achatada e a cintura roxa alta. O Dr. Doofenshmirtz usa o jaleco sobre a camiseta escura e tem o nariz adunco. [Guia de personagens do Disney+](https://www.disneyplus.com/explore/articles/phineas-and-ferb-season-5-creator-interview-and-characters-guide)

Ao modelar os narizes, enterre o dorso na face. Confira a rampa triangular do Phineas, a largura do nariz do Ferb e a curva descendente do doutor de frente, em três quartos e de perfil.

Na prancha de perfil, confira a saída da cauda e a folga entre a aba e os olhos de Perry. Nos vídeos, a mão de Phineas apresenta a lâmpada, a mão livre de Ferb apoia a porca na ponta da chave, e o dedo do doutor aciona o botão antes da espiral. O gesto de Perry passa da mão na aba para os braços cruzados. As quatro ações também rodam em outros corpos. A fila de revisão aceita o slug `phineas-e-ferb`.

### Dar um personagem pelo canal

Entre com a Twitch do canal e abra a página do torcedor em `/torcedor/<login>`. Em **Dar personagem**, selecione um modelo pelo nome ou cole um código K1 do criador. O botão **Dar** aplica a aparência mesmo quando a pessoa ainda não entrou no site. Códigos P1 continuam seguindo as regras de dono. **Desfazer personagem** devolve a escolha anterior se o torcedor ainda estiver usando o presente. A pessoa pode editar a aparência depois.

### Miniaturas de carros

Para exportar os chapéus `carro-octane` e `carro-fennec`, prepare as carrocerias com `garagem/mini.py <kit>`. O [guia da garagem](garagem/README.md) mostra como testar o encaixe e as cores numa cópia do kit.

### Breaking Bad e Pokémon

As oito bases públicas estão em `prontos/` e entram na galeria por `bases.json`. Para refazer o lote, use `pecas.py` para `camisa-social` e `jaqueta-ampla`. A camisa traz gravata, gola e crachá no próprio tecido. A jaqueta deixa espaço para a calça na cintura e afunila nos pulsos.

Exporte com `adereco.py` os itens `chapeu-de-aba-curta`, `barba-circular`, `gorro-de-dobra` e `capuz-abaixado`. Para o Hector, exporte `cardiga-xadrez` com `pecas.py`, `cabelo-de-temporas` com `cabelos.py`, `cerrada` com `rosto.py` e os adereços `campainha-de-balcao` e `canula-nasal`. Confira a cânula na base do nariz e a campainha na mão. A receita deixa o quadril e as pernas livres.

Os quatro Pokémon são torcedores de rosto visível. O Bulbasaur usa um broto no cabelo e `bulbo-de-folhas` nas costas. O Charmander usa cabelo de fogo e `cauda-de-fogo`. O Squirtle usa óculos na testa e `casco-com-cauda`. O Rayquaza usa chifres, aro dourado e `cauda-de-dragao`. Exporte os quatro adereços de costas com `adereco.py` e a `jaqueta-ajustada` com `pecas.py`. Os detalhes da cabeça são peças do modo Livre.

Rode `estilos.py` e confira as oito bases com `receitas.py`, inclusive de costas. Confira o aceno, as palmas, a salsa e o passinho. Gere as miniaturas com `miniaturas.py`. O arquivo `receitas-anteriores.json` guarda as antigas versões desses cinco personagens, dos Minions, dos pinguins, do Groot, do Rocket e do Inosuke para ler códigos salvos. Preserve esse histórico ao ajustar as receitas novas.

### Gotham

As cinco bases do universo Batman ficam em `prontos/` e em `bases.json`. Cada peça também funciona separadamente. Use as referências da DC para revisar as silhuetas e cores.

- [Coringa](https://www.dc.com/characters/the-joker) usa `cabelo-penteado-em-v`, `sorriso-de-palhaco`, `sombra-dramatica`, `paleto-com-colete` e `laco-com-flor`. Verifique de perfil se o nó toca o paletó.
- [Pinguim](https://www.dc.com/characters/the-penguin) combina o mesmo paletó com `cartola-de-cetim`, `monoculo-com-corrente` e `guarda-chuva-fechado`. Confira o encaixe da armação ao lado do nariz adunco.
- [Batman](https://www.dc.com/characters/batman) usa `capuz-de-morcego`, `broche-de-morcego` e `cinto-de-utilidades`. As lentes fazem parte do capuz. Confira a testa, as orelhas e a nuca nas vistas laterais.
- [Arlequina](https://www.dc.com/characters/harley-quinn) usa `capuz-de-arlequim`, `gola-de-pontas`, `mascara-de-baile`, `batom`, `blusa-de-losangos`, `calca-bicolor` e `marreta-de-circo`. As duas cores se invertem entre a blusa e a calça. A máscara é pintura na pele.
- [Mulher-Gato](https://www.dc.com/characters/catwoman) usa `capuz-felino` com os óculos levantados, `mascara-de-baile`, `jaqueta-ajustada` e `chicote-enrolado`. Confira o recorte do capuz junto às bochechas, a gola sobre os ombros e as voltas do chicote ao lado da mão.

Exporte cabelo, rosto e roupas com `cabelos.py`, `rosto.py` e `pecas.py`. Exporte cada adereço com `adereco.py`. Os três capuzes compartilham a superfície de `aderecos/_capuzes.py`. Ao alterar esse arquivo, refaça os três. Rode `estilos.py` e confira `base:coringa base:pinguim-de-gotham base:batman base:arlequina base:mulher-gato` com `receitas.py`. Inclua as duas mãos da marreta, do guarda-chuva e do chicote nas miniaturas.

### Inteligências artificiais

Quatro receitas em `bases.json` usam o rosto aberto e o corpo padrão. Os adereços são peças de cabeça removíveis em `aderecos/`. O gorro do Claude parte do caranguejo em blocos do filtro do canal. A tiara do ChatGPT tem seis laços sobre duas tranças. O Codex traz um terminal em relevo acima dos olhos. No Grok, a órbita passa em diagonal pela franja. Os quatro usam formas e cores do criador, sem colar marcas na roupa.

Referências de identidade visual do [Claude Code](https://claude.com/product/claude-code), [ChatGPT](https://openai.com/brand/), [Codex](https://openai.com/index/introducing-the-codex-app/) e [Grok](https://x.ai/brand).

Para gerar no kit de trabalho, use o molde de `molde.py` e passe os quatro IDs a `adereco.py`. Gere o catálogo com `estilos.py` e as miniaturas das peças e bases com `miniaturas.py`.

```sh
blender -b --python scripts/criador/adereco.py -- "$KIT" gorro-de-caranguejo tiara-de-lacos capacete-de-terminal diadema-orbital
python3 scripts/criador/estilos.py "$KIT"
node scripts/criador/conferir-corpos.mjs "$KIT"
```

Confira o gorro na nuca, os laços de perfil, os dois sinais inteiros no visor e o aro claro do diadema em fundo escuro. Compare os quatro a 130 px.

### Dragon Ball

As quatro referências enviadas pelo Luan guiam as receitas de `bases.json`. O Goku usa o quimono laranja com camiseta azul, faixa e munhequeiras. O Vegeta veste a regata azul com luvas e botas de biqueira dourada. A Bulma tem franja arredondada, vestido de gola alta, medalhão e brincos de pérola. O Piccolo usa túnica roxa, orelhas pontudas e antenas curvas, com a cabeça descoberta.

As luvas e as munhequeiras fazem parte das blusas. A função `punhos` corta a malha do próprio braço e preserva os pesos dos dedos. As braçadeiras deixam o cotovelo livre. Cada corte de cabelo e cada adereço é uma opção independente. As quatro receitas mantêm as expressões e as ações do manequim.

Para reproduzir, use um kit de trabalho que já tenha o molde, com `BASE` apontando para o arquivo `base.blend` e `KIT` para a pasta do kit. Na raiz do repositório, com o ambiente do criador ativo, execute

```sh
blender -b "$BASE" --python-exit-code 1 --python scripts/criador/cabelos.py -- "$KIT" cabelo-leque-assimetrico cabelo-chama-em-v cabelo-franja-arredondada
blender -b "$BASE" --python-exit-code 1 --python scripts/criador/pecas.py -- "$KIT" quimono-de-treino tunica-de-luta regata-com-luvas vestido-duo botas-com-biqueira calca-de-luta calca-justa
blender -b --python-exit-code 1 --python scripts/criador/adereco.py -- "$KIT" antenas-curvas medalhao-de-prata brincos-de-perola
python3 scripts/criador/estilos.py "$KIT"
node scripts/criador/conferir-corpos.mjs "$KIT"
python3 scripts/criador/receitas.py "$KIT" base:goku base:vegeta base:bulma base:piccolo
python3 scripts/criador/prova.py "$KIT" antenas-curvas medalhao-de-prata brincos-de-perola
python3 scripts/criador/miniaturas.py "$KIT" base-goku base-vegeta base-bulma base-piccolo \
  cabelo-cabelo-leque-assimetrico cabelo-cabelo-chama-em-v cabelo-cabelo-franja-arredondada \
  cima-quimono-de-treino cima-tunica-de-luta cima-regata-com-luvas cima-vestido-duo \
  pes-botas-com-biqueira baixo-calca-de-luta baixo-calca-justa \
  chapeu-antenas-curvas peito-medalhao-de-prata brincos-brincos-de-perola
```

Confira o contorno dos cabelos a 130 px, as mãos do Vegeta nas palmas, a inclinação do medalhão de perfil e as braçadeiras do Piccolo na dança. Em Estilos, filtre por Dragon Ball, copie o código, mude uma cor e reabra o código para verificar a restauração.

### Black Clover

As quatro receitas de `bases.json` seguem as imagens que o Luan enviou. O Asta usa o montante nas costas e a testeira sobre as mechas prateadas. O Yuno leva o grimório no cinto para deixar as duas mãos livres durante as palmas. A Noelle usa laços independentes das chiquinhas e um vestido com a frente curta e a cauda em pétalas. O Yami leva a katana embainhada na cintura. A barba por fazer é uma marca do rosto.

Os três cortes de capa curta compartilham o molde de `aderecos/_capas.py`. A capa longa do Yuno usa o encaixe das costas e tem um forro que pode mudar de cor. Todas as peças ficam disponíveis no criador. Os quatro usam o rosto expressivo e o corpo articulado da casa.

Para reproduzir, use o ambiente e o molde da seção anterior. Na raiz do repositório, execute

```sh
blender -b "$BASE" --python-exit-code 1 --python scripts/criador/cabelos.py -- "$KIT" cabelo-pontas-com-antena cabelo-arrepiado-para-tras chiquinhas-de-seda cabelo-redemoinho
blender -b "$BASE" --python-exit-code 1 --python scripts/criador/pecas.py -- "$KIT" tunica-de-cavaleiro casaca-de-gala vestido-de-cauda regata-de-treino calca-de-punho botas-de-gala botinhas
aderecos="grimorio-de-cinto fivela-de-sol capa-forrada montante katana-embainhada faixa-de-pontas lacos-laterais capa-de-cavaleiro capa-de-um-ombro capa-de-gala"
blender -b --python-exit-code 1 --python scripts/criador/adereco.py -- "$KIT" $aderecos
python3 scripts/criador/rosto.py "$KIT"
python3 scripts/criador/estilos.py "$KIT"
node scripts/criador/conferir-corpos.mjs "$KIT"
python3 scripts/criador/receitas.py "$KIT" base:asta base:yuno base:noelle base:yami
python3 scripts/criador/prova.py "$KIT" $aderecos
python3 scripts/criador/miniaturas.py "$KIT" base-asta base-yuno base-noelle base-yami \
  cabelo-cabelo-pontas-com-antena cabelo-cabelo-arrepiado-para-tras cabelo-chiquinhas-de-seda cabelo-cabelo-redemoinho pes-botas-de-gala pes-botinhas \
  cima-tunica-de-cavaleiro cima-casaca-de-gala cima-vestido-de-cauda cima-regata-de-treino baixo-calca-de-punho \
  costas-montante cintura-katana-embainhada chapeu-faixa-de-pontas chapeu-lacos-laterais pescoco-capa-de-cavaleiro \
  pescoco-capa-de-um-ombro pescoco-capa-de-gala cintura-fivela-de-sol costas-capa-forrada cintura-grimorio-de-cinto marcas-barba-por-fazer
```

Confira os dois lados da testeira e o suporte da espada do Asta de perfil. Veja se o livro do Yuno fica no cinto nas palmas e na comemoração, se os laços da Noelle acompanham o cabelo na dança e se a capa do Yami deixa o outro ombro livre ao acenar.

### John Rocket League

O alter ego do Luan fica em Rocket League, com o corpo e o rosto expressivo do criador. A referência enviada mostra os cachos com risca, os óculos redondos, o bigode cheio e o tronco de atleta. A fivela leva o losango para a cintura e deixa as mãos livres para as ações comuns.

A segunda pele atlética preserva os pesos e os controles de corpo. A primeira cor dá o tom da malha, a segunda pinta a cintura e as munhequeiras e a terceira define a sombra dos músculos. Na receita do John, a primeira coincide com a pele. Se mudar o tom de pele, ajuste as cores da malha e da sombra também.

```sh
blender -b "$BASE" --python-exit-code 1 --python scripts/criador/cabelos.py -- "$KIT" cachos-repartidos
blender -b "$BASE" --python-exit-code 1 --python scripts/criador/pecas.py -- "$KIT" segunda-pele-atletica
blender -b --python-exit-code 1 --python scripts/criador/adereco.py -- "$KIT" bigode-cheio fivela-de-cristal
python3 scripts/criador/estilos.py "$KIT"
python3 scripts/criador/receitas.py "$KIT" base:john-rocket-league
python3 scripts/criador/prova.py "$KIT" bigode-cheio fivela-de-cristal
node scripts/criador/conferir-corpos.mjs "$KIT"
python3 scripts/criador/miniaturas.py "$KIT" base-john-rocket-league cabelo-cachos-repartidos cima-segunda-pele-atletica face-bigode-cheio cintura-fivela-de-cristal
```

### Peças de arena

A faixa de guerra é uma marca da pele. O desenho contorna o olho esquerdo sem cobrir as pálpebras. A segunda pele de guerra usa os mesmos controles da atlética, com a terceira cor na pintura e a segunda no couro. A ombreira usa o ombro direito e o cinturão acompanha o quadril. Para duas lâminas, escolha a Lâmina de brasa nas duas mãos. O criador espelha a pegada.

```sh
blender -b "$BASE" --python-exit-code 1 --python scripts/criador/pecas.py -- "$KIT" segunda-pele-de-guerra
aderecos="lamina-de-brasa cinturao-de-tiras cavanhaque-em-ponta ombreira-de-arena"
blender -b --python-exit-code 1 --python scripts/criador/adereco.py -- "$KIT" $aderecos
python3 scripts/criador/rosto.py "$KIT"
python3 scripts/criador/prova.py "$KIT" $aderecos
python3 scripts/criador/miniaturas.py "$KIT" mao-lamina-de-brasa cintura-cinturao-de-tiras face-cavanhaque-em-ponta ombro-ombreira-de-arena cima-segunda-pele-de-guerra marcas-faixa-de-guerra
```

Confira o encaixe da ombreira ao acenar, as mãos nas palmas e a posição do cinturão no passinho.

### Equipamento de vigia e íris luminosa

Exporte `espada-de-vigia`, `escudo-de-vigia` e `gorro-de-vigia` com `adereco.py`. A espada e o escudo usam a pegada de punho e podem trocar de mão. O gorro comprime a franja sob a barra. Confira também o perfil para ver o espaço entre a nuca e a ponta do gorro.

A opção `luminosa` de `rosto.py` usa a cor dos olhos na íris e na parte branca. As pálpebras continuam articuladas. Ao conferir, alterne a cor e teste a piscada e o grito. Gere as miniaturas de ambas as mãos, do gorro e da íris.
