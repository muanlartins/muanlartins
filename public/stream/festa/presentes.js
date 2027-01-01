// The birthday's gifts (festa/aniversario.js; Luan, 2027-01-01: "abrir os presentes, com aleatoriedade e raridade"):
// each `!presente` leaves its box on the mat with something in it already drawn (sorteio.js) and the giver's card, if
// they wrote one; after the cake whoever it's for comes round the table and opens them one by one on a stand, the best
// of the night last. What comes out stays on the mat, and the best one on the stand, until the set is taken down.
//
// criarPresentes({ cena, gente, mundo, som, faiscas, confete }) → { ligar(cenario), por(dado, { ja }), limpar(),
//   comecar(t, dados), atualizar(t, dt) → { escuro, centro, fim, corte }, seguinte(t), desenhar(hud, t, h), … }
// A gift's `dado` is what the birthday keeps: { login, item, recado, id (the chat line's), aberto }.
import * as THREE from "three"
import { RARIDADES, ITENS, ordemDeAbrir, duracoes } from "./sorteio.js"
import { PRESENTES as T, ANIVERSARIO } from "./textos.js"

const suave = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : x * x * (3 - 2 * x))
const mola = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 + 2.7 * (x - 1) ** 3 + 1.7 * (x - 1) ** 2)
const acaso = (a, b) => a + Math.random() * (b - a)

// in the set's own floor plan: the stand, and where its opener stands beside it, both before the cake's table
export const PEDESTAL = [-0.42, 1.14]
export const QUEM_ABRE = [0.42, 1.02]
// out from behind the table by the gap before the popcorn cart
export const VOLTA_DA_MESA = [[1.45, -0.95], [2.12, -0.62], [2.12, 0.7], [1.5, 1.1]]
const TAPETE = [-2.75, 0.85]
const NO_ALTO = 0.5 // how far over the stand what's inside floats (m)
const INTRO = 4.6 // the title, and the walk round the table

function raios() {
  const c = document.createElement("canvas")
  c.width = c.height = 256
  const g = c.getContext("2d")
  g.translate(128, 128)
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2, l = 0.09 + (i % 3) * 0.035
    const gr = g.createRadialGradient(0, 0, 10, 0, 0, 126)
    gr.addColorStop(0, "rgba(255,255,255,0.75)")
    gr.addColorStop(1, "rgba(255,255,255,0)")
    g.fillStyle = gr
    g.beginPath()
    g.moveTo(0, 0)
    g.arc(0, 0, 126, a - l, a + l)
    g.fill()
  }
  return new THREE.CanvasTexture(c)
}
function clarao() {
  const c = document.createElement("canvas")
  c.width = c.height = 128
  const g = c.getContext("2d"), r = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  r.addColorStop(0, "rgba(255,255,255,0.95)")
  r.addColorStop(0.3, "rgba(255,255,255,0.45)")
  r.addColorStop(1, "rgba(255,255,255,0)")
  g.fillStyle = r
  g.fillRect(0, 0, 128, 128)
  return new THREE.CanvasTexture(c)
}

