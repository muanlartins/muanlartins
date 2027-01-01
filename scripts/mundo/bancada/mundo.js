// You in the world (ilha.html?menu): walking, running, jumping and sitting, the camera behind you, the places one can go
// to, the trip with no loading screen, what's said and waved, the hour and the picture's quality. Everybody here is made up.
import * as THREE from "three"
import { HORAS, entreHoras } from "./visual.js"
import { criarMenu } from "./menu.js"
import { criarSom } from "./som.js"
import { criarControle } from "./controle.js"
import { assentos } from "./rotina.js"

const NOMES = ["bia_no_gol", "tavinho", "nanda.exe", "pedrosa", "lulu_77", "capivara", "joaozim", "marimar", "gui_drible", "sol_nascente", "zeca_tatu", "aninha", "rafa_boost", "duda_", "caju", "tinoco", "melzinha", "beto_trem", "ivy", "nico_mar", "pipoca", "jubileu", "lena_luz", "dom_pixel", "kiko", "vovo_gamer", "pitanga", "samba_br", "yuri_z", "flor_de_liz", "gabs", "tati_tap", "bento", "cacau", "ludo", "mirtilo"]
const rad = THREE.MathUtils.degToRad, macio = (k) => k * k * k * (k * (6 * k - 15) + 10)
const daPraca = (g, r, olhar = g) => ({ pos: new THREE.Vector3(Math.sin(rad(g)) * r, 0.13, Math.cos(rad(g)) * r), olhar: rad(olhar) })

