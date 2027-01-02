// The world on the live: a page for OBS (ilha.html?menu&cena=cinema) that shows one place of it with the live's own framing,
// run by the docks the live already has. It only watches: to the world's server it's a visitor nobody sees.
//
// Cinema: the same picture as public/stream/cinema.html, so OBS's scene stays as it is and only the source's address
// changes. The screen falls exactly on (32, 32), 1408×792, where OBS puts his browser under the page ("Cinema · Janela");
// the camera's frame is at (1472, 32), 416×234; the heads stay under the screen's edge. It reads and writes what the page
// it replaces did: `cinema:sessao` (the dock's word), `cinema:estado` (what's on, for the dock), `fita:*`.
//   #mundo=<key>   the server's own key (MUNDO_ADMIN_CHAVE): passes what's on to whoever is in the world. As OBS's
//                  password in the other pages, it goes after the # so no server sees it in an address.
import * as THREE from "three"
import { sessaoPublica } from "../servidor/cinema.js"
import { sessaoPorId } from "/stream/cinema/sessoes.js"
import { criarPlateiaDaLive } from "./plateia.js"

const LER = "cinema:sessao", ESTADO = "cinema:estado"
const ler = (k) => { try { return JSON.parse(localStorage.getItem(k) ?? "null") } catch { return null } }
export const QUADROS = {
  // `tela`: where the screen goes, of 1920×1080 · `olho`: the eye, in metres, in the room, far back so the whole audience is in the picture (`frente`: nothing nearer than that shows)
  cinema: { tela: [32, 32, 1408, 792], olho: [0.75, 2.75, 17], frente: 5.4, buraco: [1472, 32, 416, 234] },
}
/** What's known of the live from outside OBS and in it: public/stream/stream.js, a plain script. */
const daLive = () => new Promise((ok, no) => { if (window.noArDa) return ok(); const s = document.createElement("script"); s.src = "/stream/stream.js"; s.onload = ok; s.onerror = no; document.head.append(s) })

