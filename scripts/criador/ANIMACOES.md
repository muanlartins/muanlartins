# Moving the characters (animations)

Since 2026-12-11 (Luan: "não dá murro em ponta de faca… vamos estabelecer uma boa documentação e procedimento em relação
aos nossos personagens 3D"). Every character on the stand, the Aula and the Consultório is the one **Klein Toon Chibi**
mannequin (`README.md`), so a move made once works for everyone. This file is how a move gets there: where it comes from,
how it's put on our skeleton, how it's checked and how a scene plays it. Agents (Claude, Codex) read it before adding or
changing a move.

## The rule: don't key poses by hand

A move is **taken from an animator's work or a motion capture and retargeted**, never posed key by key in code. Hand
keys (degrees and directions typed in a script) came out stiff every time: on 2026-12-11 a hand-made walk, jump and
corner were redone this way in minutes and looked like people. Keying by hand is only for what no library has
(Codex's `animar.py` in the workshop does it, with a mocap reference beside it).

## Where moves come from

| Source | What | Licence | Where |
|---|---|---|---|
| Quaternius, **Universal Animation Library** (Standard) | 43 clips: idle, walk, jog, sprint, crouch, jump (start, loop, land), sit (enter, idle, talk, exit), talk, interact, push, roll, dance, swim, punches, sword, pistol, spell | CC0 1.0 | `~/.local/share/muanlartins/criador/fontes/quaternius/UAL1_Standard.glb` |
| Quaternius, **Universal Animation Library 2** (Standard) | 43 clips: folded arms, no, yes, phone, lantern, climb 1 m, ninja jump, slide, carry walk, farming, chest open, throw, zombie, shield and sword | CC0 1.0 | `…/quaternius/UAL2_Standard.glb` |
| CMU Graphics Lab Motion Capture Database | thousands of real takes (walks, dances, sports, greetings, daily life): the way to a move that must look like a person and not an animator's | free for any use, no redistributing the raw files | BVH in `~/.local/share/muanlartins/criador/fontes/cmu/<take>.bvh`, from the mirror in `movimentos.json`'s `fontes.cmu.url` |
| Microsoft **Rocketbox** | 417 captures of people standing, each from a woman and a man: clapping, waving, cheering, talking, pointing | MIT, © 2020 Microsoft: keep the notice | `…/rocketbox/<take>.fbx`, from `Assets/Animations/all_animations_max_motextr_static/` in `movimentos.json`'s `fontes.rocketbox.url` |
| **KayKit** Character Animations 1.1 | 161 clips of a big-headed toy of a person: waving, cheering, sitting, lying down, tools, combat | CC0 1.0, Kay Lousberg | `…/kaykit/pacote/`, from `kaylousberg.itch.io/kaykit-character-animations` (Free) |

Both Quaternius packs are on itch.io for free ("name your price", 0): `quaternius.itch.io/universal-animation-library`
and `…-library-2`. Their pages answer a script's download only through the page's own button, so fetch them with a
headless browser clicking it (Playwright and `scripts/torcedor/render.py`'s `navegador()`); the Standard zip's
`Unreal-Godot/*_Standard.glb` is the one used (the `_RM` file has root motion baked in: not needed, the scenes move
the characters). Every clip of both can be watched at `quaternius.com/animviewer.html`. The paid tiers (Pro: about 70%
more clips) are a choice of Luan's, never bought by an agent.

Other places worth knowing, checked before use: Mixamo (free with an Adobe account, but its licence forbids handing
out the raw files and it needs a login: ask Luan), Kimodo and HY-Motion (open text-to-motion models, 2025–26; their
weights' licences vary, check each before using one). A source goes in this table only once its licence was read.

## The pipeline

```
fontes/*.glb ──transferir.py (Blender)──▶ movimentos.glb ──kit──▶ vivo.js (scenes) / personagem.js (pictures)
                    ▲
             movimentos.json (which clip of which source, how)
```

1. **Pick the clip.** Watch it in the animviewer (or list a file's clips: their names and lengths are in the GLB's
   JSON). Prefer a clip that does the whole thing (standing up from a chair) over stitching.
2. **Name it in `movimentos.json`**, a lowercase Portuguese name with underscores (it's what scenes call), its source
   and clip, and the options it needs:
   - `de` / `ate`: a stretch of it, in seconds;
   - `velocidade`: faster (2) or slower (0.5);
   - `no_lugar`: the travel along the floor taken out (a walk the scene moves itself; the libraries' non-`_RM` clips
     already walk in place, but a drift would make feet slide);
   - `olhar: "frente"`: a clip standing or walking looks ahead (the head's mean pitch taken against the horizon);
   - `endireitar`: per bone, how much of the clip's mean pitch to take off (`{"J_Bip_C_UpperChest": 0.5}` straightens
     an idle's slouch).
   - `tronco`: `{ "fonte", "clipe" }`, a second clip for everything from the spine up (trunk, arms, head), over the
     first's legs and hips (looped by their own length); the move lasts the trunk's clip. A seated gesture no library
     has: the Aula's snack break eats and reaches into the bag sitting (`sentado_comendo` = Sitting_Idle_Loop's legs
     + Consume, `sentado_pegando` = + PickUp_Table; 2026-12-12).
     The trunk's clip may be another rig's (`dar_tchau`: our idle under KayKit's Waving): what that rig lacks follows the
     base, and `braco` (`"R"`) takes only that arm, its hand open. Prefer a clip animated for a big head, as this
     one, to a capture with its hand moved by `maos`: that put the arm into the body (Luan, 2027-01-01).
   - `laco`: seconds of a capture's end melted into what came before its start, so a real take loops without a jump;
   - `piso`: metres to lift (or lower) a take whose feet don't land on the floor.
   - `prumo`: false keeps a take's lean (a boxer's guard, somebody lying down); the rest are stood up plumb.
   - `maos`: where the hands are, for our proportions. A chibi's head is wide and its arms short, so a wave copied
     angle by angle passes before the face and a clap crosses the forearms. `{ "palmas": { "frente", "altura", "abre" } }`
     brings both palms before the chest and together when the actor's meet; `{ "aceno": { "lado", "fora", "frente",
     "altura", "ganho" } }` takes the waving hand's path out beside the head. The rhythm and the body stay the take's.
   A CMU take has no clip names: its source has a `pasta` and a `mapa` (`cmu`), `clipe` is the take's file (`05_01`),
   and `de`/`ate` cut it. The take is turned to face our front and brought to the origin by itself.
3. **Build it:**
   `blender -b ~/.local/share/muanlartins/criador/base.blend --python scripts/criador/transferir.py -- <out>/movimentos.glb`
   (about 10 s for ten clips; names after the path make only those, to try one). It prints each clip's frames and
   the corrections it made.
   To add a move or two, make only those (`<out>` with a copy of the kit's `base.glb` in it) and put them in the kit's file
   with `juntar_clipes.py`, which leaves every other clip as it is.
4. **Look at it** (below), fix the options, build again.
5. **Ship it:** copy it into the kit (`~/.local/share/muanlartins/criador/kit/movimentos.glb`) and publish the kit
   (`README.md`, "Shipping the kit"; `movimentos.glb` is in its package). Add the name to `DE_PE` in
   `public/stream/torcedor3d/vivo.js`, or to `SENTADOS` for a seated one (`scripts/criador.test.mjs` fails until it's
   in one of them).

### What `transferir.py` does

Our skeleton is VRoid's (`J_Bip_*`, A pose, Z up, facing −Y); the libraries' is Unreal's mannequin (`pelvis`,
`spine_01`…, T pose, the same facing). `MAPA_UE` pairs them bone by bone, fingers included; another rig is one more
map. For every frame:

- each **limb** bone (arms, hands, fingers, legs, feet) is first laid like the source's rest (turned the shortest way
  from our A pose to their T pose), then takes the source bone's turn from its rest, in the world. So a T or an A
  pose, longer or shorter bones, don't matter: directions are copied, not angles;
- the **spine and the head** keep our posture and take only the source's turns (laid like theirs, our chibi
  hunched);
- the **hips** take the source's travel, scaled by the two hips' heights (theirs 0.92 m, ours 0.91 m), so a jump keeps
  its height and the feet their floor;
- **the chibi's head** (1.7× a body's) gets two corrections, since an animator's slight look down reads on it as
  staring at the floor: the clip's mean bend of the neck is taken off (or its mean pitch against the horizon, with
  `olhar: "frente"`), and the face never points more than 12° below the horizon (`OLHAR_MIN`, softly);
- bones the source lacks (eyes, hair, clothes' springs) keep our rest.

Then the clips go out as NLA tracks at 24 fps and `acoes.py` keeps what the runtime binds: every bone's rotation and
the hips' translation.

## Checking a move

Critical eyes first (`revisar-visual-critico`): front, profile and back, the defects before the wins. What goes wrong
on a chibi:

- the head looking down (the face gone, only hair) or thrown back;
- hands through the head or the body (its arms are short and its head wide: a hand to the face goes into it);
- feet sliding on the floor in a walk, or sunk in it;
- a pop where a loop wraps or where two clips blend.

Many at once (picking takes, or a last look at a batch): `scripts/criador/folha_movimentos.py <out.jpg> <clip> …`
draws one sheet, a row per clip.

The viewer draws a clip from three sides on any recipe, frame by frame, and a sheet of them: a page with three
cameras (front ¾, side, back) on `criarVivo`, served with the kit beside a test copy of `movimentos.glb`, stepped by
Playwright (`scripts/torcedor/render.py`'s `navegador()`), 24 fps into a video and a contact sheet. With `anda` it
moves the root at `passada()`'s speed to check the feet against the floor. Never while OBS is live or recording.

## Profile buttons and champion emotes

A clip the viewer can play carries an `acao` object in `movimentos.json`. The exporter writes it into the GLB animation's extras. Give it a `rotulo`, a timeline of `expressoes` in seconds and, for a short repeating step, a number of `voltas`. The kit reads the actual clip duration. The profile preview, creator and live actor expose the same list of names, labels and durations (`acoes`). The live actor also plays the expression timeline and restores its scene expression on returning to idle. A kit missing a clip also omits its button.

The salsa (`danca`) and Quaternius step (`passinho`) free the hands for the duration of the capture. Test a slender and a broad recipe with a long hand prop. Check the wrist, elbow and fingertips past the hair at 24 fps, then switch to idle and check that the original grip returns. The trophy (`erguer_taca`) and bottle (`champanhe`) belong to the move. So does the stack of notes of `chuva` (the Pix's rain, `public/stream/chuva.html`): Quaternius's talking idle for the body, the left hand holding the stack before the chest and the right thumbing a note off it every 0.42 s by IK over the clip (the same reach as the writing on the board), each note flying out in 3D; it has no `acao`, so it is no profile button, only the scene's. Their hand targets and effects are in `torcedor3d/emotes.js`, shared by the stage and live actor. The champion raises the trophy first, then plays the action saved in `t3.reacaoTitulo` (champagne by default). A goal dedication plays `t3.reacaoGol` on the same stage. The electrical discharge combines a folded-arm stance, two hand targets and an animated ribbon between the fingers. Each character can use it. Its local rehearsal is `/stream/campeonato.html?demo=campeao&mudo`.

## Playing moves in a scene

`criarVivo` (`public/stream/torcedor3d/vivo.js`) is the live character:

- `acao(nome, { transicao })` switches clip, **blending** from the pose it was in (0.3 s by default; any clip into
  any clip, so no pop);
- `atualizar(t)` plays it at `t` seconds (the scene keeps the clock: a one-shot runs from 0, a loop wraps);
- `passada("andar")` is the walk's speed in the root's units a second, measured off its feet: move the root that fast
  (times its scale) and the feet stay planted;
- `DE_PE` clips are placed with their feet on the idle's floor: the scene puts the root on the floor; `SENTADOS`
  (`sentado_quieto`, `sentado_falando`) by their hips, as Codex's `sentado`, on the seat the scene gives them;
- `alcancar({ R: ponto })` pulls a hand to a point over the clip (two-bone IK: writing on a board, holding a mouse)
  and `olhar(giro)` turns the head over it.

The Aula's detention (`public/stream/aula.html`, "on foot") is the example: standing up from the desk (`levantar`),
walking the free lanes (`andar`), jumping onto the books (`pulo_sobe`, an arc the scene draws, `pulo_pousa`),
writing with the hand on the chalk (`em_pe` + IK), sulking in the corner on a stool (`emburrado`), and back (`sentar`); seated, the class
idles on `sentado_quieto` and talks on `sentado_falando` while its line is up.

## Who does what

Claude and Codex both follow this. Codex makes characters and their own clips in its workshop
(`~/repos/klein-toon-kl6jIXTa`, `MANUAL.md`); a move for every character comes here, as a line of `movimentos.json`.
A move only Luan can judge (a celebration that's the channel's own) is shown to him as a sheet or a video before it
ships.

## Comemorações de personagem

A chave `assinatura` em `bases.json` associa a miniatura de uma ação ao seu personagem de origem. O ID é a chave de um clipe com `acao` em `movimentos.json`. A geometria temporária e sua evolução ao longo do clipe ficam em `assinaturas.js`. As mãos, a cabeça e o quadril são amostrados na pose atual do ator. O mesmo efeito acompanha uma receita baixa ou larga, inclusive no palco do OBS.

Revise o vídeo no personagem de origem e em outro corpo com um acessório na mão. Confira a entrada do efeito, a posição das mãos no ápice do gesto e a volta para parado, quando o objeto equipado reaparece. Depois gere as oito poses da miniatura com `miniaturas.py`.

Na revisão de um golpe, assista ao clipe no tempo real, incluindo a preparação e a volta para parado. Um vídeo com todos os gestos esticados à mesma duração esconde justamente a aceleração do Zenitsu. Para chão, confira o punho ou a palma de perfil e o outro braço de frente. O instante de contato usado pela pose também dispara a fissura ou o selo.

Para lâminas, a origem do rastro é a empunhadura na pose avaliada. O criador amostra a trajetória em intervalos fixos, inclusive ao renderizar uma miniatura diretamente no meio do corte. A faixa de água, a espuma e o reflexo têm o mesmo ponto de partida na lâmina. Confira um quadro antes, durante e depois da passagem mais rápida, também em uma receita de outras proporções. No Blender, Motion Paths permite conferir o arco entre poses. No Three.js, BufferGeometry permite atualizar os vértices da faixa no mesmo espaço da mão. [Blender — Motion Paths](https://docs.blender.org/manual/en/latest/animation/motion_paths.html) · [Three.js — Custom BufferGeometry](https://threejs.org/manual/pages/custom-buffergeometry.html)

No Jajanken, confira de frente se a palma esquerda apoia o punho direito durante a carga. De perfil, confira se a mão de apoio recua antes de o braço direito se estender. A onda de pressão nasce na posição dos nós dos dedos em `IMPACTO_JAJANKEN` e segue a direção do antebraço naquele instante. Abra a miniatura diretamente depois do impacto para verificar que a onda ocupa o mesmo lugar que no vídeo. [Referência do gesto de carga, figura 4.1](https://monami.hs-mittweida.de/frontdoor/deliver/index/docId/15338/file/2024_BA_Benjamin_Scholz.pdf#page=42)
