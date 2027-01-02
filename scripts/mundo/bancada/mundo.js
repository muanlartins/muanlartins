// You in the world (ilha.html?menu): walking, running, jumping and sitting, the camera behind you, the places one can go
// to, the trip with no loading screen, what's said and waved, the hour and the picture's quality. Everybody here is made up.
import * as THREE from "three"
import { MIRANTE, ILHAS, LUGARES as ONDE, lugarEm } from "../servidor/lugares.js"
import { HORAS, entreHoras, seguido } from "./visual.js"
import { criarMenu } from "./menu.js"
import { icone } from "./icones.js"
import { criarSom } from "./som.js"
import { criarControle } from "./controle.js"
import { assentos } from "./rotina.js"
import { ACOES } from "../servidor/torcida.js"
import { criarGatas } from "./gatas.js"
import { criarChegada } from "./chegada.js"
import { ALTO } from "./chao.js"
import { PARADAS } from "../servidor/trens.js"
import { PRONTAS } from "./catalogo.js"
import { criarCamera } from "./camera.js"
import { criarPlaca } from "./estadio.js"
import { criarTelevisao } from "./televisao.js"
import { sessaoPublica } from "../servidor/cinema.js"
import * as Conta from "./conta.js"
import { TIPOS as BICHOS, carregarBichos, criarBicho } from "./bichos.js"

const NOMES = ["bia_no_gol", "tavinho", "nanda.exe", "pedrosa", "lulu_77", "capivara", "joaozim", "marimar", "gui_drible", "sol_nascente", "zeca_tatu", "aninha", "rafa_boost", "duda_", "caju", "tinoco", "melzinha", "beto_trem", "ivy", "nico_mar", "pipoca", "jubileu", "lena_luz", "dom_pixel", "kiko", "vovo_gamer", "pitanga", "samba_br", "yuri_z", "flor_de_liz", "gabs", "tati_tap", "bento", "cacau", "ludo", "mirtilo"]
const rad = THREE.MathUtils.degToRad, macio = (k) => k * k * k * (k * (6 * k - 15) + 10)
const daPraca = (g, r, olhar = g) => ({ pos: new THREE.Vector3(Math.sin(rad(g)) * r, 0.13, Math.cos(rad(g)) * r), olhar: rad(olhar) })

