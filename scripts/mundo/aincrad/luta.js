// A floor played: who goes in, the guards, the keeper, the gate. regras.js decides everything; this shows it and turns
// what the player does into the two things the rules take: an action, and how each moment went.
// ?grupo=punho,arremesso · ?onda=chefe straight to the keeper · ?auto=medio plays by itself (jogador.js) · ?semente=7
// For tests and films: __andar(seconds) steps the world, __estado() says where it is, __entradas is what a server would get.
import * as THREE from "three"
import { BOM, ERROU, IMPULSO_MAX, INIMIGOS, OFICIOS, PERFEITO, agir, criarLuta, inimigoAge, opcoes, proximoGolpe, repetir } from "./regras.js"
import { MAOS, decidir } from "./jogador.js"
import { criarPalco } from "./palco.js"
import { criarEfeitos } from "./efeitos.js"
import { criarSom } from "./som.js"

const q = new URLSearchParams(location.search), tela = document.querySelector("#tela"), V3 = THREE.Vector3
const auto = q.get("auto") in MAOS ? q.get("auto") : null, PISO = 0.11, calmo = matchMedia("(prefers-reduced-motion: reduce)").matches
const guardado = (() => { try { return JSON.parse(localStorage.getItem("torre:ajustes")) ?? {} } catch { return {} } })()
const ajustes = { semReflexo: false, som: true, ...guardado }, guardar = () => { try { localStorage.setItem("torre:ajustes", JSON.stringify(ajustes)) } catch { /* private window */ } }
const som = criarSom(), palco = await criarPalco({ dpr: q.has("dpr") ? Number(q.get("dpr")) : null }), fx = criarEfeitos(palco.cena), C = fx.CORES
const QUEM = { punho: "g5", arremesso: "g8", torcida: "g12" }
const el = (html) => { const d = document.createElement("div"); d.innerHTML = html.trim(); return d.firstChild }
const svg = (d, n = 26) => `<svg width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`
const ICONE = {
  punho: '<path d="M5 11V8.5a1.8 1.8 0 0 1 3.6 0V7a1.8 1.8 0 0 1 3.6 0v.6a1.8 1.8 0 0 1 3.6 0v1a1.8 1.8 0 0 1 3.2 1.1V14a6 6 0 0 1-6 6h-2.200a6 6 0 0 1-5.400-3.500L4.300 13a1.500 1.500 0 0 1 2.600-1.500L8.600 13"/>', punhos: '<path d="M3 8h7M3 12h10M3 16h7M15 6l6 6-6 6"/>', gancho: '<path d="M12 21V5M5 11l7-7 7 7M7 21h10"/>',
  bola: '<circle cx="12" cy="12" r="8.500"/><path d="M12 8l3.700 2.700-1.400 4.300H9.700l-1.400-4.300zM12 8V3.700M15.700 10.700l4-1.400M14.300 15l2.500 3.500M9.700 15l-2.500 3.500M8.300 10.700l-4-1.400"/>', quica: '<path d="M2 18c1.500-9 5-9 6.500 0 1.500-6.500 4-6.500 5.500 0 1-4 2.500-4 3.500 0"/><circle cx="20" cy="9" r="2.500"/>', raio: '<path d="M13 2L5 13.500h6L10 22l9-12h-6.500z"/>',
  luz: '<path d="M12 3l2 7 7 2-7 2-2 7-2-7-7-2 7-2z"/>', canta: '<path d="M9 18V6l10-2v11"/><circle cx="6.500" cy="18" r="2.500"/><circle cx="16.500" cy="15.500" r="2.500"/>', ola: '<path d="M2 9c3.300-4 6.700-4 10 0s6.700 4 10 0M2 16c3.300-4 6.700-4 10 0s6.700 4 10 0"/>', escudo: '<path d="M12 3l8 3v6c0 4.500-3.300 7.700-8 9-4.700-1.300-8-4.500-8-9V6z"/>',
  ataque: '<path d="M5 19L19 5M13 5h6v6"/>', aviso: '<path d="M12 3L2.500 20h19zM12 10v4.500M12 17.500v.1"/>', cura: '<path d="M12 5v14M5 12h14"/>', tonto: '<path d="M5 5l14 14M19 5L5 19"/>',
}
const DAS = { punho: ["punho", "punhos", "gancho"], arremesso: ["bola", "quica", "raio"], torcida: ["luz", "canta", "ola"] }

// ---------------------------------------------------------------- the clock: everything waits on it
let T = 0, parado = 0, lento = 1, ultimo = performance.now()
const esperas = [], tarefas = new Set()
const espera = (s) => new Promise((ok) => esperas.push({ t: T + s, ok }))
/** Runs `f(0…1)` over `s` seconds of the fight. */
const animar = (s, f) => new Promise((ok) => { const a = { t0: T, s, f, ok }; tarefas.add(a) })
const cada = (f) => { const a = { sempre: f }; tarefas.add(a); return () => tarefas.delete(a) }
const suave = (k) => k * k * (3 - 2 * k), sai = (k) => 1 - (1 - k) ** 3
/** The world holds its breath when something lands. */
const segurar = (s) => { if (!calmo) parado = Math.max(parado, s) }

// ---------------------------------------------------------------- the screen
tela.replaceChildren()
const ui = {
  topo: el('<div class="topo escuro cortado"><b>Jardim dos Sinos</b><span>Andar 1</span></div>'), ajustes: el('<div class="ajustes"></div>'), inimigos: el("<div></div>"), grupo: el('<div class="grupo" hidden></div>'),
  acoes: el('<div class="acoes fora"><div class="impulso escuro cortado" role="img"></div><ol></ol><p class="sobre escuro cortado"></p></div>'), dica: el('<div class="dica escuro cortado fora" role="status"></div>'), clarao: el('<div class="clarao"></div>'), titulo: el('<div class="titulo"><b></b><span></span></div>'), soltos: el("<div></div>"),
}
tela.append(ui.clarao, ui.inimigos, ui.topo, ui.grupo, ui.acoes, ui.dica, ui.titulo, ui.soltos, ui.ajustes)
const botaoSom = el('<button class="cortado">Som</button>'), botaoReflexo = el('<button class="cortado">Sem reflexo</button>')
ui.ajustes.append(botaoReflexo, botaoSom)
const pintarAjustes = () => { for (const [b, v] of [[botaoSom, ajustes.som], [botaoReflexo, ajustes.semReflexo]]) b.setAttribute("aria-pressed", v); som.volume(ajustes.som ? 0.7 : 0) }
botaoSom.onclick = () => { ajustes.som = !ajustes.som; guardar(); pintarAjustes(); som.acordar() }
botaoReflexo.onclick = () => { ajustes.semReflexo = !ajustes.semReflexo; guardar(); pintarAjustes() }
pintarAjustes()
const titulo = (b, s, baixo = false) => { ui.titulo.style.top = baixo ? "66%" : ""; ui.titulo.children[0].textContent = b; ui.titulo.children[1].textContent = s; ui.titulo.classList.remove("vai"); void ui.titulo.offsetWidth; ui.titulo.classList.add("vai") }
const ditas = new Set()
const dica = async (t, s = 3.4, so = true) => { if (so && ditas.has(t)) return; ditas.add(t); ui.dica.textContent = t; ui.dica.classList.remove("fora"); await espera(s); if (ui.dica.textContent === t) ui.dica.classList.add("fora") }
const clarear = (k) => { if (calmo) return; animar(0.22, (x) => (ui.clarao.style.opacity = k * (1 - x))) }
const P = new V3()
/** A number that jumps out of somebody and falls. */
function numero(onde, texto, classe = "") {
  const n = el(`<div class="numero ${classe}">${texto}</div>`), p = onde.clone(), dx = (Math.random() - 0.5) * 70, texto_ = classe.includes("texto"), dur = texto_ ? 1.1 : 0.9
  ui.soltos.append(n)
  animar(dur, (k) => { const s = palco.projetar(p); if (!s) return; const t = k * dur, pulo = 1 + 0.55 * (1 - sai(Math.min(1, k / 0.16))); const w = n.offsetWidth / 2; const x = Math.max(w + 8, Math.min(palco.tela[0] - w - 8, s[0] + (texto_ ? 0 : dx * sai(k)))); n.style.transform = `translate(${x}px,${s[1] - (texto_ ? 60 * sai(k) + 46 : 190 * t - 210 * t * t)}px) translate(-50%,-50%) scale(${pulo})`; n.style.opacity = k > 0.72 ? (1 - k) / 0.28 : 1 }).then(() => n.remove())
}

