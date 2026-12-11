import * as THREE from "three"
import { doisOssos } from "./bracos.js"
import { folhaDaNota } from "./dinheiro.js"

const DANCA = new Set(["danca", "passinho"])
export const maoLivre = (nome) => DANCA.has(nome) || nome === "champanhe" || nome === "erguer_taca" || nome === "chuva"
const v = (x, y, z) => new THREE.Vector3(x, y, z)
const suave = THREE.MathUtils.smoothstep

function champanhe(pintar) {
  const grupo = new THREE.Group()
  function parte(geo, cor, pai = grupo) {
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: cor }))
    pai.add(m)
    return m
  }
  const perfil = [[.047,-.12],[.054,-.11],[.054,.044],[.048,.075],[.021,.113],[.019,.175],[.022,.18]]
  parte(new THREE.LatheGeometry(perfil.map(([r,y]) => new THREE.Vector2(r,y)),24), 0x196348)
  parte(new THREE.CylinderGeometry(.055,.055,.078,24),0xffe7ab).position.y = -.044
  parte(new THREE.CylinderGeometry(.022,.026,.053,20),0xe5bb54).position.y = .149
  const rolha = parte(new THREE.CylinderGeometry(.023,.019,.036,16),0xa4703c)
  const espuma = Array.from({length: 14}, (_,i) => parte(new THREE.IcosahedronGeometry(.011 + i%3*.003, 1), i%3 ? 0xfff2c6 : 0xfffcf0))
  const materiais = grupo.children.map(o => o.material)
  pintar(grupo, {})
  materiais.forEach(m => m.dispose())
  return { grupo, animar(p) {
    const t = Math.max(0, (p-.46)/.54)
    rolha.position.set(-.13*t, .188+.65*t-.48*t*t, .1*t)
    rolha.rotation.z = t*5
    for (const [i,b] of espuma.entries()) {
      const u = (t*1.7 - i*.038)
      b.visible = u>0 && u<1
      if (!b.visible) continue
      b.position.set(Math.sin(i*2.4)*.095*u, .195+.47*u-.39*u*u, Math.cos(i*2.4)*.09*u)
      b.scale.setScalar(Math.sin(Math.PI*u)**.5)
    }
  } }
}

// Making it rain (the Pix's rain, chuva.html, 2026-12-11): a stack of the channel's notes (dinheiro.js) in the left
// hand, the right thumbing one off it every PETELECO seconds, out to its right, up and forward, where it flutters down.
const PETELECO = 0.42
const SOLTA = 0.26 // when in the flick the note leaves the hand
const NOTA = [0.24, 0.112] // a note's size, in the mannequin's units (the champagne bottle is 0.3 tall)
const VOANDO = 10

