// The Aula's board in the Sala dock (sala-painel.html), where Luan writes and draws with the mouse. Since 2026-12-29
// (Luan: "melhores manipulações do texto (crescer, diminuir, reposicionar, etc), uma edição melhor de maneira geral")
// everything on the board is an object that can be picked up again: moved, resized, turned, recoloured, retyped,
// duplicated, deleted, one or several at a time, the live following every move as it's made. lousa.js says what an
// object is and how the drawing travels; this is the tools, the selection and the keys.
//
//   montarEditor({ aberto, fundo }) → { sujar, redesenhar, limpar }
//
// `aberto()`: whether the board is on screen (the keys and the painting stop otherwise). `fundo()`: what the projector
// shows, drawn under the ink so he can point at it: null, or { imagem, texto } (an image, or a line saying what it is).
import {
  ALT, CHAVES, CHAVE_IMAGEM, CORES, ENTRELINHA, ESPESSURAS, FONTES, IGUAL, LARG, MAX_JSON, PROJECAO, TEXTO,
  acerta, caixaDe, carregarFonte, criarLousa, desfeita, emVolta, escalaDe, fonte, lerLousa, levar, movido, quandoImagem, tamanhoDoTexto, vezes,
} from "../lousa.js"

const ESCALA = 0.75
const RAIO = 7 // the lazy brush: how far the mouse goes before the line follows (board pixels)
const ALCA = 10 // a handle's half reach, in screen pixels
const GIRADOR = 30 // how far over the box the turning handle is, in screen pixels
const MENOR = 0.08 // how small anything gets, of its drawn size
const MAIOR = 14
const traco = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
export const FERRAMENTAS = [
  { id: "v", nome: "Selecionar", tecla: "V", icone: traco('<path d="M5 3l14 8-6 1.6L10 19z"/>') },
  { id: "g", nome: "Caneta", tecla: "G", icone: traco('<path d="M4 20l1-4L16 5l3 3L8 19z"/>') },
  { id: "x", nome: "Texto", tecla: "T", icone: traco('<path d="M5 6V4h14v2M12 4v16M9 20h6"/>') },
  { id: "l", nome: "Linha", tecla: "L", icone: traco('<path d="M5 19L19 5"/>') },
  { id: "s", nome: "Seta", tecla: "S", icone: traco('<path d="M5 19L19 5M10 5h9v9"/>') },
  { id: "r", nome: "Retângulo", tecla: "R", icone: traco('<path d="M4 6h16v12H4z"/>') },
  { id: "o", nome: "Círculo", tecla: "O", icone: traco('<ellipse cx="12" cy="12" rx="9" ry="7"/>') },
]
const FORMAS = "lsro"
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6)