// ---------------------------------------------------------------- the moments
// A press counts from its own time stamp, not from the frame it was seen on.
const JANELA = { ataque: [0.07, 0.16, 0.1], defesa: [0.08, 0.19, 0.12] } // perfect, good before, good after
const momentos = []
let sorteio = 1
const acaso = () => { sorteio = (sorteio * 16807) % 2147483647; return sorteio / 2147483647 }
/** One moment `s` seconds from now over `onde()`; resolves with how it went, when it lands. */
function momento(s, onde, modo, antes = 0.72) {
  const m = { t: T + s, modo, onde, antes, e: null, r: null, pronto: null, fim: new Promise((ok) => queueMicrotask(() => (m.ok = ok))) }
  if (ajustes.semReflexo) m.fixo = BOM
  else if (auto) { const [p, b] = MAOS[auto], x = acaso(); m.fixo = x < p ? PERFEITO : x < p + b ? BOM : ERROU }
  momentos.push(m)
  const avisar = Math.max(0, s - 0.55); espera(avisar).then(() => som.tocar("aviso", s - avisar, modo === "defesa"))
  return m
}
const conta = { perfeitos: 0, total: 0 }
function resolver(m, r) {
  if (m.pronto !== null) return
  m.pronto = r; m.e?.remove(); momentos.splice(momentos.indexOf(m), 1); conta.total++; if (r === PERFEITO) conta.perfeitos++
  m.ok(r)
}
function apertar(quando) {
  const agora = T + (parado > 0 ? 0 : Math.max(-0.05, Math.min(0.05, (quando - ultimo) / 1000)))
  const m = momentos.filter((x) => x.r === null && x.fixo === undefined).sort((a, b) => a.t - b.t)[0]
  if (!m || m.t - agora > 0.45) return
  const d = agora - m.t, [p, a, b] = JANELA[m.modo]
  m.r = Math.abs(d) <= p ? PERFEITO : d >= -a && d <= b ? BOM : ERROU
  if (m.r === ERROU) m.e?.style.setProperty("opacity", 0.35)
}
function passarMomentos() {
  const primeiro = momentos.reduce((a, m) => (!a || m.t < a.t ? m : a), null)
  for (const m of [...momentos]) {
    const falta = m.t - T
    if (falta <= 0) { const r = m.fixo ?? m.r; if (r !== null && r !== undefined) { resolver(m, r); continue } if (-falta > JANELA[m.modo][2]) { resolver(m, ERROU); continue } }
    if (falta < m.antes && !ajustes.semReflexo) {
      if (!m.e) { m.e = el(`<div class="momento ${m.modo}"><i></i></div>`); ui.soltos.append(m.e) }
      const s = palco.projetar(m.onde()); if (!s) continue
      m.e.style.transform = `translate(${s[0]}px,${s[1]}px)`; m.e.style.setProperty("--s", Math.max(0.8, 1 + (falta / m.antes) * 2.3)); m.e.classList.toggle("perto", Math.abs(falta) <= JANELA[m.modo][0]); if (m.r !== ERROU) m.e.style.opacity = Math.min(1, (m.antes - falta) / 0.12) * (m === primeiro ? 1 : 0.3)
    }
  }
}

// ---------------------------------------------------------------- who is on the stage
let luta = null, herois = [], feras = [], chefe = false
const lugarH = (i, n) => new V3(-3.55 - (i - (n - 1) / 2) * 0.95, PISO, (i - (n - 1) / 2) * 1.75 + 0.2), lugarF = (j, n) => (n === 1 ? new V3(4.1, PISO, -0.1) : new V3(3.4 - j * 0.9, PISO, (j - (n - 1) / 2) * -2.7))
const virar = (o, p) => { o.rotation.y = Math.atan2(p.x - o.position.x, p.z - o.position.z) }
const PEITO = { pedrusco: 0.75, lampiro: 1.45, sineiro: 2.3 }, CIMA = { pedrusco: 1.5, lampiro: 2.35, sineiro: 4.75 }, FRENTE = { pedrusco: 1.15, lampiro: 1.0, sineiro: 2.0 }
const peitoDe = (f) => { const p = f.b.raiz.position; return f.t === "sineiro" ? new V3(p.x - 1.1, PISO + 2.1, p.z) : new V3(p.x - 0.35, PISO + PEITO[f.t], p.z) }
const peitoH = (h) => h.p.raiz.position.clone().add(new V3(0.15, 0.95, 0))
/** On a phone held upright: from behind the group, the fight in the upper half, the thumbs' half left to the buttons. */
const emPe = (o, z = 0) => { const g = chefe ? 1 : 0; palco.plano([-12.8 - g * 2.2, 6.0 + g * 0.6, 6.2 + g * 0.9 + z], [0.3, -1.35 + g * 1.5, -0.2 + z], 56 + g * 2, o) }
/** From where the group is seen: wide for a wide screen, over their shoulders for a tall one. */
const plano = {
  geral(o) { const g = chefe ? 1 : 0; if (palco.retrato) emPe(o); else palco.plano([-0.5 - g * 0.8, 2.9 + g * 0.35, 11 + g * 1.8], [0.15, 1.5 + g * 0.75, -0.2], 40, o) },
  escolher(h) { const p = h.casa, g = chefe ? 1 : 0; if (palco.retrato) emPe({ v: 3 }, p.z * 0.15); else if (palco.tela[1] < 480) palco.plano([-3.4, 4.2 + g * 0.4, 12.6 + g * 1.6], [-2.1 + g * 0.3, -0.5 + g * 0.9, 0], 48 + g * 3, { v: 3.4 }); else palco.plano([-4.4 - g * 0.6, 2.7 + g * 0.2, 11.6 + g * 1.7 + p.z * 0.25], [-2.75 + g * 0.45, 1.25 + g * 0.8, p.z * 0.25], 40, { v: 3.4 }) },
  golpe(f, perto = 1) { const p = f.b.raiz.position, g = f.t === "sineiro" ? 1 : 0; if (palco.retrato) palco.plano([p.x - 7.4 - g * 2.4, 3.6 + g * 0.9, p.z + 5.6 + g * 2.2], [p.x - 0.7, 0.15 + g * 1.0, p.z], 52, { v: 5 }); else palco.plano([p.x - 4.3 - g * 0.6, 1.75 + g * 0.2, p.z + (5.0 + g * 3.4) * perto], [p.x - 0.7 - g * 0.3, 1.2 + g * 0.85, p.z], 40, { v: 5 }) },
  defesa(h) { const g = chefe ? 1 : 0, z = h ? h.casa.z : 0; if (palco.retrato) emPe({ v: 4 }, z * 0.3); else palco.plano([-2.6 - g * 0.4, 2.0 + g * 0.5, 9.2 + g * 2.2 + z * 0.3], [-1.0 + g * 0.3, 1.25 + g * 0.6, z * 0.4], 40, { v: 3.5 }) },
}
async function porHerois(oficios) {
  for (const h of herois) h.p.descartar()
  const ps = await Promise.all(oficios.map((o) => palco.pessoa(`/modelos/gente/${QUEM[o]}.mundo`)))
  herois = ps.map((p, i) => { const casa = lugarH(i, ps.length); p.raiz.position.copy(casa).add(new V3(-5, 0, 0)); p.raiz.rotation.y = Math.PI / 2; palco.cena.add(p.raiz); return { p, o: oficios[i], casa } })
  ui.grupo.replaceChildren(...herois.map((h) => (h.e = el(`<div class="heroi escuro cortado"><div class="cabe"><span>${OFICIOS[h.o].nome}</span><small></small></div><div class="vida"><i></i><i></i></div><div class="estado"></div></div>`))))
}
function porFeras(s) {
  for (const f of feras) { f.b.raiz.removeFromParent(); f.e.remove() }
  chefe = s.inimigos[0].tipo === "sineiro"
  feras = s.inimigos.map((e, j) => { const b = palco.bichos.criar(e.tipo), casa = lugarF(j, s.inimigos.length); b.raiz.position.copy(casa); b.raiz.rotation.y = -Math.PI / 2 + (e.tipo === "sineiro" ? 0.5 : 0.35); palco.cena.add(b.raiz); const x = el('<div class="inimigo"><div class="plano-dele cortado"></div><div class="ficha escuro cortado"><div class="cabe"><span></span><small></small></div><div class="vida"><i></i><i></i></div><div class="postura"></div></div></div>'); x.onclick = (ev) => { ev.stopPropagation(); mirar(j) }; ui.inimigos.append(x); return { b, t: e.tipo, casa, e: x, j } })
}
const ALVO_TEXTO = (p) => (p.alvo >= 0 ? " em " + OFICIOS[luta.grupo[p.alvo].oficio].nome : p.dano ? " em todos" : "")
function escrever(s = luta) { // the panels from a state of the rules
  s.grupo.forEach((h, i) => {
    const e = herois[i].e, ameaca = s.vez.lado === "grupo" && s.inimigos.some((x) => x.vida > 0 && x.plano.dano && (x.plano.alvo === i || x.plano.alvo === -1))
    e.querySelector("small").innerHTML = `${h.vida}<span class="max"> / ${h.max}</span>`; for (const b of e.querySelectorAll(".vida i")) b.style.setProperty("--p", h.vida / h.max)
    e.classList.toggle("baixo", h.vida < h.max * 0.35); e.classList.toggle("caido", !h.vida); e.classList.toggle("vez", s.vez.lado === "grupo" && s.vez.i === i && !s.fim); e.classList.toggle("alvo", ameaca && h.vida > 0)
    e.querySelector(".estado").textContent = !h.vida ? "Desmaiou" : h.escudo ? "Protegido" : h.guarda ? "Em guarda" : ameaca ? "É o alvo" : ""
  })
  s.inimigos.forEach((x, j) => {
    const e = feras[j].e, I = INIMIGOS[x.tipo], g = I.golpes[x.plano.golpe], pd = e.querySelector(".plano-dele")
    e.querySelector(".cabe span").textContent = I.nome; e.querySelector("small").textContent = `${x.vida} / ${x.max}`; for (const b of e.querySelectorAll(".vida i")) b.style.setProperty("--p", x.vida / x.max)
    e.querySelector(".postura").innerHTML = x.aberto ? "<em>Aberto: dano maior</em>" : Array.from({ length: x.posturaMax }, (_, k) => `<i class="losango ${k < x.postura ? "cheio" : ""}"></i>`).join("")
    const ic = !g ? "tonto" : g.tipo === "cura" ? "cura" : g.tipo === "defesa" ? "escudo" : g.tipo === "aviso" || g.forte ? "aviso" : "ataque"
    pd.innerHTML = `${svg(ICONE[ic], 18)}<span>${g ? g.nome : "Perdeu a vez"}${x.plano.dano ? ` <b>${g.batidas > 1 ? g.batidas + "×" : ""}${x.plano.dano}</b>${ALVO_TEXTO(x.plano)}` : ""}</span>`
    pd.classList.toggle("forte", !!g && (g.tipo === "aviso" || !!g.forte)); e.classList.toggle("caiu", !x.vida)
  })
}
const pintarImpulso = (n, custo = 0) => { const b = ui.acoes.querySelector(".impulso"); b.setAttribute("aria-label", `Impulso ${n} de ${IMPULSO_MAX}`); b.innerHTML = "Impulso " + Array.from({ length: IMPULSO_MAX }, (_, i) => `<i class="losango ${i < n ? "cheio" : ""} ${i < n && i >= n - custo ? "vai" : ""}"></i>`).join("") }

