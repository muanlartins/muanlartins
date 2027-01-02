// "Último de Pé" (Luan, 2027-01-01: several games in one, until one is left): one game, three
// trials in a row, everybody in numbered tracksuits. Who falls in one is out of the next; who is standing at the end wins.
//
// 1. batatinha: a giant tin cat with her back turned sings; whoever holds their phone walks. On "três" she turns, and whoever is
//    still walking is out. Across the line before the songs run out, you're through.
// 2. biscoito: a shape pressed on a brittle biscuit, each their own. The finger is the needle: off the line or too fast
//    and it cracks; the third crack breaks it.
// 3. vidro: a bridge of glass, two panes a row, one of them false. First the way across lights up, once and fast, on the
//    phones of those still standing and nowhere else: it is memory, not luck. Then one at a time, whoever is ahead picks
//    a side; the ones behind learn from it. Who fell, or only watches, votes on the side without having seen the way (the
//    votes of those who had would be the answer), and if the time runs out that vote is the push. Slow with the
//    biscuit, ahead on the bridge: the most to remember alone, and the gold for who gets across. The others standing come
//    after in the biscuit's order, so being good at it is worth a place. The last one standing wins without crossing.
//
// The phones play in real time and judge themselves: neither the network nor the live's delay ever takes anybody out. The
// room believes what the time allows.
//
// The final always happens: when fewer than two get through a trial, the best of those who fell come back (`voltaram`).
//
// Phases: "chamada" → "prova" (the next trial is told; nobody plays) → the trial's own → "balanco" (who is left) →
// "prova" … → "fim". Batatinha: "anda" (she sings) → "parada" (she looks) → "tiros" (who moved goes down), song after
// song. Biscoito: "recorta" → "quebras". Vidro: "decora" (the way lights up), then "vez" → "pulo", jump after jump; the phones only hear how a jump went
// when the screen moves on. `rodada` counts every one of these steps that is played, over the whole game.

export const CORREDORES_MAX = 24
export const PROVAS = ["batatinha", "biscoito", "vidro"]
const VIAGEM = 1_500

/** Walking, in ms, from the start to the line. */
export const PISTA = 14_000
export const CANTOS_MAX = 7
/** After she turns, a finger has this long to let go. */
export const GRACA = 400
/** Ba-ta-ti-nha fri-ta, um, dois, três. */
export const SILABAS = 9

export const FORMAS = ["estrela", "coracao", "gato", "raio"]
export const TEMPO_BISCOITO = 40_000
export const TRINCAS = 3
/** Nobody cuts a whole shape faster than this. */
const CORTE_MINIMO = 8_000

export const TEMPO_VEZ = 10_000
/** The way across: a breath, each row lit this long, and a breath. */
export const LUZ = { antes: 2_200, fila: 520, depois: 700 }
const duraLuzes = (filas) => LUZ.antes + LUZ.fila * filas + LUZ.depois

/**
 * One song: when each syllable falls, in ms; she turns on the last. Never the same twice: an even one, one that rushes at
 * the end, one that drags and then fires, one that stops dead before "três".
 */
export function sortearCanto(musica, sorte) {
  const passo = (330 + 260 * sorte()) * Math.max(0.7, 1 - 0.05 * (musica - 1))
  const jeito = ["reto", "corre", "arrasta", "para"][musica === 1 ? 0 : Math.floor(sorte() * 4)]
  const peso = { reto: () => 1, corre: (i) => 1.5 - i * 0.14, arrasta: (i) => (i < 6 ? 1.35 : 0.5), para: (i) => (i === SILABAS - 1 ? 3.4 : 0.85) }[jeito]
  let t = 350
  const tempos = Array.from({ length: SILABAS }, (_, i) => Math.round(i ? (t += passo * peso(i)) : t))
  return { jeito, tempos, dura: tempos[SILABAS - 1] }
}