export function montarEditor({ aberto, fundo }) {
  const $ = (id) => document.getElementById(id)
  const tela = $("tela")
  tela.width = LARG * ESCALA
  tela.height = ALT * ESCALA
  const gTela = tela.getContext("2d")
  // what only he sees (the selection, its handles), over the board at the screen's own pixels
  const guia = $("guia")
  const gGuia = guia.getContext("2d")
  const quadro = $("quadro")
  const campo = $("escrever")
  const lousa = criarLousa(ESCALA)

  let desenho = lerLousa()
  let atual = null // what's being drawn, typed or moved now (what `aula:traco` carries)
  let escolhidos = new Set()
  let gesto = null // the mouse's: { tipo, … } while the button is down
  let sujo = true
  const passado = [] // the drawings before each change
  const futuro = [] // and those undone
  const ferramenta = { t: "g", c: 0, w: 1, fo: 0 }

  lousa.refazer(desenho.tracos)
  carregarFonte().then(redesenhar)
  quandoImagem(redesenhar)
  function redesenhar() {
    lousa.refazer(desenho.tracos)
    sujo = true
  }
  const objetos = () => desenho.tracos.filter((t) => escolhidos.has(t.i))

  // ---------- painting ----------
  const porPx = () => LARG / (tela.clientWidth || LARG) // board pixels in a screen pixel
  function pintar() {
    requestAnimationFrame(pintar)
    if (!sujo || !aberto()) return
    sujo = false
    lousa.comporCamadas(atual)
    const { fundo: branco, tinta } = lousa.camadas()
    gTela.drawImage(branco, 0, 0)
    const f = fundo()
    if (f) {
      const [x, y, w, h] = [PROJECAO.x, PROJECAO.y, PROJECAO.w, PROJECAO.h].map((n) => n * ESCALA)
      gTela.fillStyle = "#0b1430"
      gTela.fillRect(x, y, w, h)
      if (f.imagem) gTela.drawImage(f.imagem, x, y, w, h)
      else {
        gTela.fillStyle = "rgba(244,245,247,0.6)"
        gTela.font = `500 ${40 * ESCALA}px "Space Grotesk", sans-serif`
        gTela.textAlign = "center"
        gTela.fillText(f.texto, x + w / 2, y + h / 2)
        gTela.textAlign = "start"
      }
    }
    gTela.drawImage(tinta, 0, 0)
    pintarGuia()
  }
  requestAnimationFrame(pintar)
  new ResizeObserver(() => (sujo = true)).observe(quadro)

  /** Where the object is now, with the move in progress. */
  const comoEsta = (t) => {
    if (atual?.mexe && escolhidos.has(t.i)) return { ...t, m: vezes(atual.mexe.m, t.m ?? IGUAL) }
    return atual?.i === t.i ? atual : t
  }
  const quinas = (t) => {
    const [x, y, w, h] = caixaDe(t)
    const m = t.m ?? IGUAL
    return [[x, y], [x + w, y], [x + w, y + h], [x, y + h]].map(([a, b]) => levar(m, a, b))
  }
  /** The selection's box as four corners (top left, clockwise): the object's own, turned with it, or one round all. */
  function moldura() {
    const alvos = objetos().map(comoEsta)
    if (!alvos.length) return null
    if (alvos.length === 1) return quinas(alvos[0])
    const ps = alvos.flatMap(quinas)
    const xs = ps.map((p) => p[0]), ys = ps.map((p) => p[1])
    const [x0, y0, x1, y1] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)]
    return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]
  }
  /** The handles: { tipo: "quina" | "gira" | "ponta", n, x, y }. A line's are its two ends. */
  function alcas() {
    const q = moldura()
    if (!q) return []
    const alvos = objetos()
    if (alvos.length === 1 && alvos[0].t === "f" && (alvos[0].f === "l" || alvos[0].f === "s")) {
      const t = comoEsta(alvos[0])
      return [0, 1].map((n) => {
        const [x, y] = levar(t.m ?? IGUAL, t.p[n * 2], t.p[n * 2 + 1])
        return { tipo: "ponta", n, x, y }
      })
    }
    // the turning one off the top edge's middle, or off the bottom's where the top is by the board's edge
    const d = GIRADOR * porPx()
    const lado = (a, b, oposto) => {
      const meio = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
      const o = [(oposto[0][0] + oposto[1][0]) / 2, (oposto[0][1] + oposto[1][1]) / 2]
      const l = Math.hypot(meio[0] - o[0], meio[1] - o[1]) || 1
      return { x: meio[0] + ((meio[0] - o[0]) / l) * d, y: meio[1] + ((meio[1] - o[1]) / l) * d, meio }
    }
    let g = lado(q[0], q[1], [q[2], q[3]])
    if (g.y < 8 || g.x < 8 || g.x > LARG - 8 || g.y > ALT - 8) g = lado(q[2], q[3], [q[0], q[1]])
    return [...q.map(([x, y], n) => ({ tipo: "quina", n, x, y })), { tipo: "gira", n: 0, ...g }]
  }
  function pintarGuia() {
    const dpr = devicePixelRatio || 1
    const w = Math.round(tela.clientWidth * dpr), h = Math.round(tela.clientHeight * dpr)
    if (guia.width !== w || guia.height !== h) Object.assign(guia, { width: w, height: h })
    gGuia.setTransform(1, 0, 0, 1, 0, 0)
    gGuia.clearRect(0, 0, w, h)
    if (!w) return
    const k = w / LARG
    gGuia.lineWidth = 1.5 * dpr
    gGuia.strokeStyle = "#002fa7"
    if (gesto?.tipo === "area" && gesto.ate) {
      const [x0, y0] = gesto.de, [x1, y1] = gesto.ate
      gGuia.fillStyle = "rgba(0,47,167,0.12)"
      gGuia.fillRect(x0 * k, y0 * k, (x1 - x0) * k, (y1 - y0) * k)
      gGuia.strokeRect(x0 * k, y0 * k, (x1 - x0) * k, (y1 - y0) * k)
    }
    const q = atual?.t === "x" ? null : moldura()
    if (!q) return
    // (a light line under the blue one, so it reads over the game's picture too)
    const passar = (cor, larg) => {
      gGuia.strokeStyle = cor
      gGuia.lineWidth = larg * dpr
      if (escolhidos.size > 1)
        for (const t of objetos().map(comoEsta)) {
          gGuia.beginPath()
          quinas(t).forEach(([x, y], i) => gGuia[i ? "lineTo" : "moveTo"](x * k, y * k))
          gGuia.closePath()
          gGuia.globalAlpha = 0.4
          gGuia.stroke()
          gGuia.globalAlpha = 1
        }
      gGuia.beginPath()
      q.forEach(([x, y], i) => gGuia[i ? "lineTo" : "moveTo"](x * k, y * k))
      gGuia.closePath()
      gGuia.stroke()
    }
    passar("rgba(255,255,255,0.9)", 3.5)
    passar("#2b62ff", 1.5)
    for (const a of alcas()) {
      if (a.meio) {
        gGuia.beginPath()
        gGuia.moveTo(a.meio[0] * k, a.meio[1] * k)
        gGuia.lineTo(a.x * k, a.y * k)
        gGuia.stroke()
      }
      gGuia.fillStyle = "#ffffff"
      gGuia.beginPath()
      if (a.tipo === "quina") gGuia.rect(a.x * k - 5 * dpr, a.y * k - 5 * dpr, 10 * dpr, 10 * dpr)
      else gGuia.arc(a.x * k, a.y * k, 6 * dpr, 0, Math.PI * 2)
      gGuia.fill()
      gGuia.stroke()
    }
  }

  // ---------- saving, undoing ----------
  const aviso = (txt) => ($("aviso").textContent = txt || "")
  let junto = null // the last change's kind and time: a run of nudges or of the wheel is one step to undo
  function gravar(tracos, limpa = desenho.limpa) {
    const l = { em: Date.now(), tracos, limpa }
    const json = JSON.stringify(l)
    try {
      if (json.length > MAX_JSON) throw new Error("cheia")
      localStorage.setItem(CHAVES.lousa, json)
    } catch {
      aviso("O quadro está cheio: apaga alguma coisa ou limpa pra continuar.")
      return false
    }
    desenho = l
    lousa.seguir(tracos)
    aviso("")
    sujo = true
    return true
  }
  function salvar(novo, { limpa, junta = null } = {}) {
    const antes = desenho.tracos
    // the pictures behind the ink, whatever came first
    if (novo.some((t) => t.t === "i")) novo = [...novo.filter((t) => t.t === "i"), ...novo.filter((t) => t.t !== "i")]
    if (!gravar(novo, limpa)) return false
    if (!(junta && junto?.nome === junta && Date.now() - junto.em < 900)) {
      passado.push(antes)
      if (passado.length > 200) passado.shift()
    }
    junto = junta ? { nome: junta, em: Date.now() } : null
    futuro.length = 0
    mostrarOpcoes()
    return true
  }
  function voltar(de, para) {
    if (gesto) return
    if (atual?.t === "x") terminarTexto(true)
    if (!de.length) return
    const agora = desenho.tracos
    if (!gravar(de[de.length - 1])) return
    de.pop()
    para.push(agora)
    junto = null
    escolhidos = new Set(objetos().map((t) => t.i))
    mostrarOpcoes()
  }
  const desfazer = () => voltar(passado, futuro)
  const refazer = () => voltar(futuro, passado)
  /** Changes the chosen objects, each by `fn`. */
  const mudarEscolhidos = (fn, junta) =>
    escolhidos.size && salvar(desenho.tracos.map((t) => (escolhidos.has(t.i) ? { ...fn(t), v: Date.now() } : t)), { junta })

  // What's in progress to the live, at most ~30 times a second.
  let envio = 0
  let envioT = null
  function enviarAtual() {
    clearTimeout(envioT)
    const falta = 33 - (performance.now() - envio)
    if (falta > 0) {
      envioT = setTimeout(enviarAtual, falta)
      return
    }
    envio = performance.now()
    localStorage.setItem(CHAVES.traco, JSON.stringify(atual ? { ...atual, em: Date.now() } : null))
  }
  /** Ends what's in progress: `novo`, the drawing with it, saved first, so the live never shows a frame without it. */
  function encerrar(novo) {
    clearTimeout(envioT)
    if (novo) salvar(novo)
    atual = null
    localStorage.setItem(CHAVES.traco, "null")
    sujo = true
  }
  const guardado = (t) => {
    const n = { ...t, v: Date.now() }
    return desenho.tracos.some((o) => o.i === t.i) ? desenho.tracos.map((o) => (o.i === t.i ? n : o)) : [...desenho.tracos, t]
  }

  // ---------- the selection ----------
  function escolher(ids) {
    escolhidos = new Set(ids)
    sujo = true
    mostrarOpcoes()
  }
  const noAlvo = (x, y) => [...desenho.tracos].reverse().find((t) => acerta(t, x, y, 7 * porPx()))
  const alcaEm = (x, y) => {
    const f = ALCA * porPx()
    // the nearest one in reach (a small object's handles crowd)
    return alcas()
      .map((a) => ({ a, d: Math.hypot(a.x - x, a.y - y) }))
      .filter((o) => o.d <= f)
      .sort((p, q) => p.d - q.d)[0]?.a
  }
  const naMoldura = (x, y) => {
    const q = moldura()
    if (!q) return false
    return q.every(([ax, ay], i) => {
      const [bx, by] = q[(i + 1) % 4]
      return (bx - ax) * (y - ay) - (by - ay) * (x - ax) >= 0
    })
  }
  /** Whether the mouse here takes the selection along: anywhere in its box, unless another object is under it (a text in
   * a chosen rectangle) or a shape's being drawn (a circle inside it), when it takes the ink itself. */
  const naEscolha = (x, y) => {
    if (!escolhidos.size || !naMoldura(x, y)) return false
    const o = noAlvo(x, y)
    if (o && escolhidos.has(o.i)) return true
    return !FORMAS.includes(ferramenta.t) && !(o && escolhidos.size === 1)
  }
  const centro = () => {
    const q = moldura()
    return [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2]
  }
  const mexer = (m) => {
    atual = { mexe: { i: objetos().map((t) => [t.i, t.v ?? 0]), m } }
    sujo = true
    mostrarOpcoes()
    enviarAtual()
  }
  const aplicarMexe = () => {
    const m = atual?.mexe?.m
    encerrar(m ? desenho.tracos.map((t) => (escolhidos.has(t.i) ? movido(t, m) : t)) : null)
  }
  /** The scale asked for, held where every chosen object stays between MENOR and MAIOR. */
  const escalaBoa = (k) => {
    const es = objetos().map((t) => escalaDe(t.m))
    return Math.max(MENOR / Math.min(...es), Math.min(MAIOR / Math.max(...es), k))
  }
  function crescer(k, junta = "tamanho") {
    if (atual?.t === "x") {
      // while typing: the text under the cursor
      const e = escalaDe(atual.m)
      const m = emVolta(...levar(atual.m ?? IGUAL, atual.p[0], atual.p[1]), Math.max(MENOR, Math.min(MAIOR, e * k)) / e)
      atual = { ...atual, m: movido(atual, m).m }
      mostrarOpcoes()
      porCampo()
      enviarAtual()
      return
    }
    if (!escolhidos.size) return
    const m = emVolta(...centro(), escalaBoa(k))
    salvar(desenho.tracos.map((t) => (escolhidos.has(t.i) ? movido(t, m) : t)), { junta })
  }
  function empurrar(dx, dy) {
    salvar(desenho.tracos.map((t) => (escolhidos.has(t.i) ? movido(t, [1, 0, 0, 1, dx, dy]) : t)), { junta: "seta" })
  }
  function apagar() {
    if (!escolhidos.size) return
    if (salvar(desenho.tracos.filter((t) => !escolhidos.has(t.i)))) escolher([])
  }
  function duplicar() {
    const copias = objetos().map((t) => ({ ...movido(t, [1, 0, 0, 1, 44, 44]), i: novoId() }))
    if (copias.length && salvar([...desenho.tracos, ...copias])) escolher(copias.map((t) => t.i))
  }

  // ---------- pictures: Ctrl+V, or picked from a file ----------
  const LADO = 1280 // a picture's longest side as kept (pixels): plenty for the board on the live
  const PESO = 450_000 // and its most characters: OBS's pages share ~5 MB of storage
  const aoLado = (img, w, h) => {
    const c = document.createElement("canvas")
    c.width = Math.max(1, Math.round(w))
    c.height = Math.max(1, Math.round(h))
    c.getContext("2d").drawImage(img, 0, 0, c.width, c.height)
    return c
  }
  /** Forgets the stored pictures no drawing uses: `tudo`, those only kept for undoing too. */
  function faxina(tudo = false) {
    const usadas = new Set([desenho.tracos, ...(tudo ? [] : [...passado, ...futuro])].flat().map((t) => t.im))
    for (const k of Object.keys(localStorage)) if (k.startsWith(CHAVE_IMAGEM) && !usadas.has(k.slice(CHAVE_IMAGEM.length))) localStorage.removeItem(k)
  }
  faxina()
  function guardarImagem(im, dados) {
    for (const tentativa of [0, 1]) {
      try {
        localStorage.setItem(CHAVE_IMAGEM + im, dados)
        return true
      } catch {
        if (!tentativa) faxina(true)
      }
    }
    return false
  }
  let mouse = null // where it last was on the board: what's pasted lands there
  async function colarImagem(arquivo) {
    const url = URL.createObjectURL(arquivo)
    const img = new Image()
    img.src = url
    const abriu = await img.decode().then(() => true, () => false)
    URL.revokeObjectURL(url)
    const lw = img.naturalWidth, lh = img.naturalHeight
    if (!abriu || !lw || !lh) return aviso("Não consegui abrir essa imagem.")
    let k = Math.min(1, LADO / Math.max(lw, lh))
    let dados = aoLado(img, lw * k, lh * k).toDataURL("image/webp", 0.85)
    for (let i = 0; i < 6 && dados.length > PESO; i++) dados = aoLado(img, lw * (k *= 0.8), lh * k).toDataURL("image/webp", 0.75)
    const im = novoId()
    if (!guardarImagem(im, dados)) return aviso("Não cabe mais imagem: apaga alguma do quadro e tenta de novo.")
    if (atual?.t === "x") terminarTexto(true)
    // about half the board at most, whole on it, round the mouse
    const e = Math.min(1, (LARG * 0.5) / lw, (ALT * 0.62) / lh)
    const w = Math.round(lw * e), h = Math.round(lh * e)
    const [mx, my] = mouse ?? [LARG / 2, ALT / 2]
    const p = [Math.max(20, Math.min(LARG - w - 20, mx - w / 2)), Math.max(20, Math.min(ALT - h - 20, my - h / 2))].map(Math.round)
    const t = { i: novoId(), t: "i", im, p, d: [w, h] }
    if (!salvar([...desenho.tracos, t])) return
    usar({ t: "v" })
    escolher([t.i])
  }
  addEventListener("paste", (ev) => {
    if (!aberto() || gesto) return
    const arquivo = [...(ev.clipboardData?.files ?? [])].find((f) => f.type.startsWith("image/"))
    const noCampo = /^(INPUT|TEXTAREA)$/.test(ev.target?.tagName ?? "")
    // (text copied from Word and the like brings a picture of itself along: in a field it's the text he wants)
    if (!arquivo || (noCampo && (ev.target !== campo || ev.clipboardData.types.includes("text/plain")))) return
    ev.preventDefault()
    colarImagem(arquivo)
  })
  $("imagem").addEventListener("click", () => $("arquivo").click())
  $("arquivo").addEventListener("change", () => {
    const [arquivo] = $("arquivo").files
    $("arquivo").value = ""
    mouse = null
    if (arquivo) colarImagem(arquivo)
  })

  // ---------- the mouse ----------
  const noQuadro = (ev) => {
    const r = tela.getBoundingClientRect()
    return [Math.round(((ev.clientX - r.left) / r.width) * LARG), Math.round(((ev.clientY - r.top) / r.height) * ALT)]
  }
  /** Grabs a handle or the selection under the mouse; false when it's on neither. */
  function pegar(x, y) {
    const a = alcaEm(x, y)
    if (a) {
      const alvo = objetos()[0]
      if (a.tipo === "ponta" || (a.tipo === "quina" && escolhidos.size === 1 && alvo.t === "f")) gesto = { tipo: "forma", de: [x, y], alvo, n: a.n, ponta: a.tipo === "ponta" }
      else if (a.tipo === "quina") {
        const q = moldura()
        gesto = { tipo: "escala", de: [a.x, a.y], folga: [a.x - x, a.y - y], fixo: q[(a.n + 2) % 4] }
      } else gesto = { tipo: "gira", de: [x, y], fixo: centro() }
      return true
    }
    if (naEscolha(x, y)) {
      gesto = { tipo: "move", de: [x, y] }
      return true
    }
    return false
  }
  tela.addEventListener("pointerdown", (ev) => {
    if (ev.button !== 0) return
    document.activeElement?.blur?.()
    const [x, y] = noQuadro(ev)
    const t = ferramenta.t
    if (atual?.t === "x") {
      // a click away ends the text being typed, and only that
      terminarTexto(true)
      if (t !== "x") return
    }
    tela.setPointerCapture(ev.pointerId)
    // (the pen draws over anything; every other tool may grab what's chosen)
    if (t !== "g" && !ev.shiftKey && pegar(x, y)) {
      gesto.clicou = noAlvo(x, y)?.i
      return
    }
    if (t === "v") {
      const o = noAlvo(x, y)
      if (o && ev.shiftKey) {
        const ids = new Set(escolhidos)
        if (!ids.delete(o.i)) ids.add(o.i)
        return escolher(ids)
      }
      if (o) {
        escolher([o.i])
        gesto = { tipo: "move", de: [x, y] }
        return
      }
      gesto = { tipo: "area", de: [x, y], somar: ev.shiftKey ? [...escolhidos] : [] }
      if (!ev.shiftKey) escolher([])
      return
    }
    if (t === "x") {
      const o = noAlvo(x, y)
      return editarTexto(o?.t === "x" ? o : null, x, y)
    }
    escolher([])
    if (t === "g") {
      gesto = { tipo: "caneta", de: [x, y], pincel: [x, y] }
      atual = { i: novoId(), t: "g", c: ferramenta.c, w: ferramenta.w, p: [x, y] }
    } else {
      gesto = { tipo: "nova", de: [x, y] }
      atual = { i: novoId(), t: "f", f: t, c: ferramenta.c, w: ferramenta.w, p: [x, y, x, y] }
    }
    sujo = true
    enviarAtual()
  })
  /** A shape's end pulled to `x, y` with Shift: a line at 45° steps, a true square or circle. */
  function certinho(f, ox, oy, x, y) {
    const dx = x - ox, dy = y - oy
    if (f === "l" || f === "s") {
      const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4)
      const l = Math.hypot(dx, dy)
      return [ox + Math.cos(a) * l, oy + Math.sin(a) * l]
    }
    const l = Math.max(Math.abs(dx), Math.abs(dy))
    return [ox + (Math.sign(dx) || 1) * l, oy + (Math.sign(dy) || 1) * l]
  }
  tela.addEventListener("pointermove", (ev) => {
    mostrarPincel(ev)
    const [x, y] = (mouse = noQuadro(ev))
    if (!gesto) return mostrarCursor(x, y)
    const { tipo, de } = gesto
    if (!gesto.andou && tipo !== "caneta" && tipo !== "nova") {
      // a click with a shaky hand moves nothing
      if (Math.hypot(x - de[0], y - de[1]) < 4 * porPx()) return
      gesto.andou = true
    }
    if (tipo === "caneta") {
      const juntos = ev.getCoalescedEvents?.()
      for (const e of juntos?.length ? juntos : [ev]) {
        const [ex, ey] = noQuadro(e)
        if (ev.shiftKey) {
          atual.p = [de[0], de[1], ex, ey]
          continue
        }
        const pincel = gesto.pincel
        const d = Math.hypot(ex - pincel[0], ey - pincel[1])
        if (d <= RAIO) continue
        const k = (d - RAIO) / d
        pincel[0] += (ex - pincel[0]) * k
        pincel[1] += (ey - pincel[1]) * k
        const n = atual.p.length
        if (Math.hypot(pincel[0] - atual.p[n - 2], pincel[1] - atual.p[n - 1]) >= 3) atual.p.push(Math.round(pincel[0]), Math.round(pincel[1]))
      }
    } else if (tipo === "nova") {
      const [fx, fy] = ev.shiftKey ? certinho(atual.f, de[0], de[1], x, y) : [x, y]
      atual.p = [de[0], de[1], Math.round(fx), Math.round(fy)]
    } else if (tipo === "area") {
      gesto.ate = [x, y]
      const [x0, x1] = [de[0], x].sort((a, b) => a - b)
      const [y0, y1] = [de[1], y].sort((a, b) => a - b)
      const dentro = desenho.tracos.filter((t) => t.t !== "a" && quinas(t).every(([a, b]) => a >= x0 && a <= x1 && b >= y0 && b <= y1))
      escolher([...gesto.somar, ...dentro.map((t) => t.i)])
      return
    } else if (tipo === "move") {
      let dx = x - de[0], dy = y - de[1]
      if (ev.shiftKey && Math.abs(dx) > Math.abs(dy)) dy = 0
      else if (ev.shiftKey) dx = 0
      return mexer([1, 0, 0, 1, dx, dy])
    } else if (tipo === "escala") {
      // along the box's diagonal, from the corner held still
      const [fx, fy] = gesto.fixo
      const vx = de[0] - fx, vy = de[1] - fy
      const px = x + gesto.folga[0] - fx, py = y + gesto.folga[1] - fy
      return mexer(emVolta(fx, fy, escalaBoa(Math.max(0.01, (px * vx + py * vy) / (vx * vx + vy * vy || 1)))))
    } else if (tipo === "gira") {
      const [fx, fy] = gesto.fixo
      let a = Math.atan2(y - fy, x - fx) - Math.atan2(de[1] - fy, de[0] - fx)
      if (ev.shiftKey) a = Math.round(a / (Math.PI / 12)) * (Math.PI / 12)
      return mexer(emVolta(fx, fy, 1, a))
    } else if (tipo === "forma") {
      const { alvo, n } = gesto
      const [lx, ly] = levar(desfeita(alvo.m ?? IGUAL), x, y)
      const p = [...alvo.p]
      if (gesto.ponta) {
        const o = n ? 0 : 2
        const [ex, ey] = ev.shiftKey ? certinho(alvo.f, p[o], p[o + 1], lx, ly) : [lx, ly]
        p[n * 2] = Math.round(ex)
        p[n * 2 + 1] = Math.round(ey)
      } else {
        const x0 = Math.min(p[0], p[2]), x1 = Math.max(p[0], p[2]), y0 = Math.min(p[1], p[3]), y1 = Math.max(p[1], p[3])
        const fx = n === 0 || n === 3 ? x1 : x0
        const fy = n < 2 ? y1 : y0
        const [ex, ey] = ev.shiftKey ? certinho(alvo.f, fx, fy, lx, ly) : [lx, ly]
        p.splice(0, 4, fx, fy, Math.round(ex), Math.round(ey))
      }
      atual = { ...alvo, p }
    }
    sujo = true
    enviarAtual()
  })
  function soltar(ev) {
    if (!gesto) return
    const g = gesto
    gesto = null
    sujo = true
    if (g.tipo === "caneta") return encerrar(guardado(atual))
    if (g.tipo === "nova") {
      const [x0, y0, x1, y1] = atual.p
      const t = atual
      // a click without a drag draws nothing
      if (Math.hypot(x1 - x0, y1 - y0) < 6 * porPx()) return encerrar(null)
      encerrar(guardado(t))
      return escolher([t.i])
    }
    if (g.tipo === "forma" && g.andou) return encerrar(guardado(atual))
    if (g.andou && atual?.mexe) return aplicarMexe()
    // a click, not a drag, inside the selection
    if (g.tipo === "move" && !g.andou && ev?.type === "pointerup") {
      const o = desenho.tracos.find((t) => t.i === g.clicou)
      if (ferramenta.t === "x" && o?.t === "x") editarTexto(o)
      else if (ferramenta.t === "x" && !o) {
        escolher([])
        editarTexto(null, ...g.de)
      } else if (g.clicou !== undefined || escolhidos.size > 1) escolher(o ? [o.i] : [])
    }
    mostrarOpcoes()
  }
  tela.addEventListener("pointerup", soltar)
  tela.addEventListener("pointercancel", soltar)
  tela.addEventListener("pointerleave", () => {
    $("pincel").style.display = "none"
    mouse = null
  })
  tela.addEventListener("dblclick", (ev) => {
    if (ferramenta.t !== "v") return
    const o = noAlvo(...noQuadro(ev))
    if (o?.t === "x") editarTexto(o)
  })
  // the wheel over what's chosen (or being typed) makes it bigger or smaller; anywhere else the dock scrolls
  tela.addEventListener(
    "wheel",
    (ev) => {
      if (gesto || !escolhidos.size || !naMoldura(...noQuadro(ev))) return
      ev.preventDefault()
      crescer(ev.deltaY < 0 ? 1.07 : 1 / 1.07, "roda")
    },
    { passive: false },
  )
  function mostrarCursor(x, y) {
    const t = ferramenta.t
    let c = t === "x" ? "text" : t === "v" ? "default" : "crosshair"
    if (t !== "g") {
      const a = alcaEm(x, y)
      if (a?.tipo === "gira") c = "grab"
      else if (a?.tipo === "ponta") c = "crosshair"
      else if (a) {
        const [cx, cy] = centro()
        c = (a.x - cx) * (a.y - cy) > 0 ? "nwse-resize" : "nesw-resize"
      } else if (naEscolha(x, y)) c = "move"
      else if (t === "v" && noAlvo(x, y)) c = "move"
    }
    tela.style.cursor = c
  }
  // The brush's size under the mouse.
  function mostrarPincel(ev) {
    const p = $("pincel")
    if (ferramenta.t !== "g") {
      p.style.display = "none"
      return
    }
    const r = tela.getBoundingClientRect()
    const d = (ESPESSURAS[ferramenta.w] / LARG) * r.width
    Object.assign(p.style, { display: "block", left: `${ev.clientX - r.left}px`, top: `${ev.clientY - r.top}px`, width: `${d}px`, height: `${d}px` })
  }

  // ---------- text ----------
  // Typed on the board itself: a see-through field over the very letters the board draws (its own text invisible, only
  // the caret and what's selected show), in their font, size and angle, so the live and the dock show the same thing.
  function editarTexto(t, x = 0, y = 0) {
    escolher([])
    if (t) {
      atual = { ...t }
      Object.assign(ferramenta, { c: t.c, w: t.w, fo: t.fo ?? 0 })
    } else atual = { i: novoId(), t: "x", c: ferramenta.c, w: ferramenta.w, ...(ferramenta.fo ? { fo: ferramenta.fo } : {}), p: [x, y + Math.round(TEXTO[ferramenta.w] * 0.3)], s: "" }
    campo.value = atual.s
    campo.style.display = "block"
    porCampo()
    mostrarOpcoes()
    enviarAtual()
    setTimeout(() => {
      campo.focus()
      if (t) campo.select()
    }, 0)
  }
  const regua = document.createElement("canvas").getContext("2d")
  function porCampo() {
    if (atual?.t !== "x") return
    const px = tamanhoDoTexto(atual)
    regua.font = fonte(px, atual.fo)
    const r = regua.measureText("Ág")
    const linha = px * ENTRELINHA
    // where a line box puts its baseline: the font's own ascent and descent, centred in the line's height
    const base = (linha - (r.fontBoundingBoxAscent + r.fontBoundingBoxDescent)) / 2 + r.fontBoundingBoxAscent
    const k = tela.clientWidth / LARG
    const m = vezes([k, 0, 0, k, 0, 0], vezes(atual.m ?? IGUAL, [1, 0, 0, 1, atual.p[0], atual.p[1] - base]))
    const linhas = atual.s.split("\n")
    Object.assign(campo.style, {
      font: fonte(px, atual.fo),
      lineHeight: `${linha}px`,
      width: `${Math.max(px * 1.5, ...linhas.map((l) => regua.measureText(l).width)) + px * 0.6}px`,
      height: `${linha * linhas.length}px`,
      caretColor: atual.c === 6 && !fundo() ? "#1c2333" : CORES[atual.c]?.[1],
      transform: `matrix(${m.join(",")})`,
    })
    // (a new line scrolled it before it grew)
    campo.scrollTop = campo.scrollLeft = 0
    sujo = true
  }
  function terminarTexto(guardar) {
    campo.style.display = "none"
    if (atual?.t !== "x") return
    const t = { ...atual, s: atual.s.replace(/\s+$/, "") }
    const velho = desenho.tracos.find((o) => o.i === t.i)
    if (!guardar) encerrar(null)
    else if (!t.s.trim()) encerrar(velho ? desenho.tracos.filter((o) => o.i !== t.i) : null)
    else encerrar(velho && JSON.stringify(velho) === JSON.stringify(t) ? null : guardado(t))
    if (desenho.tracos.some((o) => o.i === t.i)) escolher([t.i])
    else mostrarOpcoes()
  }
  campo.addEventListener("input", () => {
    if (atual?.t !== "x") return
    atual.s = campo.value
    porCampo()
    enviarAtual()
  })
  campo.addEventListener("scroll", () => (campo.scrollTop = campo.scrollLeft = 0))
  campo.addEventListener("keydown", (ev) => {
    ev.stopPropagation()
    if (ev.isComposing) return
    if (ev.key === "Enter" && !ev.shiftKey) {
      ev.preventDefault()
      terminarTexto(true)
    } else if (ev.key === "Escape") terminarTexto(false)
  })
  // Leaving the field keeps what was typed; the board's own buttons (colour, size, letters) don't take the focus away.
  campo.addEventListener("blur", () => {
    const id = atual?.i
    setTimeout(() => document.activeElement !== campo && atual?.i === id && atual?.t === "x" && terminarTexto(true), 150)
  })
  new ResizeObserver(porCampo).observe(tela)
  document.querySelector(".ferramentas").addEventListener("pointerdown", (ev) => atual?.t === "x" && ev.preventDefault())

  // ---------- the bar ----------
  const botao = (props, html = "") => Object.assign(document.createElement("button"), { type: "button", innerHTML: html, ...props })
  const ferrEl = $("ferramentas")
  for (const f of FERRAMENTAS) {
    const b = botao({ className: "icone", title: `${f.nome} (${f.tecla})`, onclick: () => usar({ t: f.id }) }, f.icone)
    b.setAttribute("aria-label", f.nome)
    ferrEl.append(b)
  }
  const coresEl = $("cores")
  CORES.forEach(([nome, cor], i) => {
    const b = botao({ className: "cor", title: `${nome} (${i + 1})`, onclick: () => usar({ c: i }) })
    b.setAttribute("aria-label", nome)
    b.style.background = cor
    coresEl.append(b)
  })
  const tamEl = $("tamanhos")
  ;["Fino", "Médio", "Grosso"].forEach((nome, i) => {
    const d = 4 + i * 5
    const b = botao({ className: "tam", title: nome, onclick: () => usar({ w: i }) }, `<i style="width:${d}px;height:${d}px"></i>`)
    b.setAttribute("aria-label", nome)
    tamEl.append(b)
  })
  /** Picks a tool, a colour, a size or the letters: for what's drawn next, and for what's chosen or being typed now. */
  function usar(mudou) {
    if (mudou.t) {
      if (mudou.t !== "x" && atual?.t === "x") terminarTexto(true)
      if (mudou.t === "g") escolher([])
    }
    Object.assign(ferramenta, mudou)
    if (!mudou.t) {
      if (atual?.t === "x") {
        // a size picked is that size, whatever it had been pulled to
        atual = comEstilo(atual, mudou)
        porCampo()
        enviarAtual()
      } else mudarEscolhidos((t) => comEstilo(t, mudou))
    }
    mostrarOpcoes()
    sujo = true
  }
  function comEstilo(t, mudou) {
    const n = { ...t }
    if (t.t === "i") return n
    if (mudou.c !== undefined) n.c = mudou.c
    if (mudou.fo !== undefined && t.t === "x") n.fo = mudou.fo
    if (mudou.w !== undefined) {
      n.w = mudou.w
      if (t.t === "x" && t.m) n.m = movido(t, emVolta(...levar(t.m, t.p[0], t.p[1]), 1 / escalaDe(t.m))).m
    }
    return n
  }
  function mostrarOpcoes() {
    const alvos = atual?.t === "x" ? [atual] : objetos()
    const marcar = (e, sim) => e.setAttribute("aria-pressed", String(sim))
    ;[...ferrEl.children].forEach((b, i) => marcar(b, FERRAMENTAS[i].id === ferramenta.t))
    const igual = (chave, padrao) => {
      const comTinta = alvos.filter((t) => t.t !== "i")
      if (!comTinta.length) return alvos.length ? null : padrao
      const v = new Set(comTinta.map((t) => t[chave] ?? 0))
      return v.size === 1 ? [...v][0] : null
    }
    const c = igual("c", ferramenta.c), w = igual("w", ferramenta.w)
    ;[...coresEl.children].forEach((b, i) => marcar(b, i === c))
    ;[...tamEl.children].forEach((b, i) => marcar(b, i === w))
    $("desfazer").disabled = !passado.length
    $("refazer").disabled = !futuro.length
    for (const id of ["menor", "maior"]) $(id).disabled = !alvos.length
    for (const id of ["duplicar", "apagar"]) $(id).disabled = !escolhidos.size
    const textos = alvos.filter((t) => t.t === "x")
    const so = alvos.length === 1 ? comoEsta(alvos[0]) : null
    $("medida").textContent = !so ? "" : so.t === "x" ? String(Math.round(tamanhoDoTexto(so) * escalaDe(so.m))) : `${Math.round(escalaDe(so.m) * 100)}%`
    $("letra").disabled = !(textos.length || ferramenta.t === "x")
    const fo = textos.length ? (textos[0].fo ?? 0) : ferramenta.fo
    $("letra").textContent = FONTES[fo]
    $("letra").onclick = () => usar({ fo: fo ? 0 : 1 })
    $("dica").textContent =
      atual?.t === "x"
        ? "Enter termina, Shift+Enter pula linha, Esc desiste."
        : escolhidos.size
          ? "Arrasta pra mover, puxa a quina ou gira a roda do mouse pra mudar o tamanho, a bolinha pra girar. Setas empurram, Delete apaga."
          : {
              v: "Clica numa coisa pra pegar, ou arrasta em volta de várias. Dois cliques num texto pra reescrever. Ctrl+V cola imagem.",
              g: "Segura o botão e desenha. Com Shift, uma linha reta.",
              x: "Clica onde começa, ou num texto pra reescrever.",
            }[ferramenta.t] ?? "Arrasta de um canto ao outro. Com Shift, sai certinho."
  }
  $("desfazer").addEventListener("click", desfazer)
  $("refazer").addEventListener("click", refazer)
  $("menor").addEventListener("click", () => crescer(1 / 1.15))
  $("maior").addEventListener("click", () => crescer(1.15))
  $("duplicar").addEventListener("click", duplicar)
  $("apagar").addEventListener("click", apagar)
  mostrarOpcoes()

  // The board's keys, only while it's on screen and never while a field is being typed in (a login has G, A, T…).
  addEventListener("keydown", (ev) => {
    if (!aberto() || /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target?.tagName ?? "")) return
    const k = ev.key.toLowerCase()
    const setas = { arrowleft: [-1, 0], arrowright: [1, 0], arrowup: [0, -1], arrowdown: [0, 1] }[k]
    if (ev.ctrlKey || ev.metaKey) {
      if (k === "y" || (k === "z" && ev.shiftKey)) refazer()
      else if (k === "z") desfazer()
      else if (k === "d") duplicar()
      else if (k === "a") {
        usar({ t: "v" })
        escolher(desenho.tracos.filter((t) => t.t !== "a").map((t) => t.i))
      } else return
      return ev.preventDefault()
    }
    if (ev.altKey || gesto) return
    const f = FERRAMENTAS.find((o) => o.tecla.toLowerCase() === k)
    if (f) usar({ t: f.id })
    else if (k >= "1" && k <= String(CORES.length) && k.length === 1) usar({ c: Number(k) - 1 })
    else if (escolhidos.size && setas && ev.target?.getAttribute?.("role") !== "tab") {
      const n = ev.shiftKey ? 40 : 6
      empurrar(setas[0] * n, setas[1] * n)
    } else if (escolhidos.size && (k === "delete" || k === "backspace")) apagar()
    else if (escolhidos.size && (k === "+" || k === "=")) crescer(1.15)
    else if (escolhidos.size && k === "-") crescer(1 / 1.15)
    else if (k === "escape") escolher([])
    else if (k === "enter" && escolhidos.size === 1 && objetos()[0]?.t === "x" && ev.target?.tagName !== "BUTTON") editarTexto(objetos()[0])
    else return
    ev.preventDefault()
  })
  // Another dock (or a reload elsewhere) changed the board: follow it.
  addEventListener("storage", (ev) => {
    if (ev.key !== CHAVES.lousa) return
    desenho = lerLousa()
    lousa.seguir(desenho.tracos)
    escolher(objetos().map((t) => t.i))
  })

  return {
    sujar: () => (sujo = true),
    redesenhar,
    limpar() {
      if (atual?.t === "x") terminarTexto(false)
      if (salvar([], { limpa: Date.now() })) escolher([])
    },
  }
}