// ---------------------------------------------------------------- choosing
// under whoever's turn it is: the mark's diamond, turning
const marca = new THREE.Mesh(new THREE.RingGeometry(0.62, 0.72, 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.5, 0.8, 2.2), transparent: true, depthWrite: false, toneMapped: false }))
marca.visible = false; palco.cena.add(marca)
let vez = null, alvoAtual = 0
function mirar(j) { if (!luta || !(luta.inimigos[j]?.vida > 0)) return; alvoAtual = j; feras.forEach((f, k) => f.e.classList.toggle("mira", !!vez && vez.ops[vez.i]?.alvo === "um" && k === j)); if (vez) { const h = herois[luta.vez.i]; virar(h.p.raiz, feras[j].b.raiz.position); som.tocar("passar") } }
function escolher() {
  const i = luta.vez.i, h = herois[i], ops = opcoes(luta), ol = ui.acoes.querySelector("ol")
  if (!(luta.inimigos[alvoAtual]?.vida > 0)) alvoAtual = luta.inimigos.findIndex((e) => e.vida > 0)
  plano.escolher(h); h.p.tocar(h.o === "punho" ? "boxe_guarda" : "em_pe")
  return new Promise((ok) => {
    const focar = (k) => { vez.i = k; [...ol.children].forEach((l, x) => l.firstChild.setAttribute("aria-current", x === k)); ui.acoes.querySelector(".sobre").textContent = ops[k].pode ? ops[k].texto : `Falta impulso: custa ${ops[k].custo}.`; pintarImpulso(luta.impulso, ops[k].pode ? ops[k].custo : 0); feras.forEach((f, j) => f.e.classList.toggle("mira", ops[k].alvo === "um" ? j === alvoAtual : ops[k].alvo === "todos" && luta.inimigos[j].vida > 0)) }
    const usar = (k) => { if (!ops[k].pode) { focar(k); som.tocar("naoDa"); return } som.tocar("escolher"); vez = null; ui.acoes.classList.add("fora"); feras.forEach((f) => f.e.classList.remove("mira")); ok({ acao: ops[k].acao, alvo: alvoAtual }) }
    vez = { ops, i: 0, focar, usar }
    ol.replaceChildren(...ops.map((o, k) => { const l = el(`<li><button class="cortado" style="--i:${k}" ${o.pode ? "" : 'aria-disabled="true"'}>${svg(ICONE[o.acao === "defender" ? "escudo" : DAS[h.o][k]])}<span>${o.nome}</span><span class="preco">${'<i class="losango"></i>'.repeat(o.custo)}<kbd>${k + 1}</kbd></span></button></li>`), b = l.firstChild; b.onpointerenter = (e) => { if (e.pointerType === "mouse" && vez && vez.i !== k) { focar(k); som.tocar("passar") } }; b.onclick = (e) => { e.stopPropagation(); if (vez) usar(k) }; return l }))
    focar(0); ui.acoes.classList.remove("fora")
    if (auto) { const d = decidir(luta); espera(0.9).then(() => { alvoAtual = d.alvo; focar(ops.findIndex((o) => o.acao === d.acao)); mirar(d.alvo); espera(0.5).then(() => usar(ops.findIndex((o) => o.acao === d.acao))) }) }
  })
}
addEventListener("keydown", (e) => {
  if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
  som.acordar()
  if (!vez) { if ((e.code === "Space" || e.code === "Enter") && !e.target.closest?.("button")) { e.preventDefault(); apertar(e.timeStamp) } return }
  const n = vez.ops.length, k = { ArrowUp: -1, KeyW: -1, ArrowDown: 1, KeyS: 1 }[e.code], l = { ArrowLeft: -1, KeyA: -1, ArrowRight: 1, KeyD: 1, Tab: 1 }[e.code]
  if (k) { vez.focar((vez.i + k + n) % n); som.tocar("passar") } else if (l) { let j = alvoAtual; do j = (j + l + feras.length) % feras.length; while (!(luta.inimigos[j].vida > 0)); mirar(j) } else if (/^(Digit|Numpad)[1-4]$/.test(e.code)) vez.usar(Number(e.code.at(-1)) - 1); else if (e.code === "Enter" || e.code === "Space") vez.usar(vez.i); else return
  e.preventDefault()
})
addEventListener("pointerdown", (e) => { som.acordar(); if (!vez && !e.target.closest?.("button")) apertar(e.timeStamp) })