function macoDeNotas(pintar) {
  const textura = new THREE.CanvasTexture(folhaDaNota())
  const metade = (costas) => {
    const geo = new THREE.PlaneGeometry(...NOTA)
    const uv = geo.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 0.5 + (costas ? 0.5 : 0))
    return geo
  }
  const frente = metade(false), costas = metade(true)
  const nota = () => {
    const g = new THREE.Group()
    const a = new THREE.Mesh(frente, new THREE.MeshBasicMaterial({ map: textura }))
    const b = new THREE.Mesh(costas, new THREE.MeshBasicMaterial({ map: textura }))
    b.rotation.y = Math.PI
    a.position.z = 0.002
    b.position.z = -0.002
    g.add(a, b)
    return g
  }
  // the stack: paper edges in a light green, the top note on it
  const grupo = new THREE.Group()
  const bloco = new THREE.Mesh(new THREE.BoxGeometry(NOTA[0] * 0.98, 0.06, NOTA[1] * 0.98), new THREE.MeshBasicMaterial({ color: 0xbfe3cc }))
  grupo.add(bloco)
  const topo = nota()
  topo.rotation.x = -Math.PI / 2
  topo.position.y = 0.031
  grupo.add(topo)
  for (const y of [-0.016, 0.006]) {
    const faixa = new THREE.Mesh(new THREE.BoxGeometry(NOTA[0], 0.005, NOTA[1]), new THREE.MeshBasicMaterial({ color: 0x2c9c68 }))
    faixa.position.y = y
    grupo.add(faixa)
  }
  const voando = new THREE.Group()
  const notas = Array.from({ length: VOANDO }, () => {
    const n = nota()
    n.visible = false
    voando.add(n)
    return { n, desde: -1, p: new THREE.Vector3(), v: new THREE.Vector3(), giro: new THREE.Vector3() }
  })
  const materiais = []
  for (const g of [grupo, voando]) g.traverse((o) => o.isMesh && materiais.push(o.material))
  pintar(grupo, {})
  pintar(voando, {})
  materiais.forEach((m) => m.dispose())
  let proxima = 0, ultimoT = -1
  return {
    grupo,
    voando,
    /** The flying notes at `t` seconds; `de` the hand (local), with a new one thrown at every flick's release. */
    animar(t, de) {
      if (t < ultimoT) for (const x of notas) { x.desde = -1; x.n.visible = false }
      const flick = Math.floor((t - SOLTA * PETELECO) / PETELECO)
      const flickAntes = Math.floor((ultimoT - SOLTA * PETELECO) / PETELECO)
      if (ultimoT >= 0 && flick > flickAntes && de) {
        const x = notas[proxima++ % VOANDO]
        const r = (k) => ((Math.sin(flick * 12.9898 + k * 78.233) * 43758.5453) % 1 + 1) % 1
        x.desde = t
        x.p.copy(de)
        x.v.set(-0.7 - 0.6 * r(1), 1.6 + 0.8 * r(2), 0.5 + 0.6 * r(3))
        x.giro.set(4 + 6 * r(4), 3 + 5 * r(5), 2 + 4 * r(6)).multiplyScalar(r(7) > 0.5 ? 1 : -1)
      }
      ultimoT = t
      for (const x of notas) {
        if (x.desde < 0) continue
        const d = t - x.desde
        if (d > 2.2) { x.desde = -1; x.n.visible = false; continue }
        // thrown up, then paper: the air holds it, and it sways as it falls
        const freio = 1 - Math.exp(-2.2 * d)
        x.n.position.set(
          x.p.x + (x.v.x / 2.2) * freio + 0.05 * Math.sin(d * 7 + x.giro.x),
          x.p.y + (x.v.y / 2.2) * freio - 0.42 * d * d,
          x.p.z + (x.v.z / 2.2) * freio,
        )
        x.n.rotation.set(x.giro.x * d, x.giro.y * d, x.giro.z * d)
        x.n.scale.setScalar(Math.min(1, d * 8) * (1 - THREE.MathUtils.smoothstep(d, 1.8, 2.2)))
        x.n.visible = true
      }
    },
    esconder() {
      for (const x of notas) { x.desde = -1; x.n.visible = false }
      ultimoT = -1
    },
    descartar() {
      textura.dispose()
      frente.dispose()
      costas.dispose()
      grupo.traverse((o) => o.geometry?.dispose())
    },
  }
}

function levantarTaca(modelo, pintar) {
  const grupo = modelo.clone(true)
  grupo.scale.setScalar(.37)
  pintar(grupo, {})
  return grupo
}

/** The same correction on the photographer, live actor and stage. Targets are in the mannequin's
 * own space, so a scene can turn or scale the actor and different builds still reach the handles. */