export async function criarTelevisao({ nome, cenas, q, porta = null, som, agitar, plateia }) {
  const Q = QUADROS[nome], lugar = cenas.por[nome]; if (!Q) throw Error(`Não há cena "${nome}" pra live ainda.`)
  const chave = new URLSearchParams(location.hash.slice(1)).get("mundo")
  await daLive()
  const ar = window.noArDa(new RegExp(nome, "i"), () => { sessao?.ar(); publicar(true); daTwitch?.ar() }), carga = window.carga(ar).passo("Abrindo o cinema", 0.1)
  document.body.classList.add("so-camera", "na-live")
  const moldura = document.createElement("div"); moldura.className = "live"
  const [bx, by, bw, bh] = Q.buraco
  moldura.innerHTML = `<div class="hole" style="position:absolute;left:${bx}px;top:${by}px;width:${bw}px;height:${bh}px"></div><section class="sessao"><small></small><h2></h2><p></p><b class="num"></b><span></span></section>`
  document.body.append(moldura); window.frame?.(moldura.querySelector(".hole"))
  const escala = () => (moldura.style.transform = `scale(${innerWidth / 1920})`); escala(); addEventListener("resize", escala)

  const interior = await cenas.buscar(lugar); if (!interior) throw Error("A sala não carregou.")
  const sessao = interior.sessao, [ox, oy, oz] = lugar.origem
  const t0 = performance.now(); let pronta = 0
  const tv = {
    noAr: () => ar.sim, revelada: () => pronta && performance.now() - pronta > 1500,
    /** The tape is over: on to the content, told to the dock as if it had moved it itself. */
    seguir() { const g = ler(LER) ?? {}; localStorage.setItem(LER, JSON.stringify({ ...g, sessao: g.sessao ?? sessao.sessao.id, etapa: "conteudo", em: Date.now() })); aplicar() },
  }
  function desejado() {
    const d = ler(LER) ?? {}
    for (const k of ["sessao", "etapa"]) if (q.get(k)) d[k] = q.get(k)
    if (q.get("conteudo")) { const [tipo, ...v] = q.get("conteudo").split(":"); d.conteudo = { tipo, valor: v.join(":") } }
    return { ...d, sessao: sessaoPorId(d.sessao).id, etapa: ["antes", "fita", "conteudo", "intervalo"].includes(d.etapa) ? d.etapa : "antes" }
  }
  function aplicar(quieto = false) { sessao.aplicar(desejado(), { televisao: tv, quieto }); cartaz(); publicar(true); contar() }
  sessao.aoAgito = (time) => { som.tocar("torcida"); agitar(5, time) }
  addEventListener("storage", (e) => e.key === LER && aplicar())

  // ---------------------------------------------------------------- what the dock reads, and what the world is told
  const $ = (s) => moldura.querySelector(s)
  function cartaz() {
    const s = sessao.sessao, n = plateia(); if (!s) return
    $("small").textContent = { antes: "Em breve", fita: "Abertura", conteudo: "Em cartaz", intervalo: "Intervalo" }[sessao.etapa]
    $("h2").textContent = s.titulo; $("p").textContent = s.subtitulo ?? ""; $(".num").textContent = n; $("section span").textContent = n === 1 ? "pessoa na plateia" : "pessoas na plateia"
  }
  let escrito = "", em = 0
  function publicar(forcar = false) {
    const e = { sessao: sessao.sessao?.id, etapa: sessao.etapa, noAr: ar.sim, conteudo: sessao.conteudo, fita: sessao.fita, plateia: plateia(), times: [], torcida: null }, t = JSON.stringify(e)
    if (!forcar && t === escrito && performance.now() - em < 2000) return
    escrito = t; em = performance.now(); try { localStorage.setItem(ESTADO, JSON.stringify({ ...e, em: Date.now() })) } catch { /* the dock goes without */ }
  }
  /** To everybody in the world, while this page is on the air; said again now and then, so the session ends with the live. */
  async function contar() {
    if (!chave || !porta || !ar.sim) return
    const s = sessaoPublica({ ...desejado(), conteudo: sessao.conteudo }); if (!s) return
    if (!(await mandar("cinema", s))) console.warn("o mundo não soube da sessão")
  }
  const mandar = (oque, corpo) => fetch(`${location.protocol}//${location.hostname}:${porta}/admin/${oque}`, { method: "POST", headers: { "x-mundo-admin": chave, "content-type": "application/json" }, body: JSON.stringify(corpo) }).then((r) => r.ok, () => false)
  // who is in the chat sits here, and talks here
  const daTwitch = chave && porta ? criarPlateiaDaLive({ lugar: nome, noAr: () => ar.sim, mandar: (d) => mandar("torcida", d) }) : null
  setInterval(contar, 20e3)
  setInterval(() => { cartaz(); publicar() }, 1000)
  aplicar(true)

  // ---------------------------------------------------------------- the eye: straight at the screen and off its middle, so the screen stays a true rectangle
  const g = interior.grande, { width: larg } = g.geometry.parameters, alto = (larg * Q.tela[3]) / Q.tela[2], C = g.getWorldPosition(new THREE.Vector3())
  const [tx, ty, tw] = Q.tela, pxm = tw / larg // the picture's pixels to a metre, at the screen
  const P = new THREE.Vector3(ox + Q.olho[0], oy + Q.olho[1], oz + Q.olho[2]), D = P.z - C.z
  const esq = C.x - larg / 2 - tx / pxm, topo = C.y + alto / 2 + ty / pxm // the picture's top left, on the screen's plane
  const W = Math.max(P.x - esq, esq + 1920 / pxm - P.x), H = Math.max(topo - P.y, P.y - (topo - 1080 / pxm))
  const perto = D - (oz + Q.frente < P.z ? oz + Q.frente - C.z : D - 0.1) // where the picture begins
  const fov = THREE.MathUtils.radToDeg(2 * Math.atan(H / D)), alvo = new THREE.Vector3(P.x, P.y, C.z)
  const estou = { x: P.x, z: oz + 4, y: oy, sentado: true }
  return {
    estou, sessao, carga, daTwitch,
    passo() { return { p: P, a: alvo, f: fov } },
    /** After the camera is placed: the part of its view that is the picture. */
    enquadrar(camera) {
      camera.aspect = W / H; camera.near = Math.max(0.1, perto)
      camera.setViewOffset(2 * W * pxm, 2 * H * pxm, (esq - (P.x - W)) * pxm, (P.y + H - topo) * pxm, 1920, 1080)
    },
    pronto() { if (pronta) return; pronta = performance.now(); carga.pronta(); console.info(`cena pronta em ${((pronta - t0) / 1000).toFixed(1)} s`) },
  }
}