// ---------------------------------------------------------------- what the rules said, blow by blow
/** The events of each blow apart: [what came before, blow 0, blow 1…]; the turn's and the end's stay for later. */
function porGolpe(ev) { const g = { antes: [] }; let k = "antes"; for (const e of ev) { if (e.e === "dano") k = e.golpe; else if (e.e === "golpe") k = e.b; else if (e.e === "cura" && k === "antes") k = 0; if (e.e !== "turno" && e.e !== "fim") (g[k] ??= []).push(e) } return g }
/** What happens on blow `g` with the moments so far: the rules played ahead on a copy. */
const previa = (tempos, g, fazer) => { const c = structuredClone(luta), ev = fazer(c, tempos); return { ev: porGolpe(ev)[g] ?? [], s: c } }
const feito = {} // figures shown so far this action, so a panel never jumps ahead
function painel(ev) { for (const e of ev) { if (e.e === "dano") feito.s.inimigos[e.j].vida = e.vida; if (e.e === "postura") feito.s.inimigos[e.j].postura = e.n; if (e.e === "quebrou") Object.assign(feito.s.inimigos[e.j], { aberto: true, plano: { golpe: "tonto", alvo: -1, dano: 0 } }); if (e.e === "golpe" || e.e === "cura") feito.s.grupo[e.i].vida = e.vida; if (e.e === "curaInimigo") feito.s.inimigos[e.j].vida = e.vida; if (e.e === "impulso") { feito.s.impulso = e.n; pintarImpulso(e.n) } } escrever(feito.s) }
const PALAVRA = ["Fora do tempo", "", "Perfeito!"]
function mostrarGolpes(ev, t, { k = 0.6, cor = C.branco, toque = "soco", dir = [1, 0, 0] } = {}) {
  let quebrou = false, fortes = k
  for (const e of ev) {
    if (e.e === "dano") { const f = feras[e.j], p = peitoDe(f); fx.impacto(p, { k: k * (t === PERFEITO ? 1.25 : t ? 1 : 0.6), dir, cor, perfeito: t === PERFEITO }); f.b.ferir(k > 1 ? 1.6 : 1); numero(p.clone().add(new V3(0, 0.5, 0)), e.n, (k > 1 ? "forte " : "") + (t === PERFEITO ? "perfeito" : "")); f.recuo = 0.16 + k * 0.2 }
    if (e.e === "quebrou") { quebrou = true; const f = feras[e.j], p = peitoDe(f); f.b.segurar("aberto"); fx.anel(p, { chao: false, raio: 3.2, dur: 0.6, cor: C.ouro, losango: true }); for (let i = 0; i < 40; i++) fx.um(p, { v: [(Math.random() - 0.5) * 11, Math.random() * 7, (Math.random() - 0.5) * 11], tam: 0.1 + Math.random() * 0.2, dur: 0.9, cor: i % 2 ? C.ouro : C.branco, peso: 10, gira: 8 }); numero(p.clone().add(new V3(0, 1.1, 0)), "Postura quebrada", "texto perfeito"); som.tocar("quebrar") }
    if (e.e === "furia") feras[e.j].furia = true
    if (e.e === "caiu") cair(feras[e.j])
  }
  const alvo = ev.find((e) => e.e === "dano"); if (!alvo) return
  if (t !== BOM && PALAVRA[t] && !ajustes.semReflexo && !quebrou) numero(peitoDe(feras[alvo.j]).add(new V3(-0.5, 1.0, 0)), PALAVRA[t], t === PERFEITO ? "texto perfeito" : "texto")
  som.tocar(toque, t === ERROU ? 0.6 : 1); if (t === PERFEITO) som.tocar("perfeito")
  if (quebrou) fortes += 0.5
  palco.tremer(Math.min(1, 0.22 + fortes * 0.38 + (t === PERFEITO ? 0.12 : 0))); segurar(0.035 + 0.05 * fortes + (t === PERFEITO ? 0.045 : 0)); if (fortes > 1) clarear(0.4)
}
async function cair(f) {
  f.morto = true; const p = peitoDe(f); if (!f.b.falta()) f.b.atuar("dano"); f.b.segurar("aberto")
  if (f.t === "sineiro") { lento = 0.35; som.tocar("sino", 1); await espera(0.55); lento = 1 } else await espera(0.35)
  som.tocar("cair"); const grande = f.t === "sineiro" ? 2.4 : 1
  const soltar = cada(() => { for (let i = 0; i < 3 * grande; i++) fx.um({ x: f.b.raiz.position.x + (Math.random() - 0.5) * grande, y: p.y + (Math.random() - 0.5) * grande * 1.3, z: f.b.raiz.position.z + (Math.random() - 0.5) * grande }, { tipo: i % 2 ? "losango" : "estrela", v: [0, 1.5 + Math.random() * 2.5, 0], tam: 0.1 + Math.random() * 0.22, dur: 0.9, cor: i % 3 ? C.azul : C.ouro, arrasto: 0.6, gira: 3 }) })
  await animar(0.7 * Math.sqrt(grande), (k) => f.b.sumir(suave(k))); soltar(); f.b.raiz.visible = false
}
const correr = async (h, para, s = 0.34, clipe = "correr") => { const de = h.p.raiz.position.clone(); virar(h.p.raiz, para); h.p.tocar(clipe, { mistura: 0.1, velocidade: 1.25 }); fx.poeira(de, 0.5); await animar(s, (k) => h.p.raiz.position.lerpVectors(de, para, suave(k))) }
const voltar = async (h) => { const de = h.p.raiz.position.clone(); h.p.raiz.rotation.y = Math.PI / 2; h.p.tocar("pulo_ar", { mistura: 0.1 }); await animar(0.42, (k) => { h.p.raiz.position.lerpVectors(de, h.casa, suave(k)); h.p.raiz.position.y = PISO + Math.sin(k * Math.PI) * 0.9 }); h.p.raiz.position.copy(h.casa); fx.poeira(h.casa, 0.5); h.p.tocar("pulo_pousa", { mistura: 0.06, vez: true, fim: () => descansar(h) }) }
const descansar = (h) => { const i = herois.indexOf(h); if (luta?.grupo[i]?.vida > 0) h.p.tocar(luta.grupo[i].guarda ? "boxe_bloqueio" : h.o === "punho" ? "boxe_guarda" : "em_pe", { mistura: 0.3 }) }
/** Something thrown from `a` to `b()` in an arc, leaving light. */
const voar = (o, a, b, s, alto = 0.6, cor = C.azul, k = 1) => animar(s, (x) => { const z = b(); P.lerpVectors(a, z, x); P.y += Math.sin(x * Math.PI) * alto; if (o) { o.position.copy(P); o.rotation.x += 0.3; o.rotation.z += 0.2; o.visible = true } fx.rastro(P.clone(), cor, k) })

