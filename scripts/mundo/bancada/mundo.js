// What the quick menu does in the world (ilha.html?menu): you on the island, the places one can go to, the trip with
// no loading screen, what's said and waved, the hour and the picture's quality. Everybody here is made up.
import * as THREE from "three"
import { HORAS, entreHoras } from "./visual.js"
import { criarMenu } from "./menu.js"
import { criarSom } from "./som.js"

const NOMES = ["bia_no_gol", "tavinho", "nanda.exe", "pedrosa", "lulu_77", "capivara", "joaozim", "marimar", "gui_drible", "sol_nascente", "zeca_tatu", "aninha", "rafa_boost", "duda_", "caju", "tinoco", "melzinha", "beto_trem", "ivy", "nico_mar", "pipoca", "jubileu", "lena_luz", "dom_pixel", "kiko", "vovo_gamer", "pitanga", "samba_br", "yuri_z", "flor_de_liz", "gabs", "tati_tap", "bento", "cacau", "ludo", "mirtilo"]
const rad = THREE.MathUtils.degToRad, macio = (k) => k * k * k * (k * (6 * k - 15) + 10)
const daPraca = (g, r, olhar = g) => ({ pos: new THREE.Vector3(Math.sin(rad(g)) * r, 0.13, Math.cos(rad(g)) * r), olhar: rad(olhar) })