export function instalarEmotes(copia, raiz, ossos, modeloTaca, pintar) {
  const bracos = ["L", "R"].map((lado) => {
    const osso = (n) => ossos.get("J_Bip_"+lado+"_"+n)
    return { sinal: lado === "L" ? 1 : -1, a: osso("UpperArm"), b: osso("LowerArm"), mao: osso("Hand"), dedo: osso("Middle1") }
  })
  if (bracos.some(({a,b,mao,dedo}) => !(a && b && mao && dedo))) return
  const cabeca = ossos.get("J_Bip_C_Head")
  const pessoais = []
  raiz.traverse((o) => { if (o.userData.naMao && !o.parent?.userData.naMao) pessoais.push(o) })
  const local = (o) => raiz.worldToLocal(o.getWorldPosition(new THREE.Vector3()))
  const tocar = copia.tocar.bind(copia)
  const salvos = bracos.flatMap(({a,b,mao}) => [a,b,mao]).map(osso => [osso, new THREE.Quaternion()])
  let ativo = false, visibilidade = [], taca, garrafa, maco
  copia.tocar = (nome,t,passo) => {
    if (ativo) for (const [osso,q] of salvos) osso.quaternion.copy(q)
    tocar(nome,t,passo)
    const livre = maoLivre(nome) && copia.tem(nome)
    if (livre && !ativo) {
      visibilidade = pessoais.map(o => o.visible)
      for (const o of pessoais) o.visible = false
    } else if (!livre && ativo) pessoais.forEach((o,i) => { o.visible = visibilidade[i] })
    ativo = livre
    if (taca) taca.visible = nome === "erguer_taca"
    if (garrafa) garrafa.grupo.visible = nome === "champanhe"
    if (maco) {
      maco.grupo.visible = maco.voando.visible = nome === "chuva"
      if (nome !== "chuva") maco.esconder()
    }
    if (!livre) return
    for (const [osso,q] of salvos) q.copy(osso.quaternion)
    raiz.updateWorldMatrix(true,true)
    const h = local(cabeca)
    const p = (t % copia.duracao(nome)) / copia.duracao(nome)
    const orientacao = raiz.getWorldQuaternion(new THREE.Quaternion())
    const alvos = []
    const miras = [] // where a hand's fingers point, when not at its target (the flicking thumb)
    if (nome === "erguer_taca" && modeloTaca) {
      if (!taca) { taca = levantarTaca(modeloTaca, pintar); raiz.add(taca) }
      const alto = suave(p,.12,.57) * (1-.75*suave(p,.83,1))
      taca.position.set(h.x + .105*alto, h.y-.42+.192*alto, h.z+.275)
      for (const {sinal} of bracos) alvos.push(taca.position.clone().add(v(sinal*.111,.155,0)))
    } else if (nome === "champanhe") {
      if (!garrafa) { garrafa = champanhe(pintar); raiz.add(garrafa.grupo) }
      const estouro = suave(p,.45,.59)
      const g = garrafa.grupo
      g.position.set(h.x-.14,h.y-.32,h.z+.235)
      g.rotation.z = .36+.20*estouro
      garrafa.animar(p)
      alvos.push(v(0,.17,0).applyQuaternion(g.quaternion).add(g.position).add(v(.165*estouro,.115*estouro,0)))
      alvos.push(g.position.clone().add(v(-.024,-.035,0)))
    } else if (nome === "chuva") {
      if (!maco) { maco = macoDeNotas(pintar); raiz.add(maco.grupo, maco.voando) }
      // the stack before the chest, a little to its left hand's side, tilted up to show its top note
      const pilha = v(h.x+.06, h.y-.29+.012*Math.sin(t*Math.PI*2/PETELECO), h.z+.25)
      maco.grupo.position.copy(pilha)
      maco.grupo.rotation.set(.55, -.18, .08)
      alvos.push(pilha.clone().add(v(.1,-.02,-.01)))
      // the flick: from the top note's right end out to the side, up and forward, fast; back to the stack, slower
      const u = (t % PETELECO) / PETELECO
      const ida = suave(u, 0, SOLTA), volta = suave(u, SOLTA + .08, 1)
      const k = ida * (1 - volta)
      const sobre = pilha.clone().add(v(-.08,.05,.02))
      const fora = pilha.clone().add(v(-.27,.17,.13))
      const mao = sobre.clone().lerp(fora, k)
      alvos.push(mao)
      miras.push(null, mao.clone().add(v(-.4*k-.05,.25*k+.08,.12)))
      maco.animar(t, fora)
    }
    for (const [i,{a,b,mao,dedo,sinal}] of bracos.entries()) {
      const alvo = alvos[i]
      const punho = local(mao)
      let destino
      if (alvo) {
        destino = alvo.clone().add(v(sinal*.060,-.006,-.023))
      } else {
        // Keep the phrasing of the capture up to chest height. A high wrist sweeps out beside
        // the cheek instead of pulling the forearm and fingertips across the face.
        const alto = suave(punho.y-h.y,-.30,-.045)
        if (!alto) continue
        destino = punho.clone()
        destino.x += sinal*alto*Math.max(0,.29-sinal*(punho.x-h.x))
        destino.y -= .09*alto
      }
      doisOssos(a,b,mao,raiz.localToWorld(destino),v(sinal,-.56,-.16).applyQuaternion(orientacao))
      if (alvo) {
        const origem = mao.getWorldPosition(new THREE.Vector3())
        const de = dedo.getWorldPosition(new THREE.Vector3()).sub(origem).normalize()
        const para = raiz.localToWorld((miras[i] ?? alvo).clone()).sub(origem).normalize()
        const q = new THREE.Quaternion().setFromUnitVectors(de,para).multiply(mao.getWorldQuaternion(new THREE.Quaternion()))
        mao.quaternion.copy(mao.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q))
      }
    }
  }
  const descartar = copia.descartar.bind(copia)
  copia.descartar = () => {
    garrafa?.grupo.traverse(o => o.geometry?.dispose())
    maco?.descartar()
    descartar()
  }
}