const ATOS = {
  async punho(h, acao, f, hora) {
    const op = OFICIOS.punho.acoes[acao], frente = f.b.raiz.position.clone().add(new V3(-FRENTE[f.t], 0, 0.05)); frente.y = PISO
    plano.golpe(f); await correr(h, frente, 0.36); h.p.raiz.rotation.y = Math.PI / 2
    if (acao === "especial") {
      h.p.tocar("boxe_guarda", { mistura: 0.12 }); som.tocar("carregar", 0.85); plano.golpe(f, 0.72)
      const para = cada(() => { const p = h.p.raiz.position; fx.carregar(new V3(p.x + 0.35, p.y + 0.9, p.z), C.ouro); fx.carregar(new V3(p.x + 0.35, p.y + 0.9, p.z), C.azul) })
      const m = momento(1.0, () => peitoDe(f), "ataque", 0.85); await espera(0.66); h.p.tocar("boxe_um_dois", { mistura: 0.06, denovo: true, vez: true, desde: 0.3, velocidade: 0.9 }); animar(0.34, (k) => (h.p.raiz.position.y = PISO + 0.5 * suave(k)))
      const t = await m.fim; para(); som.tocar("especial"); hora(0, t, { k: 1.7, cor: C.ouro, dir: [0.5, 0, 0] }); fx.anel(new V3(frente.x + 0.5, PISO + 0.05, frente.z), { raio: 4.2, dur: 0.7, cor: C.azul }); fx.poeira(frente, 2)
      const p = peitoDe(f); for (let i = 0; i < 26; i++) fx.um({ x: p.x + (Math.random() - 0.5) * 0.6, y: PISO + i * 0.13, z: p.z }, { tipo: i % 2 ? "estrela" : "brilho", v: [0, 7 + Math.random() * 6, 0], tam: 0.5, dur: 0.5, cor: i % 2 ? C.ouro : C.azul }); await espera(0.55)
    } else for (let g = 0; g < op.golpes; g += 2) { // one, two: the clip's fists are out at 0.30 and 0.61
      h.p.tocar("boxe_um_dois", { mistura: 0.08, denovo: true, vez: true }); const ms = [momento(0.34 + (g ? 0 : 0.14), () => peitoDe(f), "ataque"), momento(0.72 + (g ? 0 : 0.14), () => peitoDe(f), "ataque")]
      if (!g) { h.p.tocar("boxe_guarda"); await espera(0.14); h.p.tocar("boxe_um_dois", { mistura: 0.05, denovo: true, vez: true, velocidade: 0.88 }) } else h.p.tocar("boxe_um_dois", { mistura: 0.05, denovo: true, vez: true, velocidade: 0.88 })
      for (const [x, m] of ms.entries()) { const t = await m.fim; hora(g + x, t, { k: 0.5 + 0.12 * (g + x), cor: C.branco, dir: [1, 0, x ? 0.3 : -0.3] }) } await espera(0.2)
    }
    await voltar(h)
  },
  async arremesso(h, acao, f, hora) {
    const mao = () => h.p.raiz.position.clone().add(new V3(0.35, 1.0, 0.1)), B = fx.bola; virar(h.p.raiz, f.b.raiz.position)
    if (acao === "especial") {
      plano.escolher(h); B.visible = true; som.tocar("carregar", 1.0); h.p.tocar("boxe_guarda", { mistura: 0.2 }); const c0 = mao().add(new V3(0.5, 0.5, 0))
      const para = cada((dt) => { fx.carregar(B.position, C.azul, 1.3); B.rotation.y += dt * 22 })
      await animar(0.85, (k) => { B.position.copy(c0); B.position.y += Math.sin(k * 3) * 0.12; B.scale.setScalar(1 + k * 0.8); B.material.uniforms.uCarga.value = k }); plano.golpe(f)
      const m = momento(0.72, () => peitoDe(f), "ataque"); h.p.tocar("arremessar", { mistura: 0.08, denovo: true, vez: true, desde: 0.05 }); await espera(0.42); para(); som.tocar("lancar"); palco.tremer(0.3); fx.anel(B.position.clone(), { chao: false, raio: 1.6, dur: 0.35, cor: C.azul }); await Promise.all([voar(B, B.position.clone(), () => peitoDe(f), 0.3, 0.05, C.azul, 2.2), m.fim])
      const t = await m.fim; som.tocar("especial"); hora(0, t, { k: 1.8, cor: C.azul, toque: "bola" }); fx.anel(peitoDe(f), { chao: false, raio: 4, dur: 0.6, cor: C.azul }); const p = B.position.clone(); animar(0.6, (k) => { B.position.set(p.x - 2 * k, p.y + 5 * k, p.z + k); B.scale.setScalar(1.8 * (1 - k)) }).then(() => { B.visible = false; B.scale.setScalar(1); B.material.uniforms.uCarga.value = 0 }); await espera(0.7)
    } else {
      plano.geral({ v: 4 }); h.p.tocar("arremessar", { mistura: 0.1, denovo: true, vez: true }); await espera(0.46); som.tocar("lancar")
      const todos = acao === "habilidade", voltas = todos ? 2 : 1; let de = mao()
      for (let g = 0; g < voltas; g++) { const vivas = todos ? feras.filter((x) => !x.morto) : [f]; if (!vivas.length) break; const s = 0.52, a = vivas[0], m = momento(s, () => peitoDe(a), "ataque"); await Promise.all([voar(B, de, () => peitoDe(a), s, g ? 1.9 : 0.7), m.fim]); const t = await m.fim; hora(g, t, { k: 0.65, cor: C.azul, toque: "bola" }); de = peitoDe(a); for (const b of vivas.slice(1)) { await voar(B, de, () => peitoDe(b), 0.13, 0.1); de = peitoDe(b); fx.impacto(de, { k: 0.5, cor: C.azul }) } }
      await voar(B, de, mao, 0.45, 1.4); B.visible = false
    }
    descansar(h)
  },
  async torcida(h, acao, f, hora) {
    virar(h.p.raiz, acao === "habilidade" ? new V3(0, 0, 9) : f.b.raiz.position)
    if (acao === "habilidade") {
      if (palco.retrato) plano.geral(); else palco.plano([1.4, 1.9, 5.4], [-3.4, 1.0, 0.1], 42, { v: 4 }); h.p.tocar("pular_de_alegria", { mistura: 0.15 }); for (const x of herois) if (x !== h && luta.grupo[herois.indexOf(x)].vida > 0) x.p.tocar("bater_palmas", { mistura: 0.3 })
      const para = cada(() => { if (Math.random() < 0.3) { const p = herois[Math.floor(Math.random() * herois.length)].casa; fx.um({ x: p.x + Math.random() - 0.5, y: 0.3, z: p.z + Math.random() - 0.5 }, { tipo: "estrela", v: [0, 1.6, 0], tam: 0.25, dur: 1, cor: C.verde, arrasto: 0.3 }) } })
      const m = momento(1.15, () => h.p.raiz.position.clone().add(new V3(0, 1.1, 0)), "ataque"), t = await m.fim; para(); som.tocar("cura"); hora(0, t, {}); await espera(0.85); for (const x of herois) descansar(x)
    } else if (acao === "especial") {
      plano.geral({ v: 4 }); h.p.tocar("invocar_pakkun", { mistura: 0.12, denovo: true, vez: true, velocidade: 1.5 }); som.tocar("carregar", 0.9); const para = cada(() => fx.carregar(h.p.raiz.position.clone().add(new V3(0.3, 0.7, 0)), C.azul, 1.5)), ms = [momento(1.18, () => peitoDe(feras.find((x) => !x.morto) ?? f), "ataque"), momento(1.75, () => peitoDe(feras.find((x) => !x.morto) ?? f), "ataque")]
      await espera(0.92); para(); palco.tremer(0.35); const chao = h.casa.clone().setY(PISO + 0.06)
      for (const [g, m] of ms.entries()) { som.tocar("luz"); fx.anel(chao, { raio: 11, dur: 0.95, cor: g ? C.ouro : C.azul, fio: 0.1 }); animar(0.3, (k) => { for (let i = -6; i <= 6; i++) { const a = (i / 6) * 0.9, R = k * 7.6; fx.um({ x: chao.x + Math.cos(a) * R, y: PISO + 0.1, z: chao.z + Math.sin(a) * R }, { tipo: i % 2 ? "losango" : "estrela", v: [1.5, 2.6, 0], tam: 0.26, dur: 0.45, cor: g ? C.ouro : C.azul, peso: 5 }) } }); const t = await m.fim; hora(g, t, { k: 0.95, cor: g ? C.ouro : C.azul, toque: "soco" }) }
      await espera(0.5); descansar(h)
    } else {
      plano.golpe(f, 1.2); h.p.tocar("dar_tchau", { mistura: 0.12, velocidade: 1.5 }); som.tocar("luz"); const c0 = () => h.p.raiz.position.clone().add(new V3(0.2, 1.75, 0)), para = cada(() => fx.carregar(c0(), C.ouro, 0.8)), m = momento(0.95, () => peitoDe(f), "ataque"); await espera(0.45); para(); await Promise.all([voar(null, c0(), () => peitoDe(f), 0.5, 1.7, C.ouro, 1.7), m.fim]); const t = await m.fim; hora(0, t, { k: 0.7, cor: C.ouro }); await espera(0.35); descansar(h)
    }
  },
}

