# Klein Toon Chibi: the characters' identity

What makes a character on the stand, the card and the live's scenes look like the channel's. Every character uses the same creator kit (`/perfil`, `scripts/criador/README.md`), so a viewer's own sits
in the same row as Frieren or the Cozinheiro and belongs there. The brand itself is [README.md](README.md); screens are
[interface.md](interface.md).

Where it came from: Luan's picks on the 3D fans (2026-12-07: "C", Klein toon; the open, local pipeline), the chibi
proportion he approved on 2026-12-09 ("chibi marcado", Codex's `MANUAL.md` in the Klein Toon package), and the
creator (2026-12-10: one model of our own, fixed options in many places plus free pieces, and a plain default for
everyone who makes nothing). What isn't decided is marked **(a decidir)**.

## In one paragraph

A small anime figure with a big head, drawn flat: one clean step from light to shadow, the shadow tinted lavender
and dotted at 45° like the brand's lattice, a Klein claro rim on the edge away from the light, thin navy lines.
Plain, readable colours, never logos. The face carries it: big eyes with a highlight, a nose that's a mark, a mouth
that moves. It must read at 130 px on a card and as one of 36 on the stand.

## The body

- **One mannequin** for every creator character: VRoid's CC0 female base, neutralised (`scripts/criador/base.py`),
  the build set by sliders for build, musculature, overall volume, belly, hips, leg volume, leg length and height, never a second base.
- **Chibi marcado:** the head 1.86× an anime body's, the whole figure 0.84× (Leila and Neila's, the approved
  human reference; the made-to-measure ones range from 1.50× to 1.78× by anatomy). The mannequin bakes 1.7× and
  the runtime adds the rest (`kit.js`'s `MARCADO`). Head scale is fixed, including on old or imported codes. Eye shape, expression, skin and hair remain choices.
- **One movement standard** (Luan, 2026-12-18). Even a creature is a chibi fan. Use the face, hair, palette, clothing and removable details to suggest the reference. Keep the mannequin's body, expressions and full articulation. A costume cannot replace the body or head, freeze the face or lock the pelvis and legs. The same fan must be able to sit, stand, wave, clap and dance on request.
- **Removable masks** (Luan, 2026-12-18). An approved head accessory may cover the moving face with a fixed expression. It comes off with its sculpted eyes, smile or beak and leaves the editable face underneath. Use this sparingly. Keep all 58 weighted joints in both dances, with and without the mask. See the [approved list](../scripts/criador/README.md#máscaras-removíveis).
- **A pose with weight:** idle arms hang relaxed (16° under the A pose), the moves are shared by everyone (`acoes.glb`).
- Distinctive silhouettes come from shared body controls and catalogue parts. New traits must be available to everyone through the creator.

## The toon

All in one shader (`personagem.js`, `VERT`/`FRAG`), so every character is lit the same:

| Piece | Value | Why |
|---|---|---|
| Light | from the front-left and above (`uLuz` −0.55, 0.65, 0.75), one hard step with a hair of antialiasing | flat, like a drawing |
| Shadow | the colour × lavender `#8d9ef2` | the shadow leans to Klein instead of grey |
| Halftone | dots on a 6 px grid turned 45°, growing into the deep shadow (×0.74) | the lattice's angle, inside the character |
| Rim | Klein claro `#85A7FF`, hard, on the edge facing back-right (`uRimDir`) | the brand's accent outlines the silhouette on the Klein ground |
| Lines | 2 px, navy `#001447` mixed with each colour's own dark, at the silhouette and where parts meet | read at any size, never black |
| Skin | the base's skin texture recoloured to the recipe's skin, its shadow step a little earlier; calibrated so the hex picked is the lit forehead's colour (`kit.js`'s `PELE_DO_MANEQUIM`) | soft but still one step; what you pick is what you get |

Never add a second light, specular shine, gradients or realistic textures. Colours are flat; detail is shape and line.

## Colour

- **Plain clothes are muted** (`receita.js`'s `ROUPAS`, `CALCAS`): a default reads as "padrão", and any team's colour
  over it pops. A plain default's shirt takes their team's colour.
- **Skin** in ten steps from light to deep (`PELES`), any other by choice; **hair** in natural browns, blacks and
  blondes, with red and grey (grey only by choice); **eyes** in eight (`OLHOS`).
- **Two colours a part** (T1 the main, T2 the trims): a collar, cuffs, a sole, the hair's shadow.
- **No logos, crests, brand marks or printed text** on anyone, in any part or free piece; a team is its colours.
- A character stands on Klein (the live) and on the light ground (the site): check both.

## The face

- **Eyes:** big, anime, with a highlight; seven shapes (round, big, slanted, drooping, narrow, calm, feline) and
  four irises (plain, small, big, no shine). The eyes are what a viewer recognises at 130 px: they come first.
- **Brows** follow the hair's colour; seven shapes. **Lashes** off or long.
- **Nose:** a mark, not a shape: a dot, a stroke, a shadow, a button, nostrils (or none, by choice).
- **Mouth:** small and moving (the expressions: smile, confident, shout, laugh…); four shapes.
- **Marks:** freckles, blush, anime flush, a mole, dark circles (the strong ones by choice only).
- All drawn on the skin or shaped from the base's own face (`rosto.py`, `base.py`), so the face stays one surface
  and its lines stay clean.

## Hair

Anime hair: a cap that hugs the skull and pointed locks with weight, a fringe that frames the eyes, cel-shaded in
two tones (T1, T2). Ten styles today (short, side fringe, spiky, bob, long, ponytail, bun, afro, curls, shaved),
each made by script (`cabelos.py`). A new style keeps the eyes free and the silhouette distinct from the others' at
stand size.

In December the stand's hat (gorro, or the elf's) sits on whatever the head wears: `kit.js` measures the recipe's
hair (its dome's top, not a bun's or a spike's, and its width there) and fits the hat's brim a little wider. A new
style is checked with both hats on.

## The plain default

Luan, 2026-12-10: whoever arrives and makes nothing is "sem graça" and "padrão" but different from everyone else.
`receitaPadrao(login)` draws, from the login and always the same: skin, build, eyes, iris, brows, lashes, nose,
mouth, a rare mark, eye colour, hair style and colour, and plain clothes (T-shirt or V-neck or long sleeves; shorts
or trousers; sneakers), only from what the catalogue marks `padrao`. No accessories, no strong options, nothing
that looks chosen. Two defaults side by side should look like two different people in the same uniform style.

## Free pieces

Up to 12 primitives (sphere, box, cylinder, cone, capsule, torus, star, heart, horn, ear) on bones, in the toon:
for accessories (a headset, elf ears, earrings, a necklace, horns), not for garments. They keep the identity's
rules: flat colour, no text or logos, nothing that hides the eyes. Leila's headset and Neila's ears and jewellery
are the examples (`scripts/criador/exemplos/`).

## Props

Luan, 2026-12-10: the props and where they go (hand, back, head) are most of what makes a style. A prop is a
rigid model hung on one of the body's named points (the skull's top, the face, the ears, the neck, the back, each
hand; Roblox's attachments' way, since 2026-12-10), fitted to each character's own measures, in the toon with two or
three colours:
- a hat sits on the hair, and on a cap under it;
- a cap covers the hair, which is pressed in under it with the fringe out;
- glasses sit on the eyes, earrings at the ears;
- what a hand holds is upright in a closed fist, with the thumb over it.

Nothing floats over the hair or sinks into the face, and it reads at the stand's size by its silhouette. Each is
checked on its proof sheet (six hairs or three builds, four views, 130 px). The guide is `scripts/criador/README.md`.

## Styles

Luan, 2026-12-10: the four ready-made characters (Cozinheiro, Pescadora, Pirata, Skatista) became styles of the
creator: their clothes from the kit's parts, their props from them. A style changes the clothes and the props only;
the body, the face and the hair stay the person's. More styles, and how they show, are still his call.

The four themselves are recipes on this mannequin since 2026-12-10 (each its own skin, hair, build and face, with a
moustache, a goatee and an eye patch as free pieces): whoever picked one is drawn so, in their team's colour when
they have one.

## Before shipping a character or a part

1. Front, three quarters, side and back, and one move: nothing floats, pokes through or tears; on a magenta ground
   (`fundo=%23ff00ff` in the harness) a hole shows at once.
2. At 130 and 260 px (the card) and in a row of 36 (the stand): the eyes and the silhouette still read.
3. On Klein and on the light ground.
4. Only the toon above: no second light, no texture, no text, no logo.
5. Lead the review with what's wrong; a defect found is fixed in the script that made it, never by hand.
