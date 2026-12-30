import { destinos, escolhas, sortear, surpresa } from "./destinos.js"
import { criarTransmissao } from "./transmissao.js"
import { criarGesto, dedos, W } from "./gesto.js"
import { criarUniformes, traco } from "./desenho.js"
import { criarSom } from "./som.js"
import { buraco, risco, tempestade } from "./tempestade.js"
import { MAX, relampagos } from "./relampagos.js"

const centro = { x: W / 2, y: .5, r: .19 }
const palma = h => ({ x: (h[0].x+h[9].x)/2, y: (h[0].y+h[9].y)/2 })

// High open hand, wrist below fingertips. The sign used to draw must
// never immediately fire a bolt when its circle closes.
function erguida(h) {
  if (h.length !== 21 || dedos(h, true)) return false
  const p = palma(h)
  return p.y < .49 && p.y > 0 && p.x > 0 && p.x < W &&
    [8,12,16,20].every(i => h[i].y < h[i-2].y && h[i].y < p.y-.035)
}

// The web gesture has the pinky extended, unlike the index used to
// draw. Check fingertip reach relative to the palm, not screen vertical.
function especial(h, id) {
  if (h.length !== 21 || (id !== "teia" && id !== "furia")) return false
  const dist = i => Math.hypot(h[i].x-h[0].x,h[i].y-h[0].y)
  const tamanho = dist(9)
  const curta = i => dist(i) < tamanho*1.24 && dist(i) < dist(i-2)
  const longa = i => dist(i) > tamanho*1.32 && dist(i) > dist(i-2)*1.10
  if (tamanho < .032 || !curta(12) || !curta(16)) return false
  if (id === "teia") return longa(8) && longa(20) && h[0].y < .88
  return curta(8) && curta(20) && palma(h).y < .50
}

export function criarViagem() {
  const gesto = criarGesto({ indicador: true, tolerancia: 335, margem: .075 })
  const e = { pontos: gesto.pontos }
  let inicio, fim, queda, retorno, raio, desde, baixo, armado
  function limpar() {
    gesto.limpar()
    inicio = fim = queda = retorno = raio = desde = baixo = null
    armado = true
    Object.assign(e, { idade: -1, queda: -1, volta: -1, descarga: -1, sentido: 1,
      portal: centro, centro, alvo: null, som: null })
  }
  limpar()
  function acao(nome, now, p = centro) {
    if (nome === "fechar") return limpar()
    if (queda !== null) {
      if (nome === "voltar" && retorno === null && now-queda >= 6400) {
        retorno = now
        e.centro = p
        gesto.limpar()
      }
      return
    }
    if (nome === "colapso") {
      fim = null
      queda = now
      e.centro = p
      gesto.limpar()
    } else if (nome === "voltar" && inicio !== null && fim === null) {
      fim = now
      raio = null
      e.descarga = -1
    } else if (nome === "par" && inicio === null) {
      inicio = now
      e.portal = p === centro ? { x: .35, y: .39, r: .223 } : p
    } else if (nome === "raio" && inicio !== null && now-inicio >= 2280 && fim === null) {
      if (raio !== null && now-raio < 1500) return
      e.alvo = p === centro ? { x: 1.39, y: .605 } : p
      raio = now
      armado = false
      desde = baixo = null
    }
  }
  function ler(maos, now, espelho, id) {
    if (fim !== null || retorno !== null || (queda !== null && now-queda < 6400)) return
    const c = gesto.ler(maos, now, espelho)
    if (c) {
      if (!c.horario) acao("colapso", now, c)
      else acao(inicio === null && queda === null ? "par" : "voltar", now, c)
    }
    // While tracing, the gesture owns the hand. Don't let a transient
    // open-palm prediction steal it, or keep flashing over the trail.
    if (e.pontos.length || c) {
      desde = null
      if (e.pontos.length >= 3) {
        raio = null
        e.descarga = -1
      }
      return
    }
    if (queda !== null || inicio === null || now-inicio < 2280) return
    const h = maos.find(h => especial(h,id)) ?? maos.find(erguida)
    if (!h) {
      desde = null
      baixo ??= now
      if (now-baixo > 320) armado = true
      return
    }
    baixo = null
    desde ??= now
    const mira = id === "teia" ? { x: h[0].x, y: h[0].y } : palma(h)
    if (armado && now-desde > 180) acao("raio", now, mira)
    if (raio !== null && now-raio < 1200) e.alvo = mira
  }
  function atualizar(now, espelho = false) {
    gesto.expirar(now)
    const pts = e.pontos
    let area = 0
    for (let i = 2; i < pts.length; i++) {
      const a = pts[0], b = pts[i-1], c = pts[i]
      area += (b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x)
    }
    e.sentido = area*(espelho ? 1 : -1) < -.003 ? -1 : 1
    if (inicio !== null) e.idade = (now-inicio)/1000
    if (fim !== null) {
      e.idade = Math.min((fim-inicio)/1000, 2.64)*(1-(now-fim)/1150)
      if (now-fim >= 1150) return limpar()
    }
    if (raio !== null) e.descarga = (now-raio)/1000
    if (queda !== null) {
      e.queda = (now-queda)/1000
      if (retorno !== null) {
        e.volta = (now-retorno)/1000
        e.idade = -1
        if (e.volta > 2.2) return limpar()
      }
    }
    if (queda !== null) e.som = retorno !== null ? "abrir" : e.queda < 6.4 ? "colapso" : pts.length ? "traco" : "vazio"
    else if (fim !== null) e.som = "abrir"
    else if (raio !== null && e.descarga < 2.6) e.som = "trovao"
    else if (pts.length) e.som = "traco"
    else e.som = inicio !== null && e.idade < 4 && raio === null ? "tempestade" : null
  }
  // The journey waits where it is while its shader is still being built.
  function segurar(ms) {
    if (inicio !== null) inicio += ms
    if (fim !== null) fim += ms
    if (raio !== null) raio += ms
    if (queda !== null) queda += ms
    if (retorno !== null) retorno += ms
  }
  return { estado: e, ler, atualizar, acao, limpar, segurar }
}

