// The house: everybody's first one comes furnished, and what's in it is its owner's to change (catalogo.js). "Decorar"
// turns the room into a dollhouse: pick a piece from the drawer, drag it, turn it, paint it, put it away. What's out counts
// against one's Σ and comes back the moment it's stored. Kept in this browser for now: about 8 bytes a piece.
import * as THREE from "three"
import { criarSala } from "./sala.js"
import { c } from "./visual.js"
import { CATALOGO, CATEGORIAS, PAREDES, PISOS, PRONTAS, QUARTO, assentosDe } from "./catalogo.js"
import { icone } from "./icones.js"

const OITAVO = Math.PI / 4, GRADE = 0.1, { w: W, d: D } = QUARTO
const PAREDE = { n: { giro: 0, em: (a) => [a, -D / 2], nx: 0, nz: -1, longe: D / 2, larg: W }, s: { giro: Math.PI, em: (a) => [-a, D / 2], nx: 0, nz: 1, longe: D / 2, larg: W }, o: { giro: Math.PI / 2, em: (a) => [-W / 2, -a], nx: -1, nz: 0, longe: W / 2, larg: D }, l: { giro: -Math.PI / 2, em: (a) => [W / 2, a], nx: 1, nz: 0, longe: W / 2, larg: D } }
const num = (n) => n.toLocaleString("pt-BR")
const el = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstElementChild }
const FORCA = { luz: 1.15, janela: 0.7 }