const entradas = []
async function vezDoGrupo() {
  const i = luta.vez.i, h = herois[i]; escrever(); pintarImpulso(luta.impulso)
  if (luta.turno === 1 && !auto) dica(matchMedia("(hover: none)").matches ? "Escolha um golpe. Toque num inimigo pra trocar o alvo." : "Escolha com 1 a 4 ou o mouse. ← → troca o alvo.", 4)
  const d = await escolher(), op = opcoes(luta).find((o) => o.acao === d.acao), tempos = []
  tela.classList.add("quieto"); feito.s = structuredClone(luta); feito.s.impulso -= op.custo; pintarImpulso(feito.s.impulso)
  if (d.acao === "defender") { h.p.tocar("boxe_bloqueio", { mistura: 0.15 }); fx.anel(h.casa.clone().setY(PISO + 0.05), { raio: 1.1, dur: 0.5, cor: C.azul, losango: true }); som.tocar("bloquear"); await espera(0.45) }
  else {
    if (!ajustes.semReflexo && !auto) dica("Espaço, clique ou toque quando os losangos se encontram.", 3)
    const fazer = (c, t) => agir(c, { ...d, tempos: t }), f = feras[op.alvo === "um" ? d.alvo : feras.findIndex((x) => !x.morto)] ?? feras[0]
    await ATOS[h.o](h, d.acao, f, (g, t, o) => { tempos[g] = t; const { ev } = previa(tempos, g, fazer); painel(ev); if (op.cura) { for (const e of ev) if (e.e === "cura") { fx.cura(herois[e.i].p.raiz.position); if (e.n) numero(peitoH(herois[e.i]), "+" + e.n, "cura") } } else mostrarGolpes(ev, t, o) })
  }
  const x = { ...d, tempos: Array.from({ length: op.golpes }, (_, g) => tempos[g] ?? ERROU) }; entradas.push(x); const ev = agir(luta, x)
  tela.classList.remove("quieto"); escrever(); pintarImpulso(luta.impulso); for (const y of herois) if (y !== h) descansar(y); if (d.acao === "defender") descansar(h)
  await depois(ev)
}
async function depois(ev) {
  for (const f of feras) if (f.furia) { f.furia = false; await espera(0.3); plano.golpe(f, 1.15); f.b.atuar("furia"); som.tocar("furia"); await espera(0.9); som.tocar("sino", 0.8); palco.tremer(0.8); f.b.tocarSino(6); fx.anel(f.b.raiz.position.clone().setY(PISO + 0.06), { raio: 8, dur: 0.9, cor: C.ouro }); som.musica(3); await espera(1.1) }
  if (ev.some((e) => e.e === "quebrou") && !auto) dica("Postura quebrada: ele perde a vez e toma mais dano.", 3.2)
  await espera(luta.fim ? 0.7 : 0.12)
}
async function vezDoInimigo() {
  const j = luta.vez.i, f = feras[j], p = proximoGolpe(luta), g = INIMIGOS[f.t].golpes[p.golpe], tempos = [], alvos = p.alvos.map((i) => herois[i]), uma = alvos.length === 1 ? alvos[0] : null
  feito.s = structuredClone(luta); escrever(); tela.classList.add("quieto")
  const casa = f.b.raiz.rotation.y
  if (!g) { f.b.segurar(null); plano.geral(); await espera(0.55); numero(peitoDe(f).add(new V3(0, 0.8, 0)), "Levantou", "texto") }
  else {
    numero(new V3(f.casa.x - (f.t === "sineiro" ? 1.2 : 0), PISO + CIMA[f.t] * 0.85, f.casa.z), g.nome, "texto"); if (uma || p.batidas > 1 || g.forte) plano.defesa(uma); else plano.geral()
    if (p.batidas) {
      if (!ajustes.semReflexo && !auto) dica("Na defesa também: no tempo certo não dói nada.", 3)
      if (uma) virar(f.b.raiz, uma.casa); for (const h of alvos) if (!luta.grupo[herois.indexOf(h)].guarda) h.p.tocar("boxe_guarda", { mistura: 0.2 })
      const dist = uma ? f.casa.distanceTo(uma.casa) : 7, alcance = f.t === "sineiro" ? (uma ? (dist - 2.9) / 0.62 : 3) : f.t === "lampiro" ? dist * 0.55 : dist - 0.75
      const a = f.b.atuar(p.golpe, { alcance }), centro = () => (uma ? peitoH(uma) : new V3(-3.4, 1.1, 0.1)), ms = a.marcas.map((s) => momento(s, centro, "defesa", 0.8))
      if (p.golpe === "rolar") espera(0.55).then(() => { const para = cada(() => { const q_ = f.b.J.raiz.getWorldPosition(new V3()); if (Math.random() < 0.6) fx.poeira(q_.setY(PISO), 0.15) }); espera(0.7).then(para) })
      if (p.golpe === "badalada") { const para = cada(() => fx.carregar(peitoDe(f), C.ouro, 2.6)); espera(1.5).then(para); som.tocar("carregar", 1.6) }
      for (const [b, m] of ms.entries()) {
        if (f.t === "lampiro") espera(Math.max(0, m.t - T - 0.28)).then(() => voar(null, f.b.J.lanterna.getWorldPosition(new V3()), centro, 0.28, 0.1, C.ouro, 1.6))
        const t = await m.fim; tempos[b] = t; const { ev } = previa(tempos, b, (c, x) => inimigoAge(c, x)); painel(ev); levar(ev, t, f, g)
      }
      await espera(Math.max(0.35, Math.min(1.15, f.b.falta())))
    } else if (g.tipo === "aviso") { f.b.atuar("armar"); plano.golpe(f, 1.1); await espera(0.55); som.tocar("carregar", 1); await espera(0.8); som.tocar("sino", 0.35); f.b.tocarSino(1.5); dica("Ele vai tocar o sino grande. Quebre a postura antes!", 3.2); await espera(0.7) }
    else { f.b.atuar(p.golpe); await espera(0.45); const { ev } = previa([], "antes", (c, x) => inimigoAge(c, x)); painel(ev); const e = ev.find((x) => x.e === "curaInimigo"); if (e) { som.tocar("cura"); fx.cura(feras[e.j].b.raiz.position); if (e.n) numero(peitoDe(feras[e.j]), "+" + e.n, "cura") } else { som.tocar("bloquear"); fx.anel(peitoDe(f), { chao: false, raio: 1.3, dur: 0.5, cor: C.azul, losango: true }) } await espera(0.75) }
  }
  const x = { defesa: Array.from({ length: p.batidas }, (_, b) => tempos[b] ?? ERROU) }; entradas.push(x); const ev = inimigoAge(luta, x.defesa)
  const de = f.b.raiz.rotation.y; animar(0.3, (k) => (f.b.raiz.rotation.y = de + (casa - de) * suave(k))); tela.classList.remove("quieto"); escrever(); for (const h of herois) descansar(h)
  await depois(ev)
}
function levar(ev, t, f, g) { // a blow reaches the group
  const fortes = g.forte ? 1.6 : f.t === "sineiro" ? 1 : 0.6, todos = g.alvo === "todos"
  if (f.t === "sineiro") { if (todos) { som.tocar("sino", g.forte ? 1 : 0.6); f.b.tocarSino(g.forte ? 7 : 4); fx.anel(f.b.raiz.position.clone().setY(PISO + 0.07), { raio: g.forte ? 13 : 9, dur: 0.8, cor: C.ouro, fio: 0.12 }); fx.anel(peitoDe(f), { chao: false, raio: g.forte ? 7 : 4, dur: 0.7, cor: C.ouro }) } else { som.tocar("chao"); const p = (ev.find((e) => e.e === "golpe") ? herois[ev.find((e) => e.e === "golpe").i].casa : f.casa).clone(); p.x += 0.8; fx.poeira(p, 2.2); fx.anel(p.setY(PISO + 0.06), { raio: 2.6, dur: 0.5, cor: C.branco }) } }
  for (const e of ev) {
    if (e.e === "golpe") { const h = herois[e.i], p = peitoH(h)
      if (t === PERFEITO) { h.p.tocar("boxe_bloqueio", { mistura: 0.04, denovo: true }); fx.impacto(p.clone().add(new V3(0.35, 0, 0)), { k: 0.8, dir: [-0.6, 0, 0], cor: C.azul, perfeito: true }) }
      else { numero(p, e.n, "nosso" + (g.forte ? " forte" : "")); if (t === BOM) h.p.tocar("boxe_bloqueio", { mistura: 0.05 }); else if (e.vida) h.p.tocar("apanhar_peito", { mistura: 0.05, denovo: true, vez: true, velocidade: 1.2, fim: () => descansar(h) }); fx.impacto(p, { k: fortes * (t ? 0.5 : 0.9), dir: [-1, 0, 0], cor: t ? C.branco : C.rosa }); h.recuo = (t ? 0.12 : 0.3) * fortes } }
    if (e.e === "desmaiou") { const h = herois[e.i]; h.p.tocar("nocaute", { mistura: 0.08, vez: true }) }
  }
  if (t === PERFEITO) { const i = ev.find((e) => e.e === "golpe")?.i ?? 0; numero(peitoH(herois[i]).add(new V3(0, 0.6, 0)), "Perfeito!", "texto perfeito"); som.tocar("aparar") } else som.tocar(t ? "bloquear" : "apanhar")
  palco.tremer(Math.min(1, (t === PERFEITO ? 0.3 : t ? 0.35 : 0.5) + fortes * 0.22)); segurar(t === PERFEITO ? 0.11 : t ? 0.05 : 0.08); if (g.forte) clarear(0.5)
}

