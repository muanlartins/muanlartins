// The live's stand in 3D (approved by Luan on 2026-11-22, the prototype's arquibancada.js): rows of steps with the
// fans' pictures on them, their names at 18 px on each row's riser (taking turns when they'd touch), breathing,
// blinking, the flags and the drum, the talker coming forward to the rail with the chat line beside their face, and
// the stand's moments. One canvas, drawn each frame from pictures only: the 3D runs once per fan and pose, in small
// steps (fas3d.js's queue), never per frame. Shared by torcida.html (the live's band, one row).
//
// criarArquibancada(canvas, { largura, altura, acima, porFila, lugares, espalhar, umaFila, nomesCurtos, marca, convite, bandeira })
//   → the stand. porFila: seats a row (up to two rows, then from the third); lugares: how many stand at most (4 rows of
//   the second); espalhar: the seats spread over the whole width, as many to a row as there are people (6 at least),
//   instead of fixed seats; doCentro: each row filled from its middle outwards, so the first of the list stands at the
//   front row's centre; umaFila: always one row (the live's band, since 2026-12-01, Luan: two rows made everyone too
//   small), each fan `umaFila` px from the next (or 96) until the row fills the width, then closer and smaller as
//   more come, up to `lugares`, the names taking two heights on the riser once they'd touch; esconde: how much of a
//   one-row stand's busts may stand behind the riser, in units (1.5), so few people show bigger heads and shoulders
//   (2026-12-11); nomesCurtos: every name always up, cut to its first 8 characters (6 when 8 don't fit the
//   seat at 18 px), instead of taking turns, the rank's emblem on their shirt as a pin so the name has the whole seat.
//   camarote: the VIP box in the middle of a one-row stand (viewer Duolingo's idea, 2027-01-01): whoever comes with
//   `vip: true` in dispor's list (three at most, the first at its centre) sits there, on a sofa behind a velvet rope,
//   with more room, bigger once the row is crowded, under a warm light that flares on our goal; the rest sit outwards
//   from its ends. No `vip` in the list, no box. { noAr(), chegou(login) }: whoever wins a seat arrives by the way they
//   chose on /perfil (`chegada`, camarote.js's CHEGADAS), at a quiet moment while `noAr()`, unless `chegou(login)` says
//   they already did this live; until then they stay in the row and their seat is reserved. aoChegar(login): they landed.
//   dispor(lista, { animar, lados })  who stands where: [{ login, nome, aparencia, emblema, canal, lado, time }] in
//                              order (the front row first, left to right), at most `capacidade`; aparencia is the
//                              profile API's (the 3D look, or the 2D one turned 3D); animar: newcomers run in from the
//                              right. A split stand (the RLCS co-stream, one row): `lado` "a" | "b" | null groups the
//                              fans left to right as given, an aisle between groups, and `time` ({ cor, detalhe })
//                              dresses a fan in their team's colours (a character's shirt takes `cor`); `lados`
//                              ({ a: { cor, detalhe }, b }) paints each side's seats in its team's colours.
//   sair(login)                sinks away (0.6 s), then goes, pictures and all
//   evento(tipo, { placa, ms, confete, de })   "gol" (their own celebrations rippling, flags, drum, the plate's
//                              word, confetti), "deles" (a slump), "defesa" (a quick cheer), "ola" (from the left, or
//                              from someone's login in `de`), "lados" (a split stand's game: `ganha` "a" | "b"
//                              celebrates with confetti in `cores` over its side, the other side slumps, the rest clap)
//   mover(login, tipo)         "pula", "danca", "comemora" (their own), "tchau" (a wave goodbye)
//   falar(login, texto, emotes) comes forward with the line in a balloon (three wait at most); `emotes` is the
//                              message's Twitch tag ("25:0-4/1902:6-10"), whose emotes show as their pictures
//   dedicar(login, ms)         comes forward, arms up (a goal dedicated to them)
//   natal(sim)                 Santa's hat on everyone, a garland and lights on the rail and lights along the top
//                              (arquibancada-natal.js)
//   bomba({ desde, explode })  the Bomba on his camera (bomba/tempo.js): they duck, laugh as it fails, and come back singed
//   grinch(sim)                the Grinch camera filter is on: the Christmas lights go out (and back when he goes)
//   confete()                  confetti without a goal (a Christmas sub)
//   elfos                      the Christmas Pix's elves (caos-natal.js): pedir(logins) bakes those fans in an elf's
//                              hat (green, red brim) ahead of anyone else, emprestar(login, sim) takes a fan out of
//                              their seat (it shows empty, their name stays) while another canvas draws them, fa(login)
//                              → { x, pe, k, fotos, elfo } (the elf's pictures once baked, else the seat's), soltar()
//   escurecer(fila, quanto)    the lights on one row (0 the front) going out: 0 lit, 1 dark (the goodbye, until 2026-12-12)
//   pausar(sim)                stops drawing while its scene is off the air (a copy in another overlay); the fans
//                              keep baking, and it draws again where everything is now
//   altura(px), ocupada(), onde(login) → { x, y } (the top of their head), fotos(login), capacidade, medidas
import { criarEnfeites } from "./arquibancada-natal.js"
import { acordar, bytes, comPersonagem, FOTO, fonte, personagemDe, soltar } from "./fas3d.js"
import { torcedorDe } from "./torcedor3d/antigo.js"
import { vestir } from "./torcedor3d/vestir.js"
import { ehReceita } from "./torcedor3d/elenco.js"
import {
  ACHOCOLATADO, DOCUMENTOS, ITENS, SABORES, TIPOS, VENDEDORES, bebida, desenharBandeja, desenharBigode, desenharBola, desenharDocumento, desenharGrito,
  desenharItem, desenharTimtim, desenharVoltoJa, desenharZzz, migalhasDe, saborDe, tipoDe,
} from "./arquibancada-vida.js"
import {
  BEBIDAS_VIP, GARCOM, ITENS_VIP, SEGURANCA, VEICULOS, chegadaDe, COM_BINOCULO, COM_OCULOS, desenharBandejaDePrata, desenharFlash,
  desenharReservado, desenharVeiculo, veiculoPronto,
} from "./camarote.js"
import { SEQUENCIAS, posesDe, quadroDe } from "./torcedor3d/sequencias.js"
import { T as BOMBA, relogio as relogioDaBomba, suave as rampa, mola, acaso as acasoDe } from "./bomba/tempo.js"
import { baforada, carregarFumaca } from "./bomba/arte.js"

const POSES = ["parado", "cima", "aceno", "palmas", "triste", "pisca"]
// A made-to-measure character also looks at its neighbours (whoever talks at the rail, a vendor passing): those two
// come with the seat's pictures. Everything else they do is a sequence (torcedor3d/sequencias.js: a few pictures along
// one of the kit's clips), baked one by one: the cheers and the slump ahead, quietly, the rest when about to be used.
const POSES_DE_PERSONAGEM = [...POSES, "olhaD", "olhaE"]
const POSES_DO_VENDEDOR = ["parado", "brinde#4", ...posesDe("anda")]
/** What each thing somebody does needs baked before it starts. */
const PRECISA = {
  telefone: () => ["telefone"], conversa: (v) => (v.lado > 0 ? ["conversaD", "riD"] : ["conversaE", "riE"]), come: () => ["morde"],
  dorme: () => ["dorme", "espreguica"], espreguica: () => ["espreguica"], olhando: () => ["olhando"], nervoso: () => ["nervoso"],
  emburrado: () => ["emburrado"], champanhe: () => ["brinde"], binoculo: () => ["binoculo"], fora: () => ["anda"], ri: (v) => [v.lado > 0 ? "riD" : "riE"], brinde: () => ["morde", "brinde"], pede: () => ["brinde"],
}
/** A celebration (the profile's `fes`) as a sequence; the handstand has none (the picture itself turns over). */
const FILME_DA_FESTA = { pula: "pula", danca: "danca", gira: "gira", acena: "acena", palmas: "palmas", bananeira: "pula" }
// A step of a walk's cycle, in units along the row: ten pictures for two strides.
const PASSO_DO_FILME = 0.32
// The Christmas Pix's elves, a character's (personagem.js's `elfo_*`), in the whole-body frame at the bust's scale: a
// character's `inteiro` is 0.55 m in boneco.js's 5.3 units, its `corpo` 1.06 m in 3.8
const POSES_DE_ELFO = ["elfo_parado", "elfo_vibra", "elfo_cima", ...[0, 1, 2, 3].flatMap((i) => [`elfo_anda${i}`, `elfo_carrega${i}`])]
const CORPO_POR_BUSTO = ((5.3 / 0.55) * 1.06) / 3.8
// Names on the live: never under 18 px (brand/interface.md).
const NOME = '600 18px "Space Grotesk", sans-serif'
const FORTE = '700 18px "Space Grotesk", sans-serif'
// The talker turns while talking, so its picture is drawn scaled: never less sharp than the old 260 px pictures.
const NITIDO = 260 / 5.3
// The last few talkers keep their sharp picture: the chat's regulars speak again soon.
const FALANTES = 4
// Chat lines waiting for the rail; a newer one pushes out the oldest. (6 and 20 s since 2026-12-13, Luan: two talking
// together, "1 some": with 3 and 6 s a burst, or a newcomer whose pictures took a while, lost lines.)
const FALAS = 6
const ESPERA_MS = 20000
const FALA_MS = 5000
const FALA_MIN_MS = 2200
const NAVY = "#001447"
// The rank's badge on a fan's shirt (short names): from 20 px on the smallest fans to 28 on the biggest.
const SELO_MIN = 20
const SELO_MAX = 28
const KLEIN = "#002fa7"
const CLARO = "#85a7ff"
const PAPEL = "#f4f5f7"
// The box's gold (brand/interface.md's `ouro`), its light and its shade; the rope's velvet.
const OURO = "#ffd166"
const OURO_CLARO = "#fff0c2"
const OURO_ESCURO = "#a8741a"
// Its seats' step (px, a full row and an empty one), the room at its ends, its own riser and how much bigger its fans get.
const VIP_MIN = 92
const VIP_LARGO = 122
const VIP_MARGEM = 20
const VIP_DEGRAU = 10
const VIP_MAIOR = 1.7
const VELUDO = "#8f1d3f"
const VELUDO_CLARO = "#c93a63"
// A Twitch emote in the balloon: its picture, square, in the line (the lines open up to fit it).
const EMOTE = 28
const LINHA = 22
const LINHA_EMOTE = 30
const LARGURA_BALAO = 300
const figuras = new Map()
function figura(id) {
  let img = figuras.get(id)
  if (!img) {
    img = new Image()
    img.crossOrigin = "anonymous"
    img.src = `https://static-cdn.jtvnw.net/emoticons/v2/${encodeURIComponent(id)}/default/dark/2.0`
    figuras.set(id, img)
  }
  return img
}
/**
 * A chat line as the balloon's words: text, and `{ emote, nome }` where Twitch's tag puts an emote (its positions count
 * code points: "25:0-4,12-16/1902:6-10"). Spaces fold into one; at most `max` characters, an emote counting as its name.
 */
export function palavrasDaFala(texto, emotes = "", max = 120) {
  const chars = Array.from(String(texto))
  const marcas = []
  for (const grupo of emotes ? String(emotes).split("/") : []) {
    const [id, faixas = ""] = grupo.split(":")
    for (const faixa of faixas.split(",")) {
      const [a, b] = faixa.split("-").map(Number)
      if (id && Number.isInteger(a) && Number.isInteger(b) && a <= b && b < chars.length) marcas.push({ id, a, b })
    }
  }
  marcas.sort((x, y) => x.a - y.a)
  const palavras = []
  let usados = 0
  const textoAte = (de, ate) => {
    for (const w of chars.slice(de, ate).join("").split(/\s+/)) {
      if (!w || usados >= max) continue
      const corte = Array.from(w).slice(0, max - usados).join("")
      usados += Array.from(corte).length
      palavras.push(corte)
    }
  }
  let em = 0
  for (const { id, a, b } of marcas) {
    if (a < em) continue
    textoAte(em, a)
    const nome = chars.slice(a, b + 1).join("")
    if (usados < max) palavras.push({ emote: id, nome })
    usados += nome.length
    em = b + 1
  }
  textoAte(em, chars.length)
  return palavras
}
// How long each move lasts (their own celebration as the 2D's did).
const DURA = { pula: 2100, danca: 3600, tchau: 3200 }
const FESTA_MS = { pula: 2000, danca: 2400, gira: 2200, acena: 2400, palmas: 2400, bananeira: 2200 }
const entre = (x, a, b) => Math.min(b, Math.max(a, x))
const suave = (a, b, x) => {
  const t = entre((x - a) / (b - a), 0, 1)
  return t * t * (3 - 2 * t)
}
// A fixed pseudo-random per fan, so breathing and blinking never march together.
const acaso = (n) => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}
let serie = 0

