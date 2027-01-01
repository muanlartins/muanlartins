// The way in: the islands from afar with the door to the world, the fall through the clouds to the square, and Lumi and
// Zosia, who come to meet whoever is new. Then three small things to do, and the world is theirs. The copy is a draft.
import * as THREE from "three"

const FALAS = [
  ["lumi", "Gente nova! Oi! Eu sou a Lumi."],
  ["zosia", "Fala baixo, tem gente dormindo. No caso, eu. Zosia, prazer."],
  ["lumi", "Aqui é o mundo da torcida. Quem aparece na live mora aqui, e nunca fecha."],
  ["zosia", "Tem cinema, fliperama e um trem que não me deixa dormir."],
  ["lumi", "E tem uma casa com o seu nome. Vai lá ver!"],
]
const NOME = { lumi: "Lumi", zosia: "Zosia" }
const macio = (k) => k * k * (3 - 2 * k)

/** `w`: what the world lends (mundo.js). Returns { passo(dt) → a camera or null, ativa }. */
export function criarChegada(w) {
  const { eu, gatas, som, calmo } = w
  const el = document.createElement("div"); el.className = "recepcao"; document.body.append(el)
  let fase = "porta", t = 0, k = 0, falaN = -1, escrito = 0, aoFim = null, tarefas = null
  document.body.classList.add("chegando")
  el.innerHTML = `<section class="porta"><img src="/marca/mark-on-klein.svg" alt=""><h1>Mundo<br>muanlartins</h1><p>A torcida mora aqui. Aberto 24 horas.</p><div><button class="cortado principal">${w.semConta() ? "Entrar com a Twitch" : "Entrar"}</button><button class="cortado">Só dar uma olhada</button></div><div class="vindo" role="status"><span>Trazendo as ilhas</span><i><u></u></i></div></section>
    <section class="fala" hidden aria-live="polite"><b></b><p></p><button class="seguir cortado">Continuar<kbd>E</kbd></button><button class="pular">Pular</button></section>`
  const porta = el.querySelector(".porta"), fala = el.querySelector(".fala")
  const longe = () => { const a = 0.52 + t * 0.018, r = w.dePe() ? 104 : 60; return { p: new THREE.Vector3(Math.sin(a) * r + 14, 15 + Math.sin(t * 0.2) * 0.8, Math.cos(a) * r), a: new THREE.Vector3(w.dePe() ? 12 : 4 - r * 0.12, w.dePe() ? 8 : 1.5, 0), f: 40 } }
  // over the shoulder, low, the two of them in front with the square behind
  const junto = () => { const a = eu.giro, f = new THREE.Vector3(Math.sin(a), 0, Math.cos(a)), l = new THREE.Vector3(f.z, 0, -f.x), d = w.dePe() ? 1.25 : 1; return { p: w.onde().addScaledVector(f, -2.5 * d).addScaledVector(l, 1.25).add(new THREE.Vector3(0, 1.62, 0)), a: w.onde().addScaledVector(f, 1.9).addScaledVector(l, 0.1).add(new THREE.Vector3(0, w.dePe() ? 0.25 : 0.5, 0)), f: w.dePe() ? 54 : 42 } }
  const entre = (A, B, q, arco = 0) => { const p = A.p.clone().lerp(B.p, q); p.y += Math.sin(q * Math.PI) * arco; return { p, a: A.a.clone().lerp(B.a, q), f: A.f + (B.f - A.f) * q } }
  let de = null
  function entrar(olhando, novo) {
    if (fase !== "porta" || !chegou) return
    som.acordar(); som.tocar("viajar"); porta.classList.add("sai"); de = longe(); fase = "queda"; k = 0
    aoFim = olhando || !(novo ?? !w.conhece()) ? acabar : receber; w.cair(calmo ? 0.3 : 3.4)
  }
  const [b1, b2] = porta.querySelectorAll("button"); botoes(false)
  // first the world's server says who this is and where they were; then the fall, or straight to their own bed
  async function ligar(olhando) {
    if (fase !== "porta" || !chegou) return
    if (!olhando && w.semConta()) return w.irPraTwitch()
    som.acordar(); b1.disabled = b2.disabled = true; const antes = b1.textContent; if (!olhando) b1.textContent = "Entrando…"
    const r = await w.conectar(olhando); b1.disabled = b2.disabled = false; b1.textContent = w.semConta() ? "Entrar com a Twitch" : antes
    if (r.nao) { recado.textContent = r.nao; recado.hidden = false; return }
    if (r.casa) { porta.classList.add("sai"); fase = "casa"; return }
    entrar(olhando || r.visita, r.novo)
  }
  const recado = document.createElement("p"); recado.className = "recado"; recado.hidden = true; recado.setAttribute("role", "alert"); porta.append(recado)
  b1.onclick = () => ligar(false); b2.onclick = () => ligar(true)
  // nobody falls into a world that's half there: the buttons come once every island has
  let chegou = false, barra = 0
  const vindo = porta.querySelector(".vindo")
  function botoes(sim) { b1.parentElement.hidden = !sim }
  function esperar(dt) { const k = w.carregado?.() ?? 1; barra += (k - barra) * Math.min(1, dt * 4); vindo.querySelector("u").style.scale = `${barra} 1`; if (k < 1) return; chegou = true; vindo.hidden = true; botoes(true); b1.focus({ preventScroll: true }) }
  function receber() {
    fase = "encontro"; k = 0; de = null
    const a = eu.giro, f = [Math.sin(a), Math.cos(a)], l = [f[1], -f[0]]
    gatas.chamar("lumi", eu.x + f[0] * 1.45 + l[0] * 1.0, eu.z + f[1] * 1.45 + l[1] * 1.0, () => { gatas.encarar("lumi", eu.x, eu.z); if (falaN < 0) dizer(0) })
    gatas.zosia.c.corre = 2.4; gatas.chamar("zosia", eu.x + f[0] * 1.9 + l[0] * 0.15, eu.z + f[1] * 1.9 + l[1] * 0.15, () => gatas.encarar("zosia", eu.x, eu.z))
  }
  function dizer(n) {
    if (n >= FALAS.length) return acabar(true)
    falaN = n; escrito = 0; fala.hidden = false; const [q] = FALAS[n]; fala.dataset.quem = q; fala.querySelector("b").textContent = NOME[q]; fala.querySelector("p").textContent = ""; som.tocar("miau", q === "zosia" ? 0.78 : 1.12)
    const g = gatas[q]; if (g.em === "aqui") g.b.acao(q === "lumi" ? ["brincar", "sentar"][n % 2 ? 1 : 0] : "sentar")
  }
  const seguir = () => { if (fase === "encontro" && falaN >= 0) { const f = FALAS[falaN][1]; if (escrito < f.length) escrito = f.length; else { som.tocar("passar"); dizer(falaN + 1) } } }
  fala.querySelector(".seguir").onclick = (e) => { e.currentTarget.blur(); seguir() }; fala.querySelector(".pular").onclick = () => acabar(true)
  const tecla = (e) => { if (fase !== "encontro" || e.repeat) return; if (e.code === "Escape") acabar(true); else if (["KeyE", "Space", "Enter"].includes(e.code)) seguir(); else return; e.preventDefault(); e.stopImmediatePropagation() }
  addEventListener("keydown", tecla, true)
  function acabar(novo) {
    fase = "fim"; el.hidden = true; document.body.classList.remove("chegando"); removeEventListener("keydown", tecla, true); w.pronto()
    setTimeout(() => { gatas.voltar("lumi"); gatas.zosia.c.corre = 1.15; gatas.voltar("zosia") }, 2500)
    if (novo !== true) return
    // three things to begin with
    const o = document.createElement("ol"); o.className = "tarefas"; document.querySelector("#tela").append(o)
    const de0 = { x: eu.x, z: eu.z }
    tarefas = [["Dê uma volta pela praça", () => Math.hypot(eu.x - de0.x, eu.z - de0.z) > 5], ["Faça carinho num bicho", () => w.fezCarinho()], ["Conheça a sua casa", () => w.emCasa()]].map(([texto, feita]) => { const li = document.createElement("li"); li.textContent = texto; o.append(li); return { li, feita, ok: false } }); tarefas.o = o
  }
  return {
    get ativa() { return fase !== "fim" },
    /** Home already: no fall and nobody at the gate. */
    encerrar() { if (fase !== "fim") acabar() },
    passo(dt) {
      t += dt
      if (tarefas) { for (const x of tarefas) if (!x.ok && x.feita()) { x.ok = true; x.li.className = "feita"; som.tocar("escolher") } if (tarefas.every((x) => x.ok)) { const o = tarefas.o; tarefas = null; setTimeout(() => o.classList.add("sai"), 1800); setTimeout(() => o.remove(), 2600) } }
      if (fase === "casa") return longe()
      if (fase === "porta") { if (!chegou) esperar(dt); return longe() }
      if (fase === "queda") { k = Math.min(1, k + dt / (calmo ? 0.3 : 3.8)); const r = entre(de, aoFim === receber ? junto() : w.costas(), macio(k), calmo ? 0 : 7); if (k === 1) aoFim(); return r }
      if (fase === "encontro") { if (falaN >= 0) { const f = FALAS[falaN][1]; if (escrito < f.length) { escrito = Math.min(f.length, escrito + dt * 42); fala.querySelector("p").textContent = f.slice(0, Math.floor(escrito)) } } return junto() }
      return null
    },
  }
}