export function criarPresentes({ cena, gente, mundo, som, faiscas, confete }) {
  let pecas = null // the set's moulds: caixa_n, tampa_n, item_x
  let pedestal = null
  const caixas = [] // on the mat or opened: { dado, g, caixa, tampa, item, de, para, desde, pousou, aberta }
  let show = null // the opening: { fila, dur, i, desde, … }
  const luz = (mapa) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: mapa, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0 }))
    s.visible = false
    cena.add(s)
    return s
  }
  let raio = null, halo = null
  const cor = new THREE.Color()

  function ligar(cenario) {
    pecas = cenario.moldes
    pedestal = cenario.pecas.pedestal ?? null
    raio ??= luz(raios())
    halo ??= luz(clarao())
  }
  const ALTO = () => (pedestal ? 0.42 : 0.02)
  const topo = (y = 0) => mundo(...PEDESTAL, ALTO() + y)

  // a box comes to the mat from whoever brings it (or is there already: the scene opened again)
  function por(dado, { ja = false } = {}) {
    if (!pecas || caixas.length >= 40) return
    const i = caixas.length
    const g = new THREE.Group()
    const inteira = !pecas[`caixa_${i % 4}`]
    const caixa = pecas[inteira ? `presente_${i % 4}` : `caixa_${i % 4}`].clone()
    caixa.visible = true
    g.add(caixa)
    const tampa = inteira ? null : pecas[`tampa_${i % 4}`].clone()
    if (tampa) {
      tampa.visible = true
      tampa.position.set(0, 0, 0)
      g.add(tampa)
    }
    caixa.position.set(0, 0, 0)
    // in a spiral, a second layer over it once it's full
    const camada = Math.floor(i / 16), k = i % 16
    const r = k ? 0.19 * Math.sqrt(k) * (camada ? 0.8 : 1) : 0, ang = k * 2.4 + camada
    const para = mundo(TAPETE[0] + Math.sin(ang) * r, TAPETE[1] + Math.cos(ang) * r, 0.02 + camada * 0.27)
    g.rotation.y = ang * 1.7
    g.scale.setScalar(0.86)
    const p = gente.pessoas.get(dado.login)
    const de = p ? new THREE.Vector3(p.x, p.y + 1.5, p.z) : para.clone().add(new THREE.Vector3(0, 3, 0))
    const c = { dado, g, caixa, tampa, item: null, de, para, giro: g.rotation.y, desde: ja ? -99 : performance.now() / 1000, pousou: ja, aberta: false }
    g.position.copy(ja ? para : de)
    cena.add(g)
    caixas.push(c)
    if (dado.aberto) {
      tirarDaCaixa(c)
      guardarNoTapete(c)
    } else if (!ja) som.voo()
  }
  function tirarDaCaixa(c) {
    const molde = pecas[`item_${c.dado.item}`]
    c.aberta = true
    if (!molde) return
    c.item = molde.clone()
    c.item.visible = true
    c.item.rotation.set(0, Math.PI, 0)
    cena.add(c.item)
  }
  function guardarNoTapete(c) {
    c.g.visible = false
    if (!c.item) return
    c.item.position.copy(c.para)
    c.item.scale.setScalar(0.82)
    c.item.rotation.set(0, Math.PI + acaso(-0.5, 0.5), 0)
  }
  function limpar() {
    for (const c of caixas.splice(0)) c.g.removeFromParent(), c.item?.removeFromParent()
    if (pedestal) pedestal.visible = false
    parar()
  }
  function parar() {
    show = null
    if (raio) raio.visible = halo.visible = false
  }

  function comecar(t) {
    const fechadas = caixas.filter((c) => !c.dado.aberto)
    const ordem = ordemDeAbrir(fechadas.map((c) => c.dado))
    const fila = ordem.map((d) => fechadas.find((c) => c.dado === d))
    show = { fila, dur: duracoes(ordem), i: -1, desde: t, inicio: t, fez: new Set() }
    if (pedestal) {
      pedestal.visible = true
      pedestal.position.set(PEDESTAL[0], 0, PEDESTAL[1])
    }
    return fila.length
  }
  const atual = () => (show && show.i >= 0 ? show.fila[show.i] : null)
  // once per gift
  const vez = (nome) => (show.fez.has(nome) ? false : !!show.fez.add(nome))
  // when its lid goes: a drum roll first for the rare ones and the last, when there's time for it
  const abreEm = (c, D) => (rufa(c, D) ? 3.95 : Math.min(2.3, D * 0.42))
  const rufa = (c, D) => D >= 7 && (ITENS[c.dado.item] >= 4 || show.i === show.fila.length - 1)

  function passar(t) {
    const c = atual()
    if (c) {
      // whatever it was still doing, done
      if (!c.aberta) tirarDaCaixa(c)
      c.dado.aberto = true
      if (show.i < show.fila.length - 1) c.saindo = { t, de: c.item?.position.clone(), escala: c.item?.scale.x ?? 1 }
      else if (c.item) c.trono = true
      c.g.visible = false
    }
    show.i++
    show.desde = t
    show.fez.clear()
    return show.i < show.fila.length
  }

  const E = new THREE.Vector3()
  function atualizar(t, dt) {
    // the ones in the air to the mat
    for (const c of caixas) {
      if (!c.pousou) {
        const e = Math.min(1, (t - c.desde) / 1.3)
        c.g.position.lerpVectors(c.de, c.para, suave(e))
        c.g.position.y += Math.sin(e * Math.PI) * 1.3
        if (e >= 1) {
          c.pousou = true
          som.pousar()
          faiscas.soltar(c.para.clone().add(E.set(0, 0.3, 0)), 14, 1.6, 0.8, 0.6)
        }
      }
      // the opened ones, from the stand to the mat
      if (c.saindo && c.item) {
        const e = Math.min(1, (t - c.saindo.t) / 0.9)
        c.item.position.lerpVectors(c.saindo.de, c.para, suave(e))
        c.item.position.y += Math.sin(e * Math.PI) * 0.7
        c.item.scale.setScalar(c.saindo.escala + (0.82 - c.saindo.escala) * e)
        if (e >= 1) c.saindo = null, guardarNoTapete(c)
      }
      // the best of the night turns on the stand
      if (c.trono && !show && c.item) {
        c.item.rotation.y += dt * 0.5
        c.item.position.lerp(topo(0.0), Math.min(1, dt * 3))
      }
    }
    if (!show) return null
    const saida = { escuro: 0, centro: topo(0.55), fim: false, corte: null }
    if (show.i < 0) {
      if (t - show.inicio < INTRO) return saida
      saida.corte = passar(t) ? 1 : null
      if (!saida.corte) return (parar(), { ...saida, fim: true })
    }
    let c = atual(), D = show.dur[show.i], k = t - show.desde
    if (k > D) {
      if (!passar(t)) return (parar(), { ...saida, fim: true })
      c = atual()
      D = show.dur[show.i]
      k = 0
      saida.corte = show.i === show.fila.length - 1 ? 4 : 1 + (show.i % 3)
    }
    const rar = ITENS[c.dado.item], abre = abreEm(c, D), grande = rar >= 4
    const CHEGA = Math.min(0.75, D * 0.2)
    const dele = gente.pessoas.get(c.dado.login)
    if (vez("sai")) {
      c.deOnde = c.g.position.clone()
      som.voo()
      show.reage = null
      gente.rosto = "alegre"
    }
    // over to the stand
    if (k < CHEGA) {
      const e = suave(k / CHEGA)
      c.g.position.lerpVectors(c.deOnde, topo(), e)
      c.g.position.y += Math.sin(e * Math.PI) * 0.8
      c.g.rotation.y = c.giro + (Math.PI - c.giro) * e
      c.g.scale.setScalar(0.86 + 0.24 * e)
    } else if (!c.aberta) {
      if (vez("pousa")) {
        som.pousar()
        if (dele) gente.pular(dele, t, 0.25)
        if (rufa(c, D)) som.tocar("rufo", { vol: 0.9 })
      }
      // it shakes, more and more; the light in it runs through the rarities, slower and slower, and never tells
      const u = Math.min(1, (k - CHEGA) / (abre - CHEGA))
      const treme = u * u * 0.055
      c.g.position.copy(topo(Math.abs(Math.sin(k * 15)) * treme * 0.6))
      c.g.rotation.set(Math.sin(k * 41) * treme, Math.PI + Math.sin(k * 33) * treme, Math.sin(k * 37) * treme)
      if (c.tampa) c.tampa.position.y = Math.abs(Math.sin(k * 23)) * treme * 0.5
      const roda = RARIDADES[Math.floor(11 * Math.sqrt(u) * 2) % RARIDADES.length]
      brilhar(roda.cor, 0.15 + u * 0.75, 0.5 + u * 0.6, 0, c.g.position.clone().add(E.set(0, 0.3, 0)))
      if (grande && u > 0.1) saida.escuro = 1
      if (k > abre - 0.45 && vez("rasga")) som.tocar("papel", { vol: 0.8, some: 1.6 })
      if (k >= abre) {
        tirarDaCaixa(c)
        c.abriu = t
        reagir(t, c, rar, dele)
      }
    }
    if (c.aberta && c.abriu) {
      const u = t - c.abriu
      const q = u / Math.min(0.7, D * 0.2)
      // the lid flies off and the box sinks as the thing comes up, turning to the camera
      if (c.tampa) {
        c.tampa.position.set(u * 0.9, u * 2.6 - u * u * 4.2, -u * 1.5)
        c.tampa.rotation.set(-u * 5, u * 2, u * 3)
        c.tampa.visible = u < 1.1
      }
      c.caixa.scale.setScalar(Math.max(0.001, 1 - suave((u - 0.25) / 0.5)))
      c.caixa.visible = u < 0.75
      if (c.item) {
        const e = mola(Math.min(1, q))
        const fica = show.i === show.fila.length - 1 ? suave((k - (D - 1)) / 1) : 0
        c.item.position.copy(topo(0.1 + (NO_ALTO - 0.1) * e * (1 - fica) - 0.1 * fica + Math.sin(u * 2) * 0.02 * (1 - fica)))
        c.item.scale.setScalar(Math.max(0.001, e * (1.45 - 0.35 * fica)))
        c.item.rotation.set(0, Math.PI + (1 - suave(q)) * 7 + Math.sin(u * 0.9) * 0.55, 0)
      }
      const some = suave((D - k) / 0.6)
      brilhar(RARIDADES[rar].cor, (0.55 + 0.09 * rar) * some, 1.5 + rar * 0.22, t * 0.35, topo(NO_ALTO + 0.25))
      if (grande) saida.escuro = u < 0.9 ? 1 : 0
      if (grande && u > 0.9 && vez("chuva")) for (const s of [-1, 1]) confete.canhao(mundo(s * 2.3, -0.9, 0.4), new THREE.Vector3(s * 0.28, 1, -0.42), rar === 5 ? 200 : 110, 9.5, t)
      if (rar === 5 && u < 3 && Math.floor(u / 0.35) !== show.pinga) {
        show.pinga = Math.floor(u / 0.35)
        faiscas.soltar(topo(0.1), 26, 3, 0.5, 1)
      }
    }
    return saida
  }
  // the light behind it: rays and a glow of a colour, strongest at 1
  function brilhar(c, forca, tam, giro, onde) {
    cor.set(c)
    for (const s of [raio, halo]) {
      s.visible = forca > 0.01
      s.material.color.copy(cor)
      s.position.copy(onde)
      s.position.z += 0.52 // behind it and whoever opens it, short of the table
    }
    raio.material.opacity = Math.min(1, forca) * (giro ? 0.9 : 0.35)
    raio.material.rotation = giro
    raio.scale.setScalar(tam * 1.5)
    halo.material.opacity = Math.min(1, forca) * 0.5
    halo.scale.setScalar(tam)
  }
  // the room, by how rare it is: a laugh at socks, a gasp and everybody off the ground at the Mercado Negro
  function reagir(t, c, rar, dele) {
    const ultimo = show.i === show.fila.length - 1
    faiscas.soltar(topo(0.3), 20 + rar * 14, 1.8 + rar * 0.25, 0.8, 0.9)
    som.plim(rar + 1)
    const sons = [
      [["risada", 0.7]],
      [[show.i % 2 ? "oooh" : "aaah", 0.7]],
      [["oooh", 0.8], ["farra-palmas", 0.3, 0.7]],
      [["farra-yay", 0.6], ["farra-assobio", 0.35, 0.3]],
      [["susto", 0.7], ["farra-gritos", 0.6, 0.9], ["lingua-3", 0.5, 1.2]],
      [["susto", 0.8], ["farra-multidao", 0.7, 0.9], ["farra-gritos", 0.6, 1], ["lingua-2", 0.5, 1.3]],
    ][rar]
    som.farra(sons)
    if (ultimo || rar === 5) som.tocar("ovacao", { vol: 0.45, some: 5, atraso: 0.9 })
    show.reage = ["risada", "em_pe|palma", "em_pe|palmas", "comemora|palmas_no_alto", "comemora|punhos", "comemora|palmas_no_alto"][rar]
    gente.rosto = rar >= 3 ? "grito" : "alegre"
    gente.reunidos().forEach((p, i) => {
      if (p === dele) gente.pular(p, t + 0.1, 0.34)
      else if (rar >= 4 || (rar >= 2 && (i + show.i) % 3 === 0)) gente.pular(p, t + Math.random() * 0.25, rar >= 4 ? 0.32 : 0.18)
    })
  }

  // ---------- the screen ----------
  function desenhar(hud, t, { W, H, placa, naTela, OURO, NAVY, PAPEL, contorno }) {
    const pos = {}
    // a gift's name from its flight until a while after it lands: each over the one before, never on it
    const postas = []
    for (const c of caixas) {
      if (t - c.desde > 6) continue
      naTela(E.copy(c.g.position).add(new THREE.Vector3(0, 0.55, 0)), pos)
      for (const o of postas) if (Math.abs(o.x - pos.x) < 330 && Math.abs(o.y - pos.y) < 42) pos.y = o.y - 42
      postas.push({ x: pos.x, y: pos.y })
      if (!pos.atras) placa(ANIVERSARIO.presenteDe.replace("{nome}", c.dado.login), pos.x, pos.y, { tam: 22, fundo: OURO, tinta: NAVY, peso: 700 })
    }
    if (!show) return
    hud.save()
    hud.textAlign = "center"
    hud.textBaseline = "middle"
    if (show.i < 0) {
      const k = t - show.inicio
      hud.globalAlpha = Math.min(1, k / 0.4, Math.max(0, INTRO - k) / 0.5)
      contorno(T.titulo, W / 2, H * 0.86, 84, OURO)
      hud.restore()
      return
    }
    const c = atual()
    if (!c) return void hud.restore()
    const k = t - show.desde, D = show.dur[show.i], r = RARIDADES[ITENS[c.dado.item]]
    const sai = Math.min(1, Math.max(0, D - k) / 0.35)
    const conta = T.conta(show.i + 1, show.fila.length)
    hud.font = "600 26px 'Space Grotesk', sans-serif"
    const wc = hud.measureText(conta).width + 44
    hud.fillStyle = "rgba(0,20,71,0.86)"
    hud.beginPath()
    hud.roundRect(W / 2 - wc / 2, 40, wc, 50, 14)
    hud.fill()
    hud.fillStyle = PAPEL
    hud.fillText(conta, W / 2, 66)
    if (c.dado.recado) cartao(hud, c.dado, Math.min(1, k / 0.45), sai, { NAVY, PAPEL, OURO })
    if (!c.abriu) {
      naTela(topo(0.72), pos)
      hud.globalAlpha = Math.min(1, k / 0.3)
      placa(ANIVERSARIO.presenteDe.replace("{nome}", c.dado.login), pos.x, pos.y, { tam: 30, fundo: OURO, tinta: NAVY, peso: 700 })
    } else {
      // what it is, how rare, from whom
      const u = t - c.abriu
      const e = mola(Math.min(1, u / 0.4))
      hud.globalAlpha = Math.min(1, u / 0.15) * sai
      hud.translate(W / 2, H * 0.815)
      hud.scale(0.7 + 0.3 * e, 0.7 + 0.3 * e)
      const nome = T.itens[c.dado.item], selo = T.raridades[r.id]
      hud.font = "700 32px 'Space Grotesk', sans-serif"
      const ws = hud.measureText(selo).width + 52
      hud.fillStyle = NAVY
      hud.beginPath()
      hud.roundRect(-ws / 2 - 5, -93, ws + 10, 60, 16)
      hud.fill()
      hud.fillStyle = r.cor
      hud.beginPath()
      hud.roundRect(-ws / 2, -88, ws, 50, 12)
      hud.fill()
      hud.fillStyle = NAVY
      hud.fillText(selo, 0, -61)
      let tam = 88
      hud.font = `700 ${tam}px 'Space Grotesk', sans-serif`
      const wn = hud.measureText(nome).width
      if (wn > W * 0.8) tam *= (W * 0.8) / wn
      contorno(nome, 0, 20, tam, PAPEL)
      contorno(T.de.replace("{nome}", c.dado.login), 0, 94, 42, OURO)
    }
    hud.restore()
  }
  // the card that came with it: paper, a little askew, on the left
  function cartao(hud, { login, recado }, entra, sai, { NAVY, PAPEL, OURO }) {
    const w = 500, x = 70, pad = 36
    hud.save()
    hud.font = "500 36px 'Space Grotesk', sans-serif"
    const linhas = []
    for (const p of recado.split(" ")) {
      // a word longer than the card is broken
      let resto = p
      while (resto) {
        const l = linhas.length ? linhas[linhas.length - 1] : ""
        const junto = l ? `${l} ${resto}` : resto
        if (l && hud.measureText(junto).width <= w - pad * 2) { linhas[linhas.length - 1] = junto; break }
        if (hud.measureText(resto).width <= w - pad * 2) { linhas.push(resto); break }
        let n = resto.length
        while (n > 1 && hud.measureText(resto.slice(0, n)).width > w - pad * 2) n--
        linhas.push(resto.slice(0, n))
        resto = resto.slice(n)
      }
    }
    const alt = pad * 2 + linhas.length * 46 + 54
    hud.globalAlpha = entra * sai
    hud.translate(x + w / 2 - (1 - suave(entra)) * 200, 400)
    hud.rotate(-0.03)
    hud.shadowColor = "rgba(0,0,0,0.35)"
    hud.shadowBlur = 24
    hud.shadowOffsetY = 8
    hud.fillStyle = PAPEL
    hud.beginPath()
    hud.roundRect(-w / 2, -alt / 2, w, alt, 10)
    hud.fill()
    hud.shadowColor = "transparent"
    hud.fillStyle = OURO
    hud.fillRect(-w / 2, -alt / 2 + 14, w, 6)
    hud.textAlign = "left"
    hud.fillStyle = NAVY
    linhas.forEach((l, i) => hud.fillText(l, -w / 2 + pad, -alt / 2 + pad + 32 + i * 46))
    hud.textAlign = "right"
    hud.font = "700 32px 'Space Grotesk', sans-serif"
    hud.fillStyle = "#002fa7"
    hud.fillText(T.recado.replace("{nome}", login), w / 2 - pad, alt / 2 - pad)
    hud.restore()
  }

  return {
    ligar, por, limpar, parar, comecar, atualizar, desenhar,
    /** On to the next one now (the dock's). */
    seguinte(t) { if (show && show.i >= 0) show.desde = Math.min(show.desde, t - show.dur[show.i] - 0.01) },
    /** What the one opening them does: the clip and the hands for what just came out, or null. */
    get reage() { return show && atual()?.abriu ? show.reage : null },
    get abrindo() { return show ? { i: show.i + 1, de: show.fila.length } : null },
    melhor: () => caixas.filter((c) => c.dado.aberto).reduce((m, c) => (!m || ITENS[c.dado.item] > ITENS[m] ? c.dado.item : m), null),
  }
}