export async function ligarMundo({ cena, camera, gente, assentar, acender, bairro, aplicarHora, fotografar, qualidade, controle, q }) {
  const naRua = (x, z, olhar) => ({ pos: bairro.localToWorld(new THREE.Vector3(x, 0, z)).setY(0.19), olhar: rad(olhar) + bairro.rotation.y })
  const LUGARES = {
    praca: { nome: "Praça do Σ", sub: "O centro de tudo", icone: "praca", ...daPraca(8, 9.4, 188) },
    cinema: { nome: "Cinema", sub: "As lives gravadas", icone: "cinema", ...daPraca(138, 7.4) },
    fliperama: { nome: "Fliperama", sub: "Os minijogos", icone: "fliperama", ...daPraca(219, 7.2) },
    torre: { nome: "Torre do relógio", sub: "A agenda das lives", icone: "torre", ...daPraca(180, 7.4) },
    oficina: { nome: "Oficina", sub: "Os bastidores do canal", icone: "oficina", ...daPraca(97, 8.6) },
    arvore: { nome: "Árvore dos recados", sub: "O mural da torcida", icone: "frase", ...daPraca(44, 8.6) },
    obra: { nome: "Terreno em obra", sub: "O que vem por aí", icone: "obra", ...daPraca(245, 11) },
    estacao: { nome: "Estação", sub: "O trem do céu", icone: "estacao", ...daPraca(270, 16.2) },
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
  const voltar = new Map() // who is doing a gesture → when it ends
  const agir = (p, gesto, s = 2.6) => { if (!gesto || !p.v.tem(gesto)) return; p.repouso ??= p.clipe; p.clipe = gesto; p.v.acao(gesto, { transicao: 0.25, denovo: true }); assentar(p, gesto); voltar.set(p, agora + s) }
  const encarar = (p, alvo) => { p.giro = Math.atan2(alvo.x - p.v.raiz.position.x, alvo.z - p.v.raiz.position.z) }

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
  const por = (k) => { camera.position.copy(k.p); camera.lookAt(k.a); controle.target.copy(k.a); if (camera.fov !== k.f) { camera.fov = k.f; camera.updateProjectionMatrix() } }
  const voar = (ate, s, arco = 0, fim) => { voo = { de: { p: agoraCam.p.clone(), a: agoraCam.a.clone(), f: agoraCam.f }, ate, t: 0, s, arco, fim } }
  const posto = (pos, a) => { eu.v.raiz.position.x = pos.x; eu.v.raiz.position.z = pos.z; eu.chao = pos.y; eu.giro = eu.v.raiz.rotation.y = a; assentar(eu, eu.clipe, true); acender(eu.luz, pos.x, pos.z) }
  const onde = () => P.copy(eu.v.raiz.position).setY(eu.chao).clone()

  const som = criarSom(), ajustes = { hora: q.get("hora") ?? "dia", imagem: q.get("imagem") ?? "alta", nomes: "sim", movimento: matchMedia("(prefers-reduced-motion: reduce)").matches ? "nao" : "sim" }
  const daHora = () => { const h = Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hourCycle: "h23", timeZone: "America/Sao_Paulo" }).format(new Date())); return h >= 6 && h < 16 ? "dia" : h >= 16 && h < 19 ? "tarde" : "noite" }
  let H = HORAS[ajustes.hora === "real" ? daHora() : ajustes.hora], mudando = null
  const planta = fotografar()

  function partir(pos, a, nome, sub, id, visto) {
    const longe = onde().distanceTo(pos), calmo = ajustes.movimento === "nao"
    if (voltar.delete(eu)) eu.clipe = eu.repouso
    viagem = { t: 0, pos, a, nome, sub, id, s: calmo ? 0.01 : Math.min(2.6, 1.15 + longe / 32), foi: false }
    feixe.position.copy(onde()); feixe.visible = true
    voar(atras(pos, a, visto), viagem.s + 0.35, Math.min(16, longe * 0.22))
  }
  const mundo = {
    lugares: LUGARES, planta, ajustes, aqui: () => aqui,
    pessoas: () => gente.flatMap((p, i) => (i ? [{ i, nome: p.nome, sigma: p.sigma, onde: perto(p.v.raiz.position) }] : [])),
    olharPraMim(sim) { abertoParaMim = sim; visita = null; if (!viagem) voar(sim ? deFrente(onde(), eu.giro) : atras(onde(), eu.giro), ajustes.movimento === "nao" ? 0.01 : 0.75) },
    viajar(id) { const l = LUGARES[id]; abertoParaMim = false; visita = null; partir(l.pos, l.olhar, l.nome, l.sub, id) },
    irAte(i) {
      const p = gente[i], a = p.v.raiz.rotation.y, pos = P.copy(p.v.raiz.position).addScaledVector(frente(a), 1.7).clone().setY(p.chao)
      abertoParaMim = false; partir(pos, a + Math.PI, p.nome, perto(p.v.raiz.position), undefined, { lado: dePe() ? 2.2 : 3 }) // from the side, so you hide nobody
      visita = p
      viagem.chegou = () => { agir(p, "aceno"); menu.falar(i, "Oi!") }
    },
    acenar(i) { const p = gente[i]; agir(eu, "aceno"); encarar(p, eu.v.raiz.position); setTimeout(() => { agir(p, "aceno"); menu.falar(i, "Oi!") }, 700) },
    dizer(texto, gesto) { if (texto) menu.falar(0, texto); agir(eu, gesto, gesto === "danca" ? 6 : 2.8) },
    ajustar(nome, v) {
      ajustes[nome] = v
      if (nome === "hora") { const para = HORAS[v === "real" ? daHora() : v]; if (para !== H) mudando = { de: H, para, t: 0 } }
      if (nome === "imagem") qualidade(v)
    },
  }
  const menu = criarMenu({ mundo, som, eu: { nome: eu.nome, sigma: eu.sigma, horas: 31, lives: 14, seguidas: 5 }, forma: q.get("forma") ?? "losango" })
  posto(LUGARES.praca.pos, LUGARES.praca.olhar)
  Object.assign(agoraCam, atras(onde(), eu.giro)); por(agoraCam)
  const relogio = () => { const h = ajustes.hora === "real" ? new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }).format(new Date()).replace(":", "h") : { dia: "Dia", tarde: "Fim de tarde", noite: "Noite" }[ajustes.hora]; menu.lugar(LUGARES[aqui].nome, h) }
  qualidade(ajustes.imagem)

  const naTela = (p, alto) => { Q.copy(p.v.raiz.position).setY(p.chao + alto).project(camera); return Q.z > 1 || Math.abs(Q.x) > 1.05 || Math.abs(Q.y) > 1.1 ? null : [(Q.x * 0.5 + 0.5) * innerWidth, (0.5 - Q.y * 0.5) * innerHeight] }
  // the menu lights its owner's face, wherever the sun is; whoever would stand in the way steps out of the picture
  let claro = 0, visita = null
  const reta = new THREE.Line3(), perto3 = new THREE.Vector3()
  const naFrente = (p) => { const y = camera.position.y; reta.start.copy(camera.position); for (const o of [eu, visita]) { reta.end.copy(o.v.raiz.position).setY(y); reta.closestPointToPoint(perto3.copy(p.v.raiz.position).setY(y), true, perto3); if (Math.hypot(perto3.x - p.v.raiz.position.x, perto3.z - p.v.raiz.position.z) < 0.7) return true } return false }
  const BRANCO = new THREE.Color(1, 1, 1)
  function destacar(dt) {
    const quer = menu.aberto ? 1 : 0
    claro += Math.max(-dt * 3, Math.min(dt * 2, quer - claro)); if (claro < 0.001) claro = 0
    if (quer || claro) acender(eu.luz, eu.v.raiz.position.x, eu.v.raiz.position.z)
    if (claro) eu.luz.uSombra.value.lerp(BRANCO, claro * 0.55)
    for (const p of gente) if (p !== eu) p.v.raiz.visible = p.v.raiz.position.distanceTo(camera.position) > (claro ? 7.5 : 3.6) && !(visita && p !== visita && naFrente(p))
  }
  let umSegundo = 1
  /** Every frame, before the picture. */
  function passo(dt) {
    agora += dt
    for (const [p, fim] of voltar) if (agora > fim) { voltar.delete(p); p.clipe = p.repouso; p.v.acao(p.repouso, { transicao: 0.35 }); assentar(p, p.repouso) }
    for (const p of gente) {
      if (p.giro !== undefined) { let d = p.giro - p.v.raiz.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); p.v.raiz.rotation.y += d * Math.min(1, dt * 7) }
      if (p.altoCerto !== undefined) p.v.raiz.position.y += (p.altoCerto - p.v.raiz.position.y) * Math.min(1, dt * 12)
    }
    if (viagem) {
      const v = viagem; v.t += dt
      const k = v.t / v.s, luz = (x) => Math.max(0, 1 - Math.abs(x) / 0.45)
      if (!v.foi && v.t > Math.min(0.45, v.s * 0.4)) eu.v.raiz.visible = false
      if (!v.foi && k > 0.62) { v.foi = true; posto(v.pos, v.a); feixe.position.copy(v.pos) }
      if (v.foi && k > 0.9) eu.v.raiz.visible = true
      feixe.material.uniforms.k.value = v.foi ? luz((v.t - v.s * 0.92) * 0.8) : luz((v.t - 0.4) * 0.9)
      if (v.t > v.s + 0.6) { feixe.visible = false; eu.v.raiz.visible = true; viagem = null; if (v.id) aqui = v.id; else aqui = Object.keys(LUGARES).find((id) => LUGARES[id].nome === v.sub) ?? aqui; menu.chegada(v.nome, v.sub); relogio(); v.chegou?.(); if (abertoParaMim) mundo.olharPraMim(true) }
    }
    feixe.material.uniforms.t.value = agora
    if (voo) {
      voo.t += dt
      const k = macio(Math.min(1, voo.t / voo.s)), { de, ate } = voo
      agoraCam.p.lerpVectors(de.p, ate.p, k); agoraCam.a.lerpVectors(de.a, ate.a, k); agoraCam.f = de.f + (ate.f - de.f) * k
      agoraCam.p.y += Math.sin(Math.PI * k) * voo.arco
      por(agoraCam)
      if (voo.t >= voo.s) voo = null
    }
    destacar(dt)
    if (mudando) { mudando.t += dt / 2.2; const k = Math.min(1, mudando.t); H = entreHoras(mudando.de, mudando.para, macio(k)); if (k === 1) { H = mudando.para; mudando = null; relogio() } aplicarHora(H) }
    if ((umSegundo += dt) > 1) { umSegundo = 0; relogio(); som.ambiente(Math.max(0, 1 - Math.hypot(camera.position.x, camera.position.z) / 26), H.escuro) }
  }
  /** After the camera settled: what's written over heads. */
  function escrever() {
    const livres = ajustes.nomes === "sim" && !menu.aberto && !viagem
    gente.forEach((p, i) => {
      const d = p.v.raiz.position.distanceTo(camera.position), em = d < 22 ? naTela(p, p.altura * 1.62 + 0.2) : null
      menu.nome(i, p, livres && i && p.v.raiz.visible && d < 15 ? em : null); menu.balao(i, p.v.raiz.visible ? em : null)
    })
  }
  return { passo, escrever, menu, mundo, som, parar: () => { voo = null }, get voando() { return Boolean(voo || viagem) } }
}
