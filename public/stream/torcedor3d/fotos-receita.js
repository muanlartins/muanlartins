export async function fotografarReceita(P, { look, poses, px, quadro: q = "inteiro" }, FOTO_H) {
  // the oven's px is pixels per unit of boneco.js's frame; a character's picture is the frame's height in pixels
  const altura = Math.max(16, Math.round(px * (FOTO_H[q] ?? FOTO_H.inteiro)))
  // December's hat ("gorro", "elfo"), which a made-to-measure character has in its sheets, put on the model
  const chapeu = look.variante && look.variante !== "normal" ? look.variante : null
  const telas = q === "bola"
    ? { bola: await P.mapaDaBola(look.personagem, px, chapeu, look.corTime) }
    : await P.fotos(look.personagem, poses, { altura, quadro: q, cor: look.corTime ?? "", chapeu })
  if (!telas) throw new Error(`sem receita ${look.personagem}`)
  const out = {}
  for (const [pose, c] of Object.entries(telas)) {
    if (!c) throw new Error("sem imagem do personagem")
    const img = await createImageBitmap(c)
    out[pose] = { img, x: 0, y: 0, W: c.width, H: c.height, ancoras: c.ancoras ?? {} }
  }
  return out
}