const conta = (t) => [...t].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7)
const LIMPO = { andou: 0, agora: 0, mexeu: false, chegou: null, corte: 0, trincas: 0, quebrou: false, tempo: null }
/** Someone at the start, with a number nobody else has. `fora`: null, or where they fell: { prova, vez, quanto (0…1, how far) }. */
function novo(login, corrida) {
  let n = (conta(login) % 99) + 1
  while (corrida.some((p) => p.numero === n)) n = (n % 99) + 1
  return { login, numero: n, fora: null, ...LIMPO }
}
const por1 = (corrida, login) => [...corrida, novo(login, corrida)]
const vivo = (p) => p.fora === null
const vivos = (jogo) => jogo.corrida.filter(vivo)
const correndo = (p) => vivo(p) && p.chegou === null
const trocar = (jogo, login, muda) => ({ ...jogo, corrida: jogo.corrida.map((p) => (p.login === login ? { ...p, ...muda } : p)) })
/** These fall, `quanto(p)` how far each had got. */
const derrubar = (jogo, logins, quanto) => ({ ...jogo, corrida: jogo.corrida.map((p) => (vivo(p) && logins.includes(p.login) ? { ...p, fora: { prova: jogo.prova, vez: jogo.rodada, quanto: quanto(p) } } : p)) })

export function abrir({ id, inscritos = [] }, agora) {
  return { id: String(id), nome: "ultimodepe", tipo: "ultimodepe", lutadores: [], respostas: {}, corrida: inscritos.slice(0, CORREDORES_MAX).reduce(por1, []), prova: null, rodada: 0, musica: 0, fase: "chamada", canto: null, formas: null, ponte: null, resultado: null, voltaram: [], podio: null, sinal: null, fecha: null, em: agora }
}

/** The next step, whatever it is: the screen asks for it when it has shown the one before. */
export function comecar(jogo, agora, sorte, recusar) {
  if (jogo.fase === "chamada") return jogo.corrida.length ? anunciar(jogo, 0) : recusar("vazia")
  if (jogo.fase === "prova") return { batatinha: cantar, biscoito: servir, vidro: armar }[jogo.prova](jogo, agora, sorte)
  if (jogo.fase === "tiros") return jogo.corrida.some(correndo) ? cantar(jogo, agora, sorte) : apurar(jogo)
  if (jogo.fase === "quebras") return apurar(jogo)
  if (jogo.fase === "balanco") return vivos(jogo).length ? anunciar(jogo, PROVAS.indexOf(jogo.prova) + 1) : encerrar(jogo)
  if (jogo.fase === "pulo") return pousar(jogo, agora)
  return recusar("fase")
}
const anunciar = (jogo, i) => ({ ...jogo, prova: PROVAS[i], fase: "prova", musica: 0, resultado: null, voltaram: [], fecha: null, corrida: jogo.corrida.map((p) => ({ ...p, ...LIMPO, ordem: p.tempo ?? p.ordem })) })

/** The trial is over: who's left, and who comes back so that two reach the next one. */
function apurar(jogo) {
  const faltam = Math.min(2, jogo.corrida.length) - vivos(jogo).length
  const caidos = jogo.corrida.filter((p) => p.fora?.prova === jogo.prova).sort((a, b) => b.fora.quanto - a.fora.quanto || b.fora.vez - a.fora.vez)
  const voltaram = faltam > 0 ? caidos.slice(0, faltam).map((p) => p.login) : []
  return { ...jogo, fase: "balanco", fecha: null, resultado: null, voltaram, corrida: jogo.corrida.map((p) => (voltaram.includes(p.login) ? { ...p, fora: null } : p)) }
}

