// The cinema's session, inside the world: the curtains, what's on the screen, the house lights, the sign on the closed
// velvet. It's the live's Cinema (public/stream/cinema.html) as a place: the same dock runs it (public/stream/cinema/
// painel.js), the live shows this room (televisao.js), and whoever walks in sees the same thing on the same screen.
//   const s = criarSessao({ sala, grande, mesa, panos, final, som })
//   s.aplicar(d, { tv, quieto })  the dock's word, `cinema:sessao` · null when nothing is on: one picks a recorded live
//   s.passo(dt, camera, eu)       `eu`: who is in the room, or null
import * as THREE from "three"
import { criarConteudo } from "/stream/cinema/tela.js"
import { sessaoPorId } from "/stream/cinema/sessoes.js"
import { fitaPorId } from "/stream/fitas/fitas.js"
import { conteudoPublico } from "../servidor/cinema.js"

export const CANAL = "muanlartins"
const L = 1408, A = 792 // the player's own size: the live's, pixel for pixel
const ABRE = 1.7 // seconds of curtain
const BORDA = 5.88, FRESTA = 0.415 // where each hangs from, and how much of it is left when it's gathered
const macio = (k) => k * k * (3 - 2 * k)

/** The sign, lit on the velvet. */
function letreiro() {
  const t = document.createElement("canvas"); t.width = 1400; t.height = 520
  const g = t.getContext("2d"), tex = new THREE.CanvasTexture(t); tex.colorSpace = THREE.NoColorSpace; tex.anisotropy = 8
  const k = { value: 0 }
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { t: { value: tex }, k }, vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "uniform sampler2D t; uniform float k; varying vec2 u; void main(){ vec4 c = texture2D(t, u); gl_FragColor = vec4(c.rgb / max(c.a, 0.001), c.a * k); }" })
  let dito = ""
  return {
    k, mat,
    escrever(cima, titulo, baixo) {
      if (dito === (dito = cima + titulo + baixo)) return
      const C = 40; g.clearRect(0, 0, 1400, 520); g.textAlign = "center"
      g.beginPath(); g.moveTo(C, 0); g.lineTo(1400, 0); g.lineTo(1400, 520 - C); g.lineTo(1400 - C, 520); g.lineTo(0, 520); g.lineTo(0, C); g.closePath(); g.fillStyle = "rgb(0 20 71 / .95)"; g.fill()
      g.strokeStyle = "#ffc845"; g.lineWidth = 5; g.beginPath(); g.moveTo(C + 10, 22); g.lineTo(1378, 22); g.lineTo(1378, 510 - C); g.lineTo(1390 - C, 498); g.lineTo(22, 498); g.lineTo(22, C + 10); g.closePath(); g.stroke()
      const caber = (texto, px, peso) => { do g.font = `${peso} ${px}px 'Space Grotesk', sans-serif`; while (g.measureText(texto).width > 1260 && (px -= 4) > 30) }
      g.fillStyle = "#ffc845"; caber(cima, 48, 500); g.fillText(cima, 700, 136)
      g.fillStyle = "#f4f5f7"; caber(titulo, 130, 600); g.fillText(titulo, 700, 290)
      g.fillStyle = "#c9d5ff"; caber(baixo, 50, 400); g.fillText(baixo, 700, 392)
      tex.needsUpdate = true
    },
  }
}