// the street's last doors: how far each is from its house's middle, and where the houses round the circle stand (degrees)
const PORTAS = [-0.42 * 1.22, 0], RODA = [[-62, 0], [-20.5, -0.85 * 1.22], [20.5, 0], [62, 0]]
export async function ligarMundo({ carregado = () => 1, cena, camera, moradores, chao, acender, bairro, trem, tela, aplicarHora, fotografar, qualidade, casa, q, cenas, novaLuz }) {
  const { gente } = moradores
  const noAlto = (x, z, olhar) => ({ pos: new THREE.Vector3(MIRANTE.x + x, MIRANTE.y + 0.13, MIRANTE.z + z), olhar: rad(olhar) })
  const naRua = (x, z, olhar) => ({ pos: bairro.localToWorld(new THREE.Vector3(x, 0, z)).setY(0.19), olhar: rad(olhar) + bairro.rotation.y })
  const naIlha = (id) => { const l = ONDE[id]; return { pos: new THREE.Vector3(l.x, ILHAS[id].origem[1], l.z), olhar: l.giro } }
  const LUGARES = {
    praca: { nome: "Praça do Σ", sub: "O centro de tudo", icone: "praca", ...daPraca(8, 9.4, 188) },
    cinema: { nome: "Cinema", sub: "As lives gravadas", icone: "cinema", ...naIlha("cinema") },
    fliperama: { nome: "Fliperama", sub: "Os minijogos", icone: "fliperama", ...naIlha("fliperama") },
    torre: { nome: "Torre do relógio", sub: "A agenda das lives", icone: "torre", ...daPraca(180, 7.4) },
    oficina: { nome: "Oficina", sub: "Os bastidores do canal", icone: "oficina", ...naIlha("oficina") },
    arvore: { nome: "Árvore dos recados", sub: "O mural da torcida", icone: "frase", ...daPraca(44, 8.6) },
    festa: { nome: "Casa da Festa", sub: "A casa das comemorações", icone: "festa", ...naIlha("festa") },
    ginasio: { nome: "Ginásio", sub: "O ringue do canal", icone: "ginasio", ...naIlha("ginasio") },
    estadio: { nome: "Estádio", sub: "Arquibancada a céu aberto", icone: "estadio", ...naIlha("estadio") },
    tribunal: { nome: "Tribunal", sub: "Ordem no recinto!", icone: "tribunal", ...naIlha("tribunal") },
    escola: { nome: "Escola", sub: "A lição está na lousa", icone: "escola", ...naIlha("escola") },
    teatro: { nome: "Teatro", sub: "O palco da fofoca", icone: "teatro", ...naIlha("teatro") },
    estudio: { nome: "Estúdio", sub: "O podcast da torcida", icone: "estudio", ...naIlha("estudio") },
    analise: { nome: "Sala de Análise", sub: "Cada jogada, de todo lado", icone: "analise", ...naIlha("analise") },
    consultorio: { nome: "Consultório", sub: "Um canto pra respirar", icone: "consultorio", ...naIlha("consultorio") },
    obra: { nome: "Terreno em obra", sub: "O que vem por aí", icone: "obra", ...daPraca(245, 11) },
    estacao: { nome: "Estação", sub: "O trem do céu", icone: "estacao", ...daPraca(270, 17.2) },
    estacaoVizinhanca: { nome: "Estação da Vizinhança", sub: "O trem do céu", icone: "estacao", ...naRua(-9.5, 17.5, 0) },
    mirante: { nome: "Mirante", sub: "Onde mora quem chegou no Diamante", icone: "mirante", ...noAlto(-9.2, 0.6, 90) },
    estacaoMirante: { nome: "Estação do Mirante", sub: "O trem do céu", icone: "estacao", ...noAlto(-20.2, 0.6, 270) },
    correio: { nome: "Caixa do Pix", sub: "Seu recado na live", icone: "pix", ...daPraca(160, 7.5) },
    vizinhanca: { nome: "Vizinhança", sub: "Onde a torcida mora", icone: "bairro", ...naRua(-16, 0.4, 90) },
    casa: { nome: "Sua casa", sub: "Lar, doce lar", icone: "casa", ...naRua(-14.2, -4.9, 180) },
  }
  for (const [id, v] of Object.entries(LUGARES)) v.pino = ILHAS[id] ? new THREE.Vector3(ILHAS[id].x, 0, ILHAS[id].z) : id === "casa" ? bairro.localToWorld(new THREE.Vector3(-14.2, 0, -9.7)) : ["torre", "arvore", "obra", "correio"].includes(id) ? v.pos.clone().setY(0).multiplyScalar((id === "correio" ? 9.4 : 14.4) / Math.hypot(v.pos.x, v.pos.z)) : id === "estacao" ? new THREE.Vector3(-19.5, 0, 0) : id === "mirante" ? noAlto(1.5, -0.4, 0).pos : id === "estacaoMirante" ? noAlto(-22.5, 0.6, 0).pos : id === "estacaoVizinhanca" ? bairro.localToWorld(new THREE.Vector3(-9.5, 0, 20)) : id === "praca" ? new THREE.Vector3() : bairro.localToWorld(new THREE.Vector3(4, 0, 0))
  const perto = (p) => Object.entries(LUGARES).filter(([id]) => id !== "casa").reduce((a, [, l]) => { const d = l.pos.distanceTo(p); return d < a[1] ? [l, d] : a }, [null, Infinity])[0].nome

  // ---------------------------------------------------------------- who is who
  const eu = gente[0]
  // ?twitch: the real sign-in · ?servidor&ficha=ana: a made-up one · ?servidor: a visitor · none: alone, with the sample
  const comTwitch = q.has("twitch"), comServidor = comTwitch || q.has("servidor")
  const minhaFicha = () => (comTwitch ? Conta.ficha() : q.get("ficha") ? `dev:${q.get("ficha")}` : null)
  let fantasma = comServidor && !minhaFicha()
  Object.assign(eu, { nome: fantasma ? "Visitante" : comTwitch ? "" : (q.get("ficha") || "lua_azul"), sigma: comServidor ? 0 : 2310, eu: true })
  let rede = null // the others, with ?servidor
  let moraEm = null, inicio = null // sets the island of one's house · where the server says one comes in
  const sigmas = [4820, 130, 690, 1720, 45, 2950, 310, 980, 60, 7600, 210, 1240, 25, 540, 3600, 90, 1400, 405, 12600, 155]
  gente.forEach((p, i) => { if (i) Object.assign(p, { nome: NOMES[(i - 1) % NOMES.length], sigma: sigmas[i % sigmas.length] }) })
  const volta = (d) => Math.atan2(Math.sin(d), Math.cos(d))
  const LACO = new Set(["danca", "passinho", "bater_palmas"]) // goes round until it's over; the others play once
  /** A gesture: yours lasts until you move, a resident stops what it was doing for it. */
  function agir(p, gesto, s = 2.6) {
    if (!gesto || !p.g.tem(gesto)) return
    const dura = LACO.has(gesto) ? s : p.g.duracao(gesto)
    if (p.remoto) return
    if (p !== eu) { p.preso = dura; p.gesto = gesto; p.novo = true; return }
    if (eu.sentado || eu.ar || eu.lugar) return
    eu.gesto = { nome: gesto, resta: dura }; p.g.tocar(gesto, { denovo: true, vez: !LACO.has(gesto) })
  }
  const encarar = (p, alvo) => { if (p.remoto) return; p.quer = Math.atan2(alvo.x - p.x, alvo.z - p.z) }

  // ---------------------------------------------------------------- the light one leaves and arrives in
  const feixe = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 7, 40, 1, true).translate(0, 3.5, 0), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, t: { value: 0 } },
    vertexShader: "varying vec2 u; uniform float k; void main(){ u = uv; vec3 p = position; p.xz *= mix(0.15, 1.0, smoothstep(0.0, 0.7, k)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }",
    fragmentShader: `varying vec2 u; uniform float k; uniform float t;
      void main(){ vec2 g = vec2(u.x * 22.0, u.y * 24.0 - t * 7.0); vec2 f = fract(g) - 0.5; float s = fract(sin(dot(floor(g), vec2(12.9, 78.2))) * 43758.5);
        float losango = smoothstep(0.34, 0.22, abs(f.x) + abs(f.y)) * step(0.72, s);
        float a = k * (pow(max(1.0 - u.y, 0.0), 1.6) * 0.5 + losango * (1.0 - u.y) * 1.3);
        gl_FragColor = vec4(mix(vec3(0.16, 0.38, 1.0), vec3(0.75, 0.87, 1.0), losango) * a * 1.5, 1.0); }`,
  }))
  feixe.visible = false; feixe.frustumCulled = false; cena.add(feixe)

  // ---------------------------------------------------------------- the camera
  const P = new THREE.Vector3(), Q = new THREE.Vector3(), CIMA = new THREE.Vector3(0, 1, 0)
  const frente = (a) => new THREE.Vector3(Math.sin(a), 0, Math.cos(a))
  const dePe = () => innerWidth < innerHeight
  /** Behind you, looking where you look. */
  const atras = (pos, a, visto = {}) => { const f = frente(a), d = dePe() ? 6.2 : 4.9; return { p: pos.clone().addScaledVector(f, -d).addScaledVector(new THREE.Vector3(-f.z, 0, f.x), visto.lado ?? 0).add(new THREE.Vector3(0, visto.lado ? 1.9 : 2.35, 0)), a: pos.clone().addScaledVector(f, visto.lado ? 1.6 : 7).setY(visto.lado ? 1.35 : 2.1), f: dePe() ? 56 : 48 } }
  /** In front of you, standing to the left (or, on a phone, above), the rest of the picture for the menu. */
  const deFrente = (pos, a) => {
    const f = frente(a - (dentro && eu.sentado ? 1.25 : 0.4)), direita = new THREE.Vector3().crossVectors(f.clone().negate(), CIMA)
    if (dePe()) return { p: pos.clone().addScaledVector(f, 4.4).setY(pos.y + 1.15), a: pos.clone().setY(pos.y - 0.25), f: 46 }
    return { p: pos.clone().addScaledVector(f, 4.1).addScaledVector(direita, 0.2).setY(pos.y + 1.3), a: pos.clone().addScaledVector(direita, 1.25).setY(pos.y + 0.98), f: 36 }
  }
  const agoraCam = { p: new THREE.Vector3(), a: new THREE.Vector3(), f: 48 }
  let gatas = null, chegada = null, filme = null, tv = null, carinhos = 0
  let bicho = null, voo = null, aqui = "praca", agora = 0, abertoParaMim = false, viagem = null
  const por = (k) => { camera.position.copy(k.p); camera.lookAt(k.a); if (camera.fov !== k.f) { camera.fov = k.f; camera.updateProjectionMatrix() } }
  const voar = (ate, s, arco = 0, fim) => { voo = { de: { p: agoraCam.p.clone(), a: agoraCam.a.clone(), f: agoraCam.f }, ate, t: 0, s, arco, fim } }
  const onde = () => new THREE.Vector3(eu.x, eu.y, eu.z)

  // ---------------------------------------------------------------- walking
  const ANDAR = 2.6, CORRER = 5, PULO = 4.6, PESO = 13 // the server lets nobody go faster (servidor/protocolo.js)
  Object.assign(eu, { vx: 0, vz: 0, vy: 0, ar: false, sentado: null, gesto: null, rumo: null })
  const livre = () => !filme && !chegada?.ativa && !menu.aberto && !viagem && !passando && janela.hidden
  const bancos = assentos().map((b) => ({ ...b, tipo: "sentar", texto: "Sentar" }))
  const raio = new THREE.Raycaster(), ponto = new THREE.Vector3()
  const controle = criarControle(tela, {
    livre,
    agarrar: (x, y) => casa?.agarrar(x, y, camera), arrastar: (x, y) => casa.arrastar(x, y, camera), soltar: () => casa.soltar(),
    aoPular() { if (eu.ar || eu.lugar || casa?.editando) return; if (eu.sentado) return levantar(); eu.gesto = null; eu.ar = true; eu.vy = PULO; eu.mola = 0.16; eu.vmola = 0.6; eu.g.tocar("salto_ar", { mistura: 0.16 }); som.tocar(chao.agua?.(eu.x, eu.z) ? "agua" : "pulo", 0.5) },
    aoFazer: () => fazer(),
    // a click on the floor: where the ray first goes under it
    aoTocar(px, py) {
      if (casa?.editando) return
      raio.setFromCamera(new THREE.Vector2((px / innerWidth) * 2 - 1, 1 - (py / innerHeight) * 2), camera)
      for (let d = 1; d < 45; d += 0.12) {
        raio.ray.at(d, ponto); const h = chao.altura(ponto.x, ponto.z)
        if (h === null || ponto.y > h) { if (ponto.y < -3) return; continue }
        const [x, z] = [ponto.x, ponto.z]
        if (eu.lugar) return
        if (dentro) { const pts = chao.caminho([eu.x, eu.z], [x, z]); if (!pts) return; if (eu.sentado) levantar(); eu.rumo = pts.slice(1); return eu.rumo.length && alvoNoChao(...pts.at(-1)) }
        return moradores.achar([eu.x, eu.z], [x, z], (pts) => { if (!pts || !livre()) return; if (eu.sentado) levantar(); eu.rumo = pts.slice(1); alvoNoChao(...pts.at(-1)) })
      }
    },
  })
  // where a click sent you: a diamond on the ground
  const marca = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.28, 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.5, 1.6), transparent: true, depthWrite: false }))
  marca.visible = false; cena.add(marca)
  const alvoNoChao = (x, z) => { marca.position.set(x, (chao.altura(x, z) ?? 0) + 0.06, z); marca.visible = true }
  const levantar = () => { const b = eu.sentado; if (!dentro?.casa || dentro.rede) rede?.levantar(); eu.sentado = null; const [x, z] = chao.perto(b.x + Math.sin(b.giro) * 0.6, b.z + Math.cos(b.giro) * 0.6, 1.5) ?? [eu.x, eu.z]; eu.x = x; eu.z = z; eu.g.tocar("em_pe", { mistura: 0.4 }) }
  const aprumar = () => { eu.tomba = eu.rola = eu.mola = eu.vmola = eu.pousa = 0; eu.g.esticar?.(0) }
  const sentar = (b, jaSabe = false) => { aprumar(); if (!jaSabe && (!dentro?.casa || dentro.rede)) rede?.sentar(b); if (b.plateia) { controle.giro = b.giro; controle.queda = 0.13; controle.longe = 4.4 } eu.sentado = b; eu.gesto = eu.rumo = null; eu.vx = eu.vz = 0; eu.quer = b.giro; eu.g.tocar(b.deita ? "deitado" : "sentado_quieto", { mistura: 0.45, borda: b.borda }) }
  // what can be done from here: a seat free, and whatever a place adds (`pontos`)
  const pontos = []
  function aoAlcance() {
    if (!livre() || eu.ar || casa?.editando) return null
    if (eu.salto) return null
    if (eu.lugar) { const i = trem.parada(eu.lugar); return i === null ? null : { texto: "Descer", fazer: () => descer(i) } }
    if (eu.sentado) return { texto: eu.sentado.deita ? "Sair da cama" : "Levantar", fazer: levantar }
    let melhor = null, m = 1.25
    const sala = dentro?.sala ?? zona()?.sala
    if (sala) {
      for (const b of sala.assentos) { const d = Math.hypot(b.x - eu.x, b.z - eu.z); if (d < (b.r ?? 1.25) && d < m + 0.4 && !gente.some((p) => p !== eu && Boolean(p.dentro) === Boolean(dentro) && !p.escondida && !p.foi && Math.hypot(p.x - b.x, p.z - b.z) < 0.4)) { m = d; melhor = { texto: b.texto, fazer: () => sentar(b) } } }
      for (const b of sala.pontos) { const d = Math.hypot(b.x - eu.x, b.z - eu.z); if (d < (b.r ?? 1.2) && d < m + 0.3) { m = d; melhor = b } }
      if (dentro || melhor) return melhor ?? afago()
    }
    for (const b of bancos) { const d = Math.hypot(b.x - eu.x, b.z - eu.z); if (d < m && !gente.some((p) => p !== eu && Math.hypot(p.x - b.x, p.z - b.z) < 0.35)) { m = d; melhor = { texto: "Sentar", fazer: () => sentar(b) } } }
    for (const b of pontos) { const d = Math.hypot(b.x - eu.x, b.z - eu.z); if (d < (b.r ?? 1.5) && d < m + 0.6) { m = d; melhor = b } }
    if (!melhor) { const d = trem.daqui(eu.x, eu.z); if (d) return d.lugar ? { texto: d.para === undefined ? "Pegar o trem" : `Embarcar ${["pra Praça", "pro Mirante", "pra Vizinhança"][d.para]}`, fazer: () => embarcar(d.lugar) } : d.t === undefined ? { texto: "Outro trem já vem" } : { texto: "Trem cheio, outro já vem" } }
    return melhor ?? afago()
  }
  const gataPerto = () => { const g = !dentro && !eu.v && gatas?.perto(eu.x, eu.z, 1.75); return g ? { texto: `Fazer carinho na ${g.b.nome}`, fazer: () => { eu.quer = eu.giro = Math.atan2(g.b.x - eu.x, g.b.z - eu.z); gatas.carinho(g); carinhos++; som.tocar("miau", g.id === "zosia" ? 0.78 : 1.12) } } : null }
  const afago = () => gataPerto() ?? (bicho && !eu.v && Math.hypot(bicho.x - eu.x, bicho.z - eu.z) < 1.15 && bicho.acaoAtual !== "carinho" ? { texto: "Fazer carinho", fazer: () => { eu.quer = eu.giro = Math.atan2(bicho.x - eu.x, bicho.z - eu.z); bicho.carinho(); carinhos++; som.tocar("frase") } } : null)
  // the train: you sit in it and it carries you, the camera round you as you like
  const nomeDaParada = (i) => LUGARES[["estacao", "estacaoMirante", "estacaoVizinhanca"][i]]
  // seen from the side, under the roof, the islands beyond you
  const embarcar = (l) => { aprumar(); eu.lugar = l; trem.ocupado.add(trem.nome(l)); eu.rumo = eu.gesto = null; eu.vx = eu.vz = 0; eu.sobe = { x: eu.x, y: eu.y, z: eu.z, k: 0 }; eu.g.tocar("sentado_quieto", { mistura: 0.45 }); rede?.embarcar(l); Object.assign(controle, { longe: 5.2, queda: 0.1, giro: trem.assento(l).giro - 0.95 }); som.tocar("escolher") }
  const descer = (i, posta = null) => {
    trem.ocupado.delete(trem.nome(eu.lugar)); eu.lugar = null
    const l = nomeDaParada(i), [x, z] = posta ? [posta.x, posta.z] : chao.perto(l.pos.x, l.pos.z) ?? [l.pos.x, l.pos.z]
    eu.x = x; eu.z = z; eu.giro = l.olhar; eu.g.tocar("em_pe", { mistura: 0.35 }); eu.y = chao.altura(x, z) ?? eu.y; controle.longe = 5.4; controle.giro = l.olhar; if (!posta) rede?.ir({ x, z, giro: eu.giro }); bicho?.juntar()
    if (LUGARES[aqui] !== l) { aqui = PARADAS[i]; menu.chegada(l.nome, l.sub); relogio() }
  }
  trem.aoChegar = (t, i) => { if (eu.lugar?.t === t) descer(i) }
  // ---------------------------------------------------------------- where to: picked on board, and how long is left
  const quadro = document.createElement("div"); quadro.className = "destinos"; quadro.hidden = true
  let noQuadro = ""
  const irPra = (para) => { if (!eu.lugar) return; som.tocar("escolher"); if (naRede()) rede.partir(para); else trem.partir(eu.lugar.t, para) }
  function mostrarTrem(dt) {
    if (!quadro.isConnected) document.querySelector("#tela").append(quadro)
    const v = eu.lugar && !menu.aberto ? trem.viagem(eu.lugar) : null, chave = v ? `${v.de}/${v.para ?? ""}` : ""
    if (chave !== noQuadro) {
      noQuadro = chave; quadro.hidden = !v; quadro.replaceChildren(); quadro.classList.toggle("indo", v?.para !== undefined)
      if (v && v.para === undefined) {
        const h = document.createElement("b"); h.textContent = "Pra onde?"; quadro.append(h)
        PARADAS.map((_, i) => i).filter((i) => i !== v.de).forEach((i, n) => { const b = document.createElement("button"), l = [LUGARES.praca, LUGARES.mirante, LUGARES.vizinhanca][i]; b.className = "cortado"; b.dataset.tecla = n + 1; b.innerHTML = `${icone(l.icone)}<span><strong></strong><small></small></span><kbd>${n + 1}</kbd>`; b.querySelector("strong").textContent = l.nome; b.querySelector("small").textContent = `${trem.dura(v.de, i)} segundos`; b.onclick = () => { b.blur(); irPra(i) }; quadro.append(b) })
      } else if (v) { const b = document.createElement("b"), s = document.createElement("span"), f = document.createElement("i"); b.textContent = [LUGARES.praca, LUGARES.mirante, LUGARES.vizinhanca][v.para].nome; quadro.append(b, s, f) }
    }
    if (v?.para === undefined) return
    quadro.children[1].textContent = v.parte > 0 ? `Saindo em ${Math.ceil(v.parte)}` : `Chega em ${Math.max(1, Math.ceil(v.chega))} s`; quadro.children[2].style.scale = `${v.k} 1`
    if (v.parte < 0.6 && v.parte > -1.6 && controle.quieto > 0.5) controle.giro += volta(trem.assento(eu.lugar).giro + (v.rumo < 0 ? Math.PI + 0.95 : -0.95) - controle.giro) * Math.min(1, dt * 2.4) // looking where it goes
  }
  addEventListener("keydown", (e) => { const b = !quadro.hidden && !e.repeat && quadro.querySelector(`[data-tecla="${e.key}"]`); if (b) b.click() })
  // ---------------------------------------------------------------- the rings of wind: step on one and it throws you to the other island
  const ANEIS = [["anel", "anelMirante", "Mirante"], ["anelMirante", "anel", "Praça"]].map(([de, para, nome]) => { const p = (id) => new THREE.Vector3(ONDE[id].x, 0, ONDE[id].z); return { de: p(de), para: p(para), id: para, nome, giro: ONDE[para].giro } })
  const sopro = { value: 0 }
  for (const a of ANEIS) {
    a.de.y = chao.altura(a.de.x, a.de.z) ?? (a.de.z < ALTO.z ? ALTO.y : 0)
    const m = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 0.95, 2.6, 40, 1, true).translate(0, 1.3, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { t: sopro }, vertexShader: "varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec2 u; uniform float t; void main(){ float a = fract(u.x * 3.0 + u.y * 1.6 - t * 0.45), b = fract(u.x * 5.0 + u.y * 2.3 - t * 0.7 + 0.3), k = smoothstep(0.72, 0.98, a) + 0.7 * smoothstep(0.8, 1.0, b); gl_FragColor = vec4(mix(vec3(0.3, 0.5, 1.5), vec3(0.9, 1.1, 1.5), u.y) * (k + 0.1) * pow(max(1.0 - u.y, 0.0), 1.5) * smoothstep(0.0, 0.05, u.y), 1.0); }" }))
    m.position.copy(a.de); cena.add(m)
  }
  function soprar() {
    if (dentro || eu.salto || eu.lugar || eu.sentado || eu.ar || viagem || !livre() || fantasma) return
    for (const a of ANEIS) {
      if (Math.hypot(a.de.x - eu.x, a.de.z - eu.z) > 0.75) { if (a.saiu === false && Math.hypot(a.de.x - eu.x, a.de.z - eu.z) > 1.3) a.saiu = true; continue }
      if (a.saiu === false) continue
      const fim = [a.para.x + Math.sin(a.giro) * 2.2, a.para.z + Math.cos(a.giro) * 2.2], [x, z] = chao.perto(...fim) ?? fim
      eu.salto = { de: [eu.x, eu.y, eu.z], ate: [x, chao.altura(x, z) ?? a.para.y, z], t: 0, s: 2.1, a }; eu.rumo = eu.gesto = null; eu.vx = eu.vz = 0; eu.g.tocar("salto_ar", { mistura: 0.14 }); aprumar(); som.tocar("entrar"); rede?.ir({ x, z, giro: a.giro }); return
    }
  }
  function saltando(dt) {
    const s = eu.salto, k = (s.t = Math.min(1, s.t + dt / s.s)), [x, y, z] = s.de, [X, Y, Z] = s.ate
    eu.x = x + (X - x) * k; eu.z = z + (Z - z) * k; eu.y = y + (Y - y) * k + 4 * k * (1 - k) * 13; eu.quer = Math.atan2(X - x, Z - z); eu.giro += volta(eu.quer - eu.giro) * Math.min(1, dt * 7); eu.v = 0
    if (controle.quieto > 0.3) { controle.giro += volta(eu.quer - controle.giro) * Math.min(1, dt * 3); controle.queda += (0.3 - controle.queda) * Math.min(1, dt * 3) }
    if (k < 1) return
    eu.salto = null; eu.y = Y; eu.pousa = 0.6; eu.vmola = -3.2; eu.g.tocar("salto_pousa", { mistura: 0.08, desde: 0.2, velocidade: 1.6, vez: true, denovo: true }); som.passo?.(1); bicho?.juntar(); s.a.saiu = true
    aqui = s.a.id === "anelMirante" ? "mirante" : "praca"; menu.chegada(LUGARES[aqui].nome, LUGARES[aqui].sub); relogio()
  }
  const fazer = () => aoAlcance()?.fazer?.()
  /** A step: along the floor, or freely in the air, in the water and on top of things. */
  function mover(dx, dz) {
    if (dentro || !chao.solto) return chao.andar(eu, dx, dz)
    const nada = chao.agua(eu.x, eu.z)
    if (eu.ar || nada || chao.emCima(eu.x, eu.z)) return chao.solto(eu, dx, dz, nada && !eu.ar ? 0.95 : eu.ar ? 0.5 : 0.25)
    const d = Math.hypot(dx, dz) || 1, k = 0.45 / d // the pool's edge: one walks in
    if (chao.agua(eu.x + dx * k, eu.z + dz * k)) return chao.solto(eu, dx, dz)
    return chao.andar(eu, dx, dz)
  }
  function moverEu(dt) {
    let [x, y] = controle.quer(dt), forca = Math.min(1, Math.hypot(x, y))
    if (viagem || casa?.editando) { x = y = forca = 0 }
    if (eu.salto) return saltando(dt)
    if (eu.lugar) {
      const l = trem.assento(eu.lugar), b = eu.sobe; b.k = Math.min(1, b.k + dt * 2); const k = b.k * b.k * (3 - 2 * b.k)
      const g = eu.giro; eu.x = b.x + (l.x - b.x) * k; eu.y = b.y + (l.y - b.y) * k + Math.sin(k * Math.PI) * 0.25; eu.z = b.z + (l.z - b.z) * k; eu.giro = b.k < 1 ? g + volta(l.giro - g) * k : l.giro
      if (b.k === 1) controle.giro += volta(eu.giro - g); eu.v = 0
      return
    }
    if (eu.sentado) {
      if (forca > 0.3) levantar()
      else { const k = Math.min(1, dt * 7); eu.x += (eu.sentado.x - eu.x) * k; eu.z += (eu.sentado.z - eu.z) * k; eu.y += ((dentro ? 0 : eu.sentado.base ?? 0.13) + eu.sentado.alto - eu.y) * k; eu.giro += volta(eu.sentado.giro - eu.giro) * k; return }
    }
    let dx = 0, dz = 0, ate = controle.correr ? CORRER : ANDAR
    if (forca > 0.1) { // the stick's up is away from the camera
      const a = controle.giro; dx = Math.sin(a) * y - Math.cos(a) * x; dz = Math.cos(a) * y + Math.sin(a) * x; eu.rumo = null
    } else if (eu.rumo?.length) {
      const [X, Z] = eu.rumo[0], D = Math.hypot(X - eu.x, Z - eu.z), falta = eu.rumo.length > 1 ? 9 : D
      if (D < 0.16) eu.rumo.shift(); else { dx = (X - eu.x) / D; dz = (Z - eu.z) / D; forca = Math.min(1, falta / 0.5 + 0.25); if (falta > 7 || eu.longe) ate = CORRER * 0.8 }
      if (!eu.rumo.length) { const f = eu.rumo.fim; eu.rumo = null; f?.() }
    } else forca = 0
    if (!eu.rumo) marca.visible = false
    const molhado = !dentro && !eu.ar && chao.agua?.(eu.x, eu.z), naFonte = !dentro && !eu.ar && Math.hypot(eu.x, eu.z) < 2.32 && eu.y > 0.14 && eu.y < 0.5
    if (molhado) ate = Math.min(ate, controle.correr ? 2.6 : 1.7); else if (naFonte) ate = Math.min(ate, 1.9)
    const L = Math.hypot(dx, dz) || 1, k = Math.min(1, dt * (eu.ar ? 5 : molhado ? 5 : 11))
    const ax = eu.vx, az = eu.vz; eu.vx += ((dx / L) * ate * forca - eu.vx) * k; eu.vz += ((dz / L) * ate * forca - eu.vz) * k
    let v = Math.hypot(eu.vx, eu.vz)
    if (v > 0.05) { // short steps, so a slow frame never jumps a fence
      const n = Math.ceil((v * dt) / 0.12), X = eu.x, Z = eu.z
      for (let i = 0; i < n; i++) if (!mover((eu.vx * dt) / n, (eu.vz * dt) / n)) { eu.vx *= 0.4; eu.vz *= 0.4; if (eu.rumo) { eu.preso2 = (eu.preso2 ?? 0) + dt; if (eu.preso2 > 0.5) { eu.rumo = null; eu.preso2 = 0 } } break }
      if (!dentro && cenas.fechado(eu.x, eu.z) && !cenas.fechado(X, Z)) { eu.x = X; eu.z = Z; eu.vx = eu.vz = 0 }
      v = Math.hypot(eu.x - X, eu.z - Z) / dt
      // the body faces where it really goes, along a wall too
      if (forca > 0.1) { const real = v > 0.5, g = real ? Math.atan2(eu.x - X, eu.z - Z) : Math.atan2(eu.vx, eu.vz); eu.giro += volta(g - eu.giro) * Math.min(1, dt * 11) }
    }
    const h = (!dentro && chao.pe ? chao.pe(eu.x, eu.z) : chao.altura(eu.x, eu.z)) ?? eu.y
    if (!eu.ar && !molhado && !dentro && h < eu.y - 0.3) { eu.ar = true; eu.vy = 0; eu.g.tocar("salto_ar", { mistura: 0.2 }) } // off an edge
    if ((molhado || naFonte) && v > 0.5 && (eu.pinga = (eu.pinga ?? 0) + dt * v) > (molhado ? 1.3 : 0.75)) { eu.pinga = 0; som.tocar("agua", 0.25) }
    if (eu.ar) { eu.vy -= PESO * dt; eu.y += eu.vy * dt; if (eu.y <= h && eu.vy < 0) { if (h - eu.y < 0.12) eu.y = h; eu.ar = false; const splash = !dentro && (chao.agua?.(eu.x, eu.z) || (Math.hypot(eu.x, eu.z) < 2.32 && h > 0.14 && h < 0.5)); som.tocar(splash ? "agua" : "pouso", splash ? 1 : Math.min(1, -eu.vy / 8)); eu.vmola = -Math.min(3.4, 1.4 - eu.vy * 0.45); if (v <= 0.5 && !chao.agua?.(eu.x, eu.z)) { eu.pousa = 0.55; eu.g.tocar("salto_pousa", { mistura: 0.07, desde: 0.2, velocidade: 1.75, vez: true, denovo: true }) } som.passo?.(1) } }
    else eu.y += (h + (molhado ? Math.sin(agora * 1.7) * 0.03 : 0) - eu.y) * Math.min(1, dt * (molhado ? 6 : 16))
    // leaning: into a start, back at a stop, into a turn; and a body that gives a little at a jump and its landing
    { const s = Math.sin(eu.giro), c = Math.cos(eu.giro), frente = ((eu.vx - ax) * s + (eu.vz - az) * c) / Math.max(dt, 1e-3), lado = ((eu.vx - ax) * c - (eu.vz - az) * s) / Math.max(dt, 1e-3), m = Math.min(1, dt * 9)
      eu.tomba = (eu.tomba ?? 0) + (Math.max(-0.13, Math.min(0.17, frente * 0.012 + (v > 3.4 ? 0.05 : 0))) - (eu.tomba ?? 0)) * m; eu.rola = (eu.rola ?? 0) + (Math.max(-0.2, Math.min(0.2, -lado * 0.014)) - (eu.rola ?? 0)) * m
      eu.vmola = (eu.vmola ?? 0) + (-(eu.mola ?? 0) * 260 - (eu.vmola ?? 0) * 19) * dt; eu.mola = Math.max(-0.22, Math.min(0.2, (eu.mola ?? 0) + eu.vmola * dt)); eu.g.esticar?.(eu.mola) }
    if (eu.ar) return
    if (eu.pousa > 0) eu.pousa -= dt
    if (v > 0.35) { eu.gesto = null; moradores.andando(eu, v) }
    else if (eu.gesto) { eu.gesto.resta -= dt; if (eu.gesto.resta <= 0) { eu.gesto = null; eu.g.tocar("em_pe", { mistura: 0.35 }) } }
    else if (!(eu.pousa > 0)) { if (dentro) eu.g.tocar("em_pe", { mistura: 0.26 }); else moradores.parado(eu) }
    eu.v = v
  }
  // ---------------------------------------------------------------- the camera that follows
  const MIRA = 1.12
  let recuo = 5
  function seguindo(dt = 0) {
    if (casa?.editando) return deCima(dt)
    const d = dePe() ? controle.longe * 1.25 : controle.longe
    // on the move and the mouse at rest, it comes round behind you by itself
    if (dt && controle.quieto > 1.1 && eu.v > 0.6 && !eu.sentado) { const q = volta(eu.giro - controle.giro); if (Math.abs(q) < 2.5) controle.giro += q * Math.min(1, dt * 0.9 * Math.min(1, eu.v / ANDAR)) }
    const a = controle.giro, e = controle.queda, c = Math.cos(e), dir = P.set(-Math.sin(a) * c, Math.sin(e), -Math.cos(a) * c), olho = Q.set(eu.x, eu.y + MIRA, eu.z)
    // nothing between you and it: it comes closer where a roof, a tree or the ground is in the way
    let livreAte = d
    if (!dentro && !zona()) for (let t = 0.8; t <= d; t += 0.2) { const x = olho.x + dir.x * t, y = olho.y + dir.y * t, z = olho.z + dir.z * t, g = chao.altura(x, z), id = lugarEm(x, z); if ((id && id !== "festa") || (g === null ? chao.teto(x, z) > y - 0.15 && y > -1 : y < g + 0.25)) { livreAte = Math.max(1.1, t - 0.35); break } }
    recuo = dt ? recuo + (livreAte - recuo) * Math.min(1, dt * (livreAte < recuo ? 14 : 2.5)) : livreAte
    const p = olho.clone().addScaledVector(dir, recuo)
    return { p, a: olho.clone().addScaledVector(dir, -2.2).add(new THREE.Vector3(0, 0.16, 0)), f: dePe() ? 56 : 48 }
  }
  /** The room as a dollhouse, to the left of the drawer. */
  function deCima() {
    const a = controle.giro, e = Math.max(0.35, controle.queda), d = controle.longe * (dePe() ? 1.9 : 1), c = Math.cos(e), lado = dePe() ? 0 : d * 0.17, baixo = dePe() ? d * 0.2 : 0
    const alvo = new THREE.Vector3(-Math.cos(a) * lado, 0.7 - baixo, Math.sin(a) * lado)
    return { p: alvo.clone().add(new THREE.Vector3(-Math.sin(a) * c, Math.sin(e), -Math.cos(a) * c).multiplyScalar(d)), a: alvo, f: 48 }
  }

  // ---------------------------------------------------------------- through a door: a flash, and the room's own scene
  const fora = chao, pano = document.createElement("div"); pano.className = "passagem"; document.body.append(pano)
  let dentro = null, passando = false, antesDaqui = null, chegando = null
  /** The place of the live one is in: its room stands in the world, so nothing changes but what can be done and how far the picture stands. */
  const zona = () => cenas.aqui?.interior ?? null
  function aoEntrar(dt) {
    const a = cenas.aqui
    if (a !== antesDaqui) {
      if (a) { chegando = { longe: a.interior.longe, queda: Math.max(controle.queda, a.interior.queda), k: 0, era: antesDaqui ? chegando?.era : controle.longe } }
      else if (chegando) chegando = { longe: chegando.era, queda: 0.2, k: 0, era: chegando.era }
      antesDaqui = a
    }
    if (chegando && chegando.k < 1) { const q = Math.min(1, dt * 3.2); chegando.k += dt / 1.4; controle.longe += (chegando.longe - controle.longe) * q; controle.queda += (chegando.queda - controle.queda) * q }
  }
  const espera = (s) => new Promise((ok) => setTimeout(ok, navigator.webdriver ? 0 : s * 1000))
  async function passar(troca) {
    if (passando) return; passando = true; som.tocar("abrir")
    pano.classList.add("cobre"); await espera(ajustes.movimento === "nao" ? 0.05 : 0.3)
    await troca(); await espera(0.12); pano.classList.remove("cobre"); passando = false
  }
  const emCena = (c) => { for (const o of [eu.raiz, marca, ...(bicho ? [bicho.raiz] : [])]) c.add(o); bicho?.juntar(); marca.visible = false; voo = null; eu.ar = false; visita = null }
  /** The world's server is there and knows me: houses are rooms of its own, where others come in too. */
  const naRede = () => Boolean(rede && !rede.fantasma && rede.estado === "dentro")
  const depois = async (f) => { while (passando) await new Promise((ok) => setTimeout(ok, 30)); return passar(f) }
  const sairJa = () => { if (!dentro) return; casa.editar(false); dentro.sair?.(); for (const p of gente) if (p.dentro && !p.remoto) p.escondida = true; Object.assign(moradores.palco, { cena, acender }); const v = dentro.volta; dentro = null; chao = fora; emCena(cena); controle.longe = v.longe; eu.naLuz = [1e9, 0]; posto(v.pos, v.a); controle.giro = v.a + Math.PI + 0.3; if (v.aqui) aqui = v.aqui // out in front of the door, seen from the street
    Object.assign(agoraCam, seguindo()); por(agoraCam); menu.chegada(LUGARES[aqui].nome, LUGARES[aqui].sub); relogio() }
  /** Into a house: yours with no name, or somebody's. */
  const entrar = (quem, semente, porta, m = null) => depois(() => {
    if (dentro) sairJa()
    if (chegada?.ativa) { chegada.encerrar(); eu.raiz.visible = true }
    casa.entrar(quem, semente, m && (m.casa.planta ?? (quem ? PRONTAS[0] : null)))
    dentro = { rede: Boolean(m), casa: true, sala: casa.sala, passo: casa.passo, nome: quem ? `Casa de ${quem}` : "Sua casa", sub: quem ? "Pode entrar!" : "Lar, doce lar", volta: { aqui: porta.pos.y > 5 ? "mirante" : "vizinhanca", pos: porta.pos, a: porta.olhar + Math.PI, longe: controle.longe } }
    if (m) Object.assign(moradores.palco, { cena: casa.sala.cena, acender: casa.sala.acender })
    chao = casa.sala.piso; casa.sala.hora(H); emCena(casa.sala.cena); eu.naLuz = [1e9, 0]
    const [x, z] = chao.perto(m?.x ?? casa.porta.x, m?.z ?? casa.porta.z - 0.5) ?? [0, 0]
    posto(new THREE.Vector3(x, 0, z), Math.PI - 0.35); controle.longe = 6.6; controle.queda = 0.5
    const cama = m?.a !== undefined && casa.sala.assentos[m.a] // gone for a while: one wakes up in one's own bed
    if (cama) { sentar(cama, true); Object.assign(eu, { x: cama.x, z: cama.z, giro: cama.giro }) }
    Object.assign(agoraCam, seguindo()); por(agoraCam); menu.chegada(dentro.nome, cama ? "Bom te ver de novo" : dentro.sub); relogio()
  })
  criarPlaca(cena)
  // ---------------------------------------------------------------- the cinema's session: what the live is showing there (cinema.js)
  const naSala = (id) => { const c = cenas.por[id], [x0, z0, x1, z1] = c.sala; return gente.filter((p) => (p !== eu || !tv) && !p.foi && !p.escondida && !p.dentro && p.raiz.visible !== false && p.x > c.origem[0] + x0 && p.x < c.origem[0] + x1 && p.z > c.origem[2] + z0 && p.z < c.origem[2] + z1) }
  const festejando = new Map()
  /** Somebody seated does something from there and sits back. `c`: the clip · `s`: seconds · `vira`: turned round to the room · `sentada`: without getting up. */
  function erguer(p, { s = 3, c, vira = false, sentada = false, atraso = 0 }) {
    const b = p === eu ? eu.sentado : p.banco, f = festejando.get(p)
    if (p.remoto || p === eu ? !b || b.deita : !p.sentado) return
    const de = f ?? { clipe: p.g.clipe, y: p.y, x: p.x, z: p.z, giro: p.giro }
    festejando.set(p, { clipe: de.clipe, y: p.remoto ? b.y ?? de.y : de.y, x: b?.x ?? de.x, z: b?.z ?? de.z, giro: b?.giro ?? de.giro, chao: cenas.por[lugarEm(p.x, p.z)]?.origem[1] ?? 0.13, t: -atraso, s, c, vira, sentada, k: f?.k ?? 0, g: f?.g ?? 0 })
    p.erguida = true
  }
  const ALEGRIA = ["pular_de_alegria", "vibrar", "bater_palmas"]
  /** The audience on its feet for a while, each at their own moment. */
  function agitar(s = 5) { for (const p of naSala("cinema")) if (p !== eu) erguer(p, { s, c: ALEGRIA[Math.floor(Math.random() * 3)], atraso: Math.random() * 0.45 }) }
  function festejar(dt) {
    if (tv) for (const p of naSala("cinema")) if (!festejando.has(p)) p.acima = ACIMA_DO_BANCO
    for (const [p, f] of festejando) {
      if (p.foi || (p === eu ? !eu.sentado : p.remoto && !p.banco)) { festejando.delete(p); p.erguida = false; continue }
      f.t += dt
      if (f.t >= 0 && !f.foi) { f.foi = true; if (f.c) p.g.tocar(f.c, { mistura: 0.25, denovo: true }) }
      if (f.t > f.s && !f.volta) { f.volta = true; p.g.tocar(f.clipe.startsWith("sentado") ? f.clipe : "sentado_quieto", { mistura: 0.35 }) }
      // up means off the cushion and onto the floor in front of it
      if (tv) p.acima = ACIMA_DO_BANCO + ACIMA_DE_PE * f.k
      const de_pe = f.t > 0 && f.t < f.s, passo = Math.min(1, dt * 9), k = (f.k += ((de_pe && !f.sentada ? 1 : 0) - f.k) * passo); f.g += ((de_pe && f.vira ? 1 : 0) - f.g) * Math.min(1, dt * 7)
      p.x = f.x + Math.sin(f.giro) * 0.3 * k; p.z = f.z + Math.cos(f.giro) * 0.3 * k; p.y = f.y + (f.chao - f.y) * k; p.giro = f.giro + Math.PI * f.g * (p.lado ??= Math.random() < 0.5 ? 1 : -1); moradores.assentar(p)
      if (f.t > f.s + 0.6) { p.x = f.x; p.z = f.z; p.y = f.y; p.giro = f.giro; festejando.delete(p); p.erguida = false }
    }
    for (const p of falando) if (p.foi || performance.now() > p.falaAte) { falando.delete(p); if (!p.foi) p.g.falando = false } else p.g.falando = true
  }
  const falando = new Set(), ACIMA_DO_BANCO = 0.16, ACIMA_DE_PE = 0.36 // on the live's picture, seen from behind: the heads come up over the seats, and who stands up over the heads in front
  /** Somebody said something in the live's chat: over their head, wherever they are; who is in the audience gets up and turns round to say it. */
  function falar(p, texto, { e, m } = {}) {
    const dura = m === undefined ? 4.2 : Math.min(9, 3.8 + texto.length * 0.06); menu.falar(gente.indexOf(p), texto, { e, m, dura })
    p.falaAte = performance.now() + Math.min(dura, 1 + texto.length * 0.07) * 1000; falando.add(p)
    if (m !== undefined && p !== eu) erguer(p, { s: dura - 0.4, c: "conversar", vira: true })
  }
  /** What the live's chat asked of somebody (servidor/torcida.js). */
  function obedecer(p, { a, c }) {
    if (a === "ola") { const sala = lugarEm(p.x, p.z); for (const o of naSala(sala)) erguer(o, { s: 0.9, c: "vibrar", atraso: Math.hypot(o.x - p.x, o.z - p.z) * 0.16 }); return }
    const q_ = ACOES[a]; if (!q_) return
    if (p === eu && !eu.sentado) return agir(eu, c, q_.dura)
    erguer(p, { s: q_.dura, c, sentada: !q_.dePe })
  }
  let ouvida = "", olhada = 0
  /** In the world: what the server says is on or, with no server, what this browser's own live page says. */
  function ouvirCinema(dt) {
    if (tv || (olhada -= dt) > 0) return; olhada = 0.5
    const s = cenas.por.cinema.interior?.sessao; if (!s) return
    let d = null
    if (comServidor) d = rede?.cinema ?? null
    else try { const e = JSON.parse(localStorage.getItem("cinema:estado") ?? "null"), p = JSON.parse(localStorage.getItem("cinema:sessao") ?? "null"); if (e?.noAr && Date.now() - e.em < 10e3) d = sessaoPublica({ ...p, sessao: e.sessao, etapa: e.etapa, conteudo: e.conteudo, agito: p?.agito ?? 0 }) } catch { /* nothing is on */ }
    s.volume(som.volume()); const t = JSON.stringify(d); if (t === ouvida) return
    const primeira = ouvida === ""; ouvida = t; s.aplicar(d, { quieto: primeira })
  }
  const PLATEIA = { cinema: 9, fliperama: 4, oficina: 2, festa: 22, ginasio: 30, tribunal: 8, escola: 7, teatro: 11, estudio: 3, analise: 5, consultorio: 2 }
  /** A place's room is up: with no server, some of the residents are in there. */
  async function chegouLugar(c, I) {
    if (I.sessao) { I.sessao.aoAgito ??= () => { som.tocar("torcida"); agitar() }; I.sessao.aoApagar = () => { for (const p of naSala(c.id)) { p.naLuz = [1e9, 0]; if (p.k === -3) moradores.assentar(p) } } }
    if (comServidor) return
    const id = c.id, acaso = (i, a) => Math.sin(i * a) * 1e4 % 1
    const quem = I.gente ? I.gente.map((g, i) => [g, acaso(i, 47.3) - (/danca|passinho/.test(g.clipe) ? 2 : 0)]).sort((a, b) => a[1] - b[1]).slice(0, PLATEIA[id]).map(([g]) => ({ x: g.x + c.origem[0], z: g.z + c.origem[2], y: g.alto + c.origem[1], giro: g.giro, clipe: g.clipe, borda: g.borda }))
      : I.sala.assentos.map((b, i) => [b, acaso(i + id.length, 91.7)]).sort((a, b) => a[1] - b[1]).slice(0, q.has("cena") ? 24 : PLATEIA[id]).map(([b], i) => ({ x: b.x, z: b.z, y: b.base + b.alto, giro: b.giro, clipe: i % 3 ? "sentado_quieto" : id === "cinema" ? "sentado_comendo" : "sentado_falando" }))
    for (const [i, g] of quem.entries()) { // one at a time: whoever comes near never feels it
      const p = await moradores.nova("g" + ((i * 5 + id.length) % 28)); Object.assign(p, { k: -3, em_: id, sentado: true, base: c.origem[1], nome: NOMES[(i * 3 + id.length) % NOMES.length], sigma: [320, 1480, 90, 5100, 760, 40, 2200, 410, 9800][i % 9], x: g.x, z: g.z, y: g.y, giro: g.giro })
      p.g.tocar(p.g.tem?.(g.clipe) === false ? "em_pe" : g.clipe, { borda: g.borda }); moradores.assentar(p); gente.push(p)
      await new Promise((ok) => setTimeout(ok, 30))
    }
  }
  // ---------------------------------------------------------------- something to play or to pick from, over the picture
  const janela = document.createElement("div"); janela.className = "janela"; janela.hidden = true; document.body.append(janela)
  const fecharJanela = () => { if (janela.hidden) return; janela.hidden = true; janela.replaceChildren(); som.tocar("fechar"); focus() }
  janela.addEventListener("click", (e) => { if (e.target === janela || e.target.closest(".fechar")) fecharJanela() })
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !janela.hidden) { e.preventDefault(); e.stopImmediatePropagation(); fecharJanela() } }, true)
  function abrirJanela(titulo, corpo) {
    janela.innerHTML = `<div class="folha cortado" role="dialog" aria-modal="true"><header><h2></h2><button class="fechar" aria-label="Fechar">${icone("fechar")}</button></header></div>`
    janela.querySelector("h2").textContent = titulo; janela.firstChild.append(corpo); janela.hidden = false; janela.querySelector(".fechar").focus(); som.tocar("abrir")
  }
  const abrirTela = ({ nome, url, razao }) => { const f = document.createElement("iframe"); f.src = typeof url === "function" ? url() : url; f.title = nome; f.className = "jogo"; f.style.setProperty("--r", razao); f.allow = "autoplay"; abrirJanela(nome, f); f.onload = () => f.contentWindow?.focus() }
  async function verRoadmap() {
    const g = document.createElement("div"); g.className = "vem-ai"; abrirJanela("O que vem aí", g)
    const r = await fetch("/roadmap.json").then((x) => x.json()).catch(() => null), dia = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", timeZone: "UTC" })
    if (!r) return void (g.textContent = "O quadro não carregou. Tenta de novo daqui a pouco.")
    for (const [titulo, itens] of [["Vem aí", r.vem], ["Acabou de sair", r.pronto]]) { const h = document.createElement("h3"); h.textContent = titulo; g.append(h); for (const it of itens) { const a = document.createElement("article"), b = document.createElement("b"), p = document.createElement("p"), s = document.createElement("small"); b.textContent = it.title; p.textContent = it.text; s.textContent = it.date ? dia.format(new Date(it.date)) : { agora: "Fazendo agora", proximo: "Em seguida", ideia: "Ideia" }[it.status] ?? ""; a.append(s, b, p); g.append(a) } }
  }
  async function escolherLive() {
    const g = document.createElement("div"); g.className = "cartazes"; abrirJanela("Em cartaz", g)
    const lives = await fetch("/lives.json").then((r) => r.json()).catch(() => []), dia = new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "long", timeZone: "UTC" })
    if (!lives.length) g.textContent = "As lives não carregaram. Tenta de novo daqui a pouco."
    for (const l of lives) { l.quando = `Live de ${dia.format(new Date(l.dia))}`; const b = document.createElement("button"); b.className = "cortado"; const i = new Image(); i.src = `https://i.ytimg.com/vi/${l.video}/mqdefault.jpg`; i.alt = ""; i.loading = "lazy"; const t = document.createElement("b"), s = document.createElement("small"); t.textContent = l.titulo; s.textContent = `${l.quando} · ${l.dura}`; b.append(i, t, s); b.onclick = () => { fecharJanela(); zona()?.passar(l) }; g.append(b) }
  }
  if (casa) {
    casa.sala.pontos.push({ x: casa.porta.x, z: casa.porta.z, r: 1.3, texto: "Sair", fazer: () => passar(() => { const naCasa = dentro?.rede; sairJa(); if (naCasa) rede?.ir({ x: eu.x, z: eu.z, giro: eu.giro }) }) })
    casa.aoSalvar = (pl) => { clearTimeout(casa.depois); casa.depois = setTimeout(() => { if (naRede()) rede.pedir({ t: "decorar", planta: pl }) }, 900) }
    casa.aoTrancar = (nao) => rede?.pedir({ t: "porta", aberta: !nao })
    casa.aoEditar = (sim) => {
      eu.raiz.visible = !sim; eu.rumo = null; if (eu.sentado) levantar()
      if (sim) { casa.antes = { longe: controle.longe, queda: controle.queda, giro: controle.giro }; controle.longe = 10.5; controle.queda = 0.85; controle.giro = Math.PI - 0.5 }
      else { Object.assign(controle, casa.antes); const l = chao.perto(eu.x, eu.z, 5); if (l) [eu.x, eu.z] = l }
      volver(0.6)
    }
    // the doors of the street (blender/bairro.py) and of the high island (blender/mirante.py): one on each is kept for you
    const MEU = 1, ZR = 9.7, E = 1.22, DIAMANTE = 2000
    const lotes = [[-23.6, -ZR, 0, 0], [-14.2, -ZR, 0, 0], [-4.8, -ZR, 0, PORTAS[0]], [-23.6, ZR, Math.PI, -0.85 * E], [-14.2, ZR, Math.PI, -0.42 * E], [-4.8, ZR, Math.PI, PORTAS[1]]]
    for (const [g, pt] of RODA) { const a = rad(g), r = 7.6 + 1.6 + 5.75; lotes.push([14 + Math.cos(a) * r, Math.sin(a) * r, -a - Math.PI / 2, pt]) }
    const porta = (em, [x, z, g, pt], vira = 0) => { const c = Math.cos(g), s = Math.sin(g), b = 3.5, l = em(x + pt * c + b * s, z - pt * s + b * c, 0); l.olhar = g + Math.PI + vira; return l }
    const portas = lotes.map((l, i) => ({ l: porta(naRua, l, bairro.rotation.y), i, quem: i === MEU ? null : gente[i + 1]?.nome, meu: i === MEU && "vizinhanca" }))
    const doAlto = gente.filter((p) => p.noAlto)
    ;[[1, -14.2, 0, 0], [-12.3, -11.2, rad(24), 0], [14.4, -11.4, rad(-26), -0.9 * 1.18], [20.3, 1.6, -Math.PI / 2, 0], [14.6, 12.6, rad(-148), 0]].forEach((l, i) => portas.push({ l: porta(noAlto, l), i: 20 + i, quem: i === 4 ? null : doAlto[i]?.nome, meu: i === 4 && "mirante" }))
    const morar = (p) => { Object.assign(LUGARES.casa, { pos: p.l.pos, olhar: p.l.olhar, ilha: p.meu, pino: p.l.pos.clone() }); try { localStorage.setItem("mundo:mora", p.meu) } catch { /* only for this visit */ } }
    let mora = "vizinhanca"; try { mora = localStorage.getItem("mundo:mora") ?? mora } catch { /* the street's */ }
    moraEm = (ilha) => morar(portas.find((p) => p.meu === ilha) ?? portas[MEU])
    if (mora === "mirante" && !comServidor && eu.sigma >= DIAMANTE) moraEm("mirante"); else LUGARES.casa.ilha = "vizinhanca"
    for (const p of portas) {
      if (!p.meu && !p.quem) continue
      const b = { x: p.l.pos.x, z: p.l.pos.z, r: 1.5 }; pontos.push(b)
      if (p.quem) { b.texto = `Visitar ${p.quem}`; b.fazer = () => entrar(p.quem, p.i, p.l); continue }
      const falta = () => (p.meu === "mirante" ? DIAMANTE - eu.sigma : 0), minha = () => LUGARES.casa.ilha === p.meu
      Object.defineProperty(b, "texto", { get: () => (minha() ? "Entrar em casa" : falta() > 0 ? `Casa livre pra quem chega no Diamante. Faltam ${falta().toLocaleString("pt-BR")} Σ.` : "Morar aqui") })
      Object.defineProperty(b, "fazer", { get: () => (minha() ? () => (naRede() ? rede.pedir({ t: "casa" }) : entrar(null, MEU, p.l)) : falta() > 0 || fantasma ? undefined : () => { morar(p); if (naRede()) rede.pedir({ t: "morar", ilha: p.meu }); som.tocar("entrar"); menu.chegada("Casa nova!", `Agora você mora ${p.meu === "mirante" ? "no Mirante" : "na Vizinhança"}`) }) })
    }
  }
  const posto = (pos, a) => { if (eu.lugar) { trem.ocupado.delete(trem.nome(eu.lugar)); eu.lugar = null }
    eu.x = pos.x; eu.z = pos.z; eu.y = chao.altura(pos.x, pos.z) ?? pos.y; eu.giro = a; controle.giro = a; controle.queda = 0.16; eu.vx = eu.vz = 0; eu.rumo = eu.sentado = eu.gesto = null; eu.g.tocar("em_pe", { mistura: 0 }); if (!dentro) moradores.assentar(eu); bicho?.juntar() }

  const som = criarSom(), ajustes = { hora: q.get("hora") ?? "dia", imagem: q.get("imagem") ?? "auto", nomes: "sim", movimento: matchMedia("(prefers-reduced-motion: reduce)").matches ? "nao" : "sim" }
  const daHora = () => { const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "America/Sao_Paulo" }).format(new Date())); return h >= 6 && h < 16 ? "dia" : h >= 16 && h < 19 ? "tarde" : "noite" }
  // a visitor without Twitch is a small light that looks at everything
  function virarLuz() {
    for (const o of eu.raiz.children) o.visible = false
    eu.g.contorno = () => {}; eu.luzinha = true; document.body.classList.add("visita")
    const l = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: "varying vec2 u; void main(){ u = uv * 2.0 - 1.0; vec4 c = modelViewMatrix * vec4(0.0, 0.85, 0.0, 1.0); c.xy += position.xy; gl_Position = projectionMatrix * c; }", fragmentShader: "varying vec2 u; void main(){ float d = length(u); float a = exp(-d * d * 60.0) * 1.6 + exp(-d * d * 7.0) * 0.55 * smoothstep(1.0, 0.6, d); gl_FragColor = vec4(mix(vec3(0.3, 0.5, 1.4), vec3(1.2), exp(-d * d * 40.0)) * a, 1.0); }" }))
    l.frustumCulled = false; eu.raiz.add(l)
  }
  const NIVEIS = ["leve", "media", "alta"], quadros = []
  let nivel = 2, lentos = 0
  let H = HORAS[ajustes.hora === "real" ? daHora() : ajustes.hora], mudando = null
  let planta = fotografar()

  function partir(pos, a, nome, sub, id, visto) {
    const longe = onde().distanceTo(pos), calmo = ajustes.movimento === "nao"
    controle.queda = 0.16; eu.ar = false
    rede?.ir(id && id !== "casa" ? { lugar: id } : { x: pos.x, z: pos.z, giro: a })
    viagem = { t: 0, pos, a, nome, sub, id, s: calmo ? 0.01 : Math.min(2.6, 1.15 + longe / 32), foi: false }
    feixe.position.copy(onde()); feixe.visible = true
    voar(atras(pos, a, visto), viagem.s + 0.35, Math.min(16, longe * 0.22))
  }
  const NAO = { live: "A live não está no ar", casa: "Sai de casa primeiro", viagem: "Espera o trem chegar", calma: "Espera um pouquinho e tenta de novo", dono: "Quem cuida do mundo não pode ser bloqueado", repetida: "Você já denunciou essa pessoa hoje", pessoa: "Essa pessoa já foi embora", cheio: "A lista está cheia" }
  /** What one does about oneself and about somebody, through the server. */
  const conta = {
    get entrou() { return naRede() }, get dono() { return Boolean(rede?.dono) }, get bloqueadas() { return rede?.bloqueadas ?? [] },
    /** Who was here a moment ago: still time to report or block. */
    get sairam() { return naRede() ? rede.sairam.filter((p) => Date.now() - p.em < 4.5 * 60e3) : [] },
    bloquear(i) { rede?.pedir({ t: "bloquear", i }) }, desbloquear(b) { rede?.pedir({ t: "desbloquear", b }) },
    denunciar(i, nome, motivo) { rede?.pedir({ t: "denunciar", i, motivo }) },
    expulsar(i, nome, horas) { rede?.pedir({ t: "expulsar", i, horas }) },
    apagar() { for (const k of ["mundo:casa", "mundo:mora", "mundo:bicho", "mundo:chegou"]) try { localStorage.removeItem(k) } catch { /* nothing was there */ } rede?.pedir({ t: "apagar", nome: eu.nome }) },
    sair() { rede?.sair(); if (comTwitch) Conta.esquecer(); location.reload() },
  }
  const mundo = {
    sentir, get nivel() { return ajustes.imagem === "auto" ? NIVEIS[nivel] : ajustes.imagem },
    mapear() { planta = fotografar() },
    bichos: {
      tipo: "gato", pelo: "laranja", tipos: [["", "Nenhum"], ...Object.entries(BICHOS).map(([t, v]) => [t, v.nome])],
      get pelos() { return Object.entries(BICHOS[this.tipo]?.pelos ?? {}).filter(([, v]) => !v.reservado).map(([p, v]) => [p, v.nome, v.pelo]) },
      escolher(t, p) { this.tipo = t; this.pelo = p ?? this.pelos[0]?.[0] ?? null; try { localStorage.setItem("mundo:bicho", `${t}/${this.pelo ?? ""}`) } catch { /* it lasts while the page does */ } if (naRede()) rede.pedir({ t: "bicho", bicho: t ? `${t}/${this.pelo}` : "" }); verBicho() },
    },
    conta,
    lugares: LUGARES, get planta() { return planta }, ajustes, aqui: () => aqui,
    pessoas: () => gente.flatMap((p, i) => (i && !p.foi && !p.escondida ? [{ i, nome: p.nome, sigma: p.sigma, daRede: Boolean(p.remoto && naRede()), id: p.id, onde: perto(p.raiz.position) }] : [])),
    olharPraMim(sim) { abertoParaMim = sim; visita = null; if (!viagem) if (sim) voar(deFrente(onde(), eu.giro), ajustes.movimento === "nao" ? 0.01 : 0.75); else volver(ajustes.movimento === "nao" ? 0.01 : 0.6) },
    viajar(id) { const l = LUGARES[id]; if (dentro) return void passar(() => { sairJa(); posto(l.pos, l.olhar); rede?.ir(id === "casa" ? { x: l.pos.x, z: l.pos.z, giro: l.olhar } : { lugar: id }); aqui = id; menu.chegada(l.nome, l.sub); relogio() }); abertoParaMim = false; visita = null; partir(l.pos, l.olhar, l.nome, l.sub, id) },
    irAte(i) {
      if (dentro) return void passar(() => { sairJa(); mundo.irAte(i) })
      const p = gente[i], a = p.giro; p.preso = 7; p.gesto = null
      const [x, z] = chao.perto(p.x + Math.sin(a) * 1.5, p.z + Math.cos(a) * 1.5) ?? [p.x, p.z], pos = new THREE.Vector3(x, p.y, z), olhar = Math.atan2(p.x - x, p.z - z)
      abertoParaMim = false; partir(pos, olhar, p.nome, perto(p.raiz.position), undefined, { lado: dePe() ? 2.2 : 3 }) // from the side, so you hide nobody
      visita = p
      if (!p.remoto) viagem.chegou = () => { encarar(p, eu); agir(p, "dar_tchau"); menu.falar(i, "Oi!") }
    },
    /** Who's at home with the door open, and how one goes in. */
    emCasa: () => [...(rede?.emCasa ?? [])].map(([i, nome]) => ({ i, nome })),
    visitar(i) { if (rede?.fantasma) return menu.chegada("Só olhando", "Entre com a Twitch pra visitar alguém"); rede?.pedir({ t: "visitar", i }) },
    acenar(i) { const p = gente[i]; agir(eu, "dar_tchau"); rede?.gesto("dar_tchau"); if (p.remoto) return; p.preso = 3; p.gesto = null; encarar(p, eu); setTimeout(() => { agir(p, "dar_tchau"); menu.falar(i, "Oi!") }, 700) },
    dizer(texto, gesto) { if (rede) { if (rede.fantasma) return menu.chegada("Só olhando", "Entre com a Twitch pra falar e acenar"); if (texto) rede.frase(texto); else rede.gesto(gesto) } if (texto) menu.falar(0, texto); agir(eu, gesto, gesto === "danca" ? 12 : 3) },
    ajustar(nome, v) {
      ajustes[nome] = v
      if (nome === "hora") { const para = HORAS[v === "real" ? daHora() : v]; if (para !== H) mudando = { de: H, para, t: 0 } }
      if (nome === "imagem") { nivel = 2; quadros.length = 0; qualidade(v === "auto" ? NIVEIS[nivel] : v) }
    },
  }
  try { const [t, p] = (localStorage.getItem("mundo:bicho") ?? "gato/laranja").split("/"); if (!t || BICHOS[t]?.pelos[p]) Object.assign(mundo.bichos, { tipo: t, pelo: p }) } catch { /* the first one */ }
  if (fantasma && !comTwitch) { mundo.bichos = null; virarLuz() }
  const menu = criarMenu({ mundo, som, eu: { nome: eu.nome, sigma: eu.sigma, ...(!comServidor && { horas: 31, lives: 14, seguidas: 5 }) }, forma: q.get("forma") ?? "losango" })
  casa?.ligar(som, document.querySelector("#tela"))
  // back to your shoulder, wherever you went meanwhile
  const volver = (s) => { voar(agoraCam, s); voo.para = seguindo }
  posto(LUGARES.praca.pos, LUGARES.praca.olhar)
  Object.assign(agoraCam, seguindo()); por(agoraCam)
  function relogio() { const h = ajustes.hora === "real" ? new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date()).replace(":", "h") : { dia: "Dia", tarde: "Fim de tarde", noite: "Noite" }[ajustes.hora]; menu.lugar(dentro?.nome ?? LUGARES[aqui].nome, h) }
  qualidade(ajustes.imagem === "auto" ? NIVEIS[nivel] : ajustes.imagem)
  /** "Automática": two slow stretches in a row (under about 40 pictures a second) and it comes down a step. It never goes back up by itself, so it doesn't swing. */
  function sentir(dt) {
    if (ajustes.imagem !== "auto" || !nivel || dt > 0.25 || document.hidden) return
    quadros.push(dt); if (quadros.length < 90) return
    const meio = quadros.sort((a, b) => a - b)[45]; quadros.length = 0
    lentos = meio > 0.0255 ? lentos + 1 : 0
    if (lentos > 1) { lentos = 0; qualidade(NIVEIS[--nivel]) }
  }

  const naTela = (p, alto) => { Q.set(p.x, p.y + (p.acima ?? 0) + alto, p.z).project(camera); return Q.z > 1 || Math.abs(Q.x) > 1.05 || Math.abs(Q.y) > 1.1 ? null : [(Q.x * 0.5 + 0.5) * innerWidth, (0.5 - Q.y * 0.5) * innerHeight] }
  // the menu lights its owner's face, wherever the sun is; whoever would stand in the way steps out of the picture
  let claro = 0, visita = null
  const reta = new THREE.Line3(), perto3 = new THREE.Vector3()
  const naFrente = (p) => { const y = camera.position.y; reta.start.copy(camera.position); for (const o of [eu, visita]) { reta.end.copy(o.raiz.position).setY(y); reta.closestPointToPoint(perto3.copy(p.raiz.position).setY(y), true, perto3); if (Math.hypot(perto3.x - p.raiz.position.x, perto3.z - p.raiz.position.z) < 0.7) return true } return false }
  const BRANCO = new THREE.Color(1, 1, 1)
  function destacar(dt) {
    const quer = menu.aberto ? 1 : 0
    claro += Math.max(-dt * 3, Math.min(dt * 2, quer - claro)); if (claro < 0.001) claro = 0
    if (quer || claro) acender(eu.luz, eu.x, eu.z)
    if (claro) eu.luz.uSombra.value.lerp(BRANCO, claro * 0.55)
    if (!dentro) for (const p of gente) if (p !== eu) p.raiz.visible = (chegada?.ativa && p.raiz.position.distanceTo(eu.raiz.position) < 4) || (p.em_ && !cenas.por[p.em_].interior?.sala.cena.visible) ? false : p.raiz.position.distanceTo(camera.position) > (claro ? 7.5 : 3.6) && !(visita && p !== visita && naFrente(p))
  }
  // ---------------------------------------------------------------- pets: yours, and some of the residents'
  function verBicho() {
    bicho?.descartar(); bicho = null
    if (mundo.bichos?.tipo) { bicho = criarBicho(mundo.bichos.tipo, mundo.bichos.pelo, { luz: eu.luz }); (dentro?.sala.cena ?? cena).add(bicho.raiz) }
  }
  const acompanhantes = []
  const darBicho = (p, tipo, pelo) => { const b = criarBicho(tipo, pelo, { luz: p.luz }); cena.add(b.raiz); acompanhantes.push({ p, b, x: p.x, z: p.z, v: 0 }) }
  carregarBichos().then(() => {
    verBicho()
    gatas = criarGatas({ cena, chao: fora, acender, novaLuz })
    if (q.has("cena")) {
      eu.raiz.visible = false; eu.fora = true; som.acordar()
      criarTelevisao({ nome: q.get("cena"), cenas, q, porta: comServidor ? Number(q.get("servidor")) || 8191 : null, som, agitar, plateia: () => naSala(q.get("cena")).length }).then((t) => { filme = tv = t }).catch((e) => console.error(e.message))
    } else if (q.has("camera")) { for (const o of [eu.raiz]) o.visible = false; virarLuz(); eu.raiz.visible = false; eu.fora = true; filme = criarCamera({ gente: gente.filter((p) => p !== eu), chao: fora, perto, quantos: () => { const n = gente.filter((p) => p !== eu && !p.foi && !p.escondida && !p.dentro).length; return `${n} ${n === 1 ? "pessoa" : "pessoas"} no mundo agora` } }) }
    else if (q.has("chegada") || (!navigator.webdriver && !q.has("direto"))) {
      let caiu = 0
      eu.raiz.visible = false; if (bicho) bicho.raiz.visible = false
      chegada = criarChegada({
        semConta: () => comServidor && !minhaFicha(), irPraTwitch: () => (comTwitch ? Conta.irPraTwitch() : menu.chegada("Teste", "Aqui a conta vem do endereço: &ficha=ana")), conectar,
        carregado, eu, gatas, som, dePe, onde, calmo: ajustes.movimento === "nao", costas: seguindo,
        conhece: () => { try { return !q.has("chegada") && localStorage.getItem("mundo:chegou") === "sim" } catch { return false } },
        cair(s) { const l = inicio ?? LUGARES.praca; posto(l.pos, l.olhar); eu.raiz.visible = false; eu.caindo = { s, t: 0 }; feixe.position.copy(l.pos); caiu = s },
        fezCarinho: () => carinhos > 0, emCasa: () => Boolean(dentro?.casa),
        pronto() { void caiu; try { localStorage.setItem("mundo:chegou", "sim") } catch { /* it'll be met again */ } voar(agoraCam, 0.9); voo.para = seguindo; if (aoChegar !== null) { const a = aoChegar; aoChegar = null; setTimeout(() => porNoAssento(a), 0) } },
      })
    }
    if (!chegada && comServidor) conectar(false)
    for (const [k, t, l] of [[3, "cachorro", "caramelo"], [6, "nuvelo", null], [11, "gato", "laranja"], [19, "dragao", null], [24, "gato", "cinza"]]) if (gente[k] && !gente[k].lugar && !gente[k].remoto) darBicho(gente[k], t, l ?? Object.keys(BICHOS[t].pelos)[k % 3])
    prontos = true
  })
  let prontos = false
  function bichinhos(dt) {
    if (bicho) {
      if (eu.lugar) { const a = eu.giro; bicho.raiz.position.set(eu.x + Math.sin(a) * 0.5, eu.y - 0.4, eu.z + Math.cos(a) * 0.5); bicho.raiz.rotation.y = a + 0.5; if (bicho.acaoAtual !== "sentar") { bicho.andar(0); bicho.acao("sentar") } bicho.atualizar(dt); Object.assign(bicho, { x: eu.x, z: eu.z }) }
      else bicho.seguir(eu, chao, dt)
      bicho.raiz.visible = eu.raiz.visible && !chegada?.ativa; bicho.nivel(0)
    }
    if (dentro) return
    for (let i = acompanhantes.length; i--;) if (acompanhantes[i].p.foi) acompanhantes.splice(i, 1)[0].b.descartar()
    for (const a of acompanhantes) {
      const { p, b } = a
      const v = Math.hypot(p.x - a.x, p.z - a.z) / dt; a.v += ((v > 9 ? 0 : v) - a.v) * Math.min(1, dt * 8); a.x = p.x; a.z = p.z
      const d = Math.hypot(camera.position.x - b.raiz.position.x, camera.position.z - b.raiz.position.z)
      b.seguir({ x: p.x, z: p.z, y: p.y, giro: p.giro, v: a.v, gesto: p.gesto }, fora, dt); b.raiz.visible = p.raiz.visible && d < 48; b.nivel(d < 9 ? 0 : 1); b.contorno(d < 20)
    }
  }
  // ---------------------------------------------------------------- the others, through the server
  let entrei = null, aoChegar = null
  /** One is somebody now: their name, Σ, pet and island. Or a visitor after all, and why. */
  function virei(m) {
    if (m.fantasma) {
      fantasma = true; mundo.bichos = null; bicho?.descartar(); bicho = null; eu.nome = "Visitante"; eu.sigma = 0; if (!eu.luzinha) virarLuz(); menu.eu({ nome: eu.nome, sigma: 0 })
      if (m.porque === "seguir") setTimeout(() => menu.chegada("Só olhando", "Siga o canal na Twitch e entre de novo pra morar aqui"), 1500)
      return
    }
    eu.nome = m.nome; eu.sigma = m.sigma ?? 0; menu.eu({ nome: eu.nome, sigma: eu.sigma }); moraEm?.(m.mora)
    if (m.novo) return void rede.pedir({ t: "bicho", bicho: mundo.bichos.tipo ? `${mundo.bichos.tipo}/${mundo.bichos.pelo}` : "" })
    const [t, p] = m.bicho.split("/"); Object.assign(mundo.bichos, { tipo: t, pelo: p ?? null }); verBicho(); if (bicho && chegada?.ativa) bicho.raiz.visible = false
  }
  async function porNoAssento(a) {
    const s = rede.L.ASSENTOS[a], c = cenas.por[s.lugar]
    if (c && !c.interior) { await cenas.buscar(c).catch(() => {}); if (rede.estado !== "dentro" || rede.noAssento() !== a) return } // the room first, or one looks at its wall from inside
    posto(new THREE.Vector3(s.x, s.y, s.z), s.giro); aqui = s.lugar; sentar({ ...s, base: 0, alto: s.y, plateia: true }, true); som.tocar("entrar") }
  /** In through the server; `olhando`: as a visitor, whoever one is. Answers { casa } | { novo, visita } | { nao: why not }. */
  async function conectar(olhando) {
    if (!comServidor) { if (olhando) { fantasma = true; mundo.bichos = null; virarLuz() } return {} }
    const contar = () => { const n = rede.pessoas.size + (rede.fantasma ? 0 : 1); menu.quantos(rede.estado === "dentro" ? `${n} ${n === 1 ? "pessoa" : "pessoas"} aqui${rede.fantasmas ? ` · ${rede.fantasmas} ${rede.fantasmas === 1 ? "visitante" : "visitantes"}` : ""}` : rede.estado === "ligando" ? "Entrando…" : rede.texto) }
    let eusou = {}
    const resposta = new Promise((ok) => { entrei = (r) => { entrei = null; ok({ novo: eusou.novo, visita: eusou.fantasma, ...r }) } })
    rede?.sair()
    try {
      const { criarRede } = await import("./rede.js")
      rede = await criarRede({
        porta: Number(q.get("servidor")) || 8191, ficha: olhando ? null : minhaFicha(), lugar: q.get("cena"), moradores, chao: () => chao, eu, trem,
aoEntrar: (m) => { eusou = m; virei(m) },
        aoMudar: () => { if (!rede) return; contar(); if (rede.estado === "fora") { if (rede.codigo === 4012) return location.reload(); if (rede.codigo === 4001 && comTwitch) Conta.esquecer(); entrei?.({ nao: rede.texto }) } for (const p of gente) if (p.remoto && prontos && !p.dentro) vestirBicho(p) },
        aoBicho: (p) => { if (prontos) vestirBicho(p) },
        aoAviso(que, v) { menu.rever(); const t = { bloqueado: ["Bloqueio feito", `${v} não te vê mais`], desbloqueado: ["Bloqueio desfeito", "Vocês podem se ver de novo"], denunciado: ["Denúncia enviada", "Obrigado por avisar"], expulso: ["Fora do mundo", v], recusado: ["Não deu", NAO[v] ?? "Tenta de novo"] }[que]; menu.chegada(...t) },
        aoFalar: falar, aoFazer: obedecer, aoCalar: ({ m, p }) => menu.calar({ m, i: p ? gente.indexOf(p) : undefined }), aoSair: (p) => menu.calar({ i: gente.indexOf(p) }),
        assentosDaCasa: () => casa.sala.assentos,
        aoCasa(que, v) {
          if (que === "planta") { if (dentro?.rede && !casa.minha) casa.abrir(v) }
          else if (que === "porta") { casa.trancar(v); menu.chegada(v ? "Porta aberta" : "Porta trancada", v ? "Quem quiser pode visitar" : "Só você entra") }
          else if (que === "trancou") setTimeout(() => menu.chegada("Até a próxima!", "A casa fechou pra visita"), 1600) // after the street's own name

          else if (v !== "ja") menu.chegada("Não deu", { trancada: "A porta está trancada", cheio: "A casa está cheia", calma: "Espera um pouquinho e tenta de novo", sigma: "Essa casa não cabe no seu saldo" }[v] ?? "Tenta de novo")
        },
        // the server put me somewhere, or said no
        aoSerPosto(m, motivo) {
          if (!m) { if (eu.lugar) { trem.ocupado.delete(trem.nome(eu.lugar)); eu.lugar = null; eu.g.tocar("em_pe") } else if (eu.sentado && !dentro?.casa) { eu.sentado = null; eu.g.tocar("em_pe") } return menu.chegada(motivo === "ocupado" ? "Ocupado" : "Não deu", motivo === "ocupado" ? "Alguém sentou primeiro" : "Tenta de novo") }
          if (motivo === "levado") { // the live has my seat: my character was there already, or I let go of the controls
            if (chegada?.ativa) { aoChegar = m.a; return }
            if (viagem) { viagem = null; feixe.visible = false; eu.raiz.visible = true }
            return porNoAssento(m.a)
          }
          if (m.casa) { // into a house: whoever is there is drawn in its room from now on
            const { minha, dono, planta: pl, aberta } = m.casa, porta = minha ? LUGARES.casa : dentro ? { pos: dentro.volta.pos, olhar: dentro.volta.a - Math.PI } : { pos: new THREE.Vector3(eu.x, eu.y, eu.z), olhar: eu.giro }
            Object.assign(moradores.palco, { cena: casa.sala.cena, acender: casa.sala.acender })
            if (minha) casa.aberta = aberta
            entrei?.({ casa: true })
            return void entrar(minha ? null : dono, 1, porta, m)
          }
          if (dentro?.rede && m.sala === "centro") { Object.assign(moradores.palco, { cena, acender }); return void depois(() => { if (!dentro) return; sairJa(); posto(new THREE.Vector3(m.x, 0, m.z), m.giro) }) }
          if (dentro?.rede) { if (motivo === "correcao") { eu.x = m.x; eu.z = m.z } return }
          if (motivo === "entrada" && chegada?.ativa) { inicio = { pos: new THREE.Vector3(m.x, fora.altura(m.x, m.z) ?? 0, m.z), olhar: m.giro }; return entrei?.({}) }
          if (dentro) return
          if (eu.salto) { eu.salto.ate[0] = m.x; eu.salto.ate[2] = m.z; return }
          if (eu.lugar) return void descer(trem.viagem(eu.lugar)?.para ?? Math.max(0, PARADAS.indexOf(m.lugar)), m)
          if (viagem && !viagem.foi) { viagem.pos = new THREE.Vector3(m.x, 0, m.z); return }
          if (motivo === "entrada") posto(new THREE.Vector3(m.x, 0, m.z), m.giro)
          else { eu.x = m.x; eu.z = m.z; eu.y = fora.altura(m.x, m.z) ?? eu.y }
        },
      })
      api.rede = rede; rede.ligar()
    } catch (e) { console.error(e); rede = null; menu.quantos("Sem servidor: só você e os moradores"); entrei?.({ nao: "O mundo não respondeu. Tenta de novo daqui a pouco." }) }
    return resposta
  }
  /** The pet somebody has now, in place of the one they had. */
  function vestirBicho(p) {
    if (p.comBicho === (p.b ?? "") || !p.raiz) return
    p.comBicho = p.b ?? ""; const i = acompanhantes.findIndex((a) => a.p === p); if (i >= 0) acompanhantes.splice(i, 1)[0].b.descartar()
    const [t, pelo] = p.comBicho.split("/"); if (BICHOS[t]?.pelos[pelo]) darBicho(p, t, pelo)
  }
  let umSegundo = 1
  const botao = document.createElement("button"); botao.className = "decorar cortado"; botao.hidden = true; botao.innerHTML = "Decorar<kbd>C</kbd>"; document.querySelector("#tela").append(botao)
  botao.addEventListener("click", () => { botao.blur(); if (dentro?.casa) casa.editar(true); else if (cenas.aqui?.id === "cinema") escolherLive(); else if (cenas.aqui?.id === "oficina") verRoadmap() })
  // the live is somewhere, and one may let one's character go along with it
  const seguir = document.createElement("button"); seguir.className = "seguir cortado"; seguir.hidden = true; document.querySelector("#tela").append(seguir)
  seguir.addEventListener("click", () => { seguir.blur(); rede?.automaticamente(!rede.automatico) })
  function verSeguir() {
    const pode = Boolean(rede && !rede.fantasma && rede.estado === "dentro" && rede.live && !dentro && livre()), t = rede?.automatico ? "Seguindo a live · Assumir o controle" : `Seguir a live${rede?.live && LUGARES[rede.live] ? ` · ${LUGARES[rede.live].nome}` : ""}`
    seguir.hidden = !pode; if (seguir.dataset.t !== t) { seguir.dataset.t = t; seguir.innerHTML = `<span></span><kbd>L</kbd>`; seguir.firstChild.textContent = t; seguir.setAttribute("aria-pressed", String(Boolean(rede?.automatico))) }
  }
  addEventListener("keydown", (e) => { if (e.code === "KeyL" && !e.repeat && !e.ctrlKey && !e.metaKey && !seguir.hidden) seguir.click() })
  addEventListener("keydown", (e) => { if (e.code === "KeyC" && !e.repeat && !e.ctrlKey && !e.metaKey && !botao.hidden) botao.click() })
  /** Every frame, before the picture. */
  function passo(dt) {
    agora += dt
    if (!tv) moverEu(dt)
    if (!dentro && dt) aoEntrar(dt)
    mostrarTrem(dt); sopro.value = agora; soprar()
    rede?.passo(dt, { calado: Boolean(viagem || eu.lugar || eu.salto || (eu.sentado && (!dentro?.casa || dentro.rede)) || passando), fora: dentro?.casa && !dentro.rede ? dentro.volta.pos : null })
    if (dt) { bichinhos(dt); ouvirCinema(dt); festejar(dt) }
    if (dt) gatas?.passo(dt, camera)
    if (eu.caindo) { // the beam one comes down in
      const c = eu.caindo; c.t += dt; feixe.visible = true; eu.raiz.visible = c.t > c.s; feixe.material.uniforms.k.value = Math.max(0, 1 - Math.abs(c.t - c.s) / 0.8); if (c.t > c.s + 0.9) { eu.caindo = null; feixe.visible = false; bicho?.juntar() }
    } else if (chegada?.ativa && !eu.raiz.visible && !eu.caindo && camera.position.length() > 30) eu.raiz.visible = false
    if (dentro) { if (dentro.rede) for (const p of gente) if (p.remoto && p.dentro && !p.foi && !p.escondida) p.raiz.visible = true
      eu.raiz.position.set(eu.x, eu.y, eu.z); eu.raiz.rotation.y = eu.giro; dentro.sala.acender(eu.luz, eu.x, eu.z, casa.editando ? 9 : eu.y) } else moradores.assentar(eu)
    if (viagem) {
      const v = viagem; v.t += dt
      const k = v.t / v.s, luz = (x) => Math.max(0, 1 - Math.abs(x) / 0.45)
      if (!v.foi && v.t > Math.min(0.45, v.s * 0.4)) eu.raiz.visible = false
      if (!v.foi && k > 0.62) { v.foi = true; posto(v.pos, v.a); feixe.position.copy(v.pos) }
      if (v.foi && k > 0.9) eu.raiz.visible = true
      feixe.material.uniforms.k.value = v.foi ? luz((v.t - v.s * 0.92) * 0.8) : luz((v.t - 0.4) * 0.9)
      if (v.t > v.s + 0.6) { feixe.visible = false; eu.raiz.visible = true; viagem = null; if (v.id) aqui = v.id; else aqui = Object.keys(LUGARES).find((id) => LUGARES[id].nome === v.sub) ?? aqui; menu.chegada(v.nome, v.sub); relogio(); v.chegou?.(); if (abertoParaMim) mundo.olharPraMim(true) }
    }
    feixe.material.uniforms.t.value = agora
    const cena_ = filme?.passo(dt) ?? chegada?.passo(dt)
    if (cena_) { Object.assign(agoraCam, cena_); por(agoraCam); if (filme) eu.raiz.visible = false; tv?.enquadrar(camera) }
    else if (voo) {
      voo.t += dt
      const k = macio(Math.min(1, voo.t / voo.s)); let { de, ate } = voo
      if (voo.para) ate = voo.para(0)
      agoraCam.p.lerpVectors(de.p, ate.p, k); agoraCam.a.lerpVectors(de.a, ate.a, k); agoraCam.f = de.f + (ate.f - de.f) * k
      agoraCam.p.y += Math.sin(Math.PI * k) * voo.arco
      por(agoraCam)
      if (voo.t >= voo.s) voo = null
    } else if (!menu.aberto && !viagem && !visita) { Object.assign(agoraCam, seguindo(dt)); por(agoraCam) }
    else if (visita && !menu.aberto && !viagem && (eu.v > 0.5 || controle.quieto < 0.1)) { visita = null; volver(0.7) }
    seguido.value.set(eu.x, eu.y + 1, eu.z, voo || menu.aberto || viagem || visita || dentro ? 0 : 1)
    destacar(dt)
    if (mudando) { mudando.t += dt / 2.2; const k = Math.min(1, mudando.t); H = entreHoras(mudando.de, mudando.para, macio(k)); if (k === 1) { H = mudando.para; mudando = null; relogio() } aplicarHora(H); dentro?.sala.hora(H) }
    if (dentro) dentro.passo(camera, agora, eu)
    if ((umSegundo += dt) > 1) { umSegundo = 0; relogio(); som.ambiente(dentro || zona() ? 0 : Math.max(0, 1 - Math.hypot(camera.position.x, camera.position.z) / 26), H.escuro) }
  }
  /** After the camera settled: what's written over heads. */
  function escrever() {
    const acao = !livre() ? null : dentro ? (casa.minha && !casa.editando ? "Decorar" : null) : zona()?.acao
    botao.hidden = !acao; if (acao && acao !== botao.dataset.acao) { botao.dataset.acao = acao; botao.innerHTML = `${acao}<kbd>C</kbd>` }
    verSeguir()
    const a = aoAlcance(); menu.fazer(a?.texto ?? null, Boolean(a?.fazer))
    // by the nearest arrival, else by the island under the feet
    const perto = ([id, l]) => id !== "casa" && Math.hypot(l.pos.x - eu.x, l.pos.z - eu.z) < 5, naDela = ([id]) => ILHAS[id] && Math.hypot((eu.x - ILHAS[id].x) / ILHAS[id].rx, (eu.z - ILHAS[id].z) / ILHAS[id].rz) < 1
    const ali = livre() && !dentro ? Object.entries(LUGARES).find(perto) ?? Object.entries(LUGARES).find(naDela) : null
    if (ali && ali[0] !== aqui) { aqui = ali[0]; relogio(); menu.chegada(ali[1].nome, ali[1].sub) }
    const livres = ajustes.nomes === "sim" && !menu.aberto && !viagem && (tv || !zona()?.filme)
    gente.forEach((p, i) => {
      const d = p.raiz.position.distanceTo(camera.position), f = festejando.get(p), sentada = Boolean((p.banco || p.sentado) && !(f?.k > 0.5)), alto = p.altura * (sentada ? 0.66 : 1) + 0.16, em = tv || d < 22 ? naTela(p, tv ? 0.56 : alto) : null
      menu.nome(i, p, livres && Boolean(dentro) === Boolean(p.dentro) && !p.foi && !p.escondida && i && p.raiz.visible && (tv || d < 11) ? em : null); menu.balao(i, p.raiz.visible && (!i || Boolean(dentro) === Boolean(p.dentro)) ? (tv && em ? naTela(p, alto) : em) : null)
    })
    menu.separar()
  }
  menu.aoFazer = fazer
  const api = { get tv() { return tv }, agitar, aoPorta: (p, abre) => som.tocar("porta", abre), passo, escrever, gente, get cena() { return dentro?.sala.cena ?? cena }, get dentro() { return dentro }, chegouLugar, abrirTela, verRoadmap, entrar: () => pontos.find((p) => p.texto === "Entrar em casa").fazer(), casa, menu, mundo, som, eu, controle, pontos, olhos: eu, parar: () => { voo = null }, get voando() { return Boolean(voo || viagem) }, get bicho() { return bicho }, get gatas() { return gatas }, get chegada() { return chegada } }
  return api
}