/** Over: whoever crossed the bridge, then the others standing, the best with the biscuit first; then who fell, who lasted longest first. */
function encerrar(jogo) {
  const ordem = jogo.ponte?.ordem ?? []
  const ultimo = jogo.ponte?.feitas.length >= jogo.ponte?.filas ? jogo.ponte.feitas.at(-1) : null
  const cruzou = ultimo && !ultimo.caiu ? ultimo.login : null
  const podio = vivos(jogo).map((p) => p.login).sort((a, b) => (b === cruzou) - (a === cruzou) || ordem.indexOf(b) - ordem.indexOf(a))
  const resto = jogo.corrida.filter((p) => !vivo(p)).sort((a, b) => PROVAS.indexOf(b.fora.prova) - PROVAS.indexOf(a.fora.prova) || b.fora.vez - a.fora.vez || b.fora.quanto - a.fora.quanto)
  return { ...jogo, fase: "fim", fecha: null, resultado: null, podio, resto: resto.map((p) => p.login) }
}

// ---------- 1: batatinha ----------
function cantar(jogo, agora, sorte) {
  const musica = jogo.musica + 1
  const canto = sortearCanto(musica, sorte)
  return { ...jogo, musica, rodada: jogo.rodada + 1, fase: "anda", canto, sinal: agora, fecha: agora + canto.dura, resultado: null, corrida: jogo.corrida.map((p) => ({ ...p, agora: 0, mexeu: false })) }
}
/** { andou } (ms walked in this song, whenever it's known better) and { mexeu: true }. */
function andar(jogo, eu, dado, agora, recusar) {
  if (!correndo(eu)) recusar("torcida")
  const muda = {}
  if (Number.isFinite(dado.andou)) {
    // no more than there was song, nor than has passed since it began
    const cabe = Math.min(jogo.canto.dura + GRACA, agora - jogo.sinal + VIAGEM)
    muda.agora = Math.max(eu.agora, Math.round(Math.min(cabe, Math.max(0, dado.andou))))
    // across: they're through, whatever she sees next. The order is the song, then the moment in it
    if (eu.andou + muda.agora >= PISTA) {
      const disse = Number.isFinite(dado.quando) ? dado.quando : cabe
      muda.chegou = jogo.musica * 100_000 + Math.round(Math.min(jogo.canto.dura + GRACA, Math.max(PISTA - eu.andou, disse)))
    }
  } else if (dado.mexeu !== true) recusar("valor")
  if (dado.mexeu === true && muda.chegou === undefined) muda.mexeu = true
  return trocar(jogo, eu.login, muda)
}
/** She has looked enough, and who moved is out; after the last song, whoever is still on the field too. */
function atirar(jogo) {
  const fora = jogo.corrida.filter((p) => correndo(p) && p.mexeu).map((p) => p.login)
  const corrida = jogo.corrida.map((p) => (vivo(p) ? { ...p, andou: Math.min(PISTA, p.andou + p.agora), agora: 0, mexeu: false } : p))
  const chegaram = corrida.filter((p) => vivo(p) && p.chegou !== null && Math.floor(p.chegou / 100_000) === jogo.musica).sort((a, b) => a.chegou - b.chegou).map((p) => p.login)
  const tarde = jogo.musica >= CANTOS_MAX ? corrida.filter((p) => correndo(p) && !fora.includes(p.login)).map((p) => p.login) : []
  return { ...derrubar({ ...jogo, corrida }, [...fora, ...tarde], (p) => p.andou / PISTA), fase: "tiros", fecha: null, resultado: { fora, chegaram, tarde } }
}