export function criarSessao({ sala, grande, mesa, panos, final, som }) {
  const { width: w, height: h } = grande.geometry.parameters
  const caixa = document.createElement("div"); caixa.className = "filme"; caixa.hidden = true; document.body.append(caixa)
  const placa = letreiro(), sinal = new THREE.Mesh(new THREE.PlaneGeometry(5.1, 1.894), placa.mat); sinal.position.set(0, 2.72, -4.5); sinal.renderOrder = 4; sinal.visible = false; sala.cena.add(sinal)
  let tv = null, d = null, sessao = null, etapa = null, conteudo = null, fita = null, pedido = null, minha = null // `minha`: the recorded live I picked, while nothing is on
  let aberta = 1, quer = 1, dentro = false, volume = 1, agito = 0, luz = -1, apagar = 0

  const proprio = () => { // what should be on this screen
    if (!d) return minha && { tipo: "youtube", valor: minha.video }
    const c = d.conteudo?.tipo ? d.conteudo : sessao.conteudo
    if (tv) return c
    const p = conteudoPublico(c, etapa)
    return p.tipo === "live" ? { tipo: "twitch", valor: CANAL } : p
  }
  const passando = () => (d ? etapa === "fita" || etapa === "conteudo" : Boolean(minha))
  function volumes() { conteudo?.volume(dentro && (d ? etapa === "conteudo" || (!tv && etapa === "fita") : Boolean(minha)) && (!tv || tv.noAr()) ? volume : 0) }
  /** Puts on the screen what belongs there; off it, when nobody is in the room, nothing is left running. */
  function montar() {
    const c = dentro || tv ? proprio() : null, chave = c ? `${c.tipo}:${String(c.valor ?? "").trim()}` : null
    if (chave !== (conteudo?.chave ?? null)) { conteudo?.destruir(); conteudo = c ? criarConteudo(caixa, c) : null }
    const def = tv && d ? fitaPorId(d.fita !== undefined ? d.fita : sessao.fita) : null
    if ((def?.id ?? null) !== (fita?.id ?? null)) {
      fita?.el.remove(); fita = null
      if (def) { const el = document.createElement("iframe"); el.className = "fita"; el.allow = "autoplay; keyboard-map"; el.src = `/stream/${def.url}${def.url.includes("?") ? "&" : "?"}embutido`; el.onload = () => [0, 1000, 3000, 6000].forEach((ms) => setTimeout(() => fita?.el === el && contarFita(true), ms)); caixa.append(el); fita = { id: def.id, el } }
    }
    const naFita = Boolean(fita) && etapa === "fita"
    fita?.el.classList.toggle("vista", naFita); caixa.classList.toggle("com-fita", naFita)
    // his browser: the screen is a hole OBS fills from under the page
    caixa.classList.toggle("clara", Boolean(tv) && conteudo?.tipo === "obs" && !naFita)
    volumes(); contarFita()
  }
  let fitaNoAr = null
  function contarFita(forcar = false) { if (!fita) return void (fitaNoAr = null); const sim = tv.noAr() && etapa === "fita" && tv.revelada(); if (sim === fitaNoAr && !forcar) return; fitaNoAr = sim; fita.el.contentWindow?.postMessage({ fita: "noAr", sim }, "*") }
  addEventListener("message", (e) => {
    if (!fita || e.source !== fita.el.contentWindow) return
    if (e.data?.fita === "pronta") contarFita(true)
    if (e.data?.fita === "fim" && etapa === "fita") tv.seguir()
  })
  const furar = (s) => { mesa.furo(s); final.furo(s); caixa.hidden = !s }

  const Q = new THREE.Vector3()
  /** The player laid exactly over the screen's four corners. */
  function encaixar(camera) {
    const p = []
    for (const [x, y] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { Q.set((x * w) / 2, (y * h) / 2, 0); grande.localToWorld(Q); Q.project(camera); if (Q.z > 1) return void (caixa.style.visibility = "hidden"); p.push([(Q.x * 0.5 + 0.5) * innerWidth, (0.5 - Q.y * 0.5) * innerHeight]) }
    const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = p, dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3, D = dx1 * dy2 - dx2 * dy1, g = (sx * dy2 - dx2 * sy) / D, i = (dx1 * sy - sx * dy1) / D
    caixa.style.visibility = "visible"
    caixa.style.transform = `matrix3d(${[(x1 - x0 + g * x1) / L, (y1 - y0 + g * y1) / L, 0, g / L, (x3 - x0 + i * x3) / A, (y3 - y0 + i * y3) / A, 0, i / A, 0, 0, 1, 0, x0, y0, 0, 1].map((n) => (Math.abs(n) < 1e-9 ? 0 : +n.toFixed(9))).join()})`
  }

  const r = {
    get etapa() { return etapa }, get sessao() { return sessao }, get aberta() { return aberta }, get noAr() { return Boolean(d) }, get conteudo() { return d ? (d.conteudo?.tipo ? d.conteudo : sessao.conteudo) : null }, get fita() { return fita?.id ?? null },
    /** Something is being watched: names and the rest get out of the way. */
    get passando() { return passando() && aberta > 0.5 },
    aplicar(novo, { televisao = tv, quieto = false } = {}) {
      tv = televisao; const antes = etapa, primeira = !d
      if (novo && pedido && novo.sessao === pedido.sessao && novo.etapa === pedido.etapa && novo.agito === pedido.agito && novo.fita === pedido.fita && JSON.stringify(novo.conteudo) === JSON.stringify(pedido.conteudo)) return
      pedido = novo; d = novo; sessao = novo ? sessaoPorId(novo.sessao) : null
      etapa = novo ? (novo.etapa === "fita" && tv && !fitaPorId(novo.fita !== undefined ? novo.fita : sessao.fita) ? "conteudo" : novo.etapa) : null
      if (novo) minha = null; else mesa.escrever("Em cartaz: as lives do canal", "Escolha uma e sente onde quiser")
      const abre = !d || passando() ? 1 : 0
      if (abre !== quer) { quer = abre; if (!quieto && dentro) som()?.tocar("cortina") }
      if (quieto) aberta = quer
      if (d && !quieto && dentro && antes !== etapa) { if (abre && antes !== "fita" && antes !== "conteudo") setTimeout(() => som()?.tocar("projetor"), 700); if (etapa === "intervalo") setTimeout(() => som()?.tocar("intervalo"), 900) }
      if (d) placa.escrever(etapa === "intervalo" ? "Intervalo" : "Em breve", etapa === "intervalo" ? "Já voltamos" : sessao.titulo, (etapa === "intervalo" ? sessao.titulo : sessao.subtitulo) ?? "")
      montar()
      const ag = Number(novo?.agito) || 0
      if (ag > agito) { if (!(primeira && quieto) && Date.now() - ag < 15000 && dentro) r.aoAgito?.(novo.agitoTime ?? null); agito = ag }
    },
    /** The recorded live one picks for oneself, while nothing is on for everybody. */
    passar(live) {
      if (d) return
      minha = live
      if (live) { const i = new Image(); i.crossOrigin = "anonymous"; i.onload = () => mesa.escrever(live.titulo, live.quando, i); i.src = `https://i.ytimg.com/vi/${live.video}/hqdefault.jpg`; mesa.escrever(live.titulo, live.quando) } else mesa.escrever("Em cartaz: as lives do canal", "Escolha uma e sente onde quiser")
      montar()
    },
    volume(v) { if (v === volume) return; volume = v; volumes() },
    ar() { volumes(); contarFita() },
    sair() { dentro = false; minha = null; montar(); furar(false) },
    passo(dt, camera, eu) {
      const estou = Boolean(eu); if (estou !== dentro) { dentro = estou; montar() }
      if (aberta !== quer) aberta = quer > aberta ? Math.min(1, aberta + dt / ABRE) : Math.max(0, aberta - dt / ABRE)
      const k = macio(aberta), s = 1 - (1 - FRESTA) * k
      panos.forEach((p, n) => { p.scale.x = s; p.position.x = (n ? 1 : -1) * BORDA * (1 - s) })
      // the sign comes on once they've met
      const acesa = d && quer === 0 && aberta < 0.12 ? 1 : 0; placa.k.value += (acesa - placa.k.value) * Math.min(1, dt * (acesa ? 4 : 12)); sinal.visible = placa.k.value > 0.01
      apagar += ((passando() ? 1 : 0) - apagar) * Math.min(1, dt * 1.6); if (Math.abs(apagar - luz) > 0.004) { luz = apagar; sala.penumbra(apagar); r.aoApagar?.() }
      const mostra = dentro && Boolean(conteudo) && aberta > 0
      furar(mostra); if (!mostra) return
      encaixar(camera)
      // Twitch's player stops when something is drawn over it, even something clear: with the curtains gathered it comes to
      // the front, on the live always (no head reaches the picture there), in the world once one is sitting down to watch
      const frente = conteudo.tipo === "twitch" && etapa !== "fita" && aberta === 1 && (Boolean(tv) || Boolean(eu?.sentado))
      if (frente !== caixa.classList.contains("frente")) { caixa.classList.toggle("frente", frente); if (frente) conteudo.tocar() }
    },
  }
  return r
}