export async function ligarMundo({ cena, camera, moradores, chao, acender, bairro, trem, tela, aplicarHora, fotografar, qualidade, q }) {
  const { gente } = moradores
  const naRua = (x, z, olhar) => ({ pos: bairro.localToWorld(new THREE.Vector3(x, 0, z)).setY(0.19), olhar: rad(olhar) + bairro.rotation.y })
  const LUGARES = {
    praca: { nome: "Praça do Σ", sub: "O centro de tudo", icone: "praca", ...daPraca(8, 9.4, 188) },
    cinema: { nome: "Cinema", sub: "As lives gravadas", icone: "cinema", ...daPraca(138, 7.4) },
    fliperama: { nome: "Fliperama", sub: "Os minijogos", icone: "fliperama", ...daPraca(219, 7.2) },
    torre: { nome: "Torre do relógio", sub: "A agenda das lives", icone: "torre", ...daPraca(180, 7.4) },
    oficina: { nome: "Oficina", sub: "Os bastidores do canal", icone: "oficina", ...daPraca(97, 8.6) },
    arvore: { nome: "Árvore dos recados", sub: "O mural da torcida", icone: "frase", ...daPraca(44, 8.6) },
    obra: { nome: "Terreno em obra", sub: "O que vem por aí", icone: "obra", ...daPraca(245, 11) },
    estacao: { nome: "Estação", sub: "O trem do céu", icone: "estacao", ...daPraca(270, 17.2) },
    estacaoVizinhanca: { nome: "Estação da Vizinhança", sub: "O trem do céu", icone: "estacao", ...naRua(-9.5, 17.5, 0) },
    correio: { nome: "Caixa do Pix", sub: "Seu recado na live", icone: "pix", ...daPraca(160, 7.5) },
    vizinhanca: { nome: "Vizinhança", sub: "Onde a torcida mora", icone: "bairro", ...naRua(-16, 0.4, 90) },
    casa: { nome: "Sua casa", sub: "Lar, doce lar", icone: "casa", ...naRua(-11.2, -3.2, 180) },
  }
  for (const [id, v] of Object.entries(LUGARES)) v.pino = id === "casa" ? bairro.localToWorld(new THREE.Vector3(-11.2, 0, -10)) : ["cinema", "fliperama", "torre", "oficina", "arvore", "obra", "correio"].includes(id) ? v.pos.clone().setY(0).multiplyScalar((id === "correio" ? 9.4 : 14.4) / Math.hypot(v.pos.x, v.pos.z)) : id === "estacao" ? new THREE.Vector3(-19.5, 0, 0) : id === "praca" ? new THREE.Vector3() : bairro.localToWorld(new THREE.Vector3(4, 0, 0))
  const perto = (p) => Object.entries(LUGARES).filter(([id]) => id !== "casa").reduce((a, [, l]) => { const d = l.pos.distanceTo(p); return d < a[1] ? [l, d] : a }, [null, Infinity])[0].nome

  // ---------------------------------------------------------------- who is who
  const eu = gente[0]
  Object.assign(eu, { nome: "lua_azul", sigma: 2310, eu: true })
  const sigmas = [4820, 130, 690, 1720, 45, 2950, 310, 980, 60, 7600, 210, 1240, 25, 540, 3600, 90, 1400, 405, 12600, 155]
  gente.forEach((p, i) => { if (i) Object.assign(p, { nome: NOMES[(i - 1) % NOMES.length], sigma: sigmas[i % sigmas.length] }) })
  const volta = (d) => Math.atan2(Math.sin(d), Math.cos(d))
  const LACO = new Set(["danca", "passinho", "bater_palmas"]) // goes round until it's over; the others play once
  /** A gesture: yours lasts until you move, a resident stops what it was doing for it. */
  function agir(p, gesto, s = 2.6) {
    if (!gesto || !p.g.tem(gesto)) return
    const dura = LACO.has(gesto) ? s : p.g.duracao(gesto)
    if (p !== eu) { p.preso = dura; p.gesto = gesto; p.novo = true; return }
    if (eu.sentado || eu.ar || eu.lugar) return
    eu.gesto = { nome: gesto, resta: dura }; p.g.tocar(gesto, { denovo: true, vez: !LACO.has(gesto) })
  }
  const encarar = (p, alvo) => { p.quer = Math.atan2(alvo.x - p.x, alvo.z - p.z) }

  // ---------------------------------------------------------------- the light one leaves and arrives in
  const feixe = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 7, 40, 1, true).translate(0, 3.5, 0), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { k: { value: 0 }, t: { value: 0 } },
    vertexShader: "varying vec2 u; uniform float k; void main(){ u = uv; vec3 p = position; p.xz *= mix(0.15, 1.0, smoothstep(0.0, 0.7, k)); gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0); }",
    fragmentShader: `varying vec2 u; uniform float k; uniform float t;
      void main(){ vec2 g = vec2(u.x * 22.0, u.y * 24.0 - t * 7.0); vec2 f = fract(g) - 0.5; float s = fract(sin(dot(floor(g), vec2(12.9, 78.2))) * 43758.5);
        float losango = smoothstep(0.34, 0.22, abs(f.x) + abs(f.y)) * step(0.72, s);
        float a = k * (pow(1.0 - u.y, 1.6) * 0.5 + losango * (1.0 - u.y) * 1.3);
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
    const f = frente(a - 0.4), direita = new THREE.Vector3().crossVectors(f.clone().negate(), CIMA)
    if (dePe()) return { p: pos.clone().addScaledVector(f, 4.4).setY(pos.y + 1.15), a: pos.clone().setY(pos.y - 0.25), f: 46 }
    return { p: pos.clone().addScaledVector(f, 4.1).addScaledVector(direita, 0.2).setY(pos.y + 1.3), a: pos.clone().addScaledVector(direita, 1.25).setY(pos.y + 0.98), f: 36 }
  }
  const agoraCam = { p: new THREE.Vector3(), a: new THREE.Vector3(), f: 48 }
  let voo = null, aqui = "praca", agora = 0, abertoParaMim = false, viagem = null
  const por = (k) => { camera.position.copy(k.p); camera.lookAt(k.a); if (camera.fov !== k.f) { camera.fov = k.f; camera.updateProjectionMatrix() } }
  const voar = (ate, s, arco = 0, fim) => { voo = { de: { p: agoraCam.p.clone(), a: agoraCam.a.clone(), f: agoraCam.f }, ate, t: 0, s, arco, fim } }
  const onde = () => new THREE.Vector3(eu.x, eu.y, eu.z)

  // ---------------------------------------------------------------- walking
  const ANDAR = 2.2, CORRER = 4.6, PULO = 3.4, PESO = 11.5 // the server lets nobody go faster (servidor/protocolo.js)
  Object.assign(eu, { vx: 0, vz: 0, vy: 0, ar: false, sentado: null, gesto: null, rumo: null })
  const livre = () => !menu.aberto && !viagem
  const bancos = assentos().map((b) => ({ ...b, tipo: "sentar", texto: "Sentar" }))
  const raio = new THREE.Raycaster(), ponto = new THREE.Vector3()
  const controle = criarControle(tela, {
    livre,
    aoPular() { if (eu.ar || eu.lugar) return; if (eu.sentado) return levantar(); eu.gesto = null; eu.ar = true; eu.vy = PULO; eu.g.tocar("pulo_ar", { mistura: 0.1 }); som.tocar("passar") },
    aoFazer: () => fazer(),
    // a click on the floor: where the ray first goes under it
    aoTocar(px, py) {
      raio.setFromCamera(new THREE.Vector2((px / innerWidth) * 2 - 1, 1 - (py / innerHeight) * 2), camera)
      for (let d = 1; d < 45; d += 0.12) {
        raio.ray.at(d, ponto); const h = chao.altura(ponto.x, ponto.z)
        if (h === null || ponto.y > h) { if (ponto.y < -3) return; continue }
        const [x, z] = [ponto.x, ponto.z]
        if (eu.lugar) return
        return moradores.achar([eu.x, eu.z], [x, z], (pts) => { if (!pts || !livre()) return; if (eu.sentado) levantar(); eu.rumo = pts.slice(1); alvoNoChao(...pts.at(-1)) })
      }
    },
  })
  // where a click sent you: a diamond on the ground
  const marca = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.28, 4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.25, 0.5, 1.6), transparent: true, depthWrite: false }))
  marca.visible = false; cena.add(marca)
  const alvoNoChao = (x, z) => { marca.position.set(x, (chao.altura(x, z) ?? 0) + 0.06, z); marca.visible = true }
  const levantar = () => { const b = eu.sentado; eu.sentado = null; const [x, z] = chao.perto(b.x + Math.sin(b.giro) * 0.6, b.z + Math.cos(b.giro) * 0.6, 1.5) ?? [eu.x, eu.z]; eu.x = x; eu.z = z; eu.g.tocar("em_pe", { mistura: 0.4 }) }
  const sentar = (b) => { eu.sentado = b; eu.gesto = eu.rumo = null; eu.vx = eu.vz = 0; eu.quer = b.giro; eu.g.tocar("sentado_quieto", { mistura: 0.45 }) }
  // what can be done from here: a seat free, and whatever a place adds (`pontos`)
  const pontos = []
  function aoAlcance() {
    if (!livre() || eu.ar) return null
    if (eu.lugar) { const i = trem.parada(eu.lugar); return i === null ? null : { texto: "Descer", fazer: () => descer(i) } }
    if (eu.sentado) return { texto: "Levantar", fazer: levantar }
    let melhor = null, m = 1.25
    for (const b of bancos) { const d = Math.hypot(b.x - eu.x, b.z - eu.z); if (d < m && !gente.some((p) => p !== eu && Math.hypot(p.x - b.x, p.z - b.z) < 0.35)) { m = d; melhor = { texto: "Sentar", fazer: () => sentar(b) } } }
    for (const b of pontos) { const d = Math.hypot(b.x - eu.x, b.z - eu.z); if (d < (b.r ?? 1.5) && d < m + 0.6) { m = d; melhor = b } }
    if (!melhor) { const d = trem.daqui(eu.x, eu.z); if (d) return d.lugar ? { texto: "Embarcar", fazer: () => embarcar(d.lugar) } : Number.isFinite(d.espera) ? { texto: `O trem chega em ${Math.ceil(d.espera)} s` } : null }
    return melhor
  }
  // the train: you sit in it and it carries you, the camera round you as you like
  const nomeDaParada = (i) => LUGARES[["estacao", "estacaoVizinhanca"][i]]
  const embarcar = (l) => { eu.lugar = l; trem.ocupado.add(trem.nome(l)); eu.rumo = eu.gesto = null; eu.vx = eu.vz = 0; eu.sobe = { x: eu.x, y: eu.y, z: eu.z, k: 0 }; eu.g.tocar("sentado_quieto", { mistura: 0.45 }); controle.longe = Math.max(controle.longe, 6.2); som.tocar("escolher") }
  const descer = (i) => { trem.ocupado.delete(trem.nome(eu.lugar)); eu.lugar = null; const l = nomeDaParada(i); const [x, z] = chao.perto(l.pos.x, l.pos.z) ?? [l.pos.x, l.pos.z]; eu.x = x; eu.z = z; eu.g.tocar("em_pe", { mistura: 0.35 }); eu.y = chao.altura(x, z) ?? eu.y; controle.longe = 5.4 }
  const fazer = () => aoAlcance()?.fazer?.()
  function moverEu(dt) {
    let [x, y] = controle.quer(dt), forca = Math.min(1, Math.hypot(x, y))
    if (viagem) { x = y = forca = 0 }
    if (eu.lugar) {
      const l = trem.assento(eu.lugar), b = eu.sobe; b.k = Math.min(1, b.k + dt * 2); const k = b.k * b.k * (3 - 2 * b.k)
      const g = eu.giro; eu.x = b.x + (l.x - b.x) * k; eu.y = b.y + (l.y - b.y) * k + Math.sin(k * Math.PI) * 0.25; eu.z = b.z + (l.z - b.z) * k; eu.giro = b.k < 1 ? g + volta(l.giro - g) * k : l.giro
      if (b.k === 1) controle.giro += volta(eu.giro - g); eu.v = 0
      return
    }
    if (eu.sentado) {
      if (forca > 0.3) levantar()
      else { const k = Math.min(1, dt * 7); eu.x += (eu.sentado.x - eu.x) * k; eu.z += (eu.sentado.z - eu.z) * k; eu.y += (0.13 + eu.sentado.alto - eu.y) * k; eu.giro += volta(eu.sentado.giro - eu.giro) * k; return }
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
    const L = Math.hypot(dx, dz) || 1, k = Math.min(1, dt * (eu.ar ? 3 : 11))
    eu.vx += ((dx / L) * ate * forca - eu.vx) * k; eu.vz += ((dz / L) * ate * forca - eu.vz) * k
    let v = Math.hypot(eu.vx, eu.vz)
    if (v > 0.05) { // short steps, so a slow frame never jumps a fence
      const n = Math.ceil((v * dt) / 0.12), X = eu.x, Z = eu.z
      for (let i = 0; i < n; i++) if (!chao.andar(eu, (eu.vx * dt) / n, (eu.vz * dt) / n)) { eu.vx *= 0.4; eu.vz *= 0.4; if (eu.rumo) { eu.preso2 = (eu.preso2 ?? 0) + dt; if (eu.preso2 > 0.5) { eu.rumo = null; eu.preso2 = 0 } } break }
      v = Math.hypot(eu.x - X, eu.z - Z) / dt
      if (forca > 0.1) eu.giro += volta(Math.atan2(eu.vx, eu.vz) - eu.giro) * Math.min(1, dt * 11)
    }
    const h = chao.altura(eu.x, eu.z) ?? eu.y
    if (eu.ar) { eu.vy -= PESO * dt; eu.y += eu.vy * dt; if (eu.y <= h && eu.vy < 0) { eu.y = h; eu.ar = false; eu.g.tocar(v > 0.4 ? "correr" : "em_pe", { mistura: 0.14 }); som.passo?.(1) } }
    else eu.y += (h - eu.y) * Math.min(1, dt * 16)
    if (eu.ar) return
    if (v > 0.35) { eu.gesto = null; moradores.andando(eu, v) }
    else if (eu.gesto) { eu.gesto.resta -= dt; if (eu.gesto.resta <= 0) { eu.gesto = null; eu.g.tocar("em_pe", { mistura: 0.35 }) } }
    else eu.g.tocar("em_pe", { mistura: 0.22 })
    eu.v = v
  }
  // ---------------------------------------------------------------- the camera that follows
  const MIRA = 1.12
  let recuo = 5
  function seguindo(dt = 0) {
    const d = dePe() ? controle.longe * 1.25 : controle.longe
    // on the move and the mouse at rest, it comes round behind you by itself
    if (dt && controle.quieto > 1.1 && eu.v > 0.6 && !eu.sentado) { const q = volta(eu.giro - controle.giro); if (Math.abs(q) < 2.5) controle.giro += q * Math.min(1, dt * 0.9 * Math.min(1, eu.v / ANDAR)) }
    const a = controle.giro, e = controle.queda, c = Math.cos(e), dir = P.set(-Math.sin(a) * c, Math.sin(e), -Math.cos(a) * c), olho = Q.set(eu.x, eu.y + MIRA, eu.z)
    // nothing between you and it: it comes closer where a roof, a tree or the ground is in the way
    let livreAte = d
    for (let t = 0.8; t <= d; t += 0.2) { const x = olho.x + dir.x * t, y = olho.y + dir.y * t, z = olho.z + dir.z * t, g = chao.altura(x, z); if (g === null ? chao.teto(x, z) > y - 0.15 && y > -1 : y < g + 0.25) { livreAte = Math.max(1.1, t - 0.35); break } }
    recuo = dt ? recuo + (livreAte - recuo) * Math.min(1, dt * (livreAte < recuo ? 14 : 2.5)) : livreAte
    const p = olho.clone().addScaledVector(dir, recuo)
    return { p, a: olho.clone().addScaledVector(dir, -2.2).add(new THREE.Vector3(0, 0.16, 0)), f: dePe() ? 56 : 48 }
  }
  const posto = (pos, a) => { if (eu.lugar) { trem.ocupado.delete(trem.nome(eu.lugar)); eu.lugar = null }
    eu.x = pos.x; eu.z = pos.z; eu.y = chao.altura(pos.x, pos.z) ?? pos.y; eu.giro = a; controle.giro = a; controle.queda = 0.16; eu.vx = eu.vz = 0; eu.rumo = eu.sentado = eu.gesto = null; eu.g.tocar("em_pe", { mistura: 0 }); moradores.assentar(eu) }

  const som = criarSom(), ajustes = { hora: q.get("hora") ?? "dia", imagem: q.get("imagem") ?? "alta", nomes: "sim", movimento: matchMedia("(prefers-reduced-motion: reduce)").matches ? "nao" : "sim" }
  const daHora = () => { const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "America/Sao_Paulo" }).format(new Date())); return h >= 6 && h < 16 ? "dia" : h >= 16 && h < 19 ? "tarde" : "noite" }
  let H = HORAS[ajustes.hora === "real" ? daHora() : ajustes.hora], mudando = null
  const planta = fotografar()

  function partir(pos, a, nome, sub, id, visto) {
    const longe = onde().distanceTo(pos), calmo = ajustes.movimento === "nao"
    controle.queda = 0.16; eu.ar = false
    viagem = { t: 0, pos, a, nome, sub, id, s: calmo ? 0.01 : Math.min(2.6, 1.15 + longe / 32), foi: false }
    feixe.position.copy(onde()); feixe.visible = true
    voar(atras(pos, a, visto), viagem.s + 0.35, Math.min(16, longe * 0.22))
  }
  const mundo = {
    lugares: LUGARES, planta, ajustes, aqui: () => aqui,
    pessoas: () => gente.flatMap((p, i) => (i ? [{ i, nome: p.nome, sigma: p.sigma, onde: perto(p.raiz.position) }] : [])),
    olharPraMim(sim) { abertoParaMim = sim; visita = null; if (!viagem) if (sim) voar(deFrente(onde(), eu.giro), ajustes.movimento === "nao" ? 0.01 : 0.75); else volver(ajustes.movimento === "nao" ? 0.01 : 0.6) },
    viajar(id) { const l = LUGARES[id]; abertoParaMim = false; visita = null; partir(l.pos, l.olhar, l.nome, l.sub, id) },
    irAte(i) {
      const p = gente[i], a = p.giro; p.preso = 7; p.gesto = null
      const [x, z] = chao.perto(p.x + Math.sin(a) * 1.5, p.z + Math.cos(a) * 1.5) ?? [p.x, p.z], pos = new THREE.Vector3(x, p.y, z), olhar = Math.atan2(p.x - x, p.z - z)
      abertoParaMim = false; partir(pos, olhar, p.nome, perto(p.raiz.position), undefined, { lado: dePe() ? 2.2 : 3 }) // from the side, so you hide nobody
      visita = p
      viagem.chegou = () => { encarar(p, eu); agir(p, "dar_tchau"); menu.falar(i, "Oi!") }
    },
    acenar(i) { const p = gente[i]; agir(eu, "dar_tchau"); p.preso = 3; p.gesto = null; encarar(p, eu); setTimeout(() => { agir(p, "dar_tchau"); menu.falar(i, "Oi!") }, 700) },
    dizer(texto, gesto) { if (texto) menu.falar(0, texto); agir(eu, gesto, gesto === "danca" ? 12 : 3) },
    ajustar(nome, v) {
      ajustes[nome] = v
      if (nome === "hora") { const para = HORAS[v === "real" ? daHora() : v]; if (para !== H) mudando = { de: H, para, t: 0 } }
      if (nome === "imagem") qualidade(v)
    },
  }
  const menu = criarMenu({ mundo, som, eu: { nome: eu.nome, sigma: eu.sigma, horas: 31, lives: 14, seguidas: 5 }, forma: q.get("forma") ?? "losango" })
  // back to your shoulder, wherever you went meanwhile
  const volver = (s) => { voar(agoraCam, s); voo.para = seguindo }
  posto(LUGARES.praca.pos, LUGARES.praca.olhar)
  Object.assign(agoraCam, seguindo()); por(agoraCam)
  const relogio = () => { const h = ajustes.hora === "real" ? new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date()).replace(":", "h") : { dia: "Dia", tarde: "Fim de tarde", noite: "Noite" }[ajustes.hora]; menu.lugar(LUGARES[aqui].nome, h) }
  qualidade(ajustes.imagem)

  const naTela = (p, alto) => { Q.set(p.x, p.y + alto, p.z).project(camera); return Q.z > 1 || Math.abs(Q.x) > 1.05 || Math.abs(Q.y) > 1.1 ? null : [(Q.x * 0.5 + 0.5) * innerWidth, (0.5 - Q.y * 0.5) * innerHeight] }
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
    for (const p of gente) if (p !== eu) p.raiz.visible = p.raiz.position.distanceTo(camera.position) > (claro ? 7.5 : 3.6) && !(visita && p !== visita && naFrente(p))
  }
  let umSegundo = 1
  /** Every frame, before the picture. */
  function passo(dt) {
    agora += dt
    moverEu(dt); moradores.assentar(eu)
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
    if (voo) {
      voo.t += dt
      const k = macio(Math.min(1, voo.t / voo.s)); let { de, ate } = voo
      if (voo.para) ate = voo.para(0)
      agoraCam.p.lerpVectors(de.p, ate.p, k); agoraCam.a.lerpVectors(de.a, ate.a, k); agoraCam.f = de.f + (ate.f - de.f) * k
      agoraCam.p.y += Math.sin(Math.PI * k) * voo.arco
      por(agoraCam)
      if (voo.t >= voo.s) voo = null
    } else if (!menu.aberto && !viagem && !visita) { Object.assign(agoraCam, seguindo(dt)); por(agoraCam) }
    else if (visita && !menu.aberto && !viagem && (eu.v > 0.5 || controle.quieto < 0.1)) { visita = null; volver(0.7) }
    destacar(dt)
    if (mudando) { mudando.t += dt / 2.2; const k = Math.min(1, mudando.t); H = entreHoras(mudando.de, mudando.para, macio(k)); if (k === 1) { H = mudando.para; mudando = null; relogio() } aplicarHora(H) }
    if ((umSegundo += dt) > 1) { umSegundo = 0; relogio(); som.ambiente(Math.max(0, 1 - Math.hypot(camera.position.x, camera.position.z) / 26), H.escuro) }
  }
  /** After the camera settled: what's written over heads. */
  function escrever() {
    const a = aoAlcance(); menu.fazer(a?.texto ?? null)
    const ali = livre() ? Object.entries(LUGARES).find(([id, l]) => id !== "casa" && Math.hypot(l.pos.x - eu.x, l.pos.z - eu.z) < 5) : null
    if (ali && ali[0] !== aqui) { aqui = ali[0]; relogio(); menu.chegada(ali[1].nome, ali[1].sub) }
    const livres = ajustes.nomes === "sim" && !menu.aberto && !viagem
    gente.forEach((p, i) => {
      const d = p.raiz.position.distanceTo(camera.position), em = d < 22 ? naTela(p, p.altura + 0.16) : null
      menu.nome(i, p, livres && i && p.raiz.visible && d < 11 ? em : null); menu.balao(i, p.raiz.visible ? em : null)
    })
  }
  menu.aoFazer = fazer
  return { passo, escrever, menu, mundo, som, eu, controle, pontos, olhos: eu, parar: () => { voo = null }, get voando() { return Boolean(voo || viagem) } }
}