export function criarTrovao(motor) {
  const { THREE, uniforms, quad, VERT, GLSL_COMMON, toScreen, sfx } = motor
  const viagem = criarViagem(), e = viagem.estado
  const som = criarSom(sfx), tela = criarTransmissao()
  const mapa = p => {
    const [x, y] = toScreen(p.x, p.y)
    return { x: x*W, y: 1-y }
  }
  const vetores = () => Array.from({ length: MAX }, () => new THREE.Vector4())
  const u = {
    ...uniforms, ...criarUniformes(THREE),
    reino: { value: null }, quadroAsgard: { value: null }, temQuadro: { value: false }, mascara: { value: false },
    arcoPontas: { value: vetores() }, arcoJeito: { value: vetores() }, arcos: { value: 0 },
    armadura: { value: null }, vestir: { value: false }, cobrir: { value: false }, giroCorpo: { value: 0 },
    idade: { value: -1 }, descarga: { value: -1 },
    olhoE: { value: new THREE.Vector4() }, olhoD: { value: new THREE.Vector4() },
    ombroE: { value: new THREE.Vector2() }, ombroD: { value: new THREE.Vector2() },
    alvo: { value: new THREE.Vector2() },
  }
  // Each scene's shader is built once, off this thread, before it's needed. Nothing is
  // drawn with one until it's ready: drawing would hold every page in OBS until it is
  // (they share one GPU process; 38 s on 2026-12-29).
  const cenas = new Map()
  function preparada(nome, fragmento, extra) {
    let c = cenas.get(nome)
    if (!c) {
      c = { pronta: false, cena: quad(new THREE.ShaderMaterial({
        vertexShader: VERT, fragmentShader: GLSL_COMMON+fragmento(), uniforms: u, depthTest: false, depthWrite: false, ...extra,
      })) }
      cenas.set(nome, c)
      motor.renderer.compileAsync(c.cena, motor.ortho).then(() => { c.pronta = true }, err => motor.fail(nome, err))
    }
    return c
  }
  const mundo = () => preparada("mundo"+destino.estilo, () => tempestade(destino.estilo))
  const abismo = () => preparada("buraco", () => buraco)
  const rastro = () => preparada("risco", () => risco, {
    transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  })
  function esperando() {
    if (e.queda >= 0) return !abismo().pronta
    return e.idade >= 0 && (!mundo().pronta || !u.reino.value)
  }
  const carregador = new THREE.ImageBitmapLoader()
  carregador.setOptions({ imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" })
  let espelho = motor.q.has("webcam-espelhada")
  let modo = destinos[0], destino = modo, geracao = 0, revelado = false
  let ultimoSorteio
  let vestir = true, cenaAtual, ligado = false
  let ultimoAviso = -Infinity, ultimo = 0
  function olho(v, i, j, k, l) {
    const lm = motor.faceLm
    if (!motor.headSeen || !lm?.[l]) return v.set(0,0,0,0)
    const [a,b,c,d] = [i,j,k,l].map(n => mapa(lm[n]))
    const largura = Math.hypot(a.x-b.x,a.y-b.y)
    const altura = Math.hypot(c.x-d.x,c.y-d.y)
    v.set((a.x+b.x)/2,(c.y+d.y)/2,largura*.53,altura < largura*.105 ? 0 : altura*.66)
  }
  // One frame for the collapse, kept on the GPU. The warped scene and
  // fragments should not redraw all of Asgard for each texture sample.
  let quadro = null
  function soltarQuadro() {
    u.quadroAsgard.value = null
    u.temQuadro.value = false
    quadro?.dispose()
    quadro = null
  }
  function preparar() {
    // Preload the next draw while idle. A missed gesture or a collapse
    // before opening a portal must not consume the hidden choice.
    destino = modo === surpresa ? sortear(ultimoSorteio) : modo
    revelado = false
    mundo()
    abismo()
    rastro()
    const pedido = ++geracao
    // Keep at most one world and one suit on the GPU. Late requests may
    // finish after a different destination was already selected.
    function textura(uniforme, arquivo) {
      uniforme.value?.dispose()
      uniforme.value = null
      // Decoded off this thread: an <img> was only decoded as it went to the GPU, 90 ms a picture.
      carregador.load(new URL("./"+arquivo+".webp", import.meta.url).href, imagem => {
        if (pedido !== geracao) return imagem.close()
        const t = new THREE.Texture(imagem)
        t.flipY = false // already turned by the loader
        t.needsUpdate = true
        t.addEventListener("dispose", () => imagem.close())
        motor.renderer.initTexture(t) // onto the GPU now, not as the portal opens
        uniforme.value = t
      }, undefined, err => {
        if (pedido === geracao) motor.fail(arquivo,err)
      })
    }
    textura(u.armadura, destino.traje ?? destino.id)
    textura(u.reino, destino.fundo)
  }
  function limpar() {
    tela.fim()
    viagem.limpar()
    soltarQuadro()
    som.parar()
  }
  // The engine's hand mask costs a blurred canvas pass. Only ask for it
  // when a hand can actually cover the chest or one of its arcs.
  const cobrir = () => e.idade > 1.3 && !quadro && motor.lastHands.length > 0
  function desenhar(fase, r) {
    if (fase !== "frente") return
    const now = performance.now()
    // Waiting for a lap there's nothing to draw: the camera is under this already.
    const viajando = (e.idade >= 0 || e.queda >= 0) && !esperando()
    if (!viajando && !e.pontos.length) return
    if (e.queda >= 0 && tela.exibindo(now)) return
    u.tempo.value = now/1000
    u.vestir.value = vestir && !!u.armadura.value
    u.cobrir.value = cobrir()
    u.mascara.value = now-motor.mascaraEm < 420
    u.idade.value = e.idade
    u.descarga.value = e.descarga
    u.queda.value = e.queda
    u.volta.value = e.volta
    u.centro.value.set(e.centro.x,e.centro.y,e.centro.r)
    u.a.value.set(e.portal.x,e.portal.y,e.portal.r,1)
    traco(u,e.pontos,e.sentido)
    if (!viajando) {
      if (rastro().pronta) r.renderer.render(rastro().cena,r.ortho)
      return
    }
    olho(u.olhoE.value,33,133,159,145)
    olho(u.olhoD.value,362,263,386,374)
    const { left, right, seen, dz, em } = motor.pose
    // The tracker is paused while drawing. It still carries the last
    // shoulder offset with the head, but discard it if he leaves the frame.
    if (seen && (now-em < 520 || (motor.headSeen && (e.pontos.length || e.queda >= 0)))) {
      const [l,d] = left.x < right.x ? [left,right] : [right,left]
      u.giroCorpo.value = Math.max(-.85, Math.min(.85, (l === left ? -dz : dz)/40))
      u.ombroE.value.set(l.x*W,1-l.y)
      u.ombroD.value.set(d.x*W,1-d.y)
    } else {
      u.ombroE.value.set(0,0)
      u.ombroD.value.set(0,0)
    }
    if (e.alvo) u.alvo.value.set(e.alvo.x,e.alvo.y)
    if (destino.id === "trovao" && e.idade >= 0) iluminar(now/1000)
    if (!quadro && e.queda >= 0 && e.idade >= 0 && e.volta < 0 && mundo().pronta) {
      const anterior = r.renderer.getRenderTarget()
      quadro = new THREE.WebGLRenderTarget(motor.W, motor.H, { depthBuffer: false })
      try {
        r.renderer.setRenderTarget(quadro)
        r.renderer.render(mundo().cena, r.ortho)
      } finally {
        r.renderer.setRenderTarget(anterior)
      }
      u.quadroAsgard.value = quadro.texture
      u.temQuadro.value = true
    }
    if (e.queda >= 0) return r.renderer.render(abismo().cena,r.ortho)
    r.renderer.render(mundo().cena,r.ortho)
    if (e.pontos.length && rastro().pronta) r.renderer.render(rastro().cena,r.ortho)
  }
  const sobe = (a, b, x) => {
    const t = Math.min(1,Math.max(0,(x-a)/(b-a)))
    return t*t*(3-2*t)
  }
  function iluminar(tempo) {
    const lista = relampagos({ tempo, idade: e.idade, alvo: u.alvo.value, giroCorpo: u.giroCorpo.value,
      ombroE: u.ombroE.value, ombroD: u.ombroD.value, vestir: u.vestir.value, poder: sobe(1.38,2.45,e.idade),
      carga: e.descarga < 0 ? 0 : sobe(0,.07,e.descarga)*(1-sobe(.42,1.26,e.descarga)) })
    u.arcos.value = lista.length
    lista.forEach(([de,ate,...jeito],i) => {
      u.arcoPontas.value[i].set(...de,...ate)
      u.arcoJeito.value[i].set(...jeito)
    })
  }
  return {
    estado: { trovao: e },
    get porCima() { return cobrir() },
    ligar(id) {
      const proximo = escolhas.find(d => d.id === id) ?? destinos[0]
      if (ligado && proximo === modo) return
      if (ligado) limpar()
      ligado = true
      tela.ligar()
      modo = proximo
      preparar()
    },
    desligar() {
      ligado = false
      geracao++
      limpar()
      tela.desligar()
      for (const textura of [u.reino,u.armadura]) {
        textura.value?.dispose()
        textura.value = null
      }
    },
    opcoes(o) {
      if (ligado && cenaAtual && cenaAtual !== o.cenaPortais) limpar()
      cenaAtual = o.cenaPortais
      espelho = !!o.portalEspelho
      vestir = o.trovaoArmadura !== false
      if (o.mudo) som.parar()
    },
    quer: (now = performance.now()) => {
      if (e.queda >= 0) return { maos: e.queda >= 6.4 }
      // The first lap only uses the index finger. Stagger the other
      // trackers during expansion, before the armour starts appearing.
      if (e.idade < 0) return { maos: true }
      const desenhando = e.pontos.length > 0
      // The four at once left the hands 8 answers a second. The rest can lag a little: the
      // blue screen gives his edge, and the head carries the armour between answers.
      return { maos: true, ritmo: { rosto: 50, corpo: 130, ombros: 130 }, corpo: !desenhando || now-motor.mascaraEm > 135,
        fundo: !desenhando, rosto: e.idade > .35, ombros: e.idade > .78 && !desenhando }
    },
    // Worker timestamps are camera capture times. Use arrival time for the
    // drawing timeout and effects, on the same clock as atualizar().
    maos: ({ landmarks = [] }) => viagem.ler(landmarks.map(h => h.map(mapa)),performance.now(),espelho,destino.id),
    acao: (nome, now) => nome === "fechar" ? limpar() : viagem.acao(nome,now),
    tecla(k) {
      if (k === "r") viagem.acao("raio",performance.now())
      if (k === "a") vestir = !vestir
      if (k === "i") espelho = !espelho
      if (sfx.ctx.state === "suspended") sfx.ctx.resume()
    },
    atualizar(now) {
      const anterior = e.descarga
      if (esperando()) viagem.segurar(now-ultimo)
      ultimo = now
      viagem.atualizar(now,espelho)
      if (modo === surpresa) {
        if (e.idade >= 0 && !revelado) {
          revelado = true
          ultimoSorteio = destino
        } else if (revelado && e.idade < 0 && e.queda < 0) preparar()
      }
      // A second cast can start while the first sound is still decaying.
      if (e.descarga >= 0 && e.descarga < anterior) som.parar()
      tela.atualizar(e, now)
      if (quadro && (e.queda < 0 || e.volta >= 0)) soltarQuadro()
      som.soar(e.som === "trovao" ? destino.id : e.som)
      if (window.parent !== window && now - ultimoAviso > 130) {
        ultimoAviso = now
        const { idade, queda } = e
        window.parent.postMessage({ trovao: { idade, queda, espelho, vestir, modo: modo.id,
          destino: idade >= 0 ? destino.id : modo.id } }, location.origin)
      }
    },
    desenhar,
    hud: () => e.idade >= 0 ? destino.mundo : modo.nome,
  }
}
