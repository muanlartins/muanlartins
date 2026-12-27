// Portais, ideia do nerixis. Only armed by the Filtros dock.
import { criarGesto, passagem, W } from "./gesto.js"
import { criarDesenho } from "./desenho.js"
import { criarSom } from "./som.js"

export const filtros = [{
  id: "portais", nome: "Portais", jogo: "Efeitos", rosto: "filtros/portais/icone.svg",
  acoes: [["par", "", "Abrir par"], ["colapso", "", "Engolir a cena"], ["voltar", "", "Voltar"], ["fechar", "", "Fechar tudo"]],
  teclas: { p: "par", b: "colapso", v: "voltar", escape: "fechar" },
  opcoes: [["portalEspelho", "Webcam espelhada"]],
  gestos: [
    ["Abrir", "Estende o indicador e o médio. Faz um círculo horário de cada lado."],
    ["Atravessar", "Desfaz o gesto e passa a mão de lado pelo centro do portal."],
    ["Buraco negro", "Gira no sentido anti-horário. No vazio, gira no horário pra voltar."],
  ],
}]

const meio = { x: W / 2, y: .5, r: .19 }
const vazio = 6.4
export async function criar(motor) {
  // Opt-in browser trial. No BroadcastChannel, scene changes or OBS events.
  if (motor.q?.get("destino") === "trovao") {
    const { criarTrovao } = await import("./trovao.js")
    return criarTrovao(motor)
  }
  const gesto = criarGesto(), som = criarSom(motor.sfx)
  const estado = {
    portais: [], pontos: gesto.pontos, sentido: 1, passagem: null,
    centro: meio, queda: -1, volta: -1,
  }
  let desenhar, canal, inicio, retorno, cena, espelhada, id, pulso, resposta, aberto, liberado, abertura
  const mapa = h => h.map(p => {
    const [u, v] = motor.toScreen(p.x, p.y)
    return { x: u * W, y: 1 - v }
  })
  function limpar() {
    if (id) canal?.postMessage({ tipo: "fim", id })
    inicio = retorno = id = null
    aberto = resposta = pulso = -Infinity
    liberado = false
    gesto.limpar()
    som.parar()
    Object.assign(estado, { portais: [], passagem: null, queda: -1, volta: -1, centro: meio })
  }
  function abrir(p, now) {
    if (inicio != null) {
      if (estado.queda >= vazio && retorno == null && p.horario) {
        retorno = now
        abertura = null
        estado.centro = p
        gesto.limpar()
      }
      return
    }
    if (!p.horario) {
      limpar()
      inicio = now
      estado.centro = p
      id = Date.now()
      canal?.postMessage({ tipo: "inicio", id })
      return
    }
    const par = estado.portais
    if (par.length === 2) return
    if (par.length && Math.hypot(par[0].x-p.x, par[0].y-p.y) < par[0].r+p.r) return
    par.push({ ...p, t: now })
    aberto = now
    liberado = false
  }
  function acao(nome, now) {
    if (nome === "fechar") limpar()
    if (nome === "par") {
      limpar()
      const jogo = cena === "Jogo", dx = jogo ? .27 : .51
      for (const s of [-1, 1]) abrir({ ...meio, x: meio.x+s*dx, r: jogo ? .151 : .205, horario: true }, now)
    }
    if (nome === "colapso") abrir({ ...meio, horario: false }, now)
    if (nome === "voltar" && inicio != null) abrir({ ...meio, horario: true }, now)
  }
  return {
    estado: { filtroPortais: estado }, acao,
    ligar() {
      if (canal) return
      limpar()
      canal = new BroadcastChannel("filtros:portais")
      canal.onmessage = ({ data }) => {
        if (data.tipo === "exibindo" && data.id === id) resposta = performance.now()
      }
    },
    desligar() {
      limpar()
      canal?.close()
      canal = null
    },
    opcoes(o) {
      espelhada = !!o.portalEspelho
      if (canal && cena && cena !== o.cenaPortais) limpar()
      cena = o.cenaPortais
      if (o.mudo) som.parar()
    },
    quer() {
      const par = estado.portais.length === 2
      return { maos: true, corpo: par, ombros: par, fundo: par }
    },
    maos({ landmarks = [] }, now) {
      if (inicio != null && (estado.queda < vazio || retorno != null)) return
      const p = gesto.ler(landmarks.map(mapa), now, espelhada)
      if (p) abrir(p, now)
      return p ? (p.horario ? " horário" : " anti-horário") : ""
    },
    atualizar(now) {
      gesto.expirar(now)
      const pts = gesto.pontos
      let area = 0
      for (let i = 2; i < pts.length; i++) {
        const [a, b, c] = [pts[0], pts[i-1], pts[i]]
        area += (b.x-a.x)*(c.y-a.y) - (b.y-a.y)*(c.x-a.x)
      }
      estado.sentido = area * (espelhada ? 1 : -1) < -.003 ? -1 : 1
      if (inicio != null) {
        estado.queda = (now-inicio)/1000
        if (retorno != null) {
          estado.volta = (now-retorno)/1000
          // The window opens on its own. Pulling the hands apart can open
          // it faster, without ever getting stuck on a missed landmark.
          if (motor.lastHands.length === 2) {
            const [a, b] = motor.lastHands.map(h => mapa(h)[9])
            const distancia = Math.hypot(a.x - b.x, a.y - b.y)
            abertura ??= distancia
            const puxar = Math.max(0, distancia - abertura) * 2.7
            if (puxar > estado.volta) {
              retorno = now - puxar * 1000
              estado.volta = puxar
            }
          }
          if (estado.volta > 2.2) return limpar()
        }
        // Pulses let the overlay clear itself if the camera page disappears.
        if (now-pulso >= (pts.length || retorno != null ? 32 : 180)) {
          pulso = now
          canal?.postMessage({ tipo: "pulso", id, centro: estado.centro, queda: estado.queda, volta: estado.volta,
            pontos: pts.map(({ x, y }) => ({ x, y })), sentido: estado.sentido })
        }
        som.soar(retorno != null ? "abrir" : estado.queda < vazio ? "colapso" : pts.length ? "traco" : "vazio")
      } else {
        if (!pts.length && now-aberto > 370) liberado = true
        estado.passagem = liberado && !pts.length && estado.portais.length === 2
          ? passagem(estado.portais, motor.lastHands.map(mapa), estado.passagem) : null
        som.soar(pts.length ? "traco" : now-aberto < 1060 ? "abrir" : null)
      }
    },
    desenhar(fase, r) {
      if (fase !== "frente") return
      const now = performance.now()
      if (inicio != null ? now-resposta < 1200 : !gesto.pontos.length && !estado.portais.length) return
      desenhar ??= criarDesenho(motor)
      desenhar(r, estado, now)
    },
    hud: () => inicio != null ? (estado.queda < vazio ? "colapso" : "vazio") : estado.portais.length + "/2 portais",
  }
}