// ---------- 2: biscoito ----------
/** A biscuit each, the shapes as even as they go, drawn. */
function servir(jogo, agora, sorte) {
  const quem = vivos(jogo).map((p) => [sorte(), p.login]).sort((a, b) => a[0] - b[0])
  const de = Math.floor(sorte() * FORMAS.length)
  const formas = Object.fromEntries(quem.map(([, l], i) => [l, FORMAS[(de + i) % FORMAS.length]]))
  return { ...jogo, rodada: jogo.rodada + 1, fase: "recorta", formas, sinal: agora, fecha: agora + TEMPO_BISCOITO, resultado: null }
}
const cortando = (p) => vivo(p) && !p.quebrou && p.tempo === null
/** { corte: 0…1, trincas, quebrou?: true }; the whole of it cut is through. */
function cortar(jogo, eu, dado, agora, recusar) {
  if (!vivo(eu)) recusar("torcida")
  if (!cortando(eu)) recusar("fechou")
  if (!Number.isFinite(dado.corte)) recusar("valor")
  const passou = agora - jogo.sinal
  const muda = { corte: Math.max(eu.corte, Math.min(1, dado.corte, (passou + VIAGEM) / CORTE_MINIMO)), trincas: Math.max(eu.trincas, Math.min(TRINCAS, Math.floor(dado.trincas) || 0)) }
  if (dado.quebrou === true || muda.trincas >= TRINCAS) Object.assign(muda, { quebrou: true, trincas: TRINCAS })
  else if (muda.corte >= 1) muda.tempo = Math.min(passou, TEMPO_BISCOITO)
  const depois = trocar(jogo, eu.login, muda)
  return depois.corrida.some(cortando) ? depois : conferir(depois)
}
function conferir(jogo) {
  const passaram = jogo.corrida.filter((p) => vivo(p) && p.tempo !== null).sort((a, b) => a.tempo - b.tempo).map((p) => p.login)
  const fora = jogo.corrida.filter((p) => vivo(p) && p.quebrou).map((p) => p.login)
  const tarde = jogo.corrida.filter(cortando).map((p) => p.login)
  return { ...derrubar(jogo, [...fora, ...tarde], (p) => p.corte), fase: "quebras", fecha: null, resultado: { fora, chegaram: passaram, tarde } }
}

// ---------- 3: vidro ----------
export const filasPara = (n) => (n < 2 ? 6 : Math.min(9, n + 5))
/** The bridge, longer the more there are to cross it, and never so short that it is easy to remember. Ahead: who came back, then who took longest with the biscuit. */
function armar(jogo, agora, sorte) {
  const quem = vivos(jogo)
  const filas = filasPara(quem.length)
  const ordem = [...quem].sort((a, b) => (b.ordem ?? 1e9) - (a.ordem ?? 1e9)).map((p) => p.login)
  return { ...jogo, rodada: jogo.rodada + 1, fase: "decora", respostas: {}, resultado: null, sinal: agora, fecha: agora + duraLuzes(filas), ponte: { filas, certo: Array.from({ length: filas }, () => (sorte() < 0.5 ? 0 : 1)), feitas: [], ordem, sozinho: quem.length < 2 } }
}
/** Whose jump it is: the first of the line still standing. */
const daVez = (jogo) => jogo.ponte?.ordem.find((l) => jogo.corrida.some((p) => p.login === l && vivo(p))) ?? null
const vez = (jogo, agora) => ({ ...jogo, rodada: jogo.rodada + 1, fase: "vez", respostas: {}, resultado: null, sinal: agora, fecha: agora + TEMPO_VEZ })
/** { lado: 0 | 1 }: the jump of whoever is ahead, a vote from anybody who isn't standing. */
function escolherLado(jogo, login, dado, agora, recusar) {
  if (dado.lado !== 0 && dado.lado !== 1) recusar("valor")
  if (login !== daVez(jogo) && vivos(jogo).some((p) => p.login === login)) recusar("espera")
  if (login !== daVez(jogo)) return { ...jogo, respostas: { ...jogo.respostas, [login]: dado.lado } }
  return pular(jogo, dado.lado, null)
}
const votosDe = (jogo) => [0, 1].map((k) => Object.values(jogo.respostas).filter((v) => v === k).length)
function pular(jogo, lado, empurrao) {
  const fila = jogo.ponte.feitas.length
  return { ...jogo, fase: "pulo", fecha: null, resultado: { login: daVez(jogo), fila, lado, caiu: lado !== jogo.ponte.certo[fila], empurrao, votos: votosDe(jogo) } }
}
/** The jump has been shown: it counts, and it's the next one's turn, or everything's known. */
function pousar(jogo, agora) {
  const { login, fila, lado, caiu } = jogo.resultado
  const ponte = { ...jogo.ponte, feitas: [...jogo.ponte.feitas, { login, lado, caiu }] }
  const depois = { ...(caiu ? derrubar(jogo, [login], () => fila / ponte.filas) : jogo), ponte }
  const resta = vivos(depois).length
  if (!resta || (resta === 1 && !ponte.sozinho) || ponte.feitas.length >= ponte.filas) return encerrar(depois)
  return vez(depois, agora)
}