export function criarArquibancada(tela, opcoes = {}) {
  const W = opcoes.largura ?? 960
  let altura = opcoes.altura ?? 300
  const ACIMA = opcoes.acima ?? 200
  const [POR1, POR2] = opcoes.porFila ?? [10, 14]
  const MARCA = opcoes.marca ?? "TORCIDA MUANLARTINS"
  const CONVITE = opcoes.convite ?? "Entre no chat e apareça aqui"
  // The flags' cloth: Klein over a game, navy on the screens whose ground is Klein (the end credits). A stand under
  // 220 px tall (the live's band) has none: their place goes to the seats.
  const PANO = opcoes.bandeira ?? KLEIN
  const BANDEIRAS = opcoes.bandeiras ?? altura >= 220
  // The front rail: Klein over a game; navy where the ground is Klein already (the live's band, the credits).
  const TRILHO = opcoes.trilho ?? KLEIN
  const CAPACIDADE = opcoes.lugares ?? 4 * POR2
  const ESPALHAR = !!opcoes.espalhar
  // One row: the step between fans while there's room (px).
  const UMA = opcoes.umaFila ? (opcoes.umaFila === true ? 96 : opcoes.umaFila) : 0
  // From the centre: each row fills from its middle outwards (the first in the list at the front row's centre).
  const DO_CENTRO = !!opcoes.doCentro
  const CURTOS = !!opcoes.nomesCurtos
  // `nomes: "peito"` (the live's band, 2026-12-18, Luan: the names' riser "cobra muito espaço da arquibancada", but
  // the names count): no riser of names, the busts take its room, and each name is a badge on its fan's chest, every
  // other one a step higher so a long name has two seats' width; lit while they do something (they arrive, use a
  // command, ask for a snack).
  const SEM_NOMES = opcoes.nomes === "peito"
  const TAG_MS = 4500
  const CRACHA = '600 14px "Space Grotesk", sans-serif'
  // One row (the live's bands; 2026-12-11, Luan: the faces as close as they can get, "dando o máximo de destaque"):
  // the shoulders may touch (PASSO units a fan, not 2.6), and while the band's height is what holds a fan back (a
  // few people), up to ESCONDE units of each bust stand behind the riser, the waist and the chest, so the same band
  // shows a head and shoulders that much bigger. A full row is held back by its width: the whole bust shows.
  const ESCONDE = UMA ? (opcoes.esconde ?? 1.5) : 0
  const PASSO = UMA ? 2.25 : 2.6
  const FALANTE = UMA ? Math.min(1, ESCONDE) : 0
  const CAMAROTE = UMA && opcoes.camarote ? 3 : 0
  const g = tela.getContext("2d")
  const dpr = Math.min(2, window.devicePixelRatio || 1)
  let H = 0
  function medir() {
    H = altura + ACIMA
    tela.width = W * dpr
    tela.height = H * dpr
    tela.style.width = `${W}px`
    tela.style.height = `${H}px`
  }
  medir()
  // OBS never asks for less motion; a browser might.
  const menos = matchMedia("(prefers-reduced-motion: reduce)").matches
  const todas = new Map() // login → fan (seated or leaving)
  let sentados = [] // in seat order
  let arranjo = fileiras(0)
  // The box as it shows now, going towards arranjo.vip: its width, and how much of it is there (0 to 1).
  const caixa = { w: 0, op: 0 }
  let vagas = []
  let evento = null
  let foco = null
  const falas = []
  const falantes = []
  const papeis = []
  let caixas = []
  let comTouca = false
  // The Christmas Pix's elves: their pictures in the elf's hat, who wants them, and who is out of their seat.
  const elfos = new Map() // fan → { fotos, px, feito }
  let querElfos = []
  const emprestados = new Set()
  let ultimo = performance.now()
  // desenho: ms to draw a frame (smoothed) and the longest; bytes: the pictures held.
  // letras: the characters each row's names were cut to (nomesCurtos), front row first.
  // How dark each row is (escurecer), 0 lit to 1 out.
  const escuros = []
  const medidas = { desenho: 0, desenhoMax: 0, piscadas: 0, bytes: 0, fans: 0, letras: [] }
  // Names are cut to fit once, measured in the overlays' face: once it's in, they're measured again.
  document.fonts
    .load(NOME)
    .then(() => document.fonts.load(FORTE))
    .catch(() => {})
    .finally(() => {
      for (const f of todas.values()) f.corte = f.curto = null
    })
  // A made-to-measure character's look carries its id: fas3d.js then cuts its pictures from the character's sheet.
  const lookPara = (f) => {
    const look = comPersonagem(doTime(vestir(f.base, { natal: comTouca }), f.time), f.personagem, comTouca ? "gorro" : "normal")
    return f.time && look.personagem ? { ...look, corTime: f.time.cor } : look
  }
  // A split stand's fan in their team's colours: the shirt plain in its first colour with the second on the collar and
  // the number (a bare chest or a jacket over it would hide them).
  const doTime = (look, time) =>
    time ? { ...look, roupa: ["pele", "barriga", "xadrez", "malha", "degrade", "manto"].includes(look.roupa) ? "lisa" : look.roupa, cor: time.cor, detalhe: time.detalhe, terceira: time.detalhe, golaC: time.detalhe, numC: time.detalhe, sobre: "nenhum" } : look
  // An elf: December's hat in green with a red brim and pompom (a character: its sheet's elf variant).
  const lookDeElfo = (f) => comPersonagem({ ...vestir(f.base, { natal: true }), chapC: "#1d8a3e", chapC2: "#e03131" }, f.personagem, "elfo")
  const enfeites = criarEnfeites({ largura: W, dpr, menos })

  // --- The rows ------------------------------------------------------------------------------------------------
  // For whoever is in, and how big a fan shows (k px a unit; the talker's K). Every row the same size: the stand keeps
  // its steps however few have come, and a fan changing rows keeps its pictures.
  function fileiras(total, vips = 0) {
    if (UMA) return umaFila(total, vips)
    // Spread: as many rows of POR1 as it takes, up to the seats' (the live's two, the credits' three); otherwise rows of
    // POR1 up to two, then of POR2.
    const R = ESPALHAR ? entre(Math.ceil(total / POR1), 1, Math.ceil(CAPACIDADE / POR1)) : total <= POR1 ? 1 : total <= 2 * POR1 ? 2 : total <= 3 * POR2 ? 3 : 4
    // Spread: the rows share whoever is there evenly, over the width but a margin (the flags', when there are flags; six
    // seats at least, so one or two people don't stand a screen apart).
    const porFila = ESPALHAR ? Math.max(6, Math.ceil(total / R)) : R < 3 ? POR1 : POR2
    const frente = 26
    const passoX = (W - (!ESPALHAR ? 140 : BANDEIRAS ? 180 : 24)) / porFila
    const livre = altura - (BANDEIRAS ? 14 : 4) - frente
    // An 18 px name needs a 24 px riser. When rows are tight, only the front row keeps one, and the others shrink to
    // 10 px so the faces get the room back; with short names every row keeps its own.
    const nomeEmTodas = CURTOS || livre / R >= 80
    const faixas = Array.from({ length: R }, (_, f) => (f === 0 || nomeEmTodas ? 24 : 10))
    const banda = Math.min(R === 1 ? 134 : 102, (livre - faixas.reduce((s, v) => s + v, 0)) / R)
    // Nobody taller than the stand: the back row's heads (and hats) stay under its top edge, which in the live's band is
    // the game's.
    const cimaDoFundo = frente + faixas.reduce((s, v) => s + v, 0) + banda * (R - 1)
    const k = Math.min((banda + 4) / 4.05, passoX / 2.6, (altura - cimaDoFundo) / 4.6)
    // The talker: at least 30 (so a tiny back-row face reads) and never taller than the stand.
    const K = entre(1.7 * k, Math.max(30, 1.2 * k), Math.min(38, (altura - 8) / 4.7))
    const baixos = []
    let y0 = H - frente
    for (const faixa of faixas) {
      baixos.push(y0)
      y0 -= faixa + banda
    }
    return { R, porFila, frente, passoX, faixas, banda, k, K, E: 0, baixos, topo: y0 - (BANDEIRAS ? 14 : 4), px: k * dpr, foco: K * dpr }
  }
  // One row over the whole width: UMA px a fan while they fit, then closer (and, under 2.6 units a fan, smaller). Below
  // ESCALONA px a seat a 6-letter name no longer fits, so the names take two heights on a taller riser (odd seats up,
  // even down), each with two seats' room.
  const ESCALONA = 84
  function umaFila(total, vips = 0) {
    const n = Math.max(1, total)
    const frente = 26
    // The box: VIP_LARGO px a seat while the others keep their UMA, down to VIP_MIN as the row fills. It stays in the
    // stand's middle, so the longer side sets the others' step.
    // The guard stands at its right end (`guarda` px of the row).
    const lado = Math.ceil((n - vips) / 2)
    const passoVip = vips ? entre((W - 48 - 2 * lado * UMA - 2 * VIP_MARGEM) / (vips + 1.5), VIP_MIN, VIP_LARGO) : 0
    const larguraVip = vips ? vips * passoVip + 2 * VIP_MARGEM : 0
    const guarda = vips ? Math.round(passoVip * 0.75) : 0
    const livreE = W / 2 - 24 - larguraVip / 2
    let passoX = Math.min(UMA, (W - 48) / n)
    if (vips) for (passoX = UMA; passoX > 16 && Math.floor(livreE / passoX) + Math.floor((livreE - guarda) / passoX) < n - vips; ) passoX -= 0.25
    const escalonado = !SEM_NOMES && CURTOS && n > 1 && passoX < ESCALONA
    // Without names (chest badges) the riser is 8 px while the busts fill the height; when the width holds them small
    // (a crowded stand), it takes the room left so the heads still reach the top (2026-12-18: Campeonato's peeking
    // stand, 30 fans, showed half a head once the names' riser went).
    const faixas = [SEM_NOMES ? Math.max(8, Math.round(altura - 4 - frente - 4.6 * (passoX / PASSO))) : escalonado ? 44 : 24]
    const banda = altura - 4 - frente - faixas[0]
    const cimaDoFundo = frente + faixas[0]
    const livre = altura - cimaDoFundo
    // A chest badge already covers the waist. Keep the shoulders, shirt and hand props above it.
    const corte = SEM_NOMES ? Math.min(ESCONDE, 0.6) : ESCONDE
    const k = Math.min(passoX / PASSO, livre / (4.6 - corte))
    const E = entre(4.6 - livre / k, 0, ESCONDE)
    // The talker at the rail, its waist behind it (FALANTE units, so the chin stays clear of the rail): a head bigger
    // than the row's, never taller than the stand.
    const K = entre(1.5 * k, Math.max(30, 1.2 * k), (altura - 8) / (4.7 - FALANTE))
    const baixos = [H - frente]
    const topo = H - frente - faixas[0] - banda - 4
    // In the box the height is what holds a fan back, not the row's crowding: up to VIP_MAIOR times the others.
    const vip = vips ? { passo: passoVip, w: larguraVip, guarda, k: Math.max(k, Math.min(passoVip / PASSO, (altura - frente - VIP_DEGRAU) / (4.6 - corte), VIP_MAIOR * k)) } : null
    if (vip) vip.E = entre(4.6 - (altura - frente - VIP_DEGRAU) / vip.k, 0, ESCONDE)
    return { R: 1, porFila: n, frente, passoX, faixas, banda, k, K, E, baixos, topo, escalonado, vip, px: k * dpr, foco: K * dpr }
  }
  /** How big a fan's seat shows them (units to px), and the px their pictures are baked at; the same at the rail. */
  const kDe = (f) => (f.vip && arranjo.vip ? arranjo.vip.k : arranjo.k)
  // (whoever is on the way to the box already at the box's size)
  const pxDe = (f) => (f.vaga && arranjo.vip ? arranjo.vip.k : kDe(f)) * dpr
  const KDe = (f) => (f.vip && arranjo.vip ? Math.max(arranjo.K, Math.min(1.1 * arranjo.vip.k, (altura - 8) / (4.7 - FALANTE))) : arranjo.K)
  /** The row's places on each side of the box, from it outwards: { x, casa }. */
  function casasDoLado() {
    const { vip, passoX } = arranjo
    return [-1, 1].map((s) => {
      const de = vip.w / 2 + (s > 0 ? vip.guarda : 0)
      return Array.from({ length: Math.floor((W / 2 - 22 - de) / passoX + 0.02) }, (_, casa) => ({ x: W / 2 + s * (de + (casa + 0.5) * passoX), casa }))
    })
  }
  /** Who sits on each side of the box, in order of Σ outwards. Everyone keeps their side, so one coming or going only
   *  shifts their own; just the last of a side a good deal longer than the other (or too long to fit) crosses over. */
  function ladosDoCamarote(quem, cabem) {
    const lados = [[], []]
    for (const f of quem) if (f.banda != null) lados[f.banda].push(f)
    for (const f of quem) if (f.banda == null) lados[(f.banda = lados[0].length <= lados[1].length ? 0 : 1)].push(f)
    for (const l of [0, 1])
      while (lados[l].length > cabem[l] || (lados[l].length > lados[1 - l].length + 2 && lados[1 - l].length < cabem[1 - l])) {
        const f = quem.findLast((q) => q.banda === l)
        lados[l].splice(lados[l].indexOf(f), 1)
        f.banda = 1 - l
        lados[1 - l].push(f)
      }
    return [0, 1].map((l) => quem.filter((f) => f.banda === l))
  }
  /** Where the box ends on that side of the stand, the guard included. */
  const bordaDaCaixa = (x) => caixa.w / 2 + (x > W / 2 ? arranjo.vip?.guarda ?? 0 : 0)
  /** The step between two fans side by side (the box's seats are further apart). */
  const passoEntre = (a, b) => (arranjo.vip && (a.vip || b.vip) ? (arranjo.vip.passo + (a.vip && b.vip ? arranjo.vip.passo : arranjo.passoX + 2 * VIP_MARGEM)) / 2 : arranjo.passoX)
  function lugar(i, n) {
    const { R, porFila, passoX, faixas, baixos, k, E } = arranjo
    const f = Math.floor(i / porFila)
    const naFila = Math.min(porFila, n - f * porFila)
    const desloca = R > 1 ? (f % 2 ? passoX / 4 : -passoX / 4) : 0
    const coluna = DO_CENTRO ? doMeio(naFila)[i % porFila] : i % porFila
    const x = W / 2 + desloca + (coluna - (naFila - 1) / 2) * passoX
    return { f, x, pe: baixos[f] - faixas[f] + (0.1 + E) * k }
  }
  // A row's seats from its middle outwards, the left one first on a tie.
  const meios = new Map()
  function doMeio(n) {
    if (!meios.has(n)) {
      const meio = (n - 1) / 2
      meios.set(n, [...Array(n).keys()].sort((a, b) => Math.abs(a - meio) - Math.abs(b - meio) || a - b))
    }
    return meios.get(n)
  }
  // A split stand (one row): the groups left to right as given, an aisle of VAO seats between them, and the seats
  // under each side in its team's colours (assentosLados: [{ x, lado }], the fans' and out to the ends).
  const VAO = 0.8
  let coresLados = null
  let assentosLados = []
  const mudaLado = (i) => i > 0 && (sentados[i].lado ?? "") !== (sentados[i - 1].lado ?? "")
  function rearrumar() {
    const comLados = !!UMA && sentados.some((f) => f.lado)
    const vaos = comLados ? sentados.filter((_, i) => mudaLado(i)).length : 0
    // `vagas`: the box's seats in order, whoever is still on the way in included (they wait in the row).
    const vips = comLados ? [] : sentados.filter((f) => f.vaga)
    vagas = vips
    arranjo = fileiras(sentados.length + vaos * VAO + vips.filter((f) => !f.vip).length, vips.length)
    assentosLados = []
    if (comLados) {
      const p = arranjo.passoX
      const xs = []
      let x = 0
      sentados.forEach((_, i) => {
        if (mudaLado(i)) x += VAO * p
        xs.push(x)
        x += p
      })
      const meia = (x - p) / 2
      const pe = arranjo.baixos[0] - arranjo.faixas[0] + 0.1 * arranjo.k
      sentados.forEach((f, i) => {
        f.alvo = { f: 0, x: W / 2 - meia + xs[i], pe }
        assentosLados.push({ x: f.alvo.x, lado: f.lado })
      })
      const L = 18
      const D = W - 18
      const primeiro = assentosLados[0]
      const ultimo = assentosLados.at(-1)
      for (let x = primeiro.x - p; x - p * 0.4 > L; x -= p) assentosLados.unshift({ x, lado: primeiro.lado })
      for (let x = ultimo.x + p; x + p * 0.4 < D; x += p) assentosLados.push({ x, lado: ultimo.lado })
    } else if (arranjo.vip) {
      const { vip, passoX, k, E, baixos, faixas } = arranjo
      // the first at the centre, then left and right of them
      vips.forEach((f, i) => {
        f.cadeira = { f: 0, x: W / 2 + (doMeio(vips.length)[i] - (vips.length - 1) / 2) * vip.passo, pe: baixos[0] - VIP_DEGRAU + (0.1 + vip.E) * vip.k }
        if (f.vip) f.alvo = f.cadeira
      })
      const casas = casasDoLado()
      ladosDoCamarote(sentados.filter((f) => !f.vip), casas.map((c) => c.length)).forEach((lado, l) =>
        lado.forEach((f, i) => {
          const { x, casa } = casas[l][i] ?? casas[l].at(-1)
          f.alvo = { f: 0, x, pe: baixos[0] - faixas[0] + (0.1 + E) * k, alto: casa % 2 === 1, casa }
        }),
      )
    } else
      sentados.forEach((f, i) => {
        f.alvo = lugar(i, sentados.length)
      })
    for (const f of sentados) {
      if (f.x == null) Object.assign(f, { x: f.alvo.x, pe: f.alvo.pe })
      if (f.k == null) f.k = kDe(f)
    }
  }

  // --- Who's there ---------------------------------------------------------------------------------------------
  function criar(d, animar) {
    const n = serie++
    return {
      login: d.login, nome: d.nome, canal: !!d.canal, emblema: null, base: null, chave: null, versao: 0,
      // Pictures: { fotos, px, feito }; zoom: the talker's sharper aceno and cima.
      assento: null, zoom: null, animar, chegou: null, saiu: null, mov: null, x: null, pe: null, alvo: null, vip: false, vaga: false, banda: null, cadeira: null, oculto: false, some: null, pouso: null, k: null,
      // The stand's life: what they're doing now, its pictures (baked when first needed) and what waits for them.
      vida: null, seqs: new Map(), querSeqs: new Map(), pendente: null, barrado: false, bigode: null, rebate: null,
      // Nobody moves in step: each one's own pace and delay, and whether a goal against sends their hands to their head.
      ritmo: 0.88 + 0.26 * acaso(n + 0.7), atraso: 260 * acaso(n + 0.35), maos: acaso(n + 0.9) < 0.4, antes: null, troca: null,
      // Breath: 3.4 to 5 s a cycle at its own phase; first blink somewhere in the first 6 s.
      folego: (2 * Math.PI) / (3400 + 1600 * acaso(n)), fase: 2 * Math.PI * acaso(n + 0.5), pisca: performance.now() + 6000 * acaso(n + 0.25), corte: null,
    }
  }
  function vestirFa(f, d) {
    f.nome = d.nome ?? f.login
    f.canal = !!d.canal
    f.emblema = d.emblema ? emblema(d.emblema) : null
    f.lado = d.lado ?? null
    const chave = JSON.stringify([d.aparencia ?? null, d.time ?? null])
    if (chave === f.chave) return
    f.chave = chave
    f.time = d.time ? { cor: d.time.cor, detalhe: d.time.detalhe } : null
    f.base = torcedorDe(d.aparencia ?? null, f.login)
    f.personagem = personagemDe(d.aparencia, f.login)
    f.versao++
  }
  function largarZoom(f) {
    if (!f.zoom) return
    soltar(f.zoom.fotos)
    f.zoom = null
    const i = falantes.indexOf(f)
    if (i >= 0) falantes.splice(i, 1)
  }
  function remover(f) {
    if (todas.get(f.login) === f) todas.delete(f.login)
    f.morto = true
    soltar(f.assento?.fotos)
    f.assento = null
    soltar(elfos.get(f)?.fotos)
    elfos.delete(f)
    largarSeqs(f)
    largarVida(f)
    largarZoom(f)
    for (let i = falas.length - 1; i >= 0; i--) if (falas[i].f === f) falas.splice(i, 1)
    if (foco?.f === f) foco = null
    if (chegada?.f === f) chegada = null
    contar()
  }
  function contar() {
    let b = 0
    for (const f of todas.values()) {
      b += bytes(f.assento?.fotos)
      b += bytes(f.zoom?.fotos)
      b += bytes(elfos.get(f)?.fotos)
      for (const q of f.seqs.values()) b += bytes(q.fotos)
    }
    for (const v of vendedores.values()) b += bytes(v.assento?.fotos)
    medidas.bytes = b
    medidas.fans = todas.size
  }

  // The rank emblems, shrunk once to the names' 18 px, and (short names) on their badge: navy, a Klein claro edge, cut
  // at 45° on two opposite corners like the live's plates, the emblem filling it but a 4 px border. Drawn once per rank.
  const emblemas = new Map()
  function emblema(src) {
    if (emblemas.has(src)) return emblemas.get(src)
    const e = { img: null, selo: null }
    emblemas.set(src, e)
    const i = new Image()
    i.onload = () =>
      createImageBitmap(i, { resizeWidth: 18 * dpr, resizeHeight: 18 * dpr, resizeQuality: "high" })
        .then((b) => {
          e.img = b
          e.selo = selo(i)
        })
        .catch(() => {})
    i.src = src
    return e
  }
  function selo(img) {
    // Drawn at the biggest size, shrunk on the small fans.
    const SELO = SELO_MAX
    const c = document.createElement("canvas")
    c.width = c.height = Math.round(SELO * dpr)
    const s = c.getContext("2d")
    s.scale(dpr, dpr)
    const corte = (x, w, k, cor) => {
      s.beginPath()
      for (const [a, b] of [[x + k, x], [x + w, x], [x + w, x + w - k], [x + w - k, x + w], [x, x + w], [x, x + k]]) s.lineTo(a, b)
      s.closePath()
      s.fillStyle = cor
      s.fill()
    }
    corte(0, SELO, 8, CLARO)
    corte(1.5, SELO - 3, 7, NAVY)
    s.imageSmoothingQuality = "high"
    s.drawImage(img, 4, 4, SELO - 8, SELO - 8)
    return c
  }

  // --- Baking (fas3d.js's queue asks what's next) -----------------------------------------------------------------
  // What a fan's pictures need: 0 nothing, 1 none yet or an old look, 2 smaller than shown, 3 bigger.
  function falta(f) {
    const s = f.assento
    if (!s?.fotos || s.feito !== f.versao) return 1
    if (Math.abs(s.px / pxDe(f) - 1) < 0.01) return 0
    return s.px < pxDe(f) ? 2 : 3
  }
  const pxZoom = (f) => Math.max(1.3 * KDe(f) * dpr, NITIDO * dpr)
  const precisaZoom = (f) => !f.zoom || f.zoom.feito !== f.versao || f.zoom.px < pxZoom(f) * 0.99
  const vale = (f, v) => () => !f.morto && !f.saiu && f.versao === v

  function proximo() {
    // The Christmas Pix's elves first: they're needed within seconds.
    for (const f of querElfos) {
      if (f.morto || f.saiu != null || !fotosDe(f)) continue
      const e = elfos.get(f)
      if (e && e.feito === f.versao && e.px >= pxDe(f) * 0.99) continue
      const v = f.versao
      const px = pxDe(f)
      return {
        // a character in the whole body, walking and cheering (personagem.js's elves' poses), at the bust's scale; a
        // classic fan as before, its bust on drawn legs
        look: lookDeElfo(f), poses: f.personagem ? POSES_DE_ELFO : ["parado", "cima", "aceno"], px: f.personagem ? px * CORPO_POR_BUSTO : px,
        quadro: f.personagem ? "corpo" : "inteiro", valido: vale(f, v),
        guardar(fotos) {
          soltar(elfos.get(f)?.fotos)
          if (querElfos.includes(f)) elfos.set(f, { fotos, px, feito: v })
          else soltar(fotos)
          contar()
        },
      }
    }
    // Whoever is about to arrive at the box: sharp at its size, cheer included, then in the whole body; and its guard.
    if (chegada && !chegada.f.morto && fotosDe(chegada.f)) {
      const { f } = chegada
      if (falta(f)) return assento(f)
      const festa = f.seqs.get(FILME_DA_FESTA[f.base.fes] ?? "pula")
      if (festa && festa.px < pxDe(f) * 0.87) return trabalhoDaSeq(f, FILME_DA_FESTA[f.base.fes] ?? "pula")
    }
    if (chegada && !chegada.fotos && precisaDeCorpo(chegada) && !chegada.f.morto) {
      const c = chegada
      const v = c.f.versao
      return {
        look: lookPara(c.f), poses: ["elfo_cima"], px: 1.5 * (CORPO_CHEGANDO / 9.25) * dpr * CORPO_POR_BUSTO, quadro: "corpo", valido: vale(c.f, v),
        guardar(fotos) {
          if (chegada === c) c.fotos = fotos
          else soltar(fotos)
        },
      }
    }
    if (arranjo.vip && (!guarda.fotos || Math.abs(guarda.px / (arranjo.vip.k * dpr) - 1) > 0.01) && sentados.every(fotosDe)) {
      const px = arranjo.vip.k * dpr
      return {
        look: { ...comPersonagem(vestir(torcedorDe(null, "seguranca"), { natal: false }), SEGURANCA, "normal"), veste: COM_OCULOS }, poses: ["parado", "olhaD", "olhaE", ...posesDe("nega")], px, valido: () => true,
        guardar(fotos) {
          soltar(guarda.fotos)
          Object.assign(guarda, { fotos, px })
        },
      }
    }
    // Whoever is at the rail, or next in line for it, first: their seat's pictures if they just came (a chatter's first
    // line is also their arrival), then the sharper ones for the rail.
    const naFila = [foco?.f, ...falas.map((x) => x.f)].filter((f) => f && !f.morto && f.saiu == null)
    const chegando = naFila.find((f) => !fotosDe(f) && sentados.includes(f))
    if (chegando) return assento(chegando)
    const quer = naFila.find(precisaZoom)
    if (quer) {
      const f = quer
      const v = f.versao
      const px = pxZoom(f)
      return {
        look: lookPara(f), poses: ["aceno", "cima"], px, valido: vale(f, v),
        guardar(fotos) {
          largarZoom(f)
          f.zoom = { px, fotos, feito: v }
          falantes.push(f)
          if (falantes.length > FALANTES) largarZoom(falantes[0])
          contar()
        },
      }
    }
    // Whoever has no pictures (or an old look) first, front row first; then pictures shown bigger than baked, then smaller.
    let f = null
    let nota = 4
    for (const q of sentados) {
      const n = falta(q)
      if (n && n < nota) {
        f = q
        nota = n
        if (n === 1) break
      }
    }
    if (f && nota === 1) return assento(f)
    // The life's pictures (whoever is about to do something, a vendor about to walk) before the sizes.
    return trabalhoDaVida(false) ?? (f ? assento(f) : null) ?? trabalhoDaVida(true)
  }
  function assento(f) {
    const v = f.versao
    const px = pxDe(f)
    return {
      look: lookPara(f), poses: temVida(f) ? POSES_DE_PERSONAGEM : POSES, px, valido: vale(f, v),
      guardar(fotos) {
        soltar(f.assento?.fotos)
        f.assento = { fotos, px, feito: v }
        if (f.chegou == null) f.chegou = performance.now()
        contar()
      },
    }
  }
  fonte(proximo, 0)

  // --- The life (arquibancada-vida.js) ------------------------------------------------------------------------------
  // Between the game's moments the stand lives on its own, calmly (Luan, 2026-12-18: "não virar bagunça", never pulling
  // the eye off the game): a few at a time, never more than about one in six, take a call, chat with a neighbour,
  // stretch, doze off when nothing has happened for a while, go to the bathroom and come back; now and then a vendor
  // walks along the front row and whoever raises a hand buys, then eats or drinks it. The match's moments always win:
  // a goal throws the snacks up and wakes everyone, theirs folds a few arms, a tight end has some biting their nails,
  // a replay of ours some clapping. The chat asks for it too (vida(login, tipo): comandos.js's !pipoca, !hamburguer,
  // !refri, !pizza, !banheiro, !soneca). Only made-to-measure characters live (their kit has the moves); a character
  // drawn from a sheet just looks around. `vida: false` turns it off; reduced motion too.
  const VIDA = opcoes.vida !== false && !menos
  const vendedores = new Map() // tipo → the vendor as a fan of its own (baked by the same queue)
  let vendedor = null // the one walking the front row: { tipo, v, x, sentido, compradores, parada, grito, proximoGrito }
  const filaVendedores = [] // the chat's orders waiting for their vendor: { tipo, compradores: [fan] }
  let proximoVendedorEm = performance.now() + 45000 + Math.random() * 45000
  let ultimoAgito = performance.now()
  let clima = { tenso: false, replay: false, nosso: null }
  let emburrarEm = 0
  let proximaVida = 0
  let bola = null // the beach ball: { x, y, r, alvo, em, ms, … }
  let proximaBolaEm = 0
  let bolaSozinhaEm = performance.now() + 240000 + Math.random() * 240000
  const timtins = [] // glasses touching: { a, b, em }
  const gritos = [] // words over a fan's head: { f, texto, em, ate }
  const voos = [] // snacks flying from the tray to a hand: { item, de: { x, y }, f, em, ms }
  const migalhas = [] // a goal's snacks flying apart: { x, y, vx, vy, cor, r, em }
  const OCIOSOS = new Set(["telefone", "conversa", "dorme", "espreguica", "fora", "come", "pede", "olhando", "documento"])
  const MORDIDA = 1350 // ms of a bite or a sip, the hand up and down included
  const PASSOS = 95 // px a second, walking along the row
  // The channel's own fan says the tips: it stays put.
  const temVida = (f) => VIDA && !f.canal && ehReceita(f.personagem)
  // Their sequences: each baked on its own ({ fotos, px, feito, usou }), kept while used, let go after a while unused.
  const seqDe = (f, nome) => {
    const q = f.seqs.get(nome)
    return q?.feito === f.versao ? q : null
  }
  const prontas = (f, nomes) => nomes.every((n) => seqDe(f, n))
  function largarSeqs(f) {
    for (const q of f.seqs.values()) soltar(q.fotos)
    f.seqs.clear()
    f.querSeqs.clear()
  }
  function fotoDe(f, pose) {
    const i = pose.indexOf("#")
    return (i < 0 ? fotosDe(f)?.[pose] : seqDe(f, pose.slice(0, i))?.fotos[pose]) ?? null
  }
  /** Shows sequence `nome` at `ms`, when they have it (`m.pose`); false leaves the still pictures to do. */
  function filme(m, f, nome, ms) {
    const q = seqDe(f, nome)
    if (!q) return false
    q.usou = performance.now()
    m.pose = `${nome}#${quadroDe(nome, ms)}`
    return true
  }
  /** A picture of it by how far in, 0…1 (a move the stand times itself: a wave, a hand going up). */
  function filmeEm(m, f, nome, t) {
    const q = seqDe(f, nome)
    if (!q) return false
    q.usou = performance.now()
    m.pose = `${nome}#${Math.round(entre(t, 0, 1) * (SEQUENCIAS[nome].n - 1))}`
    return true
  }
  const eventoAtivo = (agora) => !!evento && agora - evento.em < evento.ms + 600
  const sorte = (a, b) => a + Math.random() * (b - a)
  function quererSeqs(f, nomes) {
    for (const n of nomes) if (!seqDe(f, n) && !f.querSeqs.has(n)) f.querSeqs.set(n, performance.now())
    acordar()
  }
  const precisa = (vida) => PRECISA[vida?.tipo]?.(vida) ?? []
  /** Free to start something: seated, pictured for a while, doing nothing else, not at the rail. */
  const livre = (f, agora) =>
    !f.vida && !f.pendente && !f.mov && !f.oculto && f.some == null && f.saiu == null && !f.morto && foco?.f !== f && !emprestados.has(f.login) && !!fotosDe(f) && f.chegou != null && agora - f.chegou > 4000 && temVida(f)
  /** The nearest fan to one side in the same row (lado 1: to the screen's right), when they sit next to them. */
  function vizinho(f, lado) {
    let melhor = null
    let dm = Infinity
    for (const q of sentados) {
      if (q === f || !q.alvo || !f.alvo || q.alvo.f !== f.alvo.f) continue
      const d = (q.alvo.x - f.alvo.x) * lado
      if (d > 0 && d < passoEntre(f, q) * 1.4 && d < dm) {
        melhor = q
        dm = d
      }
    }
    return melhor
  }
  /** Starts it now if their pictures are there, else once they are (up to 12 s); `par`: who does it with them. */
  function pendurar(f, vida, par = null, vidaDoPar = null) {
    const agora = performance.now()
    f.pendente = { vida, par, vidaDoPar, ate: agora + 12000 }
    if (par) par.pendente = { espera: f, ate: agora + 12000 }
    quererSeqs(f, precisa(vida))
    if (par) quererSeqs(par, precisa(vidaDoPar))
    comecarPendente(f, agora)
    return true
  }
  function comecarPendente(f, agora) {
    const p = f.pendente
    if (!p || p.espera) return
    // Their partner went off to something else meanwhile (the chat asked them): no chat, then.
    if (agora > p.ate || f.morto || f.saiu != null || (p.par && (p.par.morto || p.par.saiu != null || p.par.pendente?.espera !== f))) {
      f.pendente = null
      if (p.par?.pendente?.espera === f) p.par.pendente = null
      return
    }
    if (!prontas(f, precisa(p.vida)) || (p.par && !prontas(p.par, precisa(p.vidaDoPar)))) return
    f.pendente = null
    const dura = p.vida.ms ?? 0
    f.vida = { ...p.vida, em: agora, ate: dura ? agora + dura : p.vida.ate ?? Infinity }
    if (p.par) {
      p.par.pendente = null
      p.par.vida = { ...p.vidaDoPar, par: f, em: agora, ate: f.vida.ate }
      f.vida.par = p.par
    }
  }
  /** Ends what someone is doing (and their partner's, in a chat). */
  function largarVida(f) {
    const par = f.vida?.par
    const antes = f.vida?.tipo
    f.vida = null
    f.pendente = null
    if (f.bigode && !f.bigode.caiu && !["pede", "documento"].includes(antes)) f.bigode = null
    f.seguraEm = f.propEm = null
    if (par && par.vida?.par === f) par.vida = null
  }
  function acabar(f, agora) {
    const v = f.vida
    largarVida(f)
    // A glass raised comes back down to be drunk.
    if (v.tipo === "brinde" && v.volta) f.vida = { ...v.volta, em: v.volta.em + (agora - v.em), ate: Math.max(agora + 6000, v.volta.ate + (agora - v.em)) }
    // The last sip with the false moustache on takes it off.
    if (v.tipo === "come") f.bigode = null
    // Dozing ends with a neighbour's nudge and a stretch.
    if (v.tipo === "dorme") {
      const q = vizinho(f, 1) ?? vizinho(f, -1)
      if (q && livre(q, agora)) q.vida = { tipo: "olha", lado: f.x > q.x ? 1 : -1, em: agora, ate: agora + 1600 }
      f.vida = { tipo: "espreguica", em: agora, ate: agora + 2200 }
    }
  }

  // A moment of the match: a goal throws every snack up and wakes everyone; theirs leaves a few with folded arms.
  function agito(tipo, agora) {
    if (tipo === "ola" || tipo === "defesa") return
    ultimoAgito = agora
    if (!VIDA) return
    for (const f of sentados) {
      const v = f.vida
      if (!v || v.tipo === "fora") continue
      if (tipo === "gol" || tipo === "lados" || tipo === "bomba") {
        if ((v.tipo === "come" || v.tipo === "brinde") && f.propEm) {
          const cores = migalhasDe(v.item)
          for (let i = 0; i < 16; i++)
            migalhas.push({ x: f.propEm.x, y: f.propEm.y, vx: (Math.random() - 0.5) * 220, vy: -180 - Math.random() * 220, cor: cores[i % cores.length], r: 2 + Math.random() * 2.5, em: agora + Math.random() * 120 })
        }
        largarVida(f)
      } else if (["dorme", "nervoso", "conversa", "telefone", "pede", "olhando", "ri", "brinde", "joia"].includes(v.tipo)) largarVida(f)
    }
    if (tipo === "deles") emburrarEm = agora + 3600
    // A goal sends the beach ball off, high.
    if (bola && !bola.fim) largarBola(agora, tipo === "gol" || tipo === "lados")
  }

  // The vendors: four characters of the kit with their trays (arquibancada-vida.js's VENDEDORES), baked like any fan.
  function vendedorDe(tipo) {
    let v = vendedores.get(tipo)
    if (!v) {
      const login = `vendedor-${tipo}`
      v = { login, tipo, base: torcedorDe(null, login), personagem: tipo === "garcom" ? GARCOM : VENDEDORES[tipo], versao: 1, assento: null, quer: false }
      vendedores.set(tipo, v)
    }
    return v
  }
  const vendedorPronto = (v) => !!v.assento && v.assento.feito === v.versao
  function trabalhoDoVendedor(v) {
    const px = arranjo.foco * 0.92
    return {
      look: comPersonagem(vestir(v.base, { natal: false }), v.personagem, "normal"), poses: POSES_DO_VENDEDOR, px, valido: () => true,
      guardar(fotos) {
        soltar(v.assento?.fotos)
        v.assento = { fotos, px, feito: v.versao }
        v.quer = false
        contar()
      },
    }
  }
  /** What the queue bakes for the life: a vendor or a fan about to need it, or (`quieto`) the vendors ahead. */
  function trabalhoDaVida(quieto) {
    if (!VIDA) return null
    for (const v of vendedores.values()) if (v.quer && !vendedorPronto(v)) return trabalhoDoVendedor(v)
    if (quieto) return trabalhoQuieto()
    let alvo = null
    let nome = null
    let desde = Infinity
    for (const f of sentados) {
      if (!f.querSeqs.size || f.saiu != null || !fotosDe(f)) continue
      for (const [n, em] of f.querSeqs) {
        if (seqDe(f, n)) f.querSeqs.delete(n)
        else if (em < desde) [alvo, nome, desde] = [f, n, em]
      }
    }
    return alvo && trabalhoDaSeq(alvo, nome)
  }
  function trabalhoDaSeq(f, nome) {
    const v = f.versao
    const px = pxDe(f)
    return {
      look: nome === "binoculo" ? { ...lookPara(f), veste: COM_BINOCULO } : lookPara(f), poses: posesDe(nome), px, valido: vale(f, v),
      guardar(fotos) {
        soltar(f.seqs.get(nome)?.fotos)
        f.seqs.set(nome, { fotos, px, feito: v, usou: performance.now() })
        f.querSeqs.delete(nome)
        contar()
      },
    }
  }
  // With nothing more pressing: everyone's cheers and slump (a goal comes with no warning), one move for the whole stand
  // before the next, then the vendors; a move baked at a size too far from today's again.
  const daFesta = (f) => [FILME_DA_FESTA[f.base.fes] ?? "pula", "pula", f.maos ? "maos_na_cabeca" : "triste", "palmas"]
  function trabalhoQuieto() {
    for (let i = 0; i < 4; i++)
      for (const f of sentados) {
        if (!fotosDe(f) || f.saiu != null || !temVida(f)) continue
        const nome = daFesta(f)[i]
        const q = seqDe(f, nome)
        if (!q || q.px < pxDe(f) * 0.87 || q.px > pxDe(f) * 1.35) return trabalhoDaSeq(f, nome)
      }
    if (sentados.length < 2) return null
    for (const tipo of TIPOS) {
      const v = vendedorDe(tipo)
      if (!vendedorPronto(v)) return trabalhoDoVendedor(v)
    }
    return null
  }

  /** What a vendor's customer gets: the juice of the flavour asked for (or any), the rest as it is. */
  const itemDe = (tipo, texto) => {
    if (tipo !== "suco") return tipo
    const sabores = Object.keys(SABORES)
    return `suco:${saborDe(texto) ?? sabores[Math.floor(Math.random() * sabores.length)]}`
  }
  /** Someone from the chat: a snack (its vendor comes to them; `de`: whose treat it is), the bathroom, a nap, a toast, the ball. */
  function pedirVida(f, tipo, { texto = "", de = null } = {}) {
    if (f.vida?.tipo === "fora") return false
    f.pediuEm = performance.now()
    if (COMANDOS_VIP.has(tipo)) return pedirNoCamarote(f, tipo)
    if (tipo === "bola") return jogarBola(f)
    if (tipo === "brinde") return brindar(f)
    if (ITENS[tipo]) {
      quererSeqs(f, ["brinde", "morde"])
      if (tipo === "cerveja") quererSeqs(f, ["nega"])
      const pedidoDele = { f, item: itemDe(tipo, texto), de }
      const adiante = vendedor && vendedor.tipo === tipo && (f.x - vendedor.x) * vendedor.sentido > arranjo.passoX * 0.6
      if (adiante) {
        if (!vendedor.compradores.some((c) => c.f === f)) vendedor.compradores.push({ ...pedidoDele, feito: false })
        return true
      }
      const pedido = filaVendedores.find((p) => p.tipo === tipo)
      if (pedido) {
        if (!pedido.compradores.some((c) => c.f === f)) pedido.compradores.push(pedidoDele)
      } else if (filaVendedores.length < 5) filaVendedores.push({ tipo, compradores: [pedidoDele] })
      else return false
      vendedorDe(tipo).quer = !vendedorPronto(vendedorDe(tipo))
      acordar()
      return true
    }
    if (f.mov || foco?.f === f) return false
    largarVida(f)
    if (tipo === "banheiro") return pendurar(f, sairDoLugar(f))
    if (tipo === "soneca") return pendurar(f, { tipo: "dorme", ms: sorte(25000, 40000) })
    return false
  }
  const sairDoLugar = (f) => ({ tipo: "fora", fase: "indo", x: f.x, lado: f.x < W / 2 ? -1 : 1, traz: Math.random() < 0.45 ? "refri" : null, ate: Infinity })

  // Whoever has a glass in hand raises it, starting from who asked (someone empty-handed gets a soda for it), the nearer
  // ones first; two side by side touch glasses.
  function brindar(f, so = null) {
    const agora = performance.now()
    if (f.mov || foco?.f === f || f.vida?.tipo === "brinde" || ["pede", "documento"].includes(f.vida?.tipo)) return false
    const comCopo = (q) => q.vida?.tipo === "come" && bebida(q.vida.item) && q.saiu == null && foco?.f !== q
    const mesa = [f, ...(so ?? sentados.filter((q) => q !== f && comCopo(q)))]
    if (!comCopo(f)) {
      largarVida(f)
      f.vida = { tipo: "come", item: "refri", em: agora, ate: agora + sorte(20000, 30000), passo: sorte(2600, 4200), fase: 0 }
    }
    for (const q of mesa) {
      quererSeqs(q, ["brinde", "morde"])
      const espera = Math.min(900, (Math.abs(q.x - f.x) / arranjo.passoX) * 90)
      q.vida = { tipo: "brinde", item: q.vida.item, volta: q.vida, em: agora, espera, ate: agora + espera + 3000 }
    }
    // Where two raised glasses meet: between neighbours.
    const fila = [...mesa].sort((a, b) => a.x - b.x)
    for (let i = 1; i < fila.length; i++)
      if (fila[i].x - fila[i - 1].x < passoEntre(fila[i - 1], fila[i]) * 1.4) timtins.push({ a: fila[i - 1], b: fila[i], em: agora + 900 })
    gritar(f, mesa.length > 1 ? "Saúde!" : "Um brinde!")
    // Alone with it, whoever is beside looks.
    if (mesa.length === 1) for (const lado of [1, -1]) olharPara(vizinho(f, lado), -lado, 2600)
    return true
  }
  const olharPara = (q, lado, ms) => {
    const agora = performance.now()
    if (q && livre(q, agora)) q.vida = { tipo: "olha", lado, em: agora, ate: agora + ms }
  }
  /** A word over somebody's head, as the vendors' calls. */
  const gritar = (f, texto, ms = 2200) => {
    const agora = performance.now()
    gritos.push({ f, texto, em: agora, ate: agora + ms })
    if (gritos.length > 3) gritos.shift()
  }

  // The beach ball (Luan, 2026-12-29: more going on in the stand): batted along the row from head to head, low over
  // them (the match is right above), a dozen touches and off one end. One at a time; never in a tight end.
  function jogarBola(f) {
    const agora = performance.now()
    if (bola || clima.tenso || eventoAtivo(agora) || sentados.length < 3 || agora < proximaBolaEm) return false
    const r = entre(0.62 * arranjo.k, 13, 24)
    f.rebate = { em: agora, ate: agora + 700 }
    bola = { r, x: f.x, y: alturaDaBola(f, r), de: f, sentido: f.x < W / 2 ? 1 : -1, toques: 0, max: 9 + Math.floor(Math.random() * 6), giro: 0, fim: false, ultimos: [f] }
    lancar(agora + 260)
    proximaBolaEm = agora + 90000
    return true
  }
  // Where it's hit: over the head, where a cheer's hands reach.
  const alturaDaBola = (f, r) => f.pe - (4.35 + 0.35) * f.k - r * 0.6
  function lancar(em) {
    const b = bola
    const p = arranjo.passoX
    if (b.toques >= b.max) return largarBola(em, false)
    if (Math.random() < 0.22) b.sentido *= -1
    const pode = (q) => !b.ultimos.includes(q) && q.saiu == null && fotosDe(q) && q.vida?.tipo !== "fora" && q.vida?.tipo !== "documento" && foco?.f !== q && !emprestados.has(q.login)
    const alcance = (sentido) => sentados.filter((q) => pode(q) && (q.x - b.x) * sentido > 0 && Math.abs(q.x - b.x) < p * 4.5 + 40)
    let quem = alcance(b.sentido)
    if (!quem.length) {
      b.sentido *= -1
      quem = alcance(b.sentido)
    }
    if (!quem.length) return largarBola(em, false)
    const f = quem[Math.floor(Math.random() * quem.length)]
    const dx = Math.abs(f.x - b.x)
    Object.assign(b, { x0: b.x, y0: b.y, alvo: f, em, ms: 640 + entre(dx * 1.6, 0, 520), alto: 24 + entre(dx * 0.12, 0, 34), bateu: false })
  }
  function largarBola(agora, alto) {
    const b = bola
    const s = b.x < W / 2 ? -1 : 1
    Object.assign(b, { fim: true, x0: b.x, y0: b.y, em: agora, vx: alto ? s * 160 : s * 230, vy: alto ? -430 : -210 })
  }
  function voarBola(agora, dt) {
    const b = bola
    if (!b) return
    b.giro += (dt / 1000) * b.sentido * 3.4
    if (agora < b.em) return
    if (b.fim) {
      const s = (agora - b.em) / 1000
      b.x = b.x0 + b.vx * s
      b.y = b.y0 + b.vy * s + 330 * s * s
      if (b.y > H + 40 || b.x < -60 || b.x > W + 60) {
        bola = null
        proximaBolaEm = agora + 60000
      }
      return
    }
    const f = b.alvo
    if (f.morto || f.saiu != null) return largarBola(agora, false)
    const t = entre((agora - b.em) / b.ms, 0, 1)
    b.x = b.x0 + (f.x - b.x0) * t
    b.y = b.y0 + (alturaDaBola(f, b.r) - b.y0) * t - 4 * b.alto * t * (1 - t)
    // Their hands go up in time to meet it.
    if (!b.bateu && b.ms - (agora - b.em) < 330) {
      b.bateu = true
      f.rebate = { em: agora, ate: agora + 700 }
      if (f.vida?.par) largarVida(f)
      else if (["dorme", "telefone", "olhando"].includes(f.vida?.tipo)) largarVida(f)
    }
    if (t >= 1) {
      b.toques++
      b.ultimos = [f, ...b.ultimos].slice(0, 2)
      lancar(agora)
    }
  }

  // Each frame: the walkers (to the bathroom and back, the vendor); about once a second, who starts or ends something.
  function viver(agora, dt) {
    if (!VIDA) return
    andarVendedor(agora, dt)
    voarBola(agora, dt)
    for (let i = gritos.length - 1; i >= 0; i--) if (agora > gritos[i].ate || gritos[i].f.morto) gritos.splice(i, 1)
    for (let i = timtins.length - 1; i >= 0; i--) if (agora > timtins[i].em + 500) timtins.splice(i, 1)
    for (const f of sentados) if (f.vida?.tipo === "fora") andarFora(f, agora, dt)
    for (let i = voos.length - 1; i >= 0; i--) {
      const v = voos[i]
      if (agora - v.em < v.ms) continue
      voos.splice(i, 1)
      const f = v.f
      if (f.morto || f.saiu != null || f.vida?.tipo === "fora") continue
      largarVida(f)
      f.vida = { tipo: "come", item: v.item, em: agora, ate: agora + sorte(24000, 42000), passo: sorte(2600, 4200), fase: Math.random() * 1200 }
      // The glass with the prize: everyone drinks.
      if (v.premiada && !eventoAtivo(agora)) {
        for (let j = 0; j < 26; j++) migalhas.push({ x: f.x, y: f.pe - 2.6 * f.k, vx: (Math.random() - 0.5) * 300, vy: -200 - Math.random() * 220, cor: [OURO, OURO_CLARO, PAPEL][j % 3], r: 2 + Math.random() * 3, em: agora })
        pagarRodada(f, agora, true)
      }
    }
    viverNoCamarote(agora, dt)
    if (agora < proximaVida) return
    proximaVida = agora + 900
    for (const f of sentados) {
      if (f.pendente) comecarPendente(f, agora)
      if (f.vida && f.vida.tipo !== "fora" && agora >= f.vida.ate) acabar(f, agora)
      // Pictures nobody used for a while go (they come back in a second when needed).
      // (never the ones a goal needs at once)
      if (!f.vida && !f.pendente)
        for (const [nome, q] of f.seqs)
          if (agora - q.usou > 120000 && !f.querSeqs.has(nome) && !(q.feito === f.versao && daFesta(f).includes(nome))) {
            soltar(q.fotos)
            f.seqs.delete(nome)
            contar()
          }
    }
    if (eventoAtivo(agora)) return
    const n = sentados.length
    const livres = sentados.filter((f) => livre(f, agora))
    const um = () => livres.splice(Math.floor(Math.random() * livres.length), 1)[0]
    // (the vendor's own rounds: a hand in the box goes up first)
    const cliente = () => {
      const i = livres.findIndex((f) => f.vip)
      return i < 0 || Math.random() < 0.4 ? um() : livres.splice(i, 1)[0]
    }
    // The match: a tight end bites its nails (a third of the stand), their goal folds a few arms.
    if (clima.tenso) {
      let nervosos = sentados.filter((f) => f.vida?.tipo === "nervoso" || f.pendente?.vida?.tipo === "nervoso").length
      while (nervosos < Math.round(n * 0.34) && livres.length) {
        pendurar(um(), { tipo: "nervoso", fase: Math.random() * 3000, ate: Infinity })
        nervosos++
      }
      return // nobody starts anything else in a tight end
    }
    // The Bomba on his head, failed but there: a few never take their eyes off it, the rest get on with it.
    if (armada) {
      const nervosos = sentados.filter((f) => f.vida?.tipo === "nervoso" || f.pendente?.vida?.tipo === "nervoso").length
      if (nervosos < Math.round(n * 0.2) && livres.length) pendurar(um(), { tipo: "nervoso", fase: Math.random() * 3000, ms: sorte(4000, 9000) })
    }
    if (emburrarEm && agora >= emburrarEm) {
      emburrarEm = 0
      for (let i = Math.min(livres.length, 1 + Math.floor(Math.random() * Math.min(3, n / 3))); i > 0; i--) pendurar(um(), { tipo: "emburrado", ms: sorte(5000, 8000) })
    }
    // A vendor of their own accord every two or three minutes.
    if (!vendedor && !filaVendedores.length && agora >= proximoVendedorEm && n >= 2) {
      const tipo = TIPOS[Math.floor(Math.random() * TIPOS.length)]
      const compradores = []
      for (let i = Math.random() < 0.5 ? 1 : 2; i > 0 && livres.length; i--) compradores.push({ f: cliente(), item: itemDe(tipo, ""), de: null })
      for (const c of compradores) quererSeqs(c.f, tipo === "cerveja" ? ["brinde", "morde", "nega"] : ["brinde", "morde"])
      filaVendedores.push({ tipo, compradores, sozinho: true })
      proximoVendedorEm = agora + sorte(110000, 190000)
    }
    // The beach ball turns up by itself every now and then, and two neighbours with a glass each may touch them.
    if (agora >= bolaSozinhaEm && n >= 6 && livres.length) {
      bolaSozinhaEm = agora + sorte(480000, 840000)
      jogarBola(um())
    }
    if (Math.random() < 0.035) {
      const f = sentados.find((q) => q.vida?.tipo === "come" && bebida(q.vida.item) && !q.brindou && vizinho(q, 1)?.vida?.tipo === "come" && bebida(vizinho(q, 1).vida.item))
      if (f) {
        f.brindou = true
        setTimeout(() => (f.brindou = false), 60000)
        brindar(f, [vizinho(f, 1)])
      }
    }
    // Something of their own: a few at a time.
    let ocupados = 0
    for (const f of sentados) if ((f.vida && OCIOSOS.has(f.vida.tipo)) || f.pendente) ocupados++
    const max = n < 2 ? 1 : Math.min(6, Math.max(1, Math.round(n / 6)))
    if (ocupados >= max || !livres.length || Math.random() > 0.28) return
    const f = um()
    const quieto = agora - ultimoAgito > 150000
    const alguemFora = sentados.some((q) => q.vida?.tipo === "fora" || q.pendente?.vida?.tipo === "fora")
    const escolhas = [["telefone", 2], ["conversa", 3], ["olhando", 3], ["espreguica", 1], ["dorme", quieto ? 1.5 : 0.2], ["banheiro", alguemFora || n < 3 ? 0 : 0.6]]
    let r = Math.random() * escolhas.reduce((s, [, p]) => s + p, 0)
    const tipo = escolhas.find(([, p]) => (r -= p) < 0)?.[0] ?? "telefone"
    if (tipo === "telefone") pendurar(f, { tipo, ms: sorte(10000, 20000), passo: sorte(1300, 2200), fase: Math.random() * 3000 })
    else if (tipo === "espreguica") pendurar(f, { tipo, ms: 2600 })
    else if (tipo === "olhando") pendurar(f, { tipo, ms: 2550 })
    else if (tipo === "dorme") pendurar(f, { tipo, ms: sorte(22000, 40000) })
    else if (tipo === "banheiro") pendurar(f, sairDoLugar(f))
    else {
      const lado = Math.random() < 0.5 ? 1 : -1
      const [q, l] = [[vizinho(f, lado), lado], [vizinho(f, -lado), -lado]].find(([q]) => q && livre(q, agora)) ?? []
      if (!q) return
      const ms = sorte(8000, 15000)
      const turno = sorte(1500, 2600)
      pendurar(f, { tipo: "conversa", lado: l, primeiro: true, turno, ms }, q, { tipo: "conversa", lado: -l, primeiro: false, turno })
    }
  }

  // --- O camarote (camarote.js) --------------------------------------------------------------------------------------
  // Its guard, always at the rope: looks about, opens it to whoever comes in, turns away whoever asks for its things
  // without a seat in it. Its waiter, every few minutes, with a drink for each. A prize under a glass now and then, and
  // the commands only its owners have: a bottle popped, a round for the whole stand, the opera glasses.
  const COMANDOS_VIP = new Set(["champanhe", "rodada", "binoculo"])
  const RODADA_MS = 120000
  const CORPO_CHEGANDO = 150 // px, a whole body on its way down
  const SOME_MS = 500
  // How long each way in takes, and when its rider shows up in the seat.
  const CHEGA_MS = { helicoptero: 7200, limusine: 7600, tapete: 8000, paraquedas: 5600 }
  const POUSA_EM = { helicoptero: 4000, limusine: 3900, tapete: 5900, paraquedas: 4300 }
  const guarda = { fotos: null, px: 0, nega: 0, abre: 0, lado: 0, mudaEm: 0 }
  let chegada = null // { f, tipo, em (null until everything is in), fotos }
  let ultimoGolEm = -1e9
  let ultimaRodada = -1e9
  let proximoGarcomEm = performance.now() + 150000 + 60000 * Math.random()
  let servicos = 0
  const noAr = opcoes.noAr ?? (() => true)
  const precisaDeCorpo = (c) => c.tipo === "helicoptero" || c.tipo === "paraquedas"
  const chegaComEstilo = (f, animar) => VIDA && animar && !f.canal && !opcoes.chegou?.(f.login)
  const tipoDaChegada = (f) => {
    const t = chegadaDe(f.base.chegada)
    // a fan drawn from a sheet has no whole body, nor a walk: by car
    return temVida(f) ? t : "limusine"
  }
  function falarGuarda(texto, ms = 2600) {
    const agora = performance.now()
    guarda.fala = { texto, em: agora, ate: agora + ms }
  }
  function pedirNoCamarote(f, tipo) {
    if (!arranjo.vip || !temVida(f)) return false
    const agora = performance.now()
    if (!f.vip) {
      guarda.nega = agora + 2200
      guarda.lado = f.x < W / 2 ? -1 : 1
      falarGuarda(f.vaga ? "Sua chegada já vem!" : "Só pra quem é do camarote!")
      return true
    }
    if (f.mov || foco?.f === f || f.oculto) return false
    if (tipo === "rodada") {
      if (agora - ultimaRodada < RODADA_MS) {
        falarGuarda("Calma, acabou de ter rodada!")
        return true
      }
      pagarRodada(f, agora)
      return true
    }
    largarVida(f)
    return pendurar(f, { tipo, ms: tipo === "champanhe" ? 5600 : 11000 })
  }
  /** A glass for everyone in the stand, flying out from the box, and a toast once they're all in hand. */
  function pagarRodada(f, agora, premiada = false) {
    ultimaRodada = agora
    gritar(f, premiada ? "Premiada! Rodada pra todo mundo!" : "Rodada por minha conta!", 3600)
    const sabores = Object.keys(SABORES)
    for (const q of sentados) {
      if (q.saiu != null || q.morto || q.oculto || !fotosDe(q) || q.vida?.tipo === "fora" || q.vida?.tipo === "documento") continue
      const d = Math.abs(q.x - f.x)
      const item = q.vip ? BEBIDAS_VIP[Math.floor(Math.random() * 3)] : Math.random() < 0.4 ? "refri" : `suco:${sabores[Math.floor(Math.random() * sabores.length)]}`
      voos.push({ item, de: { x: f.x, y: f.pe - 3.2 * f.k }, f: q, em: agora + 500 + d * 1.1, ms: 620 + d * 0.35, alto: 60 })
      quererSeqs(q, ["brinde", "morde"])
    }
    rodadaBrinda = { f, em: agora + 3600 }
  }
  let rodadaBrinda = null
  /** Foam out of a bottle's mouth, for one frame. */
  function espuma(x, y, dir, agora, n = 2, forca = 1) {
    for (let i = 0; i < n; i++)
      migalhas.push({ x, y, vx: dir + (Math.random() - 0.5) * 130 * forca, vy: (-230 - Math.random() * 130) * forca, cor: ["#fff", PAPEL, OURO_CLARO][i % 3], r: 1.5 + Math.random() * 2.8, em: agora })
  }
  function largarChegada() {
    if (!chegada) return
    const { f, fotos } = chegada
    f.oculto = false
    f.some = null
    if (fotos) soltar(fotos)
    chegada = null
  }
  const calmo = (agora) => noAr() && !eventoAtivo(agora) && !clima.tenso && !clima.replay && !foco && !falas.length && !vendedor
  function viverNoCamarote(agora, dt) {
    if (!arranjo.vip) return
    if (evento?.tipo === "gol" || evento?.tipo === "deles") ultimoGolEm = agora
    // The guard's head.
    if (agora > guarda.mudaEm) {
      guarda.lado = [-1, 0, 0, 1][Math.floor(Math.random() * 4)]
      guarda.mudaEm = agora + sorte(2200, 5200)
    }
    guarda.porta = entre((guarda.porta ?? 0) + (agora < guarda.abre ? dt : -dt) / 350, 0, 1)
    // Who arrives next: right after a goal (the kick-off is the calm part), or at any quiet moment after a while.
    if (!chegada && calmo(agora)) {
      const f = vagas.find((q) => !q.vip && q.saiu == null && fotosDe(q) && agora - q.chegou > 2500)
      if (f && (agora - ultimoGolEm < 15000 || agora - f.esperaDesde > (opcoes.esperaChegada ?? 40000))) {
        chegada = { f, tipo: f.chegadaPedida ?? tipoDaChegada(f), em: null, pedida: agora }
        veiculoPronto(chegada.tipo)
        if (chegada.tipo === "limusine") quererSeqs(f, ["acena"])
        if (chegada.tipo === "tapete") quererSeqs(f, ["anda"])
        acordar()
      }
    }
    if (chegada) {
      const c = chegada
      const { f } = c
      if (c.em == null) {
        const pronta = veiculoPronto(c.tipo) && !falta(f) && (!precisaDeCorpo(c) || c.fotos) && (c.tipo !== "tapete" || seqDe(f, "anda"))
        if (!pronta && agora - c.pedida > 15000) {
          // Something never came: they just take the seat.
          opcoes.aoChegar?.(f.login)
          f.vip = true
          largarChegada()
          rearrumar()
        } else if (pronta && calmo(agora)) {
          if (!f.some) {
            largarVida(f)
            f.mov = null
            f.some = agora
          } else if (agora - f.some > SOME_MS) {
            opcoes.aoChegar?.(f.login)
            c.em = agora
            Object.assign(f, { vip: true, oculto: true, some: null })
            rearrumar()
            Object.assign(f, { x: f.alvo.x, pe: f.alvo.pe, k: kDe(f) })
            acordar()
          }
        } else if (!pronta) f.some = null
      } else {
        const t = agora - c.em
        if (c.tipo === "tapete" && t > 4300 && t < 6400) guarda.abre = agora + 300
        if (!c.pousou && t >= POUSA_EM[c.tipo]) {
          c.pousou = true
          Object.assign(f, { oculto: false, pouso: c.tipo === "limusine" || c.tipo === "tapete" ? null : agora })
          f.pediuEm = agora
          if (!eventoAtivo(agora)) f.mov = { tipo: "comemora", em: agora + 250, ate: agora + 250 + (FESTA_MS[f.base.fes] ?? 2400) }
          falarGuarda(["Pode entrar!", `${f.nome} na área!`, "Seu lugar tá pronto!"][Math.floor(Math.random() * 3)])
          for (const lado of [1, -1]) olharPara(vizinho(f, lado), -lado, 2400)
        }
        if (t >= CHEGA_MS[c.tipo]) largarChegada()
      }
    }
    // The round's toast, once the glasses are in hand.
    if (rodadaBrinda && agora >= rodadaBrinda.em) {
      const { f } = rodadaBrinda
      rodadaBrinda = null
      if (!f.morto && f.saiu == null && !eventoAtivo(agora)) brindar(f)
    }
    // The bottles: whoever is popping theirs, and one at each end of the sofa on our goal.
    for (const f of vagas) {
      const v = f.vida
      if (v?.tipo !== "champanhe" || !f.propEm) continue
      const t = agora - v.em
      if (t > ESTOURA_EM && t < ESTOURA_EM + 2300) {
        const boca = { x: f.propEm.x, y: f.propEm.y - 1.35 * f.k }
        if (!v.estourou) {
          v.estourou = true
          rolhas.push({ x: boca.x, y: boca.y, vx: (Math.random() - 0.5) * 160, em: agora })
          gritar(f, "Ploc!", 1100)
          for (const lado of [1, -1]) {
            const q = vizinho(f, lado)
            if (q && livre(q, agora)) pendurar(q, { tipo: "ri", lado: -lado, ms: 2600 })
          }
        }
        espuma(boca.x, boca.y, 0, agora, 3)
      }
    }
    if (evento?.tipo === "gol") {
      const t = agora - evento.em
      if (t > 500 && t < 2900) for (const s of [-1, 1]) espuma(W / 2 + s * (caixa.w / 2 - 20), bocaDaGarrafa(t), s * 90, agora, 2, 1.05)
    }
    for (let i = rolhas.length - 1; i >= 0; i--) if (agora - rolhas[i].em > 1600) rolhas.splice(i, 1)
    // The waiter.
    if (agora >= proximoGarcomEm && !chegada && !vendedor && !filaVendedores.length && !eventoAtivo(agora) && !clima.tenso) servirCamarote(agora)
  }
  const ESTOURA_EM = 1500
  const rolhas = []
  const bocaDaGarrafa = (t) => H - arranjo.frente - 92 - 20 * suave(0, 350, t)
  function servirCamarote(agora) {
    const quem = vagas.filter((f) => f.vip && !f.oculto && f.vida?.tipo !== "fora" && temVida(f))
    proximoGarcomEm = agora + sorte(240000, 420000)
    if (!quem.length) return false
    // A prize under one of the glasses, one time in three (never the first round of a live).
    const premio = servicos++ && Math.random() < 1 / 3 ? Math.floor(Math.random() * quem.length) : -1
    const bebidas = [...BEBIDAS_VIP].sort(() => Math.random() - 0.5)
    for (const f of quem) quererSeqs(f, ["brinde", "morde"])
    filaVendedores.push({ tipo: "garcom", compradores: quem.map((f, i) => ({ f, item: bebidas[i % 3], de: null, premiada: i === premio })) })
    vendedorDe("garcom").quer = !vendedorPronto(vendedorDe("garcom"))
    acordar()
    return true
  }

  // To the bathroom: up the row to the nearer end, away a while, back (sometimes with a drink), sitting again.
  function andarFora(f, agora, dt) {
    const v = f.vida
    const passo = (PASSOS * dt) / 1000
    if (v.fase === "indo") {
      v.x += v.lado * passo
      if (v.x < -60 || v.x > W + 60) Object.assign(v, { fase: "longe", volta: agora + sorte(12000, 22000) })
    } else if (v.fase === "longe") {
      if (agora >= v.volta && !eventoAtivo(agora)) Object.assign(v, { fase: "voltando", x: v.lado < 0 ? -60 : W + 60 })
    } else {
      const falta = f.x - v.x
      if (Math.abs(falta) <= passo + 1) {
        largarVida(f)
        if (v.traz) f.vida = { tipo: "come", item: v.traz, em: agora, ate: agora + sorte(15000, 26000), passo: sorte(2600, 4200), fase: 0 }
      } else v.x += Math.sign(falta) * passo
    }
  }

  // The vendor walking the front row: in from the end nearer whoever ordered, stopping at each buyer (a raised hand as
  // they come near, the snack flying from the tray to them), calling out now and then, out at the other end.
  function andarVendedor(agora, dt) {
    if (!vendedor) {
      const pedido = filaVendedores[0]
      if (!pedido || eventoAtivo(agora)) return
      const v = vendedorDe(pedido.tipo)
      if (!vendedorPronto(v)) {
        v.quer = true
        acordar()
        return
      }
      filaVendedores.shift()
      const compradores = pedido.compradores.filter(({ f }) => !f.morto && f.saiu == null)
      if (!compradores.length && !pedido.sozinho) return
      const meio = compradores.length ? compradores.reduce((s, { f }) => s + f.x, 0) / compradores.length : Math.random() * W
      const sentido = meio < W / 2 ? 1 : -1
      vendedor = { tipo: pedido.tipo, v, x: sentido > 0 ? -70 : W + 70, sentido, compradores: compradores.map((c) => ({ ...c, feito: false })), parada: null, grito: null, proximoGrito: agora + 900, andou: 0 }
      return
    }
    const vd = vendedor
    if (vd.parada?.conferir) conferir(vd, agora)
    if (vd.parada && agora < vd.parada.ate) return
    vd.parada = null
    if (eventoAtivo(agora) && evento.tipo !== "ola") return
    const passo = (PASSOS * dt) / 1000
    vd.x += vd.sentido * passo
    vd.andou += passo
    if (agora >= vd.proximoGrito) {
      const gritos = (ITENS[vd.tipo] ?? ITENS_VIP[vd.tipo]).grito
      vd.grito = { texto: gritos[Math.floor(Math.random() * gritos.length)], em: agora, ate: agora + 2200 }
      vd.proximoGrito = agora + sorte(5500, 8000)
    }
    for (const c of vd.compradores) {
      const f = c.f
      if (c.feito) continue
      if (f.morto || f.saiu != null || f.vida?.tipo === "fora") {
        c.feito = true
        continue
      }
      const d = (f.x - vd.x) * vd.sentido
      // A raised hand as the vendor comes near.
      if (d < arranjo.passoX * 3.5 && f.vida?.tipo !== "pede" && !f.mov && foco?.f !== f) {
        if (f.vida?.par) largarVida(f)
        f.vida = { tipo: "pede", em: agora, ate: agora + 9000 }
        // Turned away last time: back as somebody else.
        if (vd.tipo === "cerveja" && f.barrado) f.bigode = { em: agora }
      }
      // One seat short of them, so who's buying shows beside the vendor, not behind.
      if (d <= (f.vip && arranjo.vip ? arranjo.vip.passo : arranjo.passoX) * 0.95) {
        c.feito = true
        // At the rail talking, or in the middle of a move: they get it without the ID.
        if (vd.tipo === "cerveja" && f.vida?.tipo === "pede") {
          const disfarce = !!f.bigode
          const passa = Math.random() < (disfarce ? 0.6 : 0.55)
          const lista = disfarce ? DOCUMENTOS.disfarce : passa ? DOCUMENTOS.passa : DOCUMENTOS.barra
          const [titulo, linha] = lista[Math.floor(Math.random() * lista.length)]
          vd.parada = { em: agora, ate: agora + 6200, f, conferir: { titulo, linha, passa, disfarce, de: c.de } }
          vd.grito = { texto: "Documento, por favor!", em: agora, ate: agora + 1350 }
          f.vida = { tipo: "documento", em: agora, ate: agora + 5200, passa }
          break
        }
        vd.parada = { ate: agora + 1300, f }
        entregar(vd, f, c.item, agora + 250, c.premiada)
        if (c.de) cortesia(vd, c.de, agora)
        if (f.vida?.tipo === "pede") f.vida.ate = agora + 900
        break
      }
    }
    if ((vd.sentido > 0 ? vd.x > W + 80 : vd.x < -80) && vd.compradores.every((c) => c.feito)) {
      vendedor = null
      // One of their own accord never right after another.
      proximoVendedorEm = Math.max(proximoVendedorEm, agora + 75000)
    }
  }
  /** The snack on its way from the tray to them. */
  function entregar(vd, f, item, em, premiada = false) {
    const { x, y } = bandejaDe(vd)
    voos.push({ item, de: { x, y }, f, em, ms: 520, premiada })
  }
  /** Somebody else's treat: the vendor says whose, and whoever paid gives a thumbs up. */
  function cortesia(vd, de, agora) {
    vd.grito = { texto: `Cortesia de ${de.nome}!`, em: agora, ate: agora + 3000 }
    vd.proximoGrito = agora + 6500
    if (de.morto || de.saiu != null || !livre(de, agora)) return
    de.pediuEm = agora
    if (seqDe(de, "joia")) de.vida = { tipo: "joia", em: agora, ate: agora + 1500 }
  }
  // The ID check, by the time since the vendor stopped: the card goes up over their head, a look at it, the stamp, and
  // the beer, or the consolation with both neighbours laughing. (desenharConferencia draws the card.)
  const CARTAO_EM = 1350
  const CARIMBO_EM = 3200
  const DECIDE_EM = 4000
  function conferir(vd, agora) {
    const { conferir: d, f, em } = vd.parada
    if (f.morto || f.saiu != null || f.vida?.tipo !== "documento") {
      // Gone, or a goal: no check.
      vd.parada = null
      return
    }
    const t = agora - em
    if (t >= CARIMBO_EM && !d.carimbado) {
      d.carimbado = true
      if (!d.passa && f.bigode) f.bigode.caiu = agora
    }
    if (t < DECIDE_EM || d.decidido) return
    d.decidido = true
    f.barrado = !d.passa
    vd.grito = { texto: d.passa ? (d.disfarce ? "Bigode de respeito. Pode passar!" : "Pode passar!") : "Toma um achocolatado!", em: agora + 200, ate: agora + 2400 }
    vd.proximoGrito = agora + 6500
    entregar(vd, f, d.passa ? "cerveja" : ACHOCOLATADO, agora + 650)
    if (d.de && d.passa) setTimeout(() => cortesia(vd, d.de, performance.now()), 2000)
    if (d.passa) return
    for (const lado of [1, -1]) {
      const q = vizinho(f, lado)
      if (q && livre(q, agora)) pendurar(q, { tipo: "ri", lado: -lado, ms: 2400 })
    }
  }
  /** Where the vendor's tray is (its top middle), and the vendor's head (the top of it), in the canvas' pixels. */
  const bandejaDe = (vd) => vd.bandeja ?? { x: vd.x, y: H - arranjo.frente - 20 }

  // --- Drawing --------------------------------------------------------------------------------------------------
  function poligono(pts, cor) {
    g.beginPath()
    pts.forEach(([x, y]) => g.lineTo(x, y))
    g.closePath()
    g.fillStyle = cor
    g.fill()
  }
  const cortado = (x, y, w, h, c, cor) => poligono([[x + c, y], [x + w, y], [x + w, y + h - c], [x + w - c, y + h], [x, y + h], [x, y + c]], cor)
  function texto(t, x, y, px, cor, max, peso = 600) {
    g.font = `${peso} ${px}px "Space Grotesk", sans-serif`
    g.textAlign = "center"
    g.textBaseline = "middle"
    g.fillStyle = cor
    let s = t
    while (max && s.length > 1 && g.measureText(s).width > max) s = `${s.slice(0, -2)}…`
    g.fillText(s, x, y)
  }

  // Every few seconds, 120 ms on the baked "pisca" picture; now and then a quick double blink.
  function piscando(f, agora) {
    if (agora >= f.pisca + 120) {
      f.pisca = agora + (Math.random() < 0.18 ? 150 : 2400 + Math.random() * 4600)
      medidas.piscadas++
    }
    return agora >= f.pisca
  }

  // Their own celebration, `d` ms in: the 2D fan's five (and clapping), with the 3D's arms.
  // A character plays it as its clip (sequencias.js); whoever has no pictures of it yet, or a drawn-from-a-sheet
  // character, as before, the still poses taking turns.
  function festa(m, d, fes, k, f = null) {
    if (f && fes !== "bananeira") {
      // A couple of turns, then up and down like the rest.
      const nome = fes === "gira" && d * f.ritmo > 1850 ? "pula" : FILME_DA_FESTA[fes] ?? "pula"
      if (filme(m, f, nome, d * f.ritmo)) {
        if (nome === "palmas") m.dy = -Math.abs(Math.sin(d / 170)) * 3
        return
      }
    } else if (f && d >= 2200 && filme(m, f, "pula", d * f.ritmo)) return
    if (fes === "acena") {
      m.pose = Math.floor(d / 240) % 4 === 3 ? "cima" : "aceno"
      if (!menos) m.rot = Math.sin(d / 110) * 0.09
    } else if (fes === "palmas") {
      m.pose = Math.floor(d / 170) % 2 ? "palmas" : "cima"
      if (!menos) m.dy = -Math.abs(Math.sin(d / 170)) * 4
    } else if (fes === "bananeira" && d < 2200 && !menos) {
      // A handstand: up with a hop, held upside down, and back; arms up, so the hands reach for the step.
      const t = d / 2200
      m.pose = "cima"
      m.pivo = 2.4
      m.rot = Math.PI * (t < 0.2 ? suave(0, 0.2, t) : t < 0.8 ? 1 : 1 - suave(0.8, 1, t))
      m.dy = -0.35 * k * (t < 0.2 ? Math.sin((Math.PI * t) / 0.2) : t > 0.8 ? Math.sin((Math.PI * (t - 0.8)) / 0.2) : 0)
    } else {
      m.pose = fes === "danca" && Math.floor(d / 420) % 2 ? "aceno" : "cima"
      if (menos) return
      if (fes === "danca") m.rot = Math.sin(d / 200) * 0.17
      else m.dy = -Math.abs(Math.sin(d / 190)) * 13
      if (fes === "gira" && d < 1000) m.rot = suave(0, 1, d / 1000) * Math.PI * 2
    }
  }

  // The whole stand's moment, `x` along it.
  // The Bomba (bomba/tempo.js): everyone does things at their own moment, by where they sit.
  // At the whistle they look for where it comes from; it falls and they go under the riser, the slow ones late; it
  // doesn't go off, and heads come up one at a time; at 00 and nothing they laugh and clap it, and go back to the match, a
  // few of them never at ease while it's there (`armada`). The second click blows it up with
  // no warning. Afterwards they come up ashen and smoking, look at each other, cough, and it ends as a party, with marks.
  let armada = false
  const ALIVIO = ["riD", "palmas", "riE", "joia", "pula", "palmas"]
  const FESTA = ["palmas", "pula", "riD", "danca", "palmas", "joia", "riE", "acena"]
  const NOTAS = ["10", "9,5", "10", "8", "DE NOVO!", "10", "9,9"]
  const alivioDe = (f) => ALIVIO[Math.floor(acasoDe(f.ordemBomba + 31) * ALIVIO.length)]
  const festaDe = (f) => FESTA[Math.floor(acasoDe(f.ordemBomba + 47) * FESTA.length)]
  const temNota = (f) => f.ordemBomba % 5 === 2
  /** When this one is up again after it, out of the dust as it rolls away. */
  const voltaDe = (f) => BOMBA.volta + acasoDe(f.ordemBomba + 3) * 950
  function bombardear(m, x, t, f, k) {
    f.ordemBomba ??= Math.round(x / 40) // (came in after it started)
    const a = acasoDe(f.ordemBomba)
    const b = acasoDe(f.ordemBomba + 13)
    const ms = (desde) => Math.max(0, t - desde) * (0.88 + 0.24 * b)
    const fundo = 4.9 * k // all of them under the riser's line
    const some = BOMBA.cai + 120 + a * 480
    if (t < some) {
      m.pose = Math.floor((t + b * 900) / (480 + 300 * a)) % 2 ? "olhaE" : "olhaD"
      return
    }
    if (t < BOMBA.explode) {
      if (!filme(m, f, "maos_na_cabeca", ms(some))) m.pose = "triste"
      const abaixo = mola(t, some, some + 300)
      // up to look, each when they dare; down at a beep that startles them; up again
      const espia = BOMBA.deita + 150 + b * 1300
      const susto = a < 0.45 ? BOMBA.conta + (1 + Math.floor(b * 2)) * BOMBA.passo : 1e9
      const olha = rampa(t, espia, espia + 420) * (1 - rampa(t, susto, susto + 110) * (1 - rampa(t, susto + 420, susto + 800)))
      const alivio = BOMBA.zero + 180 + a * 380
      const fora = rampa(t, alivio, alivio + 260)
      m.dy = fundo * 0.47 * abaixo * (1 - 0.52 * olha) * (1 - fora)
      if (fora > 0.1) {
        if (!filme(m, f, alivioDe(f), ms(alivio))) m.pose = "palmas"
      } else if (olha > 0.4) m.pose = Math.floor((t + a * 2000) / 700) % 3 ? (b < 0.5 ? "olhaD" : "olhaE") : "pisca"
      if (!menos && fora < 0.1) m.dx = Math.sin(t / 28 + x) * 1.2
      return
    }
    const sai = voltaDe(f)
    // (caught off guard: each goes down in their own fright, some late)
    const cai = BOMBA.explode + 40 + a * 300
    if (t < cai + 260 && !filme(m, f, "maos_na_cabeca", ms(cai - 200))) m.pose = "triste"
    m.dy = t < sai ? fundo * rampa(t, cai, cai + 230) : fundo * (1 - mola(t, sai, sai + 480))
    if (t < cai + 260) return
    const limpa = BOMBA.espana + a * 380
    const limpo = rampa(t, limpa, limpa + 420)
    // ashen, not darker: the colour gone out of them, skin and all
    m.cinza = 1 - limpo
    if (limpo > 0 && limpo < 1) {
      if (!menos) m.dx = Math.sin(t / 21) * 2.6 * Math.sin(limpo * Math.PI)
      return
    }
    const festa = sai + 1150 + b * 500
    if (temNota(f) && t > BOMBA.placas - 250 && t < BOMBA.espana) m.pose = "cima"
    else if (t > festa && t < BOMBA.calma - 200) {
      if (!filme(m, f, festaDe(f), ms(festa))) m.pose = "palmas"
    } else if (t > sai + 420) {
      // dazed: a blink, a look at the one beside, a cough
      const d = t - sai - 420
      if (d < 130 || (d > 260 && d < 380)) m.pose = "pisca"
      else if (d > 480) m.pose = b < 0.5 ? "olhaD" : "olhaE"
      const tosse = d - 520
      if (!menos && tosse > 0 && tosse < 420) m.dy += Math.abs(Math.sin((tosse / 210) * Math.PI)) * 0.22 * k
    }
  }
  /** After the fans, over them: the smoke off their heads and the marks. */
  function depoisDaBomba(agora) {
    const t = agora - evento.em
    if (t < BOMBA.abre || t > BOMBA.calma) return
    for (const f of sentados) {
      if (!f.alvo || f.saiu != null || !fotosDe(f)) continue
      const k = kDe(f)
      const sai = voltaDe(f)
      // smoke off the head, a puff after another, each drifting its way; a cloud as they come up, and one as the ash goes
      if (!menos) {
        const lado = acasoDe(f.ordemBomba + 9) - 0.5
        for (let n = 0; n < 9; n++) {
          const em = sai + 200 + n * (300 + 70 * acasoDe(f.ordemBomba + n * 7))
          if (em > BOMBA.espana) break
          const d = (t - em) / 1250
          if (d > 0 && d < 1) baforada(g, f.x + (lado * 0.9 + (acasoDe(n * 3 + f.ordemBomba) - 0.5) * 0.9 + lado * d * 1.6) * k, f.pe - (4.0 + 2.1 * d) * k, (0.55 + 1.25 * Math.sqrt(d)) * k, d, 0.62 - n * 0.05, n * 2.1 + lado)
        }
        for (const [em, v, tam] of [[sai - 60, 900, 2.6], [BOMBA.espana + acasoDe(f.ordemBomba) * 380 + 80, 800, 2.9]]) {
          const d = (t - em) / v
          if (d > 0 && d < 1) baforada(g, f.x + lado * d * k, f.pe - (1.6 + 0.9 * d) * k, (1.1 + tam * Math.sqrt(d) * 0.6) * k, d, 0.72, lado * 5)
        }
      }
      if (!temNota(f)) continue
      const em = BOMBA.placas + acasoDe(f.ordemBomba + 5) * 420
      const sobe = mola(t, em, em + 320) * (1 - rampa(t, BOMBA.espana - 250, BOMBA.espana))
      if (t < em || sobe <= 0) continue
      const nota = NOTAS[Math.floor(f.ordemBomba / 5) % NOTAS.length]
      const larg = nota.length > 4 ? 4.3 * k : 2.5 * k
      const alt = 1.6 * k
      g.save()
      // held in front of the chest, so the stand's top edge never cuts it
      g.translate(f.x, f.pe - 2.15 * k + (1 - sobe) * 3.4 * k)
      g.rotate((acasoDe(f.ordemBomba + 2) - 0.5) * 0.16 + (menos ? 0 : Math.sin(t / 210 + f.ordemBomba) * 0.03))
      cortado(-larg / 2 - 2.5, -alt / 2 - 2.5, larg + 5, alt + 5, 7, NAVY)
      cortado(-larg / 2, -alt / 2, larg, alt, 6, PAPEL)
      texto(nota, 0, 1, Math.round(nota.length > 4 ? 0.82 * k : 1.18 * k), KLEIN, larg - 8, 700)
      g.restore()
    }
  }
  function agitar(m, x, agora, f, k) {
    const t = agora - evento.em
    if (evento.tipo === "bomba") return bombardear(m, x, t, f, k)
    if (evento.tipo === "lados") {
      if (t > evento.ms) return
      if (f.lado === evento.ganha) return comemorar(m, t - Math.abs(x - evento.x0) * 0.6 - f.atraso, f, k)
      if (f.lado) {
        const d = entre(t / 300, 0, 1) * entre((evento.ms - t) / 300, 0, 1)
        if (d > 0.2) {
          if (!lamentar(m, f, t, evento.ms)) m.pose = "triste"
          m.sombra = true
        }
        m.dy = 6 * d
        return
      }
      // Neither side's: a few claps.
      if (t > 400 + f.atraso && t < 2600 && !filme(m, f, "palmas", t * f.ritmo)) m.pose = Math.floor((t + x * 3) / 240) % 2 ? "palmas" : "parado"
      return
    }
    if (evento.tipo === "ola") {
      const d = evento.x0 == null ? (t - x * 1.9) / 480 : (t - Math.abs(x - evento.x0) * 1.4) / 640
      if (d > 0 && d < 1) {
        if (filmeEm(m, f, "pula", d)) return
        m.pose = "cima"
        m.dy = menos ? 0 : -14 * Math.sin(d * Math.PI)
      }
      return
    }
    if (evento.tipo === "deles") {
      const fim = evento.ms
      const d = entre((t - x * 0.25) / 300, 0, 1) * entre((fim - t) / 300, 0, 1)
      if (d > 0.2) {
        if (!lamentar(m, f, t - x * 0.25 - f.atraso, fim - x * 0.25 - f.atraso)) m.pose = "triste"
        m.sombra = true
      }
      m.dy = 6 * d
      return
    }
    if (evento.tipo === "defesa") {
      const d = t - x * 0.25 - f.atraso * 0.4
      if (d >= 0 && d < 620) {
        if (filmeEm(m, f, "pula", d / 620)) return
        m.pose = "cima"
        m.dy = menos ? 0 : -16 * Math.sin((Math.PI * d) / 560)
      }
      return
    }
    const d = t - x * 0.6 - f.atraso
    if (d < 0 || t > evento.ms) return
    comemorar(m, d, f, k)
  }
  // The party: their own celebration, then whatever their arms still have in them (jumping or clapping, not all alike).
  function comemorar(m, d, f, k) {
    if (d < 0) return
    const minha = f.base.fes === "danca" ? 2880 / f.ritmo : 2300
    if (d < minha || !seqDe(f, "pula")) return festa(m, d, f.base.fes, k, f)
    const vez = Math.floor((d - minha) / 1100 + f.atraso / 90) % 3
    if (!filme(m, f, vez === 2 && seqDe(f, "palmas") ? "palmas" : "pula", (d - minha) * f.ritmo)) festa(m, d, f.base.fes, k, f)
  }
  /** Theirs: the head going down, or the hands to it, and back up at the end. */
  function lamentar(m, f, t, ate) {
    const nome = f.maos ? "maos_na_cabeca" : "triste"
    return filmeEm(m, f, nome, Math.min(t / 420, (ate - t) / 380))
  }

  // Someone's own move from the chat.
  function mexer(m, mv, d, f, k) {
    // (the talker at the rail is drawn from other pictures: no sequences there)
    if (f && !m.fixo) {
      if (mv.tipo === "pula" && filme(m, f, "pula", d)) return
      if (mv.tipo === "danca" && filme(m, f, "danca", d)) return
      if (mv.tipo === "tchau" && filme(m, f, "acena", d)) return
    }
    if (mv.tipo === "pula") {
      m.pose = "cima"
      if (!menos) m.dy = -18 * Math.abs(Math.sin((Math.PI * d) / 700))
    } else if (mv.tipo === "danca") {
      m.pose = Math.floor(d / 450) % 2 ? "aceno" : "cima"
      if (menos) return
      m.rot = Math.sin((2 * Math.PI * d) / 900) * 0.17
      m.dy = -5 * Math.abs(Math.sin((2 * Math.PI * d) / 900))
    } else if (mv.tipo === "comemora") festa(m, d, f.base.fes, k, m.fixo ? null : f)
    else if (mv.tipo === "tchau") {
      // A wave goodbye: the hand up, swaying, a little hop at the start.
      m.pose = d < 260 || Math.floor(d / 900) % 4 === 3 ? "cima" : "aceno"
      if (menos) return
      m.rot = Math.sin(d / 130) * 0.1
      if (d < 520) m.dy = -12 * Math.sin((Math.PI * d) / 520)
    }
  }

  // The helicopter's wind on whoever is under it, 0 to 1.
  let ventoX = 0
  function vento(x, agora) {
    if (chegada?.tipo !== "helicoptero" || chegada.em == null) return 0
    const t = agora - chegada.em
    ventoX = ondeDoHelicoptero(t).x
    return Math.max(0, 1 - Math.abs(x - ventoX) / 330) * suave(0, 1, Math.min(t / 1200, (CHEGA_MS.helicoptero - t) / 1200))
  }
  function mover(f, x, agora, k) {
    // sobe: how many px the head rises with the breath (about 1.6 px peak to peak).
    const m = { dx: 0, dy: 0, sobe: menos ? 0 : Math.sin(agora * f.folego + f.fase) * 0.8, rot: 0, pivo: 2, pose: "parado", sombra: false, luz: 1, alpha: 1 }
    if (f.mov && agora >= f.mov.ate) f.mov = null
    if (f.mov) mexer(m, f.mov, agora - f.mov.em, f, k)
    else if (evento) agitar(m, x, agora, f, k)
    if (f.rebate && agora >= f.rebate.ate) f.rebate = null
    // The beach ball coming: both hands up to it.
    if (m.pose === "parado" && !f.mov && f.rebate && !filmeEm(m, f, "pula", (agora - f.rebate.em) / 700)) m.pose = "cima"
    // The life between the moments: what they're doing, or a look at whoever talks at the rail or the vendor passing.
    if (m.pose === "parado" && !f.mov && f.vida) poseDaVida(m, f, agora)
    else if (m.pose === "parado" && !f.mov) olhar(m, f)
    if (m.pose === "parado" && piscando(f, agora)) m.pose = "pisca"
    if (f.some != null) {
      const t = entre((agora - f.some) / SOME_MS, 0, 1)
      m.dy += 20 * suave(0, 1, t)
      m.alpha = 1 - t
    }
    if (f.pouso != null) {
      // Up into the seat from behind the sofa, a little past it and back.
      const t = (agora - f.pouso) / 520
      if (t >= 1) f.pouso = null
      else m.dy += 130 * (1 - t) ** 2 * (1 - 2.2 * t)
    }
    const sopro = vento(f.x, agora)
    if (sopro) {
      m.rot += (f.x < ventoX ? -1 : 1) * sopro * (0.05 + 0.03 * Math.sin(agora / 70 + f.fase))
      m.pivo = 1
    }
    if (f.saiu != null) {
      // Leaving: sinks away.
      const t = entre((agora - f.saiu) / 600, 0, 1)
      m.dy += 20 * suave(0, 1, t)
      m.alpha = 1 - t
    } else if (f.chegou != null) {
      const t = agora - f.chegou
      if (!f.animar) m.alpha = entre(t / 250, 0, 1)
      else if (t < 1100) {
        // Arriving: runs in from the right and hops into place.
        const a = entre(t / 660, 0, 1)
        m.dx = (1 - suave(0, 1, a)) * 400
        m.alpha = a
        if (t > 660 && !menos) m.dy -= 10 * Math.sin((Math.PI * (t - 660)) / 440)
      }
    }
    return m
  }

  // What someone doing something of their own shows now (a pose of personagem.js's life, the snack in their hands).
  function poseDaVida(m, f, agora) {
    const v = f.vida
    const t = agora - v.em
    if (v.tipo === "telefone") {
      // Mirrored: the hand at their cheek would sit under the rank's emblem, which is on the seat's left.
      filme(m, f, "telefone", t + v.fase)
      m.prop = { item: "celular", mao: "R" }
      m.espelho = true
    } else if (v.tipo === "conversa") {
      // Taking turns: the one talking turned to the other, the other listening; both laughing at the end.
      const L = v.lado > 0 ? "D" : "E"
      const fala = Math.floor(t / v.turno) % 2 === (v.primeiro ? 0 : 1)
      if (v.ate - agora < 1700) filme(m, f, `ri${L}`, t)
      else if (fala) filme(m, f, `conversa${L}`, t)
      else m.pose = `olha${L}`
    } else if (v.tipo === "come") {
      // Held at the chest, now and then to the mouth, held there a moment, and back down (the arm goes all the way).
      const ciclo = ((t + v.fase) % v.passo) - (v.passo - MORDIDA)
      const sobe = ciclo < 0 ? 0 : Math.min(1, ciclo / 380, (MORDIDA - ciclo) / 380)
      filmeEm(m, f, "morde", sobe)
      m.prop = { item: v.item, mao: "R", sobe, mordido: entre(t / Math.max(1, v.ate - v.em), 0, 1) * 0.85 }
    } else if (v.tipo === "brinde") {
      const d = t - v.espera
      const total = v.ate - v.em - v.espera
      const sobe = suave(0, 1, Math.min(d / 420, (total - d) / 420))
      filmeEm(m, f, "brinde", sobe)
      m.prop = { item: v.item, mao: "R", ergue: sobe, mordido: entre((v.em - v.volta.em) / Math.max(1, v.volta.ate - v.volta.em), 0, 1) * 0.85 }
      if (sobe === 1) m.dy = -Math.abs(Math.sin(d / 260)) * 2.5
    } else if (v.tipo === "documento") {
      // The card up for the vendor to see, down once it's stamped; turned away, a no with the head.
      const sobe = suave(0, 1, Math.min((t - 900) / 400, (CARIMBO_EM + 500 - t) / 350))
      if (t > CARIMBO_EM + 500 && !v.passa) filme(m, f, "nega", t - CARIMBO_EM - 500)
      else {
        filmeEm(m, f, "brinde", sobe)
        if (sobe > 0.35) m.prop = { item: "documento", mao: "R", ergue: sobe }
      }
    } else if (v.tipo === "champanhe") {
      // shaken at the chest, up, and out it goes
      const sobe = suave(0, 1, Math.min((t - ESTOURA_EM + 450) / 400, (v.ate - agora) / 450))
      filmeEm(m, f, "brinde", sobe)
      m.prop = { item: "garrafa", mao: "R", ergue: sobe }
      if (t < ESTOURA_EM - 450) m.dy = Math.sin(t / 28) * 2.4
    } else if (v.tipo === "binoculo") {
      // up to the eyes, then after the play from side to side, its glance stopping now and then
      const sobe = entre(Math.min(t, v.ate - agora) / 480, 0, 1)
      const olha = Math.sin(t / 1500) + 0.35 * Math.sin(t / 640)
      const q = seqDe(f, "binoculo")
      if (q) {
        m.pose = `binoculo#${sobe < 1 ? Math.floor(sobe * 5.99) : 6 + Math.round(entre(5 + 4.2 * olha * suave(480, 1100, Math.min(t, v.ate - agora)), 0, 10))}`
        q.usou = agora
      }
    } else if (v.tipo === "dorme") {
      filme(m, f, "dorme", t)
      m.zzz = true
    } else if (v.tipo === "espreguica") filmeEm(m, f, "espreguica", Math.min(t / 700, (v.ate - agora) / 500))
    else if (v.tipo === "nervoso") {
      // Biting their nails, mirrored as the phone (their hand would hide under the emblem): up, a while there, down.
      const c = (t + v.fase) % 5400
      filmeEm(m, f, "nervoso", Math.min(c / 350, (4100 - c) / 350))
      m.espelho = true
    }
    else if (v.tipo === "pede") {
      // The hand straight up, swaying a little (the still wave's arm went across the neighbour's face).
      if (!filmeEm(m, f, "brinde", suave(0, 1, t / 380) * (0.92 + 0.08 * Math.cos(t / 170)))) m.pose = "aceno"
    }
    else if (v.tipo === "olha") m.pose = v.lado > 0 ? "olhaD" : "olhaE"
    else if (v.tipo === "ri") filme(m, f, v.lado > 0 ? "riD" : "riE", t)
    else if (v.tipo === "aplaude") {
      if (!filme(m, f, "palmas", (t + v.fase) * f.ritmo)) m.pose = Math.floor((t + v.fase) / 230) % 2 ? "palmas" : "cima"
    } else filme(m, f, v.tipo, t) // emburrado, olhando, joia
    if (m.pose === "parado" || !fotoDe(f, m.pose)) {
      m.pose = "parado"
      m.prop = null
      m.zzz = false
      m.espelho = false
    }
  }
  // Whoever is near the talker at the rail turns to them, and whoever the vendor is passing to the vendor.
  function olhar(m, f) {
    if (!temVida(f)) return
    const p = arranjo.passoX
    let x = null
    if (foco?.de && foco.f !== f && Math.abs(foco.x - f.x) < 3.2 * p && Math.abs(foco.x - f.x) > 0.5) x = foco.x
    else if (vendedor && Math.abs(vendedor.x - f.x) < 1.8 * p && Math.abs(vendedor.x - f.x) > 0.3 * p) x = vendedor.x
    if (x == null) return
    const pose = x > f.x ? "olhaD" : "olhaE"
    if (fotoDe(f, pose)) m.pose = pose
  }

  function bandeirao(pe, topo, sentido, agora) {
    const forca = evento?.tipo === "gol" ? 2.4 : 1
    g.fillStyle = PAPEL
    g.fillRect(pe - 1.5, topo, 3, H - topo)
    const w = 64
    const h = 44
    for (let i = 0; i < 16; i++) {
      const y = (k) => (menos ? 0 : Math.sin((agora / 260) * forca - k * 0.5) * (k / 16) * 5 * forca)
      const xa = pe + sentido * (i / 16) * w
      const xb = pe + sentido * ((i + 1) / 16) * w
      poligono([[xa, topo + 2 + y(i)], [xb, topo + 2 + y(i + 1)], [xb, topo + 2 + h + y(i + 1)], [xa, topo + 2 + h + y(i)]], PANO)
    }
    const cx = pe + (sentido * w) / 2
    const cy = topo + 2 + h / 2
    poligono([[cx, cy - 13], [cx + 13, cy], [cx, cy + 13], [cx - 13, cy]], PAPEL)
  }

  // A name cut to fit `max` px once, not every frame (with room for the rank's emblem before it).
  function cortar(f, max) {
    const com = f.emblema ? 22 : 0
    if (f.corte?.max === max && f.corte.nome === f.nome && f.corte.com === com) return f.corte
    let s = f.nome
    while (s.length > 1 && g.measureText(s).width + com > max) s = `${s.slice(0, -2)}…`
    return (f.corte = { max, nome: f.nome, com, s, w: g.measureText(s).width + com })
  }
  function nome(q, y, contorno, aceso) {
    const x0 = q.cx - q.w / 2
    if (aceso) cortado(x0 - 6, y - 12, q.w + 12, 24, 5, PAPEL)
    const e = CURTOS ? null : q.f.emblema?.img
    if (e) g.drawImage(e, x0, y - 9.5, 18, 18)
    const tx = x0 + (e || (!CURTOS && q.f.emblema) ? 22 : 0)
    if (contorno && !aceso) g.strokeText(q.s, tx, y)
    g.fillStyle = aceso ? KLEIN : q.f.canal ? CLARO : PAPEL
    g.fillText(q.s, tx, y)
  }

  // A row's names at 18 px on its riser. A long login may borrow its neighbours' room (up to 3 seats); names that
  // would touch take turns of 3.2 s, and a name that fits beside a turn stays up through it. Whoever is moving has
  // theirs lit and always up.
  function nomes(lugares, L, D, y, passoX, f, agora) {
    g.font = NOME
    g.textAlign = "left"
    g.textBaseline = "middle"
    const max = Math.min(230, 3 * passoX - 14)
    const fim = []
    const todos = lugares.map(([p, x]) => {
      const c = cortar(p, max)
      const cx = entre(x, L + 8 + c.w / 2, D - 8 - c.w / 2)
      let n = fim.findIndex((e) => e + 14 <= cx - c.w / 2)
      if (n < 0) n = fim.push(0) - 1
      fim[n] = cx + c.w / 2
      return { f: p, s: c.s, w: c.w, cx, n, a: cx - c.w / 2, b: cx + c.w / 2 }
    })
    const K = fim.length
    const visiveis = (n) => {
      const v = todos.filter((q) => q.n === n)
      for (const q of todos) if (q.n !== n && v.every((o) => q.b + 14 <= o.a || o.b + 14 <= q.a)) v.push(q)
      return v
    }
    const t = agora / 3200 + f * 0.37
    const n = Math.floor(t) % K
    const r = t % 1
    const antes = K > 1 ? visiveis((n + K - 1) % K) : null
    const depois = K > 1 ? visiveis((n + 1) % K) : null
    // Rows behind get a navy outline: front-row hats and antennae poke into their riser.
    if (f) {
      g.strokeStyle = NAVY
      g.lineWidth = 4
      g.lineJoin = "round"
    }
    const acesos = []
    const aceso = (q) => q.f.mov && agora < q.f.mov.ate
    for (const q of K > 1 ? visiveis(n) : todos) {
      if (aceso(q)) continue
      // Only names that come or go fade; the ones staying don't blink.
      g.globalAlpha = K > 1 ? Math.min(antes.includes(q) ? 1 : entre(r / 0.07, 0, 1), depois.includes(q) ? 1 : entre((1 - r) / 0.07, 0, 1)) : 1
      nome(q, y, !!f, false)
    }
    g.globalAlpha = 1
    for (const q of todos) if (aceso(q)) acesos.push(q)
    for (const q of acesos) nome(q, y, false, true)
  }

  // A name's first `n` characters, with "…" when it's longer (and, should even that be wider than the seat, fewer).
  function curto(f, n, max) {
    const com = 0
    if (f.curto?.nome !== f.nome || f.curto.com !== com || f.curto.max !== max) f.curto = { nome: f.nome, com, max }
    if (f.curto[n]) return f.curto[n]
    const cs = Array.from(f.nome)
    let k = Math.min(n, cs.length)
    const texto = (k) => (k < cs.length ? `${cs.slice(0, k).join("")}…` : f.nome)
    while (k > 1 && n === 6 && g.measureText(texto(k)).width + com > max) k--
    const s = texto(k)
    return (f.curto[n] = { s, w: g.measureText(s).width + com })
  }
  // Every name of a row at once, under its fan: 8 characters when all of the row's fit their seats at 18 px, else 6.
  function nomesCurtos(lugares, L, D, y, passoX, f, agora) {
    g.font = NOME
    g.textAlign = "left"
    g.textBaseline = "middle"
    // Two heights (one row, tight): each name has two seats' room, every other one a line lower.
    // Beside the VIP box the row is tighter: the names take two or three heights, as many as the riser holds.
    const alturas = arranjo.vip ? entre(Math.floor((arranjo.faixas[0] + 2) / 18), 1, 3) : 1
    const linha = Math.min(20, (arranjo.faixas[0] - 2) / alturas)
    const duas = !!arranjo.escalonado
    const max = alturas > 1 ? alturas * passoX - 10 : duas ? 2 * passoX - 14 : passoX - 8
    const n = lugares.every(([p]) => curto(p, 8, max).w <= max) ? 8 : 6
    medidas.letras[f] = n
    if (f) {
      g.strokeStyle = NAVY
      g.lineWidth = 4
      g.lineJoin = "round"
    }
    const qs = lugares.map(([p, x]) => {
      let c = curto(p, n, max)
      // (the first ones beside the box have their names pushed off its post: less room before the next on their line)
      const casa = p.alvo?.casa ?? 0
      const cabe = alturas > 1 ? (casa + 0.5 + alturas / 2) * passoX - 20 : max
      if (c.w > cabe) c = curto(p, 6, cabe)
      const perto = arranjo.vip ? bordaDaCaixa(x) + 14 + c.w / 2 : 0
      const cx = perto ? (x < W / 2 ? Math.min(x, W / 2 - perto) : Math.max(x, W / 2 + perto)) : x
      return { f: p, s: c.s, w: c.w, cx: entre(cx, L + 8 + c.w / 2, D - 8 - c.w / 2), y: alturas > 1 ? y + ((casa % alturas) - (alturas - 1) / 2) * linha : duas ? y + (Math.round((p.alvo?.x ?? x) / passoX) % 2 ? -10 : 10) : y }
    })
    const aceso = (q) => q.f.mov && agora < q.f.mov.ate
    for (const q of qs) if (!aceso(q)) nome(q, q.y, !!f, false)
    for (const q of qs) if (aceso(q)) nome(q, q.y, false, true)
  }

  // SEM_NOMES: the tag of whoever is doing something, over the riser under their face, fading in and out.
  const agindo = (f, agora) => {
    if (f.mov && agora < f.mov.ate) return 1
    const desde = Math.max(f.pediuEm ?? -Infinity, f.animar && f.chegou != null ? f.chegou : -Infinity)
    const t = agora - desde
    return t < 0 || t > TAG_MS ? 0 : Math.min(1, t / 200, (TAG_MS - t) / 400)
  }
  function tags(lugares, L, D, baixo, agora, passoX) {
    g.font = CRACHA
    g.textAlign = "left"
    g.textBaseline = "middle"
    const maxDaFila = Math.max(40, 2 * passoX - 12)
    const nos = []
    const lit = []
    for (const [p, x] of lugares) {
      // (the first beside the box has its name pushed off the post: less room before the next one's)
      const max = !arranjo.vip ? maxDaFila : p.vip ? arranjo.vip.passo - 14 : p.alvo?.casa === 0 ? Math.max(40, 1.5 * passoX - 30) : maxDaFila
      if (p.vida?.tipo === "fora" || emprestados.has(p.login) || foco?.f === p) continue
      // The rank's emblem before the name, inside the badge.
      const e = p.emblema?.img ?? null
      if (p.cracha?.nome !== p.nome || p.cracha.max !== max || p.cracha.e !== e) {
        const com = e ? 17 : 0
        let t = p.nome
        while (t.length > 1 && g.measureText(t).width + com > max) t = `${t.slice(0, -2)}…`
        p.cracha = { nome: p.nome, max, e, t, w: g.measureText(t).width + com }
      }
      const { t, w } = p.cracha
      const alto = arranjo.vip ? !p.vip && !!p.alvo?.alto : Math.round((p.alvo?.x ?? x) / passoX) % 2 === 1
      // (beside the box, clear of its posts)
      const perto = arranjo.vip && !p.vip ? bordaDaCaixa(x) + 12 + w / 2 : 0
      const cx = entre(perto ? (x < W / 2 ? Math.min(x, W / 2 - perto) : Math.max(x, W / 2 + perto)) : x, L + 10 + w / 2, D - 10 - w / 2)
      const q = { p, t, w, cx, y: baixo - (alto ? 31 : 12), a: agindo(p, agora) }
      ;(q.a ? lit : nos).push(q)
    }
    // The low ones first, so the high ones sit over their neighbours' shoulders; the lit ones over everything.
    for (const q of [...nos.sort((a, b) => b.y - a.y), ...lit]) {
      const { p, t, w, cx, y, a } = q
      const e = p.cracha.e
      const x0 = cx - w / 2
      const tx = x0 + (e ? 17 : 0)
      if (a < 1) {
        if (p.vip) cortado(x0 - 6.5, y - 10.5, w + 13, 21, 5, OURO)
        g.globalAlpha = p.vip ? 1 : 0.9
        cortado(x0 - 5, y - 9, w + 10, 18, 4, NAVY)
        g.globalAlpha = 1
        if (e) g.drawImage(e, x0 - 1, y - 7.5, 15, 15)
        g.fillStyle = p.canal ? CLARO : PAPEL
        g.fillText(t, tx, y + 0.5)
      }
      if (a > 0) {
        g.globalAlpha = a
        cortado(x0 - 5, y - 9, w + 10, 18, 4, PAPEL)
        if (e) g.drawImage(e, x0 - 1, y - 7.5, 15, 15)
        g.fillStyle = KLEIN
        g.fillText(t, tx, y + 0.5)
        g.globalAlpha = 1
      }
    }
  }

  const fotosDe = (f) => f.assento?.fotos ?? null

  /** Everything of theirs baked again. */
  function refazer(f) {
    largarSeqs(f)
    largarZoom(f)
    soltar(f.assento?.fotos)
    f.assento = f.troca = f.antes = null
    contar()
    acordar()
  }
  function desenharFoto(foto, x, pe, k, m) {
    // (a dead picture has no size, and drawing it throws)
    if (!foto.img.width) return
    const w = FOTO.inteiro.w * k
    const h = FOTO.inteiro.h * k
    const ex = w / foto.W
    const ey = h / foto.H
    g.save()
    if (m.alpha < 1) g.globalAlpha = Math.max(0, m.alpha)
    if (m.cinza > 0.01) g.filter = `saturate(${(1 - 0.66 * m.cinza).toFixed(2)}) contrast(${(1 - 0.24 * m.cinza).toFixed(2)}) brightness(${(1 + 0.06 * m.cinza).toFixed(2)})`
    else if (m.sombra) g.filter = "brightness(.65)"
    else if (m.luz < 0.99) g.filter = `brightness(${m.luz.toFixed(2)})`
    // At the size it was baked for and not turning: on whole screen pixels, one per picture pixel. The breath moves
    // the fan by whole pixels instead of stretching it (the bust's base is behind the riser).
    if (!m.rot && !m.espelho && Math.max(Math.abs(ex * dpr - 1), Math.abs(ey * dpr - 1)) < 0.03) {
      g.setTransform(1, 0, 0, 1, 0, 0)
      g.drawImage(foto.img, Math.round((x - w / 2 + foto.x * ex) * dpr), Math.round((pe + m.dy - h + 0.06 * k + foto.y * ey - m.sobe) * dpr))
    } else {
      // The breath stretches the picture from the bust's base, so the head rises `sobe` px; turns go round `pivo`
      // units over the feet (the neck, or the middle for a handstand).
      const s = 1 + m.sobe / (4.6 * k)
      const piv = m.pivo * k
      g.translate(x, pe + m.dy - piv)
      g.rotate(m.rot)
      if (m.espelho) g.scale(-1, 1)
      g.drawImage(foto.img, -w / 2 + foto.x * ex, piv - (h - 0.06 * k) * s + foto.y * ey * s, foto.img.width * ex, foto.img.height * ey * s)
    }
    g.restore()
  }

  // From one move to another: the last picture of the one before fades over the new one in a blink, so arms don't jump.
  const FUSAO = 110
  function fundir(f, foto, x, k, m, agora) {
    const grupo = m.pose === "pisca" ? "parado" : m.pose.split("#")[0]
    if (menos) return
    if (f.antes && f.antes.grupo !== grupo) f.troca = { ...f.antes, em: agora }
    const t = f.troca && (agora - f.troca.em) / FUSAO
    // (a picture let go meanwhile has no size)
    if (t != null && t < 1 && f.troca.foto.img.width && Math.abs(f.troca.m.rot) < 0.2) desenharFoto(f.troca.foto, x, f.pe, k, { ...f.troca.m, sombra: m.sombra, luz: m.luz, cinza: m.cinza, alpha: m.alpha * (1 - t) })
    else f.troca = null
    f.antes = { grupo, foto, m }
  }

  /** A point of a picture (an anchor, in its pixels) where the picture is drawn now, in the canvas' pixels. */
  function naTela(foto, a, x, pe, k, m) {
    const w = FOTO.inteiro.w * k
    const h = FOTO.inteiro.h * k
    const px = (foto.x + a[0]) * (w / foto.W) - w / 2
    return { x: x + (m.espelho ? -px : px), y: pe + m.dy - h + 0.06 * k + (foto.y + a[1]) * (h / foto.H) - m.sobe }
  }
  // The snack (or the phone) in their hands, where the picture's hands are; and the Zzz over a dozing head.
  function desenharProp(f, foto, x, pe, k, m, agora) {
    const a = foto.ancoras ?? {}
    const em = (nome) => (a[nome] ? naTela(foto, a[nome], x, pe, k, m) : null)
    if (m.prop) {
      const p = m.prop
      const R = em("maoR")
      const L = em("maoL")
      const boca = em("boca")
      if (R) {
        const u = k * (p.item === "celular" ? 0.75 : 0.9)
        const o = { mordido: p.mordido ?? 0 }
        g.globalAlpha = Math.max(0, m.alpha)
        // (a little higher where the names are on the chest, so the badge doesn't cover it)
        // Between both hands at the chest, going with the right one as it leaves.
        const vai = p.sobe ?? p.ergue ?? 1
        const peito = L ? { x: (R.x + L.x) / 2, y: (R.y + L.y) / 2 - (SEM_NOMES ? 0.26 : 0.15) * k } : R
        const c = { x: peito.x + (R.x - peito.x) * vai, y: peito.y + (R.y - peito.y) * vai }
        const naCaixa = { pipoca: "grao", sushi: "hashi" }[p.item]
        if (p.sobe != null && naCaixa) {
          // The box (or the tray) stays with the other hand; a few kernels (a roll in the chopsticks) go up.
          if (vai < 0.15) f.seguraEm = peito
          const s = f.seguraEm ?? peito
          desenharItem(g, p.item, s.x, s.y, u, o)
          if (vai >= 0.15) {
            const b = boca ? { x: c.x + (boca.x - c.x) * vai * 0.8, y: c.y + (boca.y - c.y) * vai * 0.8 } : c
            desenharItem(g, naCaixa, b.x + (naCaixa === "hashi" ? 0.22 * k : 0), b.y + (naCaixa === "hashi" ? 0.3 * k : 0), u)
          }
        } else if (p.sobe != null && boca) {
          // To the mouth: a straw's cup stops under it, a mug tips at it, food goes right to it.
          const canudo = ["refri", "suco", ACHOCOLATADO].includes(tipoDe(p.item))
          const b = { x: boca.x - (canudo ? 0.3 : 0.16) * k, y: boca.y + (canudo ? 0.95 : 0.28) * k }
          const v = vai * 0.9
          desenharItem(g, p.item, c.x + (b.x - c.x) * v, c.y + (b.y - c.y) * v, u, { ...o, rot: p.item === "cerveja" ? 0.5 * vai : 0 })
        } else desenharItem(g, p.item, c.x, c.y - (p.ergue ? 0.35 * k * vai : 0), u, o)
        g.globalAlpha = 1
        f.propEm = c
      }
    }
    if (f.bigode) {
      const b = em("boca")
      const caiu = f.bigode.caiu ? (agora - f.bigode.caiu) / 1000 : 0
      if (caiu > 0.9) f.bigode = null
      else if (b) desenharBigode(g, b.x + caiu * 14, b.y - 0.12 * k + 420 * caiu * caiu, k * 0.62, caiu * 5)
    }
    if (m.zzz && a.cabeca) {
      const c = naTela(foto, a.cabeca, x, pe, k, m)
      desenharZzz(g, c.x, c.y, k, agora)
    }
  }

  // The vendor: their character walking along the rail (or stopped, handing a snack over); their tray, drawn after
  // the rail, rests on it with its strap round their neck.
  function desenharVendedor(agora) {
    const vd = vendedor
    const fotos = vd.v.assento?.fotos
    if (!fotos) return
    if (!fotos.parado.img.width) {
      vd.v.assento = null
      return
    }
    const { K, frente } = arranjo
    // (the waiter stands taller over his tray: his vest and bow tie show)
    const garcom = vd.tipo === "garcom"
    const kv = K * (garcom ? 0.8 : 0.92)
    const pe = H - 2 + FALANTE * K * (garcom ? 0.1 : 1)
    const anda = !vd.parada
    const passos = vd.andou / (kv * 0.8)
    const pose = anda ? `anda#${Math.floor(vd.andou / (kv * PASSO_DO_FILME)) % SEQUENCIAS.anda.n}` : !vd.parada.conferir && agora < vd.parada.ate - 600 ? "brinde#4" : "parado"
    const m = { dx: 0, dy: anda ? -Math.abs(Math.sin((passos * Math.PI) / 2)) * 1.6 : 0, sobe: 0, rot: 0, pivo: 2, luz: 1, alpha: 1, espelho: anda && vd.sentido > 0 }
    const foto = fotos[pose] ?? fotos.parado
    desenharFoto(foto, vd.x, pe, kv, m)
    const cab = foto.ancoras?.cabeca ? naTela(foto, foto.ancoras.cabeca, vd.x, pe, kv, m) : { x: vd.x, y: pe - 4.35 * kv }
    vd.u = kv * 0.5
    vd.bandeja = { x: vd.x, y: H - frente - 0.3 * vd.u }
    vd.pescoco = { x: cab.x, y: cab.y + 0.95 * kv }
    vd.topo = cab.y - 0.7 * kv
  }

  /** The top of somebody's head on the canvas (their still picture's). */
  function cabecaDe(f) {
    const foto = fotosDe(f)?.parado
    if (!foto) return null
    const a = foto.ancoras?.cabeca
    const k = f.k
    if (a) return { x: f.x + ((foto.x + a[0]) / foto.W - 0.5) * FOTO.inteiro.w * k, y: f.pe + 0.06 * k - (1 - (foto.y + a[1]) / foto.H) * FOTO.inteiro.h * k }
    return { x: f.x, y: f.pe - 4.3 * k }
  }
  // The beer's ID check over whoever is showing it: the card opens, waits for its stamp, goes.
  function desenharConferencia(vd, agora) {
    const { conferir: d, f, em } = vd.parada
    const t = agora - em
    const c = cabecaDe(f)
    if (!c || t < CARTAO_EM || t > DECIDE_EM + 250) return
    const abre = Math.min(suave(0, 220, t - CARTAO_EM), 1 - suave(0, 250, t - DECIDE_EM))
    // over the vendor's head too (they stand in front of the buyer)
    desenharDocumento(g, d, c.x, c.y - 8 - 0.35 * f.k, { abre, carimbo: t - CARIMBO_EM, largura: W })
  }

  // --- The VIP box (CAMAROTE) -------------------------------------------------------------------------------------
  // Its light: steady (the match is right above), flaring for a couple of seconds on our goal.
  const clarao = (agora) => (evento?.tipo === "gol" ? Math.max(0, 1 - (agora - evento.em) / 2600) : 0)
  // The sofa, drawn once per width: Klein velvet with the mark's diamonds stitched on it, gold along its top.
  let sofa = null
  function sofaDe(w, h) {
    if (sofa?.w === w && sofa.h === h) return sofa.c
    const c = document.createElement("canvas")
    c.width = Math.ceil(w * dpr)
    c.height = Math.ceil(h * dpr)
    const s = c.getContext("2d")
    s.scale(dpr, dpr)
    const forma = (m, corte, cor) => {
      s.beginPath()
      for (const [x, y] of [[m + corte, m], [w - m - corte, m], [w - m, m + corte], [w - m, h], [m, h], [m, m + corte]]) s.lineTo(x, y)
      s.closePath()
      s.fillStyle = cor
      s.fill()
    }
    forma(0, 16, OURO)
    const pano = s.createLinearGradient(0, 0, 0, h)
    pano.addColorStop(0, "#1d4fd0")
    pano.addColorStop(0.5, KLEIN)
    pano.addColorStop(1, "#001a66")
    forma(3, 14.5, pano)
    s.save()
    s.clip()
    const p = 22
    const meio = w / 2
    s.lineWidth = 1.5
    for (const [cor, dy] of [["rgba(0,10,48,.55)", 0], ["rgba(133,167,255,.28)", 1.5]]) {
      s.strokeStyle = cor
      s.beginPath()
      for (let x = meio - Math.ceil((w + h) / p) * p; x < w + h; x += p) {
        s.moveTo(x, dy)
        s.lineTo(x + h, h + dy)
        s.moveTo(x, dy)
        s.lineTo(x - h, h + dy)
      }
      s.stroke()
    }
    s.fillStyle = OURO
    for (let l = 1; l * (p / 2) < h; l++)
      for (let x = meio - Math.ceil(meio / p) * p + (l % 2 ? p / 2 : 0); x < w; x += p) {
        s.beginPath()
        s.arc(x, (l * p) / 2, 1.5, 0, Math.PI * 2)
        s.fill()
      }
    s.restore()
    sofa = { c, w, h }
    return c
  }
  function fundoDoCamarote(baixo, agora) {
    const w = Math.round(caixa.w)
    const x0 = W / 2 - w / 2
    const y = baixo - VIP_DEGRAU
    const topo = H - altura + 4
    const brilho = clarao(agora)
    g.save()
    g.globalAlpha = caixa.op
    // a soft beam on each seat, from its lamp at the stand's top edge
    const { passo } = arranjo.vip ?? { passo: w / 3 }
    for (let c = -1; c <= 1; c++) {
      const x = W / 2 + c * passo
      for (const [meia, forca] of [[0.62, 0.16], [0.5, 0.2], [0.36, 0.26]]) {
        const feixe = g.createLinearGradient(0, topo, 0, y)
        feixe.addColorStop(0, `rgba(255,232,170,${forca * (1 + 1.2 * brilho)})`)
        feixe.addColorStop(1, `rgba(255,209,102,${forca * 0.25 * (1 + 2 * brilho)})`)
        poligono([[x - 9, topo], [x + 9, topo], [x + meia * passo, y], [x - meia * passo, y]], feixe)
      }
      cortado(x - 13, topo - 3, 26, 5, 2, OURO)
    }
    g.globalAlpha = 1
    chegadaAtras(baixo, agora)
    g.globalAlpha = caixa.op
    const h = Math.round((y - topo) * 0.6)
    g.drawImage(sofaDe(w, h), x0, y - h, w, h)
    g.restore()
  }
  function frenteDoCamarote(baixo, agora) {
    const w = Math.round(caixa.w)
    const x0 = W / 2 - w / 2
    const y = baixo - VIP_DEGRAU
    const topo = H - altura + 4
    g.save()
    g.globalAlpha = caixa.op
    // on a goal the light reaches whoever is in it too (only where something is already drawn); otherwise the faces
    // keep their own colours
    const brilho = clarao(agora)
    if (brilho) {
      g.globalCompositeOperation = "source-atop"
      const luz = g.createRadialGradient(W / 2, topo, 10, W / 2, topo, w * 0.62)
      luz.addColorStop(0, `rgba(255,236,180,${0.34 * brilho})`)
      luz.addColorStop(1, "rgba(255,226,150,0)")
      g.fillStyle = luz
      g.fillRect(x0, topo, w, y - topo)
      g.globalCompositeOperation = "source-over"
    }
    // its own low riser
    g.fillStyle = NAVY
    g.fillRect(x0, y, w, VIP_DEGRAU)
    g.fillStyle = OURO
    g.fillRect(x0, y, w, 2)
    g.restore()
  }
  function desenharGuarda(baixo, agora) {
    const { vip } = arranjo
    if (!vip || !guarda.fotos) return
    const k = vip.k
    const x = W / 2 + caixa.w / 2 + vip.guarda / 2 + 3
    const pe = baixo - VIP_DEGRAU + (0.1 + vip.E) * k
    const lado = agora < guarda.nega ? 0 : guarda.lado
    const pose = agora < guarda.nega ? `nega#${quadroDe("nega", 2200 - (guarda.nega - agora))}` : lado > 0 ? "olhaD" : lado < 0 ? "olhaE" : "parado"
    const foto = guarda.fotos[pose] ?? guarda.fotos.parado
    if (!foto.img.width) {
      guarda.fotos = null
      return
    }
    const m = { dx: 0, dy: 0, sobe: menos ? 0 : Math.sin(agora / 760) * 0.7, rot: 0, pivo: 2, luz: 1, alpha: caixa.op }
    desenharFoto(foto, x, pe, k, m)
    g.fillStyle = NAVY
    g.fillRect(W / 2 + caixa.w / 2, baixo - VIP_DEGRAU, vip.guarda, VIP_DEGRAU)
    guarda.topo = { x, y: pe - 4.5 * k }
  }
  // --- How they arrive: what goes behind the sofa (chegadaAtras), behind the rail (chegadaNoTrilho), and over everything
  // (chegadaNaFrente). All by the time since it began.
  const ondeDoHelicoptero = (t) => {
    const alvo = chegada.f.alvo?.x ?? W / 2
    const vem = 1 - (1 - entre(t / 2300, 0, 1)) ** 3
    const vai = entre((t - 4300) / 2900, 0, 1) ** 2.2
    return { x: alvo + (W - alvo + 380) * (1 - vem) - (alvo + 420) * vai, y: 124 + Math.sin(t / 330) * 4 - 50 * vai, rot: -0.1 * (1 - vem) * Number(t < 2300) - 0.13 * Math.min(1, vai * 5) }
  }
  function corpoInteiro(x, y, rot = 0) {
    // the whole body, its raised hands at (x, y)
    const foto = chegada.fotos?.elfo_cima
    if (!foto?.img.width || !foto.ancoras?.metro) return
    const e = CORPO_CHEGANDO / (0.96 * foto.ancoras.metro)
    g.save()
    g.translate(x, y)
    g.rotate(rot)
    g.drawImage(foto.img, (foto.x - foto.ancoras.chao[0]) * e, (foto.y - foto.ancoras.mao) * e, foto.img.width * e, foto.img.height * e)
    g.restore()
  }
  function chegadaAtras(baixo, agora) {
    if (chegada?.em == null) return
    const { f, tipo } = chegada
    const t = agora - chegada.em
    const some = baixo - VIP_DEGRAU - 40
    if (tipo === "helicoptero" && t > 2100) {
      const h = ondeDoHelicoptero(t)
      // the rope down from the door, and them sliding on it until they're behind the sofa
      const fim = h.y + (some + 20 - h.y) * suave(0, 1, (t - 2100) / 500) * (1 - suave(0, 1, (t - 4000) / 500))
      g.strokeStyle = NAVY
      g.lineWidth = 5
      g.beginPath()
      g.moveTo(h.x, h.y - 20)
      g.lineTo(h.x, fim)
      g.stroke()
      g.strokeStyle = OURO
      g.lineWidth = 2.5
      g.stroke()
      if (t > 2500 && t < 4000) corpoInteiro(h.x, h.y + (some - h.y) * ((t - 2500) / 1500) ** 1.25, Math.sin(t / 210) * 0.07)
    } else if (tipo === "paraquedas" && t < 3900) {
      const u = entre(t / 3900, 0, 1)
      const balanco = Math.sin(t / 430) * (1 - 0.6 * u)
      const x = f.alvo.x + 150 * (1 - u) ** 1.5 + balanco * 16
      const y = -20 + (some + 20) * u
      desenharVeiculo(g, "paraquedas", x, y, { rot: balanco * 0.11 })
      corpoInteiro(x, y, balanco * 0.17)
    }
  }
  // Whoever comes by car or on the carpet: their bust on the way from there to the seat.
  function chegadaNoTrilho(agora) {
    if (chegada?.em == null || !chegada.f.oculto) return
    const { f, tipo } = chegada
    const t = agora - chegada.em
    const m = { dx: 0, dy: 0, sobe: 0, rot: 0, pivo: 2, luz: 1, alpha: 1, espelho: false }
    if (tipo === "limusine") {
      const teto = H - 2 - VEICULOS.limusine.w * VEICULOS.limusine.prop * (1 - VEICULOS.limusine.ponto[1])
      const d = suave(0, 1, (t - 3250) / 650)
      const k0 = 0.62 * f.k
      const k = k0 + (f.k - k0) * d
      const foto = (d < 0.1 && fotoDe(f, `acena#${quadroDe("acena", t)}`)) || fotosDe(f)?.[d > 0 ? "cima" : "aceno"]
      if (foto) desenharFoto(foto, ondeDaLimusine(t), teto + 0.9 * k0 + (f.alvo.pe - teto - 0.9 * k0) * d - Math.sin(Math.PI * d) * 26, k, m)
    } else if (tipo === "tapete" && t > 1100) {
      const K = KDe(f)
      const base = H - 2 + FALANTE * K
      const porta = W / 2 + caixa.w / 2 + 34
      const anda = entre((t - 1100) / 3900, 0, 1)
      const entra = suave(0, 1, (t - 5100) / 800)
      const x0 = W + 60 + (porta - W - 60) * anda
      const andou = (W + 60 - x0) + entra * Math.abs(porta - f.alvo.x)
      const foto = fotoDe(f, `anda#${Math.floor(andou / (K * PASSO_DO_FILME)) % SEQUENCIAS.anda.n}`) ?? fotosDe(f)?.parado
      m.dy = -Math.abs(Math.sin(andou / (K * 0.55))) * 1.8
      if (foto) desenharFoto(foto, x0 + (f.alvo.x - x0) * entra, base + (f.alvo.pe - base) * entra, K + (f.k - K) * entra, m)
    }
  }
  const ondeDaLimusine = (t) => {
    const alvo = chegada.f.alvo?.x ?? W / 2
    const vem = 1 - (1 - entre(t / 3000, 0, 1)) ** 2.4
    return alvo + (W - alvo + 300) * (1 - vem) - (alvo + 320) * entre((t - 4700) / 2800, 0, 1) ** 1.8
  }
  function chegadaNaFrente(agora) {
    if (chegada?.em == null) return
    const { f, tipo } = chegada
    const t = agora - chegada.em
    if (tipo === "helicoptero") {
      const h = ondeDoHelicoptero(t)
      desenharVeiculo(g, "helicoptero", h.x, h.y, { quadro: Math.floor(t / 34), rot: h.rot })
      // its wind, in strokes over the heads
      g.strokeStyle = "rgba(244,245,247,.55)"
      g.lineWidth = 2
      g.lineCap = "round"
      const forca = vento(h.x, agora)
      for (let i = 0; i < 10 && forca > 0.1; i++) {
        const c = (t / 520 + i * 0.37) % 1
        const s = i % 2 ? 1 : -1
        const x = h.x + s * (60 + 250 * c)
        const y = H - altura - 6 + ((i * 29) % 62) - 14 * c
        g.globalAlpha = forca * Math.sin(Math.PI * c)
        g.beginPath()
        g.moveTo(x, y)
        g.quadraticCurveTo(x + s * 20, y + 7, x + s * 42, y - 1)
        g.stroke()
      }
      g.globalAlpha = 1
    } else if (tipo === "limusine") {
      const x = ondeDaLimusine(t)
      desenharVeiculo(g, "limusine", x, H - 2 - VEICULOS.limusine.w * VEICULOS.limusine.prop * (1 - VEICULOS.limusine.ponto[1]) + (t < 3000 || t > 4700 ? Math.sin(t / 45) * 0.6 : 0), { quadro: Math.floor((W * 2 - x) / 7) })
    } else if (tipo === "paraquedas" && t >= 3900) {
      // the canopy falls over whoever is there, and slips away
      const u = entre((t - 3900) / 1700, 0, 1)
      desenharVeiculo(g, "paraquedas", f.alvo.x + 190 * suave(0.25, 1, u), H - arranjo.frente - 8 + 60 * suave(0.3, 1, u), { rot: 0.9 * suave(0.2, 1, u), achata: 0.9 - 0.45 * suave(0, 0.3, u), escala: 1, alpha: 1 - suave(0.7, 1, u) })
    } else if (tipo === "tapete") {
      // flashes along the way, a few at a time
      if (t > 900 && t < 6600)
        for (let i = 0; i < 4; i++) {
          const n = Math.floor(t / 420 + i * 0.25)
          const c = (t / 420 + i * 0.25) % 1
          desenharFlash(g, W / 2 + caixa.w / 2 + 40 + acaso(n * 3 + i * 17) * (W / 2 - caixa.w / 2 - 80), H - altura + 24 + acaso(n * 7 + i) * 70, c)
        }
    }
  }
  /** The carpet on the rail, from the stand's right end to the rope, rolled up again after. */
  function tapeteNoTrilho(y, agora) {
    if (chegada?.em == null || chegada.tipo !== "tapete") return
    const t = agora - chegada.em
    const u = suave(0, 1, t / 1100) * (1 - suave(0, 1, (t - 6500) / 1300))
    if (u <= 0.005) return
    const fim = W - 26
    const ponta = fim + (W / 2 + caixa.w / 2 + 14 - fim) * u
    poligono([[ponta, y - 3], [fim, y - 3], [fim + 14, y + 13], [ponta, y + 13]], VELUDO)
    poligono([[ponta, y - 3], [fim, y - 3], [fim + 2, y], [ponta, y]], VELUDO_CLARO)
    g.fillStyle = OURO
    g.fillRect(ponta, y + 11, fim + 12 - ponta, 2)
    const r = 4 + 8 * (1 - u)
    if (u < 0.995) {
      g.beginPath()
      g.arc(ponta, y + 13 - r, r, 0, Math.PI * 2)
      g.fillStyle = VELUDO
      g.fill()
      g.strokeStyle = OURO
      g.lineWidth = 1.5
      g.stroke()
    }
  }
  // On our goal, a bottle up at each end of the sofa (viverNoCamarote sprays them), and the corks in the air.
  function garrafasDoGol(agora) {
    for (const q of rolhas) {
      const s = (agora - q.em) / 1000
      g.save()
      g.translate(q.x + q.vx * s, q.y - 520 * s + 430 * s * s)
      g.rotate(s * 14)
      poligono([[-3, -5], [3, -5], [4, 4], [-4, 4]], "#c99a5b")
      g.restore()
    }
    if (evento?.tipo !== "gol" || !arranjo.vip) return
    const t = agora - evento.em
    const sobe = suave(0, 350, t) * (1 - suave(3000, 3400, t))
    if (sobe <= 0) return
    for (const s of [-1, 1]) desenharItem(g, "garrafa", W / 2 + s * (caixa.w / 2 - 24), H - arranjo.frente - 62 + 50 * (1 - sobe), 32, { rot: s * 0.3, alpha: sobe })
  }
  // On the rail: a gold post at each end, and the velvet rope from them to the plate.
  function cordaDoCamarote(y, larg) {
    const x0 = W / 2 - caixa.w / 2 + 7
    g.save()
    g.globalAlpha = caixa.op
    for (const s of [-1, 1]) {
      // (the guard's side comes off its post and hangs while it's open)
      const aberta = s > 0 ? guarda.porta ?? 0 : 0
      const de = W / 2 + s * (W / 2 - x0)
      const ate = W / 2 + (s * larg) / 2
      for (const [cor, grossa, dy] of [["rgba(0,8,32,.5)", 7, 2], [VELUDO, 6, 0], [VELUDO_CLARO, 2, -1.5]]) {
        g.strokeStyle = cor
        g.lineWidth = grossa
        g.lineCap = "round"
        g.beginPath()
        g.moveTo(de - aberta * (de - ate - 14), y - 12 + dy + aberta * 34)
        g.quadraticCurveTo((de + ate) / 2 - aberta * 22, y + 32 - aberta * 8 + dy, ate, y + 7 + dy)
        g.stroke()
      }
      const metal = g.createLinearGradient(de - 4, 0, de + 4, 0)
      metal.addColorStop(0, OURO_ESCURO)
      metal.addColorStop(0.4, OURO_CLARO)
      metal.addColorStop(1, OURO_ESCURO)
      g.fillStyle = metal
      g.fillRect(de - 3.5, y - 22, 7, 44)
      g.fillRect(de - 6, y - 16, 12, 5)
      poligono([[de - 11, H], [de - 8, H - 5], [de + 8, H - 5], [de + 11, H]], metal)
      g.fillStyle = OURO
      g.beginPath()
      g.arc(de, y - 26, 7, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = OURO_CLARO
      g.beginPath()
      g.arc(de - 2, y - 28, 2.4, 0, Math.PI * 2)
      g.fill()
    }
    g.restore()
  }

  function nova(agora) {
    const { R, frente, passoX, faixas, banda, k, K, baixos, topo } = arranjo
    if (BANDEIRAS) {
      bandeirao(26, topo, 1, agora)
      bandeirao(W - 26, topo, -1, agora)
    }

    // December: a string of lights along the stand's top edge, behind everyone.
    if (comTouca) enfeites.fundo(g, 18, W - 18, topo, agora, evento)

    // Whoever is at the rail: 0 → 1 as they come forward, back to 0 as they return (no travel with reduced motion).
    const fala = !foco ? 0 : menos ? Number(agora < foco.ate) : Math.min(suave(0, 320, agora - foco.em), suave(0, 360, foco.ate - agora))
    if (foco) foco.de = null
    const rotulos = []
    const etiquetas = []
    const filas = Array.from({ length: R }, () => [])
    for (const f of todas.values()) if (f.alvo && f.alvo.f < R) filas[f.alvo.f].push(f)

    for (let r = R - 1; r >= 0; r--) {
      const faixa = faixas[r]
      const baixo = baixos[r]
      const cima = baixo - faixa
      const passo = faixa + banda
      const recuo = 18 + r * 14
      const L = recuo
      const D = W - recuo
      const costas = cima - passo * 0.42
      poligono([[L + 14, costas], [D - 14, costas], [D, costas + 14], [D, cima], [L, cima], [L, costas + 14]], r % 2 ? "#001c63" : "#002472")
      const desloca = R > 1 ? (r % 2 ? passoX / 4 : -passoX / 4) : 0
      const meio = W / 2 + desloca
      // One row: empty seats out to the ends too, in step with the fans' (as many on each side).
      let assentos = arranjo.porFila
      if (UMA) {
        assentos = Math.max(assentos, Math.floor((D - L - 8) / passoX))
        if ((assentos - arranjo.porFila) % 2) assentos--
      }
      // (with the box, the seats go outwards from its ends, as the fans do)
      const lista = arranjo.vip ? casasDoLado().flat() : assentosLados.length && r === 0 ? assentosLados : Array.from({ length: assentos }, (_, c) => ({ x: meio + (c - (assentos - 1) / 2) * passoX }))
      lista.forEach(({ x, lado }, c) => {
        if (caixa.op && Math.abs(x - W / 2) < (caixa.w * caixa.op) / 2 + 4) return
        const w = Math.min(passoX * 0.8, 78)
        const h = passo * 0.32
        const time = lado && coresLados?.[lado]
        cortado(x - w / 2, cima - h, w, h, 6, time ? (c % 4 === 0 ? time.detalhe : time.cor) : (c + r) % 4 === 0 ? CLARO : KLEIN)
        g.fillStyle = "rgba(0,20,71,.45)"
        g.fillRect(x - w / 2 + 4, cima - h + 5, w - 8, 2)
      })
      const escuro = escuros[r] ?? 0
      if (escuro > 0) {
        g.fillStyle = `rgba(0,6,24,${(0.85 * escuro).toFixed(3)})`
        g.fillRect(L, costas, D - L, cima - costas)
      }

      const lugares = []
      const fora = []
      const desenharFa = (f) => {
        const fotos = fotosDe(f)
        if (!fotos || f.oculto) return
        const k = f.k
        // Out as an elf (caos-natal.js draws them): an empty seat, their name still under it.
        if (emprestados.has(f.login)) {
          if (f.saiu == null) lugares.push([f, f.x])
          return
        }
        // Out to the bathroom: the same, a "volto já" on the seat, and them walking along the row (below).
        if (f.vida?.tipo === "fora" && foco?.f !== f) {
          if (f.saiu == null) lugares.push([f, f.x])
          fora.push(f)
          return
        }
        caixas.push({ x: f.x, y: f.pe - 2.1 * k })
        if (foco?.f === f) {
          foco.de = { x: f.x, pe: f.pe, k, f: r }
          return
        }
        const m = mover(f, f.x, agora, k)
        // The talker's neighbours step back a little: the nearer, the darker (only near ones, filters cost).
        if (fala && foco) m.luz = 1 - fala * 0.42 * entre(1 - Math.hypot((f.x - foco.x) / passoX, (r - foco.r) * 1.4) / 3.5, 0, 1)
        if (escuro > 0) m.luz = Math.min(m.luz, 1 - 0.85 * escuro)
        const foto = fotoDe(f, m.pose) ?? fotos.parado
        // A picture that died (the GPU restarted, which detaches them all) costs its fan a moment, not the stand's drawing.
        if (!foto.img.width) {
          refazer(f)
          return
        }
        desenharFoto(foto, f.x + m.dx, f.pe, k, m)
        fundir(f, foto, f.x + m.dx, k, m, agora)
        if ((m.prop || m.zzz || f.bigode) && Math.abs(m.rot) < 0.2) desenharProp(f, foto, f.x + m.dx, f.pe, k, m, agora)
        // Short names: the rank's emblem as a pin on the shirt, low on the left (clear of a shirt's number), on a navy
        // badge so it reads on any shirt, riding the moves but turns.
        // (With the names on the chest, the emblem is in their badge instead.)
        if (CURTOS && !SEM_NOMES && f.emblema?.selo && Math.abs(m.rot) < 0.35) {
          // On the bust's lower left edge, over the riser's line, so a small fan's face and shirt stay clear (a bust
          // behind the riser: on its shoulder, sitting on the riser's line).
          const t = entre(Math.round(1.1 * k + 8), SELO_MIN, SELO_MAX)
          g.globalAlpha = Math.max(0, m.alpha) * (1 - 0.85 * escuro)
          const e = ESCONDE ? arranjo.E / ESCONDE : 0
          const sx = f.x + m.dx - (1.34 - 0.29 * e) * k - t * (0.7 - 0.6 * e)
          const sy = Math.min(f.pe - arranjo.E * k - 0.65 * k - t / 2, cima - t * 0.62) + m.dy
          g.drawImage(f.emblema.selo, sx, sy, t, t)
          g.globalAlpha = 1
        }
        if (f.saiu == null && (f.chegou == null || agora - f.chegou > (f.animar ? 600 : 0))) lugares.push([f, f.x])
      }
      const naCaixa = (f) => f.vip && caixa.op > 0
      for (const f of filas[r].sort((a, b) => a.x - b.x)) if (!naCaixa(f)) desenharFa(f)
      // Whoever is out: "volto já" on their seat, and walking along the row in front of the others, turned the way
      // they go (the pictures face the screen's left: mirrored going right), bobbing with their steps.
      for (const f of fora) if (!naCaixa(f)) desenharVoltoJa(g, f.x, cima - passo * 0.16, f.k)
      for (const f of fora) {
        const v = f.vida
        const k = f.k
        if (v.fase === "longe") continue
        const sentido = v.fase === "indo" ? v.lado : Math.sign(f.x - v.x) || 1
        const passos = Math.abs(v.x - f.x) / (k * 0.8)
        const foto = fotoDe(f, `anda#${Math.floor(Math.abs(v.x - f.x) / (k * PASSO_DO_FILME)) % SEQUENCIAS.anda.n}`) ?? fotosDe(f)?.parado
        if (!foto) continue
        const m = { dx: 0, dy: -Math.abs(Math.sin((passos * Math.PI) / 2)) * 1.6, sobe: 0, rot: 0, pivo: 2, luz: 1 - 0.85 * escuro, alpha: 1, espelho: sentido > 0 }
        desenharFoto(foto, v.x, f.pe, k, m)
      }

      poligono([[L, cima], [D, cima], [D, baixo - 5], [D - 5, baixo], [L + 5, baixo], [L, baixo - 5]], NAVY)
      g.fillStyle = CLARO
      g.globalAlpha = 1 - 0.85 * escuro
      g.fillRect(L, cima, D - L, 2)
      g.globalAlpha = 1
      // The box stands in front of the row's riser: its sofa, its light, its fans, its own low riser.
      if (caixa.op) {
        fundoDoCamarote(baixo, agora)
        for (const f of vagas) if (!f.vip && f.cadeira) desenharReservado(g, f.cadeira.x, baixo - VIP_DEGRAU - 30)
        for (const f of filas[r]) if (naCaixa(f)) desenharFa(f)
        for (const f of fora) if (naCaixa(f)) desenharVoltoJa(g, f.x, baixo - VIP_DEGRAU - 28, f.k)
        frenteDoCamarote(baixo, agora)
        desenharGuarda(baixo, agora)
      }
      // (the box's fans always have their badge, whatever the row does)
      const naFila = lugares.filter(([p]) => !p.vip)
      if (faixa >= 24 && arranjo.vip) etiquetas.push([lugares.filter(([p]) => p.vip), L, D, baixo, agora, passoX])
      if (faixa >= 24 && naFila.length) rotulos.push([naFila, L, D, cima + faixa / 2 + 1.5, passoX, r, agora])
      else if (SEM_NOMES && lugares.length) etiquetas.push([lugares, L, D, baixo, agora, passoX])
      else if (CURTOS) medidas.letras[r] = 0
    }
    if (evento?.tipo === "bomba") depoisDaBomba(agora)
    // Names after every row, so nothing in front covers them.
    for (const e of etiquetas) tags(...e)
    for (const r of rotulos) {
      g.globalAlpha = 1 - 0.85 * (escuros[r[5]] ?? 0)
      ;(CURTOS ? nomesCurtos : nomes)(...r)
      g.globalAlpha = 1
    }

    // Whoever is at the rail leans on it, drawn before it so the rail cuts the bust.
    if (foco && agora < foco.ate && foco.de) {
      const de = foco.de
      const fotos = fotosDe(foco.f)
      const zoom = foco.f.zoom?.fotos ?? null
      const pose = foco.tipo === "fala" ? "aceno" : "cima"
      const K = KDe(foco.f)
      const base = H - 2 + FALANTE * K
      const alvo = entre(de.x, 2.3 * K, W - 2.3 * K)
      const kk = de.k + (K - de.k) * fala
      const x = de.x + (alvo - de.x) * fala
      const pe = de.pe + (base - de.pe) * fala
      const ri = agora - foco.em
      const m = { dx: 0, dy: 0, sobe: menos ? 0 : Math.sin(agora * foco.f.folego + foco.f.fase) * 1.2, rot: menos ? 0 : Math.sin(ri / 160) * 0.05 * fala, pivo: 2, luz: 1 - 0.85 * (escuros[0] ?? 0), alpha: 1 }
      if (foco.tipo === "dedica" && !menos) m.dy = -Math.abs(Math.sin(ri / 190)) * 8 * fala
      let pose2 = pose
      const mv = foco.f.mov && agora < foco.f.mov.ate ? foco.f.mov : null
      if (mv) {
        // Their own move goes on at the rail (the channel's tip: it says the command and does it).
        const mm = { dx: 0, dy: 0, rot: 0, pivo: 2, pose, fixo: true }
        mexer(mm, mv, agora - mv.em, foco.f, kk)
        pose2 = mm.pose
        m.dy += mm.dy
        m.rot += mm.rot
        m.pivo = mm.pivo
      }
      const foto = zoom?.[pose2] ?? fotos?.[pose2] ?? (pose2 === pose ? null : zoom?.[pose]) ?? fotos?.[pose] ?? fotos?.parado
      if (foto) desenharFoto(foto, x, pe, kk, m)
      foco.rosto = { x, y: pe - 3.3 * kk, r: 1.15 * kk, topo: H - altura + 6 }
    }

    // The vendor walks along the rail like whoever talks there, the rail cutting them at the waist.
    if (vendedor) desenharVendedor(agora)
    if (CAMAROTE) chegadaNoTrilho(agora)

    // The front: rail, the fans' cloth and the drum.
    const y = H - frente
    poligono([[0, H], [frente, y], [W - frente, y], [W, H]], TRILHO)
    g.save()
    g.clip()
    g.strokeStyle = "rgba(133,167,255,.22)"
    g.lineWidth = 1
    for (let x = -40; x < W + 40; x += 24) {
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(x + frente, H)
      g.moveTo(x, y)
      g.lineTo(x - frente, H)
      g.stroke()
    }
    g.restore()
    g.fillStyle = PAPEL
    g.fillRect(frente, y, W - 2 * frente, 2)
    for (let x = 56; x < W - 20; x += 94) g.fillRect(x, y, 3, frente)
    if (comTouca) enfeites.frente(g, y, agora, evento)
    const placa = evento?.placa && agora - evento.em < evento.ms ? evento.placa : null
    const marca = sentados.length ? MARCA : CONVITE
    g.font = FORTE
    // With the box the middle of the rail is its plate (and the goal's word); the stand's own goes to the left.
    const comCaixa = caixa.op > 0.5
    const larg = comCaixa ? Math.max(150, Math.ceil(g.measureText(placa ?? "CAMAROTE").width) + 40) : Math.max(320, Math.ceil(g.measureText(placa ?? marca).width) + 40)
    if (comCaixa) {
      const l = Math.ceil(g.measureText(marca).width) + 40
      const mx = (frente + W / 2 - caixa.w / 2) / 2
      cortado(mx - l / 2, y + 1, l, frente - 1, 8, PAPEL)
      texto(marca, mx, y + frente / 2 + 1, 18, KLEIN, l - 16, 700)
      tapeteNoTrilho(y, agora)
      cordaDoCamarote(y, larg)
      cortado(W / 2 - larg / 2, y - 1, larg, frente + 1, 8, OURO)
      cortado(W / 2 - larg / 2 + 2, y + 1, larg - 4, frente - 3, 7, placa ? OURO : NAVY)
      texto(placa ?? "CAMAROTE", W / 2, y + frente / 2 + 1, 18, placa ? NAVY : OURO, larg - 16, 700)
    } else {
      cortado(W / 2 - larg / 2, y + 1, larg, frente - 1, 8, PAPEL)
      texto(placa ?? marca, W / 2, y + frente / 2 + 1, 18, KLEIN, larg - 16, 700)
    }

    // (the drum makes room for the carpet)
    if (chegada?.em == null || chegada.tipo !== "tapete") {
      const bate = evento?.tipo === "gol" && Math.floor(agora / 130) % 2
      const bx = comCaixa ? W / 2 + caixa.w / 2 + 70 : W / 2 - larg / 2 - 70
      g.fillStyle = NAVY
      g.beginPath()
      g.ellipse(bx, y + 14, 24, 12, 0, 0, Math.PI * 2)
      g.fill()
      g.fillStyle = PAPEL
      g.beginPath()
      g.ellipse(bx, y + 12, 20, 9, 0, 0, Math.PI * 2)
      g.fill()
      poligono([[bx, y + 6], [bx + 6, y + 12], [bx, y + 18], [bx - 6, y + 12]], KLEIN)
      g.strokeStyle = CLARO
      g.lineWidth = 3
      g.beginPath()
      g.moveTo(bx + 34, y + (bate ? 8 : 3))
      g.lineTo(bx + 10, y + (bate ? 12 : 3))
      g.stroke()
    }

    // The vendor's tray over the rail (under their face), their call over their head, and the snacks on their way
    // from the tray to the hands.
    if (vendedor?.bandeja && vendedor.tipo === "garcom") desenharBandejaDePrata(g, vendedor.bandeja.x, vendedor.bandeja.y, vendedor.u, (item, x, y, u) => desenharItem(g, item, x, y, u))
    else if (vendedor?.bandeja) desenharBandeja(g, vendedor.tipo, vendedor.bandeja.x, vendedor.bandeja.y, vendedor.u, { pescoco: vendedor.pescoco })
    if (vendedor?.parada?.conferir) desenharConferencia(vendedor, agora)
    for (const q of gritos) {
      const c = cabecaDe(q.f)
      if (c && agora >= q.em) desenharGrito(g, q.texto, c.x, c.y - 10, { alpha: Math.min(1, (agora - q.em) / 160, (q.ate - agora) / 260), largura: W })
    }
    for (const q of timtins) {
      const t = (agora - q.em) / 500
      if (t >= 0 && t < 1 && q.a.propEm && q.b.propEm) desenharTimtim(g, (q.a.x + q.b.x) / 2, Math.min(q.a.propEm.y, q.b.propEm.y) - 0.5 * q.a.k, q.a.k, t)
    }
    if (CAMAROTE && arranjo.vip) {
      garrafasDoGol(agora)
      if (guarda.fala && guarda.topo && agora < guarda.fala.ate) desenharGrito(g, guarda.fala.texto, guarda.topo.x, guarda.topo.y - 4, { alpha: Math.min(1, (agora - guarda.fala.em) / 160, (guarda.fala.ate - agora) / 260), largura: W })
      chegadaNaFrente(agora)
    }
    if (bola) desenharBola(g, bola.x, bola.y, bola.r, bola.giro)
    if (vendedor?.grito && vendedor.topo != null && agora >= vendedor.grito.em && agora < vendedor.grito.ate) {
      const t = agora - vendedor.grito.em
      desenharGrito(g, vendedor.grito.texto, vendedor.x, vendedor.topo - 8, { alpha: Math.min(1, t / 200, (vendedor.grito.ate - agora) / 300), largura: W })
    }
    for (const v of voos) {
      const t = (agora - v.em) / v.ms
      if (t < 0 || t > 1 || v.f.morto) continue
      const e = suave(0, 1, t)
      const ax = v.f.x
      const ay = v.f.pe - 3.4 * v.f.k
      desenharItem(g, v.item, v.de.x + (ax - v.de.x) * e, v.de.y + (ay - v.de.y) * e - Math.sin(Math.PI * t) * (v.alto ?? 46), v.f.k * 0.9)
    }

    if (foco && agora < foco.ate && foco.de) {
      if (foco.rosto && foco.tipo === "fala") balao(foco, fala)
    } else if (foco && (agora >= foco.ate || !foco.de)) foco = null
    if (!foco && falas.length) proximaFala(agora)
  }

  // The chat line beside the talker's face: paper, navy edge, 45° cuts, name in Klein over the message, 18 px.
  function balao(fc, e) {
    // Laid out once per message: at most two lines of 300 px, the rest cut with "…".
    if (!fc.linhas) {
      const caber = (t) => {
        while (t.length > 1 && g.measureText(t).width > LARGURA_BALAO) t = `${t.slice(0, -2)}…`
        return t
      }
      g.font = NOME
      const espaco = g.measureText(" ").width
      const larg = (w) => (typeof w === "string" ? g.measureText(w).width : EMOTE)
      const largura = (l) => l.reduce((soma, w, i) => soma + larg(w) + (i ? espaco : 0), 0)
      // A line that doesn't fit, or that the message goes on past, loses words (then letters) and ends with "…".
      const cortar = (l) => {
        const reticencias = g.measureText("…").width
        while (l.length > 1 && largura(l) + reticencias > LARGURA_BALAO) l.pop()
        const u = l.at(-1)
        if (typeof u === "string") l[l.length - 1] = caber(`${u}…`)
        else l.push("…")
        return l
      }
      const palavras = Array.isArray(fc.fala) ? fc.fala : fc.fala.split(" ")
      const linhas = [[]]
      let i = 0
      for (; i < palavras.length; i++) {
        const w = palavras[i]
        const l = linhas.at(-1)
        if (!l.length || largura([...l, w]) <= LARGURA_BALAO) l.push(w)
        else if (linhas.length < 2) linhas.push([w])
        else break
      }
      if (i < palavras.length) cortar(linhas[1])
      // A single word too long for a line loses letters.
      for (const l of linhas) if (largura(l) > LARGURA_BALAO && typeof l[0] === "string") l[0] = caber(l[0])
      fc.linhas = linhas
      fc.passo = palavras.some((w) => typeof w !== "string") ? LINHA_EMOTE : LINHA
      let w = Math.max(...linhas.map(largura))
      g.font = FORTE
      fc.nome = caber(fc.f.nome)
      w = Math.max(w, g.measureText(fc.nome).width)
      fc.w = Math.ceil(w) + 28
      fc.h = 38 + fc.passo * linhas.length
      fc.espaco = espaco
    }
    const { x, y, r, topo } = fc.rosto
    // To the side with more room, so the face stays clear.
    const lado = x < W / 2 ? 1 : -1
    const w = fc.w
    const h = fc.h
    const bx = entre(lado > 0 ? x + r + 18 : x - r - 18 - w, 8, W - 8 - w)
    const by = entre(y - h / 2 - 8, topo, H - 30 - h)
    g.globalAlpha = e
    const sobe = (1 - e) * 10
    const ponta = lado > 0 ? bx : bx + w
    const py = entre(y + 4, by + 14, by + h - 6)
    // Tail first in navy, then the edge, then paper: one outline all round.
    poligono([[ponta, py - 13 + sobe], [ponta - lado * 16, py + 5 + sobe], [ponta, py + 3 + sobe]], NAVY)
    cortado(bx - 2, by - 2 + sobe, w + 4, h + 4, 12, NAVY)
    cortado(bx, by + sobe, w, h, 11, PAPEL)
    poligono([[ponta + lado * 1, py - 10 + sobe], [ponta - lado * 11, py + 2 + sobe], [ponta + lado * 1, py + 1 + sobe]], PAPEL)
    g.textAlign = "left"
    g.textBaseline = "middle"
    g.font = FORTE
    g.fillStyle = KLEIN
    g.fillText(fc.nome, bx + 14, by + 19 + sobe)
    g.font = NOME
    g.fillStyle = NAVY
    fc.linhas.forEach((l, i) => {
      const cy = by + 19 + fc.passo * (i + 1) + sobe
      let px = bx + 14
      l.forEach((w, j) => {
        // The "…" closing a line after an emote sits right by it.
        if (j && w !== "…") px += fc.espaco
        if (typeof w === "string") {
          g.fillText(w, px, cy)
          px += g.measureText(w).width
        } else {
          const img = figura(w.emote)
          if (img.complete && img.naturalWidth) g.drawImage(img, px, cy - EMOTE / 2, EMOTE, EMOTE)
          px += EMOTE
        }
      })
    })
    g.globalAlpha = 1
  }

  // Confetti (little lattice diamonds in the mark's colours), and on a goal sparkles over the heads.
  let confeteEm = -1e9
  function soltarConfete(cores = [KLEIN, CLARO, PAPEL], de = 0, ate = W) {
    confeteEm = performance.now()
    papeis.length = 0
    for (let i = 0; i < 130; i++)
      papeis.push({ x: de + Math.random() * (ate - de), vx: (Math.random() - 0.5) * 90, vy: 150 + Math.random() * 190, espera: Math.random() * 900, giro: 2 + Math.random() * 6, cor: cores[i % cores.length] })
  }
  function confete(agora) {
    if (menos) return
    for (let i = migalhas.length - 1; i >= 0; i--) {
      const p = migalhas[i]
      const s = (agora - p.em) / 1000
      if (s > 1.8) {
        migalhas.splice(i, 1)
        continue
      }
      if (s < 0) continue
      g.globalAlpha = Math.min(1, (1.8 - s) / 0.5)
      g.fillStyle = p.cor
      g.beginPath()
      g.arc(p.x + p.vx * s, p.y + p.vy * s + 420 * s * s, p.r, 0, Math.PI * 2)
      g.fill()
      g.globalAlpha = 1
    }
    const t = agora - confeteEm
    if (t < 4600)
      for (const p of papeis) {
        const d = t - p.espera
        if (d < 0 || d > 3600) continue
        const s = d / 1000
        g.save()
        g.translate(p.x + p.vx * s, H - 60 - p.vy * s + 80 * s * s)
        g.rotate(s * p.giro)
        poligono([[0, -5], [4, 0], [0, 5], [-4, 0]], p.cor)
        g.restore()
      }
    if (evento?.tipo !== "gol") return
    const te = agora - evento.em
    caixas.forEach((c, i) => {
      if (Math.floor(te / 70 + i * 3.1) % 23 !== 0 || te > Math.min(4400, evento.ms)) return
      poligono([[c.x, c.y - 13], [c.x + 3, c.y - 3], [c.x + 13, c.y], [c.x + 3, c.y + 3], [c.x, c.y + 13], [c.x - 3, c.y + 3], [c.x - 13, c.y], [c.x - 3, c.y - 3]], "rgba(255,255,255,.85)")
    })
  }

  function quadro(agora) {
    const t0 = performance.now()
    const dt = Math.min(100, agora - ultimo)
    ultimo = agora
    if (evento && agora - evento.em > evento.ms + 600) evento = null
    // Toward each one's place (a seat changes when someone arrives, leaves or passes them in Σ).
    const a = 1 - Math.exp(-dt / 170)
    for (const f of todas.values()) {
      if (!f.alvo || f.saiu != null) continue
      f.x += (f.alvo.x - f.x) * a
      f.pe += (f.alvo.pe - f.pe) * a
      const kk = kDe(f)
      f.k = Math.abs(kk / f.k - 1) < 0.003 ? kk : f.k + (kk - f.k) * a
      if (Math.abs(f.alvo.x - f.x) < 0.05) f.x = f.alvo.x
      if (Math.abs(f.alvo.pe - f.pe) < 0.05) f.pe = f.alvo.pe
    }
    if (CAMAROTE) {
      const { vip } = arranjo
      if (vip) caixa.w = caixa.op < 0.02 ? vip.w : caixa.w + (vip.w - caixa.w) * a
      caixa.op = menos ? Number(!!vip) : entre(caixa.op + (vip ? dt : -dt) / 700, 0, 1)
    }
    viver(agora, dt)
    g.setTransform(dpr, 0, 0, dpr, 0, 0)
    g.clearRect(0, 0, W, H)
    caixas = []
    nova(agora)
    confete(agora)
    const d = performance.now() - t0
    medidas.desenho += (d - medidas.desenho) * 0.05
    medidas.desenhoMax = Math.max(medidas.desenhoMax, d)
  }
  let pausada = false
  const laco = (t) => {
    try {
      if (!pausada) quadro(t)
    } catch (e) {
      console.error(e)
    }
    requestAnimationFrame(laco)
  }
  requestAnimationFrame(laco)

  // --- The chat at the rail -----------------------------------------------------------------------------------------
  // The next line whose fan has pictures (one waits up to ESPERA_MS for theirs: they may have just come in).
  function proximaFala(agora) {
    // (nobody steps up to the rail while the Bomba is on: they wait behind it)
    if (evento?.tipo === "bomba" && agora - evento.em < evento.ms) return
    for (let i = 0; i < falas.length; i++) {
      const { f, fala, tipo, ms, em } = falas[i]
      if (f.morto || f.saiu != null || agora - em > ESPERA_MS) {
        falas.splice(i--, 1)
        continue
      }
      if (!fotosDe(f)) continue
      falas.splice(i, 1)
      if (f.vida?.tipo === "fora" || f.vida?.par) largarVida(f)
      foco = { f, x: f.x, r: f.alvo?.f ?? 0, fala, tipo, em: agora, ate: agora + ms }
      return
    }
  }
  function aRail(f, fala, tipo, ms) {
    if (!f || f.morto || f.saiu != null) return
    const agora = performance.now()
    for (let i = falas.length - 1; i >= 0; i--) if (falas[i].f === f && falas[i].tipo === tipo) falas.splice(i, 1)
    if (tipo === "dedica") falas.unshift({ f, fala, tipo, ms, em: agora })
    else falas.push({ f, fala, tipo, ms, em: agora })
    while (falas.length > FALAS) falas.splice(falas.findIndex((x) => x.tipo === "fala"), 1)
    if (!foco) return proximaFala(agora)
    // Someone's waiting: whoever talks now makes room after a couple of seconds (a dedication goes first).
    const fim = tipo === "dedica" ? agora + 360 : Math.max(agora + 360, foco.em + FALA_MIN_MS)
    if (foco.tipo === "fala" && foco.ate > fim) foco.ate = fim
    acordar()
  }

  return {
    capacidade: CAPACIDADE,
    medidas,
    pausar(sim) {
      pausada = !!sim
      ultimo = performance.now()
    },
    dispor(lista, { animar = true, lados = null } = {}) {
      coresLados = lados
      const agora = performance.now()
      const aqui = new Set()
      sentados = []
      let vips = 0
      const entraram = []
      for (const d of lista.slice(0, CAPACIDADE)) {
        let f = todas.get(d.login)
        if (f?.saiu != null) {
          remover(f)
          f = null
        }
        if (!f) {
          f = criar(d, animar)
          todas.set(d.login, f)
        }
        vestirFa(f, d)
        f.vaga = !!d.vip && vips < CAMAROTE
        if (f.vaga) vips++
        if (!f.vaga) f.vip = false
        else if (!f.vip) {
          // A new owner arrives in style once a live; otherwise they just take it.
          if (chegaComEstilo(f, animar)) f.esperaDesde ??= agora
          else {
            f.vip = true
            entraram.push(f)
          }
        }
        aqui.add(d.login)
        sentados.push(f)
      }
      // Past the last seat, or gone: no place (whoever is leaving finishes sinking first).
      for (const f of [...todas.values()]) if (!aqui.has(f.login) && (f.saiu == null || agora - f.saiu > 600)) remover(f)
      if (chegada && !chegada.f.vaga) largarChegada()
      // Someone taking a seat in a box that's already up: they celebrate, their name lit.
      if (arranjo.vip && animar) for (const f of entraram) if (fotosDe(f) && !f.mov) f.mov = { tipo: "comemora", em: agora + 500, ate: agora + 500 + (FESTA_MS[f.base.fes] ?? 2400) }
      rearrumar()
      contar()
      acordar()
    },
    sair(login) {
      const f = todas.get(login)
      if (!f || f.saiu != null) return
      f.saiu = performance.now()
      sentados = sentados.filter((q) => q !== f)
      if (foco?.f === f) foco.ate = Math.min(foco.ate, performance.now() + 360)
      setTimeout(() => f.saiu != null && remover(f), 650)
    },
    evento(tipo, { placa = null, ms = tipo === "gol" ? 5000 : tipo === "deles" ? 3400 : tipo === "defesa" ? 800 : 3200, confete = tipo === "gol", de = null, ganha = null, cores = null } = {}) {
      const agora = performance.now()
      const origem = de ? todas.get(de) : null
      evento = { tipo, em: agora, ms, placa, x0: origem ? origem.x : null, ganha }
      if (tipo === "lados") {
        // the winners' side: where their celebration starts from (its middle) and where the paper falls
        const xs = sentados.filter((f) => f.lado === ganha && f.alvo).map((f) => f.alvo.x)
        const de = xs.length ? Math.min(...xs) - arranjo.passoX : 0
        const ate = xs.length ? Math.max(...xs) + arranjo.passoX : W
        evento.x0 = (de + ate) / 2
        for (const f of todas.values()) f.mov = null
        if (foco?.tipo === "fala") foco.ate = Math.min(foco.ate, agora + 360)
        if (confete) soltarConfete(cores ?? [KLEIN, CLARO, PAPEL], Math.max(0, de), Math.min(W, ate))
        return
      }
      if (tipo === "gol" || tipo === "deles") {
        for (const f of todas.values()) f.mov = null
        if (foco?.tipo === "fala") foco.ate = Math.min(foco.ate, agora + 360)
      }
      agito(tipo, agora)
      if (tipo === "gol" && confete) {
        soltarConfete()
        // gold paper over the box
        if (arranjo.vip) for (let i = 0; i < 46; i++) papeis.push({ ...papeis[i], x: W / 2 + (Math.random() - 0.5) * caixa.w, vx: (Math.random() - 0.5) * 60, cor: i % 3 ? OURO : OURO_CLARO })
      }
    },
    confete: () => soltarConfete(),
    /**
     * The Bomba (bomba/tempo.js): `desde` its clock's zero and `explode` its second click, epoch ms; `cancelar` ends it.
     * Two moments, one as it falls and one as it goes off; between them the stand is itself.
     */
    bomba({ desde, explode, cancelar = false } = {}) {
      armada = !cancelar && !explode
      if (cancelar) {
        if (evento?.tipo === "bomba") evento = null
        return
      }
      const ate = explode ? BOMBA.calma : BOMBA.espera
      const t = relogioDaBomba({ desde, explode })
      if (!(t < ate)) return
      const agora = performance.now()
      evento = { tipo: "bomba", em: agora - t, ms: ate, placa: null, x0: null }
      for (const f of todas.values()) f.mov = null
      if (foco) foco.ate = Math.min(foco.ate, agora + 360)
      agito("bomba", agora)
      carregarFumaca()
      const fila = sentados.filter((f) => f.alvo).sort((a, b) => a.x - b.x)
      fila.forEach((f, i) => {
        f.ordemBomba = i
        if (temVida(f)) quererSeqs(f, ["maos_na_cabeca", festaDe(f), alivioDe(f)])
      })
    },
    elfos: {
      pedir(logins) {
        querElfos = logins.map((l) => todas.get(l)).filter(Boolean)
        acordar()
      },
      emprestar(login, sim) {
        if (sim && todas.get(login)) largarVida(todas.get(login))
        if (sim) emprestados.add(login)
        else emprestados.delete(login)
      },
      fa(login) {
        const f = todas.get(login)
        if (!f?.alvo || f.morto || f.saiu != null) return null
        const e = elfos.get(f)
        const fotos = e?.feito === f.versao ? e.fotos : fotosDe(f)
        return fotos ? { x: f.x, pe: f.pe, k: f.k, fotos, elfo: fotos === e?.fotos } : null
      },
      soltar() {
        for (const e of elfos.values()) soltar(e.fotos)
        elfos.clear()
        querElfos = []
        emprestados.clear()
        contar()
      },
    },
    /** Something of their own from the chat (comandos.js): "pipoca", "hamburguer", "refri", "pizza" (its vendor comes
     *  to them), "banheiro", "soneca". False when it can't now (out already, or a character without the moves). */
    /** `opcoes`: { texto (what came after the command: a juice's flavour), para (whose snack it is, when it's a gift) }. */
    vida(login, tipo, { texto = "", para = null } = {}) {
      const f = todas.get(login)
      const quem = para && para !== login ? todas.get(para) : f
      if (!VIDA || !f || !quem || quem.saiu != null || !fotosDe(quem) || !temVida(quem)) return false
      if (quem === f) return pedirVida(f, tipo, { texto })
      if (!ITENS[tipo] || !pedirVida(quem, tipo, { texto, de: f })) return false
      f.pediuEm = performance.now()
      if (temVida(f)) quererSeqs(f, ["joia"])
      return true
    },
    /** The match's mood, from the Partidas dock: `tenso` (a tight end, overtime), `replay` of a goal, `nosso` (whose). */
    clima({ tenso = false, replay = false, nosso = null } = {}) {
      const antes = clima
      clima = { tenso: !!tenso, replay: !!replay, nosso }
      const agora = performance.now()
      if (antes.tenso && !clima.tenso)
        for (const f of sentados) {
          if (f.vida?.tipo === "nervoso") largarVida(f)
          if (f.pendente?.vida?.tipo === "nervoso") f.pendente = null
        }
      if (!VIDA || !clima.replay || antes.replay) return
      // A replay of ours: some clap along; of theirs: a few fold their arms.
      const livres = sentados.filter((f) => livre(f, agora))
      if (nosso)
        for (const f of livres) {
          if (Math.random() < 0.3) f.vida = { tipo: "aplaude", fase: Math.random() * 400, em: agora, ate: agora + sorte(2500, 4000) }
        }
      else if (nosso === false) emburrarEm = agora + 200
    },
    /** For headless checks: who is doing what now, and the vendor walking. */
    vidaAgora: () => ({
      vida: sentados.filter((f) => f.vida || f.pendente).map((f) => [f.login, f.vida?.tipo ?? `pendente:${f.pendente.vida?.tipo ?? "par"}`]),
      vendedor: vendedor && { tipo: vendedor.tipo, x: Math.round(vendedor.x), conferir: vendedor.parada?.conferir ?? null }, bola: bola && { x: Math.round(bola.x), y: Math.round(bola.y), toques: bola.toques, fim: bola.fim },
      seqs: sentados.map((f) => [f.login, [...f.seqs.keys()].join(" ")]), fila: filaVendedores.map((p) => p.tipo),
    }),
    /** The box, for the demo and headless checks: an arrival now (`tipo`, else their own), the waiter's round. */
    camarote: {
      chegar(login, tipo = null) {
        const f = todas.get(login)
        if (!f?.vaga || chegada) return false
        largarVida(f)
        Object.assign(f, { vip: false, chegadaPedida: tipo, esperaDesde: -1e9 })
        rearrumar()
        return true
      },
      servir: () => servirCamarote(performance.now()),
      premiar(login) {
        const f = todas.get(login)
        if (f) pagarRodada(f, performance.now(), true)
      },
      agora: () => ({ vagas: vagas.map((f) => [f.login, f.vip]), chegada: chegada && { login: chegada.f.login, tipo: chegada.tipo, t: chegada.em == null ? null : performance.now() - chegada.em }, guarda: !!guarda.fotos }),
    },
    /** Their name lights up while they move. */
    mover(login, tipo) {
      const f = todas.get(login)
      if (!f || f.saiu != null) return
      const agora = performance.now()
      const ms = tipo === "comemora" ? FESTA_MS[f.base.fes] ?? 2400 : DURA[tipo] ?? 2400
      f.mov = { tipo, em: agora, ate: agora + ms }
    },
    falar(login, texto, emotes = "") {
      const palavras = palavrasDaFala(texto, emotes)
      if (!palavras.length) return
      // Their pictures start coming now, so they're there when the balloon opens.
      for (const w of palavras) if (typeof w !== "string") figura(w.emote)
      aRail(todas.get(login), palavras, "fala", FALA_MS)
    },
    dedicar(login, ms = 5600) {
      aRail(todas.get(login), "", "dedica", ms)
    },
    grinch(sim) {
      enfeites.apagar(sim)
    },
    escurecer(fila, quanto) {
      escuros[fila] = entre(Number(quanto) || 0, 0, 1)
    },
    natal(sim) {
      if (!!sim === comTouca) return
      comTouca = !!sim
      for (const f of todas.values()) f.versao++
      acordar()
    },
    altura(px) {
      if (px === altura) return
      altura = px
      medir()
      rearrumar()
      for (const f of todas.values()) if (f.alvo) Object.assign(f, { x: f.alvo.x, pe: f.alvo.pe })
      acordar()
    },
    /** While a goal's party or mourning is on: the chat's moves wait. */
    ocupada: () => !!evento && ["gol", "deles", "lados", "bomba"].includes(evento.tipo) && performance.now() - evento.em < evento.ms,
    /** Where someone's head is, in the canvas' pixels (for what rises from them: stickers). */
    onde(login) {
      const f = todas.get(login)
      if (!f?.alvo || !fotosDe(f)) return null
      // A character's sheet says where its head is (its cabeca anchor, in the frame's pixels); a classic fan's is 4.3 units up.
      const foto = fotosDe(f).parado
      const a = foto?.ancoras?.cabeca
      if (a) return { x: f.x + (a[0] / foto.W - 0.5) * FOTO.inteiro.w * f.k, y: f.pe + 0.06 * f.k - (1 - a[1] / foto.H) * FOTO.inteiro.h * f.k }
      return { x: f.x, y: f.pe - 4.3 * f.k }
    },
    /** Someone's pictures on the stand now ({ pose: { img, x, y, W, H } }), or null: draw from them at once, never keep them (a new size closes them). */
    fotos(login) {
      const f = todas.get(login)
      return f ? fotosDe(f) : null
    },
    /** Who has pictures on the stand now (seated, not leaving). */
    visiveis: () => sentados.filter((f) => fotosDe(f)).map((f) => f.login),
    /** Fans still waiting for pictures, the one under way included. */
    esperando() {
      let n = 0
      for (const f of sentados) if (falta(f)) n++
      if (foco && precisaZoom(foco.f)) n++
      return n
    },
  }
}
