// The oven: fas3d.js's fans baked in a worker, so no frame of the overlay pays for building one (criarBoneco takes 5 to
// 80 ms in one go, which no step can split). The very same boneco.js on an OffscreenCanvas: a worker has no document,
// so the canvases it asks for are OffscreenCanvases, and no import map, so "three" and its own imports are rewritten
// to full addresses before it's imported. Messages: { id, look, poses, px, quadro } in; { id, fotos, ms } out, the
// ImageBitmaps transferred (a creator's character, a "K1:"/"KP:" look.personagem, by personagem.js over the kit);
// { pronto } once warmed up (one fan baked and dropped: the shaders' first compile happens
// here, not at the first fan anyone sees); { falhou } if it can't, and the page bakes on its own thread instead.
const THREE_URL = "https://cdn.jsdelivr.net/npm/three@0.182.0/build/three.module.js"
const REF_RECEITA = /^(K1:[A-Za-z0-9_-]{8,6000}|KP:[a-z0-9_]{1,25})$/
const tela = () => Object.assign(new OffscreenCanvas(1, 1), { style: {} })
self.document = { createElement: tela, createElementNS: tela }

const base = new URL("./torcedor3d/", self.location.href)
let fotografo = null

async function abrir() {
  const reescrever = (src) => src.replace(/from "three"/g, `from "${THREE_URL}"`).replace(/from "\.\/([\w-]+\.js)"/g, (_, f) => `from "${new URL(f, base).href}"`)
  const src = await (await fetch(new URL("boneco.js", base))).text()
  const url = URL.createObjectURL(new Blob([reescrever(src)], { type: "text/javascript" }))
  const B = await import(url)
  const { normalizar } = await import(new URL("esquema.js", base).href)
  // The shirt's number is painted in the overlays' face.
  try {
    self.fonts.add(await new FontFace("Space Grotesk", `url(${new URL("../space-grotesk.ttf", base).href})`, { weight: "300 700" }).load())
  } catch {
    // Without it, the number falls back to a sans-serif.
  }
  fotografo = B.fotografo
  FOTO_H = Object.fromEntries(Object.entries(B.FOTO).map(([k, v]) => [k, v.h]))
  const fotos = await assar({ look: normalizar({ numOn: true }), poses: ["parado", "cima"], px: 20 }, false)
  for (const f of Object.values(fotos)) f.img.close()
}

// --- A creator's character (a "K1:"/"KP:" reference in look.personagem): personagem.js's photographer over the kit.
// Its modules, and three's addons on the CDN, import three by bare name and each other by path, which a worker can't
// resolve without an import map: each is fetched and rewritten into a blob, its imports pointing at the other blobs
// ("three" at the one build every page uses). Dynamic imports resolve their blob only when they run (personagem.js
// imports kit.js so, and kit.js imports personagem.js back).
const ADDONS = "https://cdn.jsdelivr.net/npm/three@0.182.0/examples/jsm/"
const modulos = new Map()
const resolver = (spec, de) =>
  spec === "three" ? null : spec.startsWith("three/addons/") ? ADDONS + spec.slice(13) : new URL(spec, de).href
self.__modulo = (url) => modulo(url)
function modulo(url) {
  if (!modulos.has(url))
    modulos.set(url, (async () => {
      const r = await fetch(url).catch(() => null)
      if (!r?.ok) throw new Error(`forno: não baixou ${url}`)
      let src = await r.text()
      // import/export … from "…" statements only (a comment's "from 'x'" isn't one)
      const DECL = /(^|[;\n])(\s*(?:import|export)\b[^;'"`]*?\bfrom\s*)["']([^"']+)["']/g
      const estaticos = new Set([...src.matchAll(DECL)].map((m) => m[3]))
      const urls = {}
      await Promise.all([...estaticos].map(async (spec) => {
        const alvo = resolver(spec, url)
        urls[spec] = alvo ? await modulo(alvo) : THREE_URL
      }))
      src = src
        .replace(DECL, (_, a, b, spec) => `${a}${b}"${urls[spec]}"`)
        .replace(/\bimport\(\s*["'](\.[^"']+)["']\s*\)/g, (_, spec) => `self.__modulo("${new URL(spec, url).href}").then((u) => import(u))`)
      return URL.createObjectURL(new Blob([src], { type: "text/javascript" }))
    })())
  return modulos.get(url)
}
let criador = null
async function assarReceita({ look, poses, px, quadro: q = "inteiro" }) {
  criador ??= modulo(new URL("personagem.js", base).href).then((u) => import(u))
  const P = await criador
  // the oven's px is pixels per unit of boneco.js's frame; a character's picture is the frame's height in pixels
  const altura = Math.max(16, Math.round(px * (FOTO_H[q] ?? FOTO_H.inteiro)))
  // December's hat ("gorro", "elfo"), which a made-to-measure character has in its sheets, put on the model
  const chapeu = look.variante && look.variante !== "normal" ? look.variante : null
  const telas = await P.fotos(look.personagem, poses, { altura, quadro: q, cor: look.corTime ?? "", chapeu })
  if (!telas) throw new Error(`sem receita ${look.personagem}`)
  const out = {}
  for (const [pose, c] of Object.entries(telas)) {
    const img = await createImageBitmap(c)
    out[pose] = { img, x: 0, y: 0, W: c.width, H: c.height, ancoras: c.ancoras ?? {} }
  }
  return out
}
let FOTO_H = {}

const espera = () => new Promise((r) => setTimeout(r, 2))
// A frame between steps, so the GPU this shares with the page (and OBS) gets its turn: a fan's steps spread over a few
// frames instead of holding the GPU 20 to 80 ms in one go.
// (A worker's animation frame may never come without a canvas on screen: whichever comes first, it or 20 ms.)
const quadro = () =>
  new Promise((r) => {
    self.requestAnimationFrame?.(() => r())
    setTimeout(r, 20)
  })
async function assar({ look, poses, px, quadro: q = "inteiro" }, pausar = true) {
  const s = fotografo.sessao(look, poses, { px, quadro: q })
  for (;;) {
    while (s.esperando) await espera()
    if (s.passo()) break
    if (pausar) await quadro()
  }
  return s.pronto
}

const aberto = abrir()
aberto.then(
  () => self.postMessage({ pronto: true }),
  (e) => self.postMessage({ falhou: String(e?.message ?? e) }),
)

self.onmessage = async ({ data }) => {
  const t0 = performance.now()
  try {
    await aberto
    const fotos = REF_RECEITA.test(data.look?.personagem ?? "") ? await assarReceita(data) : await assar(data)
    self.postMessage({ id: data.id, fotos, ms: performance.now() - t0 }, Object.values(fotos).map((f) => f.img))
  } catch (e) {
    self.postMessage({ id: data.id, erro: String(e?.message ?? e) })
  }
}