/** { pronto } in the call, or what the trial on now takes. */
export function responder(jogo, login, dado, agora, sorte, recusar) {
  const eu = jogo.corrida.find((p) => p.login === login)
  if (typeof dado.pronto === "boolean") {
    if (jogo.fase !== "chamada") recusar("comecou")
    if (Boolean(eu) === dado.pronto) return jogo
    if (dado.pronto && jogo.corrida.length >= CORREDORES_MAX) recusar("lotada")
    return { ...jogo, corrida: dado.pronto ? por1(jogo.corrida, login) : jogo.corrida.filter((p) => p !== eu) }
  }
  if (jogo.fase === "vez") return escolherLado(jogo, login, dado, agora, recusar)
  if (!["anda", "parada", "recorta"].includes(jogo.fase)) recusar("fechou")
  if (!eu) recusar("torcida")
  return jogo.fase === "recorta" ? cortar(jogo, eu, dado, agora, recusar) : andar(jogo, eu, dado, agora, recusar)
}

/** The time of this step is up. `sorte` says how long she looks, and pushes when nobody voted. */
export function fechar(jogo, agora, sorte, recusar) {
  if (jogo.fase === "anda") return { ...jogo, fase: "parada", fecha: agora + 2_600 + Math.round(1_900 * sorte()) }
  if (jogo.fase === "parada") return atirar(jogo)
  if (jogo.fase === "recorta") return conferir(jogo)
  if (jogo.fase === "decora") return vez(jogo, agora)
  if (jogo.fase !== "vez") recusar("fase")
  const [a, b] = votosDe(jogo)
  return pular(jogo, a === b ? (sorte() < 0.5 ? 0 : 1) : a > b ? 0 : 1, a === b ? "sorte" : "torcida")
}
export const mostrar = (jogo, recusar) => recusar("fase")

// ---------- the stream's hand ----------
/** In the call, or in the middle of it from where the last one is; whoever was out gets back up. */
export function por(jogo, login, recusar) {
  if (jogo.fase === "fim" || jogo.fase === "pulo") recusar("fase")
  const eu = jogo.corrida.find((p) => p.login === login)
  if (eu && vivo(eu)) return jogo
  if (!eu && jogo.corrida.length >= CORREDORES_MAX) recusar("lotada")
  const noCampo = jogo.corrida.filter(correndo).map((p) => p.andou)
  const volta = { ...LIMPO, fora: null, andou: jogo.prova !== "batatinha" ? 0 : eu ? eu.andou : noCampo.length ? Math.min(...noCampo) : 0 }
  const depois = trocar(eu ? jogo : { ...jogo, corrida: por1(jogo.corrida, login) }, login, volta)
  if (jogo.fase === "recorta" && !jogo.formas[login]) depois.formas = { ...jogo.formas, [login]: FORMAS[0] }
  // (behind everyone on the bridge)
  if (jogo.ponte) depois.ponte = { ...jogo.ponte, sozinho: false, ordem: [...jogo.ponte.ordem.filter((l) => l !== login), login] }
  return depois
}
export function tirar(jogo, login, agora) {
  if (jogo.fase === "fim" || (jogo.fase === "pulo" && jogo.resultado.login === login)) return jogo
  const pulava = jogo.fase === "vez" && daVez(jogo) === login
  const depois = { ...jogo, corrida: jogo.corrida.filter((p) => p.login !== login) }
  if (["decora", "vez"].includes(jogo.fase) && vivos(depois).length < (jogo.ponte.sozinho ? 1 : 2)) return encerrar(depois)
  if (jogo.fase === "recorta" && !depois.corrida.some(cortando)) return conferir(depois)
  return pulava ? vez(depois, agora) : depois
}
export const estaNoJogo = (jogo, login) => jogo.corrida.some((p) => p.login === login)
export function trocarLogin(jogo, de, para) {
  const t = (l) => (l === de ? para : l)
  const deTodos = (o) => o && Object.fromEntries(Object.entries(o).map(([l, v]) => [t(l), v]))
  const r = jogo.resultado
  return {
    ...jogo,
    corrida: jogo.corrida.map((p) => ({ ...p, login: t(p.login) })),
    respostas: deTodos(jogo.respostas),
    formas: deTodos(jogo.formas),
    voltaram: jogo.voltaram.map(t),
    ponte: jogo.ponte && { ...jogo.ponte, ordem: jogo.ponte.ordem.map(t), feitas: jogo.ponte.feitas.map((f) => ({ ...f, login: t(f.login) })) },
    ...(jogo.podio && { podio: jogo.podio.map(t), resto: jogo.resto.map(t) }),
    resultado: r && (r.login ? { ...r, login: t(r.login) } : { fora: r.fora.map(t), chegaram: r.chegaram.map(t), tarde: r.tarde.map(t) }),
  }
}