// ---------------------------------------------------------------- a floor from the door to the gate
let turnos = 0, comeco = null
async function lutar(onda, oficios, vidas, impulso) {
  comeco = { semente: (Number(q.get("semente") ?? 0) || Math.floor(Math.random() * 1e9)) + (onda === "chefe" ? 1 : 0), grupo: oficios, onda, ...(vidas ? { vidas } : {}), ...(impulso === undefined ? {} : { impulso }) }
  entradas.length = 0; luta = criarLuta(comeco); porFeras(luta); alvoAtual = 0; escrever(); ui.grupo.hidden = false; tela.classList.add("quieto")
  for (const f of feras) f.e.style.visibility = "hidden"
  if (onda === "chefe") { // it comes down from the tower
    const f = feras[0]; f.b.raiz.position.y = 22; if (palco.retrato) plano.geral(); else palco.plano([-3.4, 1.5, 9.6], [3.0, 2.6, -0.6], 44, { v: 2.5 }); som.musica(0); await espera(0.5); som.tocar("sino", 0.7); await espera(1.0)
    await animar(0.5, (k) => (f.b.raiz.position.y = PISO + 22 * (1 - k * k))); som.tocar("chao"); palco.tremer(1); clarear(0.35); fx.poeira(f.casa, 5); fx.anel(f.casa.clone().setY(PISO + 0.07), { raio: 9, dur: 0.9, cor: C.branco }); f.b.tocarSino(7); segurar(0.12)
    for (const h of herois) if (luta.grupo[herois.indexOf(h)].vida) h.p.tocar("apanhar_peito", { mistura: 0.1, vez: true, velocidade: 1.3, fim: () => descansar(h) }); await espera(0.5); f.b.atuar("furia"); await espera(0.45); som.tocar("sino", 1); som.tocar("furia"); titulo("Sineiro", "Guardião do primeiro andar", true); await espera(2.3); som.musica(2)
  } else { titulo("Jardim dos Sinos", "Andar 1"); plano.geral(); await espera(2.4); som.musica(1) }
  for (const f of feras) f.e.style.visibility = ""; tela.classList.remove("quieto")
  while (!luta.fim) await (luta.vez.lado === "grupo" ? vezDoGrupo() : vezDoInimigo())
  turnos += luta.turno
  const r = repetir(comeco, entradas); window.__confere = (window.__confere ?? []).concat(JSON.stringify(r) === JSON.stringify(luta)) // what a server would conclude
  return luta.fim
}
async function andar(oficios) {
  turnos = 0; Object.assign(conta, { perfeitos: 0, total: 0 }); ui.topo.hidden = false; await porHerois(oficios); plano.geral()
  for (const h of herois) correr(h, h.casa, 1.1).then(() => { h.p.raiz.rotation.y = Math.PI / 2; h.p.tocar("em_pe", { mistura: 0.25 }) })
  let vidas = null, impulso
  if (q.get("onda") !== "chefe") {
    if ((await lutar("guarda", oficios)) === "perdeu") return fim(false, oficios)
    vidas = luta.grupo.map((h) => Math.min(h.max, h.vida + Math.round(h.max * 0.5))); impulso = luta.impulso
    plano.geral(); for (const [i, h] of herois.entries()) { if (!luta.grupo[i].vida) h.p.tocar("levantar_do_chao", { mistura: 0.2, vez: true, fim: () => h.p.tocar("em_pe") }); else h.p.tocar("comemora", { mistura: 0.2 }); fx.cura(h.casa) } luta.grupo.forEach((h, i) => (h.vida = vidas[i])); escrever(); som.tocar("cura"); dica("O grupo respira e recupera metade da vida.", 2.4, false); await espera(2.5); for (const h of herois) descansar(h)
  }
  fim((await lutar("chefe", oficios, vidas, impulso)) === "venceu", oficios)
}
async function fim(ganhou, oficios) {
  som.musica(null); som.tocar(ganhou ? "vencer" : "perder"); tela.classList.add("quieto"); ui.grupo.hidden = true
  if (ganhou) { // the lock lights up
    for (const [i, h] of herois.entries()) { if (!luta.grupo[i].vida) h.p.tocar("levantar_do_chao", { mistura: 0.2, vez: true, fim: () => h.p.tocar("comemora") }); else h.p.tocar(["comemora", "pular_de_alegria", "danca"][i], { mistura: 0.25 }); h.p.raiz.rotation.y = 0.35; h.p.raiz.position.set((i - (herois.length - 1) / 2) * 1.7 + (palco.retrato ? 0 : 1.1), PISO, -4.6) }
    const S = new V3(0, 3.2, -12.1); if (palco.retrato) palco.plano([0.6, 2.2, 5.5], [0, -0.4, -6], 56, { corte: true }); else palco.plano([-0.6, 1.7, 3.4], [-1.9, 2.4, -8], 48, { corte: true }); clarear(0.9); fx.anel(S, { chao: false, raio: 7, dur: 1.4, cor: C.azul, losango: true }); cada(() => { if (Math.random() < 0.5) { const a = Math.random() * 6.28; fx.um({ x: S.x + Math.cos(a) * 1.3, y: S.y + Math.sin(a) * 1.3, z: S.z + 0.3 }, { tipo: "estrela", v: [Math.cos(a) * 1.6, Math.sin(a) * 1.6 + 0.6, 1], tam: 0.3, dur: 1.3, cor: Math.random() < 0.5 ? C.azul : C.ouro }) } }); palco.tremer(0.5)
    await espera(1.5)
  } else { lento = 1; plano.geral(); await espera(1.6) }
  const f = el(`<div class="folha-luta cortado final" role="dialog" aria-label="Fim da luta"><h1>${ganhou ? "Andar 1 vencido" : chefe ? "O Sineiro continua de pé" : "Os guardas continuam de pé"}</h1><p>${ganhou ? "O caminho pro andar 2 está marcado." : "Você não perde nada. Respira e tenta de novo."}</p><div class="contas"><div><b>${turnos}</b><span>turnos</span></div><div><b>${conta.total ? Math.round((conta.perfeitos / conta.total) * 100) : 0}%</b><span>perfeitos</span></div><div><b>${luta.grupo.filter((h) => h.vida).length}/${luta.grupo.length}</b><span>de pé</span></div></div><button class="entrar cortado">Lutar de novo</button></div>`)
  tela.append(f); window.__fim = ganhou ? "venceu" : "perdeu"
  f.querySelector(".entrar").onclick = () => { f.remove(); for (const a of [...tarefas]) if (a.sempre) tarefas.delete(a); for (const x of feras) { x.b.raiz.removeFromParent(); x.e.remove() } feras = []; for (const h of herois) h.p.raiz.visible = false; ui.grupo.hidden = true; entrada(oficios) }
}
function entrada(antes = ["punho", "arremesso", "torcida"]) {
  let quem = [...antes]; ui.topo.hidden = true; tela.classList.add("quieto"); chefe = false
  if (palco.retrato) palco.plano([0, 5, 21], [0, 3.4, 0], 52, { corte: true }); else palco.plano([-1.5, 3.0, 17.5], [-4.0, 5.2, -4], 46, { corte: true })
  const SOBRE = { punho: "De perto, rápido, quebra a postura.", arremesso: "De longe, acerta em todo mundo.", torcida: "Luz, cura e proteção pro grupo." }
  const f = el(`<div class="folha-luta cortado" role="dialog" aria-label="Entrar no andar"><h1>Jardim dos Sinos</h1><p>Primeiro andar da torre. Escolha de um a três.</p><div class="escolha">${Object.keys(OFICIOS).map((o) => `<button class="cortado" data-o="${o}">${svg(ICONE[DAS[o][0]], 30)}<span><b>${OFICIOS[o].nome}</b><span>${SOBRE[o]}</span></span></button>`).join("")}</div><button class="chave">Sem reflexo: todo golpe conta como bom</button><button class="entrar cortado">Entrar</button></div>`)
  const pintar = () => { for (const b of f.querySelectorAll("[data-o]")) b.setAttribute("aria-pressed", quem.includes(b.dataset.o)); f.querySelector(".chave").setAttribute("aria-pressed", ajustes.semReflexo) }
  for (const b of f.querySelectorAll("[data-o]")) b.onclick = () => { const o = b.dataset.o; if (quem.includes(o)) { if (quem.length === 1) return som.tocar("naoDa"); quem = quem.filter((x) => x !== o) } else quem = Object.keys(OFICIOS).filter((x) => x === o || quem.includes(x)); som.tocar("passar"); pintar() }
  f.querySelector(".chave").onclick = () => { botaoReflexo.onclick(); pintar() }; f.querySelector(".entrar").onclick = () => { som.acordar(); som.tocar("escolher"); f.remove(); andar(quem) }
  pintar(); tela.append(f); f.querySelector(".entrar").focus({ preventScroll: true })
}