export async function criarCasa({ ler, pintura, hora, render, alinhar, sigma }) {
  let som = { tocar() {} }, tela = null // from ligar(), once the menu is there
  const [moveis, quarto] = await Promise.all([ler("moveis"), ler("quarto")])
  const moldes = Object.fromEntries(moveis.children.map((o) => [o.name, o]))
  for (const g of [moveis, quarto]) g.traverse((o) => o.isMesh && alinhar(o.geometry))
  const medidas = {}
  const caixa = new THREE.Box3(), meio = new THREE.Vector3(), tam = new THREE.Vector3()
  for (const [id, o] of Object.entries(moldes)) { o.updateMatrixWorld(true); caixa.makeEmpty(); o.traverse((m) => { if (m.isMesh) { m.geometry.computeBoundingBox(); caixa.union(m.geometry.boundingBox.clone().applyMatrix4(m.matrixWorld)) } }); caixa.getCenter(meio); caixa.getSize(tam); medidas[id] = { x: meio.x, y: meio.y, z: meio.z, w: tam.x, h: tam.y, d: tam.z, y0: caixa.min.y } }
  const sala = criarSala({ pintura, hora, w: W, d: D })
  sala.vestir(quarto); sala.cena.add(quarto)
  const lados = Object.fromEntries(quarto.children.map((o) => [o.name, o]))
  for (const k of "nsol") { sala.paredes.push({ o: lados[k], ...PAREDE[k] }); lados[k].traverse((m) => { if (m.isMesh) m.castShadow = false }) }
  const raiz = new THREE.Group(); sala.cena.add(raiz)
  const base = new THREE.Mesh(new THREE.BoxGeometry(W + 0.3, 0.3, D + 0.3).translate(0, -0.16, 0), new THREE.MeshBasicMaterial({ color: c("#fff0d4") })); sala.cena.add(base)

  let dono = null, minha = false, planta = null, pecas = [], voltas = []
  // ---------------------------------------------------------------- pieces
  const nova = (id, cor) => { const o = moldes[id].clone(); o.traverse((m) => { if (m.isMesh) m.userData = { ...m.userData } }); const p = { id, o, cor: cor ?? CATALOGO[id].cor ?? 0, x: 0, z: 0, y: 0, g: 0, lado: null }; raiz.add(o); pintar(p); return p }
  const pintar = (p) => { sala.vestir(p.o, giroDe(p)); const k = CATALOGO[p.id].cores; if (k) sala.pintar(p.o, k[p.cor % k.length]) }
  const giroDe = (p) => (p.lado ? PAREDE[p.lado].giro : p.g * OITAVO)
  function por(p) {
    if (p.lado) { const q = PAREDE[p.lado], [x, z] = q.em(p.x); p.o.position.set(x, p.y, z) } else p.o.position.set(p.x, p.y, p.z)
    p.o.rotation.y = giroDe(p)
  }
  const retangulo = (p) => { const m = medidas[p.id], a = giroDe(p), co = Math.cos(a), se = Math.sin(a); return { x: p.x + m.x * co + m.z * se, z: p.z - m.x * se + m.z * co, w: m.w * 0.94, d: m.d * 0.94, giro: a } }
  const cantos = (r, f = 0) => [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => { const a = (i * r.w) / 2 + i * f, b = (j * r.d) / 2 + j * f; return [r.x + a * Math.cos(r.giro) + b * Math.sin(r.giro), r.z - a * Math.sin(r.giro) + b * Math.cos(r.giro)] })
  function batem(a, b) { // two turned rectangles
    const A = cantos(a), B = cantos(b)
    for (const r of [a, b]) for (const [ex, ez] of [[Math.cos(r.giro), -Math.sin(r.giro)], [Math.sin(r.giro), Math.cos(r.giro)]]) { const p = A.map(([x, z]) => x * ex + z * ez), q = B.map(([x, z]) => x * ex + z * ez); if (Math.max(...p) <= Math.min(...q) + 0.01 || Math.max(...q) <= Math.min(...p) + 0.01) return false }
    return true
  }
  const PORTA = { x: -QUARTO.porta, z: D / 2 - 0.45, w: 1.1, d: 0.9, giro: 0 }
  /** Can it stand there? */
  function cabe(p) {
    const t = CATALOGO[p.id].onde
    if (t === "parede") {
      const m = medidas[p.id], larg = PAREDE[p.lado].larg, y0 = p.y + m.y - m.h / 2, y1 = y0 + m.h
      if (Math.abs(p.x) + m.w / 2 > larg / 2 - 0.05 || y0 < 1.1 && m.d > 0.15 && false || y0 < 0.3 || y1 > 2.9) return false
      if (p.lado === "s" && Math.abs(p.x - QUARTO.porta) < m.w / 2 + 0.65 && y0 < 2.15) return false
      if (p.id !== "varal_luzes" && JANELAS[p.lado].some((x) => Math.abs(p.x - x) < m.w / 2 + 1.15 && y0 < 2.6 && y1 > 0.85)) return false
      return !pecas.some((o) => { if (o === p || o.lado !== p.lado) return false; const n = medidas[o.id]; return Math.abs(o.x - p.x) < (m.w + n.w) / 2 - 0.02 && Math.abs(o.y + n.y - p.y - m.y) < (m.h + n.h) / 2 - 0.02 })
    }
    const r = retangulo(p)
    if (cantos(r).some(([x, z]) => Math.abs(x) > W / 2 - 0.02 || Math.abs(z) > D / 2 - 0.02)) return false
    if (t === "tapete") return !pecas.some((o) => o !== p && CATALOGO[o.id].onde === "tapete" && batem(r, retangulo(o)))
    if (batem(r, PORTA)) return false
    return !pecas.some((o) => o !== p && o.lado === null && CATALOGO[o.id].onde !== "tapete" && !(p.sobre === o) && o.sobre !== p && !(p.sobre && p.sobre !== o && o.sobre !== p.sobre) && batem(r, retangulo(o)))
  }
  const JANELAS = { n: [-1.9, 1.9], o: [0], l: [], s: [] }
  /** A small thing lands on the table under it. */
  function pousar(p) {
    p.sobre = null; p.y = CATALOGO[p.id].onde === "tapete" ? 0.004 : 0
    if (CATALOGO[p.id].onde !== "solto") return
    const r = retangulo(p), q = { ...r, w: 0.05, d: 0.05 }
    for (const o of pecas) if (o !== p && CATALOGO[o.id].topo && batem(q, retangulo(o))) { p.sobre = o; p.y = CATALOGO[o.id].topo }
  }
  function acabou() { // after any change: where one can walk and sit, and the lamps' light
    sala.obstaculos(pecas.filter((p) => !p.lado && !p.sobre && CATALOGO[p.id].onde !== "tapete").map(retangulo))
    sala.assentos.length = 0
    sala.assentos.push(...assentosDe(pecas.filter((p) => !p.lado)))
    const luzes = []
    raiz.updateMatrixWorld(true); quarto.updateMatrixWorld(true)
    raiz.traverse((o) => { if (o.userData.tipo === "luz") luzes.push({ p: o.getWorldPosition(new THREE.Vector3()), cor: c(o.userData.cor), raio: o.userData.raio * 1.25, forca: FORCA.luz }) })
    for (const [x, z] of [[-1.9, -2.6], [1.9, -2.6], [-3.4, 0]]) luzes.push({ p: new THREE.Vector3(x, 1.6, z), cor: c("#cfe0ff"), raio: 2.6, forca: 0.35 }) // what comes in by the windows
    luzes.push({ p: new THREE.Vector3(0, 2.6, 0.4), cor: c("#ffe3b8"), raio: 5.2, forca: 0.42 })
    sala.luzes(luzes)
  }
  const total = (sem) => pecas.reduce((s, p) => s + (p === sem ? 0 : CATALOGO[p.id].vale), 0)

  // ---------------------------------------------------------------- kept and read
  const guardar = () => ({ parede: planta.parede, piso: planta.piso, pecas: pecas.map((p) => (p.lado ? [p.id, p.lado, +p.x.toFixed(2), +p.y.toFixed(2), p.cor] : [p.id, +p.x.toFixed(2), +p.z.toFixed(2), p.g, p.cor])) })
  function abrir(pl) {
    for (const p of pecas) p.o.removeFromParent()
    pecas = []; planta = { parede: pl.parede, piso: pl.piso }
    for (const [id, a, b, g, cor] of pl.pecas) { if (!moldes[id]) continue; const p = nova(id, cor); if (typeof a === "string") { p.lado = a; p.x = b; p.y = g } else { p.x = a; p.z = b; p.g = g } pecas.push(p) }
    for (const p of pecas) { if (!p.lado) pousar(p); pintar(p); por(p) }
    for (const k of "nsol") sala.pintar(lados[k], PAREDES[planta.parede % PAREDES.length]); sala.pintar(lados.piso, PISOS[planta.piso % PISOS.length])
    acabou()
  }
  const CHAVE = "mundo:casa"
  const salvar = () => { try { localStorage.setItem(CHAVE, JSON.stringify(guardar())) } catch { /* private window: it lasts while the page does */ } casa.aoSalvar?.(guardar()) }

  // ---------------------------------------------------------------- decorating
  let editando = false, sel = null, cat = "moveis", antes = null, arrasta = null
  const foto = new Map()
  /** A picture of each piece for the drawer, taken once. */
  function fotografar(id, L = 192) {
    if (foto.has(id)) return foto.get(id)
    const alvo = new THREE.WebGLRenderTarget(L, L, { samples: 4 }), cena = new THREE.Scene(), m = medidas[id], o = nova(id); o.o.removeFromParent(); cena.add(o.o)
    const sol = new THREE.DirectionalLight(); cena.add(sol)
    const r = Math.hypot(m.w, m.h, m.d) * 0.54, k = new THREE.OrthographicCamera(-r, r, r, -r, 0.1, 40); k.position.set(m.x + 4, m.y + 3.4, m.z + 6.4); k.lookAt(m.x, m.y, m.z); k.updateMatrixWorld()
    const cor = render.getClearColor(new THREE.Color()), a = render.getClearAlpha(); render.setClearColor(0, 0); render.setRenderTarget(alvo); render.clear(); render.render(cena, k)
    const px = new Uint8Array(L * L * 4); render.readRenderTargetPixels(alvo, 0, 0, L, L, px); render.setRenderTarget(null); render.setClearColor(cor, a); alvo.dispose()
    const t = document.createElement("canvas"); t.width = t.height = L; const g = t.getContext("2d"), im = g.createImageData(L, L)
    for (let y = 0; y < L; y++) im.data.set(px.subarray((L - 1 - y) * L * 4, (L - y) * L * 4), y * L * 4)
    g.putImageData(im, 0, 0); foto.set(id, t.toDataURL()); return foto.get(id)
  }
  const gaveta = el(`<div class="gaveta" hidden role="region" aria-label="Decorar a casa"><div class="folha cortado">
    <header><h2>Decorar</h2><button class="fechar" aria-label="Terminar">${icone("fechar")}</button></header>
    <div class="saldo"><div class="barra"><i></i></div><small></small></div>
    <div class="abas" role="tablist">${[...CATEGORIAS, ["sala", "Quarto"]].map(([id, n]) => `<button role="tab" data-cat="${id}" aria-selected="false">${n}</button>`).join("")}</div>
    <div class="pecas"></div></div></div>`)
  const barra = el(`<div class="na-peca cortado" hidden><b></b><div class="cores"></div><button data-faz="girar">Girar<kbd>R</kbd></button><button data-faz="guardar">Guardar<kbd>Del</kbd></button></div>`)
  const $ = (q) => gaveta.querySelector(q)
  function saldo() { const t = total(); $(".saldo i").style.width = Math.min(100, (t / Math.max(1, sigma)) * 100) + "%"; $(".saldo small").innerHTML = `<span>${num(t)} Σ na casa</span><span>cabem mais ${num(Math.max(0, sigma - t))} Σ</span>` }
  function gavetas() {
    for (const b of gaveta.querySelectorAll("[data-cat]")) b.setAttribute("aria-selected", b.dataset.cat === cat)
    const cores = (titulo, lista, qual, agora) => `<h3>${titulo}</h3><div class="cores">${lista.map((k, i) => `<button data-${qual}="${i}" aria-label="Cor ${i + 1}" aria-pressed="${i === agora}" style="--c:${k}"></button>`).join("")}</div>`
    const falta = (k) => sigma < k.abre, rank = (k) => window.Sigma.ranque(k.abre).nome
    $(".pecas").innerHTML = cat === "sala" ? cores("Parede", PAREDES, "parede", planta.parede) + cores("Piso", PISOS, "piso", planta.piso) + (casa.aberta === null ? "" : `<h3>Porta</h3><div class="frases">${[["sim", "Aberta pra visita"], ["nao", "Trancada"]].map(([v, t]) => `<button class="cortado" data-porta="${v}" aria-pressed="${(v === "sim") === casa.aberta}">${t}</button>`).join("")}</div>`) + `<h3>Recomeçar</h3><div class="frases">${PRONTAS.map((_, i) => `<button class="cortado" data-pronta="${i}">${["Primeira casa", "Casa rosa", "Casa verde"][i]}</button>`).join("")}</div>`
      : `<div class="grade">${Object.entries(CATALOGO).filter(([, k]) => k.cat === cat).sort((a, b) => a[1].abre - b[1].abre || a[1].vale - b[1].vale).map(([id, k]) => `<button class="peca cortado" data-peca="${id}" ${falta(k) ? "aria-disabled=true" : ""}><img src="${fotografar(id)}" alt=""><b>${k.nome}</b><small>${falta(k) ? `Abre no ${rank(k)}` : k.vale ? `${num(k.vale)} Σ` : "Livre"}</small></button>`).join("")}</div>`
  }
  const aviso = (t) => { const s = $(".saldo small"); s.innerHTML = `<span class="aviso">${t}</span>`; clearTimeout(aviso.t); aviso.t = setTimeout(saldo, 2600); som.tocar("voltar") }
  const lembrar = () => { voltas.push(JSON.stringify(guardar())); if (voltas.length > 40) voltas.shift() }
  const marca = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: new THREE.Color() } }, vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec2 u; uniform vec3 k; void main(){ vec2 d = min(u, 1.0 - u); float b = 1.0 - smoothstep(0.03, 0.05, min(d.x, d.y)); gl_FragColor = vec4(k, 0.22 + 0.7 * b); }" }))
  marca.visible = false; sala.cena.add(marca)
  const SIM = new THREE.Color(0.25, 0.5, 1.5), NAO = new THREE.Color(1.5, 0.25, 0.2)
  function escolher(p) {
    sel = p; barra.hidden = !p; marca.visible = Boolean(p); if (!p) return
    const k = CATALOGO[p.id]; barra.querySelector("b").textContent = k.nome; barra.querySelector(".cores").innerHTML = (k.cores ?? []).map((x, i) => `<button data-cor="${i}" aria-label="Cor ${i + 1}" aria-pressed="${i === p.cor}" style="--c:${x}"></button>`).join(""); barra.querySelector("[data-faz=girar]").hidden = Boolean(p.lado)
  }
  const assentar = (p) => { if (!p.lado) pousar(p); por(p); p.ruim = !cabe(p) }
  function mudar(p) { // turned or moved by key: back if it doesn't fit
    for (const o of pecas) if (o.sobre === p || o === p) assentar(o)
    acabou(); saldo(); salvar()
  }
  function tirar(p) { if (!p) return; lembrar(); pecas = pecas.filter((o) => o !== p); p.o.removeFromParent(); for (const o of pecas) if (o.sobre === p) assentar(o); escolher(null); acabou(); saldo(); salvar(); som.tocar("voltar") }
  function girar(p, v = 1) {
    if (!p || p.lado) return
    lembrar(); const g = p.g
    for (let i = 1; i <= 8; i++) { p.g = (g + v * i + 8) % 8; assentar(p); if (!p.ruim) break }
    pintar(p); mudar(p); som.tocar("passar")
  }
  function colocar(id) {
    const k = CATALOGO[id]
    if (sigma < k.abre) return aviso(`${k.nome} abre no ${window.Sigma.ranque(k.abre).nome}`)
    if (total() + k.vale > sigma) return aviso(`Faltam ${num(total() + k.vale - sigma)} Σ. Guarde alguma coisa antes.`)
    lembrar()
    const p = nova(id); let melhor = null
    if (k.onde === "parede") { for (const l of ["n", "l", "o", "s"]) for (let a = 0; a < PAREDE[l].larg / 2 && !melhor; a += 0.2) for (const s of [1, -1]) { p.lado = l; p.x = a * s; p.y = id === "varal_luzes" ? 2.75 : 1.75; if (!melhor && cabe(p)) melhor = [l, p.x, p.y] } if (melhor) [p.lado, p.x, p.y] = melhor }
    else for (let r = 0; r < 4.4 && !melhor; r += 0.25) for (let i = 0; i < 12; i++) { p.x = Math.round((Math.sin(i * 0.5236) * r) / GRADE) * GRADE; p.z = Math.round((Math.cos(i * 0.5236) * r) / GRADE) * GRADE; pousar(p); if (cabe(p)) { melhor = 1; break } }
    if (!melhor) { p.o.removeFromParent(); voltas.pop(); return aviso("Não tem lugar livre pra isso") }
    pecas.push(p); pintar(p); assentar(p); escolher(p); acabou(); saldo(); salvar(); som.tocar("escolher")
  }
  gaveta.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b) return; const d = b.dataset
    if (b.matches(".fechar")) casa.editar(false)
    else if (d.cat) { cat = d.cat; gavetas(); som.tocar("passar") }
    else if (d.peca) colocar(d.peca)
    else if (d.porta) { casa.aoTrancar(d.porta === "nao"); som.tocar("escolher") }
    else if (d.pronta) { lembrar(); escolher(null); abrir(PRONTAS[d.pronta]); if (total() > sigma) { voltar(); return aviso("Essa casa não cabe no seu saldo") } saldo(); gavetas(); salvar(); som.tocar("escolher") }
    else for (const q of ["parede", "piso"]) if (d[q]) { lembrar(); planta[q] = Number(d[q]); if (q === "piso") sala.pintar(lados.piso, PISOS[planta.piso]); else for (const k of "nsol") sala.pintar(lados[k], PAREDES[planta.parede]); gavetas(); salvar(); som.tocar("passar") }
  })
  barra.addEventListener("click", (e) => { const b = e.target.closest("button"); if (!b || !sel) return; if (b.dataset.cor) { lembrar(); sel.cor = Number(b.dataset.cor); pintar(sel); escolher(sel); salvar(); som.tocar("passar") } else if (b.dataset.faz === "girar") girar(sel); else tirar(sel); b.blur() })
  const voltar = () => { const v = voltas.pop(); if (!v) return; escolher(null); abrir(JSON.parse(v)); saldo(); gavetas(); salvar(); som.tocar("voltar") }
  addEventListener("keydown", (e) => {
    if (!editando) return
    const k = e.key.toLowerCase()
    if ((e.ctrlKey || e.metaKey) && k === "z") { e.preventDefault(); return voltar() }
    if (e.ctrlKey || e.metaKey || e.altKey) return
    if (k === "m" || k === "t") { e.preventDefault(); e.stopImmediatePropagation() }
    else if (k === "r") girar(sel, e.shiftKey ? -1 : 1)
    else if (k === "delete" || k === "backspace") tirar(sel)
    else if (k === "escape") { e.preventDefault(); e.stopImmediatePropagation(); if (sel) escolher(null); else casa.editar(false) }
  }, true)

  // the pointer: a piece is taken where it was touched and follows along the floor or the walls
  const raio = new THREE.Raycaster(), ndc = new THREE.Vector2(), chaoP = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), alvo = new THREE.Vector3()
  const mirar = (x, y, camera) => raio.setFromCamera(ndc.set((x / innerWidth) * 2 - 1, 1 - (y / innerHeight) * 2), camera)
  const naParede = () => { let m = null; for (const k of "nsol") { if (!lados[k].visible) continue; const q = PAREDE[k], pl = new THREE.Plane(new THREE.Vector3(-q.nx, 0, -q.nz), q.longe), v = raio.ray.intersectPlane(pl, alvo); if (!v || v.y < 0 || v.y > 3.1) continue; const a = k === "n" ? v.x : k === "s" ? -v.x : k === "o" ? -v.z : v.z, t = v.distanceTo(raio.ray.origin); if (Math.abs(a) < q.larg / 2 && (!m || t < m.t)) m = { lado: k, a, y: v.y, t } } return m }

  const casa = {
    sala, porta: { x: -QUARTO.porta, z: D / 2 - 0.75 }, get editando() { return editando }, get minha() { return minha },
    ligar(s, t) { som = s; tela = t; t.append(gaveta, barra) },
    get pecas() { return pecas.length }, total,
    /** Opens someone's: yours from this browser when there's no server, or a neighbour's. */
    entrar(quem, semente = 0, daRede = null) {
      dono = quem; minha = !quem; voltas = []
      if (daRede) return abrir(daRede)
      let pl = PRONTAS[semente % PRONTAS.length]
      if (minha) { pl = PRONTAS[0]; try { pl = JSON.parse(localStorage.getItem(CHAVE)) ?? pl } catch { /* a broken one: the first again */ } }
      else pl = { parede: (semente * 3 + 1) % PAREDES.length, piso: semente % PISOS.length, pecas: pl.pecas.map(([id, a, b, g, k], i) => [id, a, b, g, CATALOGO[id].cores ? (k + semente + (i % 2)) % CATALOGO[id].cores.length : 0]) }
      abrir(pl)
    },
    get dono() { return dono },
    guardar, abrir,
    /** The door, when there's a world for it to open to: null without one. */
    aberta: null, aoTrancar: null, aoSalvar: null,
    trancar(nao) { casa.aberta = nao; if (editando) gavetas() },
    /** For the tests: every piece's picture. */
    folha: (L) => { foto.clear(); return Object.keys(CATALOGO).map((id) => [id, fotografar(id, L)]) },
    editar(sim) {
      if (sim === editando || (sim && !minha)) return
      editando = sim; gaveta.hidden = !sim; tela.classList.toggle("decorando", sim); escolher(null)
      if (sim) { antes = performance.now(); saldo(); gavetas(); som.tocar("abrir") } else { som.tocar("fechar"); document.activeElement?.blur() }
      casa.aoEditar?.(sim)
    },
    /** A press on the picture: true when it took a piece. */
    agarrar(x, y, camera) {
      if (!editando) return false
      mirar(x, y, camera); let m = null
      for (const h of raio.intersectObject(raiz, true)) { let o = h.object; while (o.parent && o.parent !== raiz) o = o.parent; const p = pecas.find((q) => q.o === o); if (p && (!p.lado || lados[p.lado].visible)) { m = { p, h }; break } }
      if (!m) { escolher(null); return false }
      if (m.p !== sel) { escolher(m.p); som.tocar("passar") }
      const p = m.p; arrasta = { p, de: { x: p.x, z: p.z, y: p.y, lado: p.lado }, jafoi: false }
      if (p.lado) { const q = naParede(); arrasta.dx = q ? p.x - q.a : 0; arrasta.dy = q ? p.y - q.y : 0 } else { chaoP.constant = -p.y; const v = raio.ray.intersectPlane(chaoP, alvo); arrasta.dx = v ? p.x - v.x : 0; arrasta.dz = v ? p.z - v.z : 0 }
      return true
    },
    arrastar(x, y, camera) {
      const a = arrasta; if (!a) return; const p = a.p
      if (!a.jafoi) { lembrar(); a.jafoi = true }
      mirar(x, y, camera)
      if (p.lado) { const q = naParede(); if (!q) return; p.lado = q.lado; p.x = Math.round((q.a + a.dx) / GRADE) * GRADE; p.y = Math.round((q.y + a.dy) / GRADE) * GRADE }
      else { chaoP.constant = 0; const v = raio.ray.intersectPlane(chaoP, alvo); if (!v) return; const m = medidas[p.id], r = Math.min(m.w, m.d) / 2; p.x = Math.round(Math.max(-W / 2 + r, Math.min(W / 2 - r, v.x + a.dx)) / GRADE) * GRADE; p.z = Math.round(Math.max(-D / 2 + r, Math.min(D / 2 - r, v.z + a.dz)) / GRADE) * GRADE }
      for (const o of pecas) if (o.sobre === p) { o.x += p.x - (a.ux ?? a.de.x); o.z += p.z - (a.uz ?? a.de.z); por(o) }
      a.ux = p.x; a.uz = p.z
      assentar(p)
    },
    soltar() {
      const a = arrasta; arrasta = null; if (!a?.jafoi) return
      if (a.p.ruim) { const v = voltas.pop(); const i = pecas.indexOf(a.p); abrir(JSON.parse(v)); escolher(pecas[i]); aviso("Aí não cabe") } else { pintar(a.p); mudar(a.p); som.tocar("escolher") }
    },
    /** Each frame, while inside. */
    passo(camera, seg) {
      sala.passo(camera, seg)
      for (const p of pecas) if (p.lado) p.o.visible = lados[p.lado].visible
      if (!sel) return
      const m = medidas[sel.id]
      marca.material.uniforms.k.value = sel.ruim ? NAO : SIM
      if (sel.lado) { marca.visible = false } else { const r = retangulo(sel); marca.visible = true; marca.position.set(r.x, sel.y + 0.045, r.z); marca.rotation.y = r.giro; marca.scale.set(r.w + 0.12, 1, r.d + 0.12) }
      alvo.copy(sel.o.position); alvo.y += m.y + m.h / 2 + 0.25; alvo.project(camera)
      const larg = barra.offsetWidth / 2, x = Math.max(larg + 12, Math.min(innerWidth - larg - 12, (alvo.x * 0.5 + 0.5) * innerWidth)), y = Math.max(96, Math.min(innerHeight - 90, (0.5 - alvo.y * 0.5) * innerHeight))
      barra.style.transform = `translate(${x - larg}px, ${y - 64}px)`
    },
  }
  casa.entrar(null)
  void antes
  return casa
}