/** Who hears of an answer that changed nothing for the rest: its owner, and on the bridge whoever is about to jump. */
export const interessa = (jogo, login, quem) => quem === login || (jogo.fase === "vez" && quem === daVez(jogo))

const comum = (jogo, agora) => {
  const { id, nome, tipo, prova, rodada, musica, fase, canto, resultado, voltaram, podio, resto, ponte } = jogo
  return {
    id, nome, tipo, lutadores: [], prova, rodada, musica, fase, canto, resultado, voltaram, podio, resto: resto ?? null,
    provas: PROVAS, cantos: CANTOS_MAX, pista: PISTA, graca: GRACA, trincas: TRINCAS,
    // (which panes hold is nobody's to know, but for `luzes`, below)
    ponte: ponte && { filas: ponte.filas, feitas: ponte.feitas, ordem: ponte.ordem },
    vez: fase === "vez" || fase === "pulo" ? daVez(jogo) : null,
    falta: jogo.fecha ? Math.max(0, jogo.fecha - agora) : null, fechaEm: jogo.fecha,
  }
}
export const paraOPalco = (jogo, agora) => ({ ...comum(jogo, agora), corrida: jogo.corrida, formas: jogo.formas, votos: votosDe(jogo) })
/** The others' moves only once the screen has dealt with them: who moved, and how a jump went, are its to show. */
export function paraOJogador(jogo, login, agora) {
  const corrida = jogo.corrida.map(({ login: l, numero, andou, fora, chegou }) => ({ login: l, numero, andou, fora: fora && { prova: fora.prova }, chegou: chegou !== null }))
  const i = jogo.corrida.findIndex((p) => p.login === login)
  const p = jogo.corrida[i]
  const r = jogo.resultado
  return {
    ...comum(jogo, agora),
    // the way across, while it lights up: only for who will have to walk it. Not even the screen has it: the live would tell
    luzes: jogo.fase === "decora" && p && vivo(p) ? { ...LUZ, certo: jogo.ponte.certo } : null,
    resultado: jogo.fase === "pulo" ? { login: r.login, lado: r.lado, empurrao: r.empurrao } : r,
    corrida,
    eu: i,
    minha: p ? { andou: p.agora, mexeu: p.mexeu, corte: p.corte, trincas: p.trincas, quebrou: p.quebrou, pronto: p.tempo !== null } : null,
    forma: jogo.formas?.[login] ?? null,
    voto: jogo.respostas[login] ?? null,
    votos: login === daVez(jogo) ? votosDe(jogo) : null,
  }
}