// ---------------------------------------------------------------- each frame
const topoDe = new V3()
function quadro(real) {
  let dt = real * lento; if (parado > 0) { parado -= real; dt = real * 0.04 }
  T += dt; const agora = [...tarefas]
  for (const a of agora) { if (a.sempre) { a.sempre(dt); continue } const k = Math.min(1, (T - a.t0) / a.s); a.f(k); if (k >= 1) { tarefas.delete(a); a.ok() } }
  for (let i = esperas.length - 1; i >= 0; i--) if (esperas[i].t <= T) esperas.splice(i, 1)[0].ok()
  for (const h of herois) { h.p.atualizar(dt); h.recuo = Math.max(0, (h.recuo ?? 0) - dt * 1.1); h.p.malha.position.z = h.p.raiz.children[1].position.z = -(h.recuo ?? 0) }
  for (const f of feras) { f.b.atualizar(dt); f.recuo = Math.max(0, (f.recuo ?? 0) - dt * 1.3); if (!f.b.falta() && f.b.raiz.position.y < 1) f.b.raiz.position.x = f.casa.x + f.recuo }
  marca.visible = !!vez; if (vez) { const c = herois[luta.vez.i].casa; marca.position.set(c.x, PISO + 0.03, c.z); marca.rotation.y += real * 0.9; marca.scale.setScalar(1 + Math.sin(T * 4) * 0.05) }
  palco.passo(dt, real); passarMomentos(); fx.passo(dt, palco.camera, palco.render.domElement.height)
  const [w, hh] = palco.tela, postos = []
  if (palco.retrato) { // a phone held upright: side by side at the top
    const v = feras.filter((f) => !f.morto).map((f) => [f, palco.projetar(f.casa)?.[0] ?? 0]).sort((a, b) => a[1] - b[1]), l = v.length > 1 ? (w - 36) / 2 : Math.min(w - 24, 300)
    v.forEach(([f], i) => { f.e.style.width = l + "px"; f.e.style.marginLeft = -l / 2 + "px"; f.e.style.transform = `translate(${v.length > 1 ? 12 + l / 2 + i * (l + 12) : w / 2}px,${76 + (v.length > 1 ? Math.max(...v.map(([x]) => x.e.offsetHeight)) - f.e.offsetHeight : 0)}px)` })
  } else if (hh < 480) { // a phone on its side: in a row at the top left, off the creatures
    feras.filter((f) => !f.morto).forEach((f, i) => { const l = f.t === "sineiro" ? 260 : 200; f.e.style.width = l + "px"; f.e.style.marginLeft = -l / 2 + "px"; f.e.style.transform = `translate(${12 + l / 2 + i * (l + 10)}px,12px)` })
  } else for (const f of feras) { f.e.style.width = f.e.style.marginLeft = ""; if (f.t === "sineiro") topoDe.set(f.casa.x + 0.3, PISO + 4.85, f.casa.z); else topoDe.copy(f.casa).setY(PISO + CIMA[f.t]); const s = palco.projetar(topoDe); if (!s) continue; const a = f.e.offsetHeight, l = f.e.offsetWidth / 2; let x = Math.max(l + 10, Math.min(w - l - 10, s[0])), y = Math.max(x + l > w - 240 ? 74 : 14, Math.min(hh - a - 10, s[1] - a - 10)); for (const o of postos) if (Math.abs(o[0] - x) < l * 2 + 6 && Math.abs(o[1] - y) < a + 6) { x = o[0] + (x >= o[0] ? 1 : -1) * (l * 2 + 10) } postos.push([x, y]); f.e.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)` }
  palco.desenhar()
}
window.__andar = async (s, passo = 1 / 30) => { for (let t = 0; t < s - 1e-6; t += passo) { ultimo = performance.now(); quadro(passo); for (const a of document.getAnimations()) { a.pause(); const f = a.effect.getComputedTiming().endTime, x = (a.currentTime ?? 0) + passo * 1000; if (x >= f) a.finish(); else a.currentTime = x } for (let i = 0; i < 6; i++) await Promise.resolve(); await new Promise((r) => setTimeout(r)) } }
window.__estado = () => ({ T, fim: window.__fim, onda: comeco?.onda, turno: luta?.turno, vez: luta?.vez, escolhendo: !!vez, vidas: luta?.grupo.map((h) => h.vida), inimigos: luta?.inimigos.map((e) => [e.tipo, e.vida, e.plano.golpe]), momentos: momentos.map((m) => +(m.t - T).toFixed(2)), bytes: JSON.stringify(entradas).length, confere: window.__confere })
window.__entradas = entradas; window.__palco = palco
if (q.has("auto") || q.has("direto")) andar((q.get("grupo") ?? "punho,arremesso,torcida").split(",")); else entrada()
quadro(1 / 60); window.__pronto = true
if (!navigator.webdriver) palco.render.setAnimationLoop((n) => { const dt = Math.min(0.05, Math.max(0, (n - ultimo) / 1000)); ultimo = n; quadro(dt) })
