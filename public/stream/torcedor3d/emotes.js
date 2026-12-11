import * as THREE from "three"
import { IMPACTO_JAJANKEN, CONTATO_SELO, CONTATO_SOCO, temAssinatura } from "./assinaturas.js"
import { cruzarPresas } from "./rastros.js"
import { doisOssos } from "./bracos.js"

const DANCA = new Set(["danca", "passinho"])
export const maoLivre = (nome) => temAssinatura(nome) || DANCA.has(nome) || nome === "descarga" || nome === "champanhe" || nome === "erguer_taca"
const v = (x, y, z) => new THREE.Vector3(x, y, z)
const suave = THREE.MathUtils.smoothstep
// The floor beats also drive the FX. Hold the preparation, then let the weight fall quickly.
const janela = (p, a, b, c, d) => suave(p,a,b) * (1-suave(p,c,d))

function tempoAjoelhar(p, contato) {
  if (p < contato - .14) return .025 * suave(p, 0, contato - .14)
  if (p < contato) return .025 + .39 * suave(p, contato - .14, contato)
  return .415 + .584 * suave(p, contato, 1)
}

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

// A ribbon between the fingertips, with a steady core and a gently travelling zigzag.
function faisca() {
  const segmentos = 13
  const pos = new THREE.Float32BufferAttribute(new Float32Array(segmentos * 18), 3)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute("position", pos)
  const material = new THREE.MeshBasicMaterial({ color: 0x94eaff, side: THREE.DoubleSide })
  const malha = new THREE.Mesh(geo, material)
  malha.frustumCulled = false
  function animar(a, b, p) {
    const ponto = i => {
      const u = i / segmentos
      const onda = Math.sin(u * Math.PI)
      const v = a.clone().lerp(b, u)
      v.z += onda * .12
      v.y += onda * (.035 * (i % 2 ? 1 : -1) + .014 * Math.sin(11*u - 10*p))
      return v
    }
    for (let i = 0; i < segmentos; i++) {
      const esq = ponto(i), dir = ponto(i+1)
      const largura = .007 + .004*Math.sin(Math.PI*p)
      for (const [j, [v, sinal]] of [[esq,1],[esq,-1],[dir,1],[dir,1],[esq,-1],[dir,-1]].entries())
        pos.setXYZ(i*6+j, v.x, v.y+sinal*largura, v.z)
    }
    pos.needsUpdate = true
  }
  return { malha, animar }
}

function levantarTaca(modelo, pintar) {
  const grupo = modelo.clone(true)
  grupo.scale.setScalar(.37)
  pintar(grupo, {})
  return grupo
}

// Roll around the wrist-to-knuckle axis, so the support stays in contact as the palm turns up.
function apoiarPalma(mao, dedo, paraCima, peso) {
  const eixo = dedo.position.clone().normalize()
  const palma = v(0,0,-1).cross(dedo.children[0].position).applyQuaternion(dedo.quaternion).projectOnPlane(eixo).normalize()
  const alvo = paraCima.applyQuaternion(mao.getWorldQuaternion(new THREE.Quaternion()).invert()).projectOnPlane(eixo).normalize()
  const angulo = Math.atan2(eixo.dot(palma.clone().cross(alvo)),palma.dot(alvo))
  mao.rotateOnAxis(eixo,angulo*peso)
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
  const coluna = ossos.get("J_Bip_C_Spine")
  const dedosDireitos = ["Index","Middle","Ring","Little"].flatMap(nome =>
    [1,2,3].map(i=>ossos.get("J_Bip_R_"+nome+i)).filter(Boolean))
  const polegar = ossos.get("J_Bip_R_Thumb1"), pontaPolegar = ossos.get("J_Bip_R_Thumb3")
  const indicador = ossos.get("J_Bip_R_Index2")
  const pessoais = []
  raiz.traverse((o) => { if (o.userData.naMao && !o.parent?.userData.naMao) pessoais.push(o) })
  const local = (o) => raiz.worldToLocal(o.getWorldPosition(new THREE.Vector3()))
  const tocar = copia.tocar.bind(copia)
  const salvos = bracos.flatMap(({a,b,mao}) => [a,b,mao]).concat(coluna,cabeca,dedosDireitos,polegar).filter(Boolean).map(osso => [osso, new THREE.Quaternion()])
  let ativo = false, visibilidade = [], taca, garrafa, raio
  copia.tocar = (nome,t,passo) => {
    if (ativo) for (const [osso,q] of salvos) osso.quaternion.copy(q)
    const dur = copia.duracao(nome)
    const p = dur ? (t % dur) / dur : 0
    const soco = nome === "impacto_flor", selo = nome === "invocar_pakkun"
    tocar(nome, soco || selo ? dur*tempoAjoelhar(p, soco ? CONTATO_SOCO : CONTATO_SELO) : t, passo)
    const livre = maoLivre(nome) && copia.tem(nome)
    if (livre && !ativo) {
      visibilidade = pessoais.map(o => o.visible)
      for (const o of pessoais) o.visible = false
    } else if (!livre && ativo) pessoais.forEach((o,i) => { o.visible = visibilidade[i] })
    ativo = livre
    if (taca) taca.visible = nome === "erguer_taca"
    if (garrafa) garrafa.grupo.visible = nome === "champanhe"
    if (raio) raio.malha.visible = false
    if (!livre) return
    for (const [osso,q] of salvos) q.copy(osso.quaternion)
    raiz.updateWorldMatrix(true,true)
    if ((soco || selo) && coluna) {
      const contato = soco ? CONTATO_SOCO : CONTATO_SELO
      const peso = janela(p, contato-.15, contato, contato+.17, .94)
      const giro = new THREE.Quaternion().setFromEuler(new THREE.Euler(.77*peso, -.11*peso, .53*peso))
      const pai = coluna.parent.getWorldQuaternion(new THREE.Quaternion())
      const mundo = raiz.getWorldQuaternion(new THREE.Quaternion())
      const delta = pai.clone().invert().multiply(mundo)
      const olhar = cabeca.getWorldQuaternion(new THREE.Quaternion())
      coluna.quaternion.premultiply(delta.clone().multiply(giro).multiply(delta.invert()))
      coluna.updateMatrixWorld(true)
      cabeca.quaternion.slerp(cabeca.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(olhar), .88)
    }
    const h = local(cabeca)
    const orientacao = raiz.getWorldQuaternion(new THREE.Quaternion())
    const alvos = []
    let apoio = 0
    if (nome === "erguer_taca" && modeloTaca) {
      if (!taca) { taca = levantarTaca(modeloTaca, pintar); raiz.add(taca) }
      const alto = suave(p,.12,.57) * (1-.75*suave(p,.83,1))
      taca.position.set(h.x + .105*alto, h.y-.42+.192*alto, h.z+.275)
      for (const {sinal} of bracos) alvos.push(taca.position.clone().add(v(sinal*.111,.155,0)))
    } else if (nome === "rasengan" || nome === "chidori" || nome === "chamar_sabre") {
      const lado = nome === "rasengan" ? 1 : 0
      const sinal = bracos[lado].sinal
      const estende = suave(p,.10,.55)
      alvos[lado] = v(h.x+sinal*(.19+.075*estende), h.y-.28+.10*estende, h.z+.16+.14*estende)
    } else if (nome === "presas_duplas") {
      // Two opposing passes, opened with the shoulders and closed across the chest.
      const cruzar = cruzarPresas(p)
      const erguer = Math.sin(Math.PI*cruzar)
      for (const {sinal} of bracos)
        alvos.push(v(h.x+sinal*(.32-.41*cruzar),h.y-.27+.09*erguer-.08*cruzar+sinal*.035,h.z+.20+.09*cruzar))
    } else if (soco || selo) {
      const contato = soco ? CONTATO_SOCO : CONTATO_SELO
      const carregar = janela(p,.015,.18,contato-.15,contato)
      const descer = janela(p,contato-.15,contato,contato+.19,.93)
      const apoio = local(bracos[0].dedo)
      alvos[0] = apoio.lerp(v(h.x+(soco ? .56 : .35),h.y+(soco ? .08 : -.10),h.z-.23), Math.max(carregar,descer))
      const ataque = local(bracos[1].dedo)
      const preparo = soco ? v(h.x-.28,h.y+.04,h.z+.02) : v(h.x-.045,h.y+.09,h.z+.22)
      alvos[1] = ataque.lerp(preparo,carregar).lerp(v(-.14,.018,.36),descer)
      if (soco) for (const osso of dedosDireitos) osso.rotateZ(1.18*Math.max(carregar,descer))
    } else if (nome === "chamas_rosadas") {
      const abrir = suave(p,.22,.62)
      for (const {sinal} of bracos)
        alvos.push(v(h.x+sinal*(.10+.30*abrir),h.y-.28+.15*abrir,h.z+.22-.12*abrir))
    } else if (nome === "jajanken") {
      const carga = janela(p,.015,.17,.50,IMPACTO_JAJANKEN)
      const socar = janela(p,.50,IMPACTO_JAJANKEN,.68,.90)
      const soltar = janela(p,.45,.56,.68,.92)
      apoio = carga*(1-soltar)
      const guarda = v(h.x-.042,h.y-.29,h.z+.18+.06*(copia.receita?.corpo.cheinho ?? 0))
      const ombro = local(bracos[1].a)
      const frente = ombro.add(v(.055,-.045,.53))
      alvos[1] = local(bracos[1].dedo).lerp(guarda,carga).lerp(frente,socar)
      alvos[0] = local(bracos[0].dedo).lerp(guarda.clone().add(v(.014,-.034,.014)),carga)
        .lerp(v(h.x+.22,h.y-.32,h.z+.045),soltar)
      const fechar = Math.max(carga,socar)
      for (const osso of dedosDireitos) osso.rotateZ(1.15*fechar)
      if (fechar && polegar && pontaPolegar && indicador) {
        const de = polegar.worldToLocal(pontaPolegar.getWorldPosition(v())).normalize()
        const para = polegar.worldToLocal(indicador.getWorldPosition(v())).normalize()
        const giro = new THREE.Quaternion().setFromUnitVectors(de,para)
        polegar.quaternion.multiply(new THREE.Quaternion().slerp(giro,.85*fechar))
      }
    } else if (nome === "corrente_escarlate" || nome === "leque_de_cartas") {
      const cartas = nome === "leque_de_cartas"
      const gesto = janela(p,.01,.20,.83,.99), abrir = janela(p,.22,.53,.70,.94)
      alvos[0] = local(bracos[0].dedo).lerp(v(h.x+.21+.075*abrir,
        h.y-.25+(cartas ? .09 : .13)*abrir,h.z+.24+.10*abrir),gesto)
      if (!cartas) {
        alvos[1] = local(bracos[1].dedo).lerp(v(h.x-.20,h.y-.31,h.z+.18),gesto)
        if (copia.receita?.pecas.mao2?.id === "corrente-de-elos")
          for (const osso of dedosDireitos) osso.rotateZ(.9*gesto)
      }
    } else if (nome === "descarga") {
      const abrir = suave(p,.06,.52) * (1-suave(p,.82,1))
      for (const {sinal} of bracos) alvos.push(v(h.x+sinal*(.07+.18*abrir), h.y-.26+.045*abrir, h.z+.26+.11*(copia.receita?.corpo.cheinho ?? 0)))
    } else if (nome === "champanhe") {
      if (!garrafa) { garrafa = champanhe(pintar); raiz.add(garrafa.grupo) }
      const estouro = suave(p,.45,.59)
      const g = garrafa.grupo
      g.position.set(h.x-.14,h.y-.32,h.z+.235)
      g.rotation.z = .36+.20*estouro
      garrafa.animar(p)
      alvos.push(v(0,.17,0).applyQuaternion(g.quaternion).add(g.position).add(v(.165*estouro,.115*estouro,0)))
      alvos.push(g.position.clone().add(v(-.024,-.035,0)))
    }
    for (const [i,{a,b,mao,dedo,sinal}] of bracos.entries()) {
      const alvo = alvos[i]
      const punho = local(mao)
      let destino
      if (alvo) {
        const recuo = (soco || selo) && i === 1 && p > .37
          ? v(-.016,.065,-.018) : v(sinal*.060,-.006,-.023)
        if (nome === "jajanken" && i === 1)
          recuo.lerp(v(-.005,0,-.069),janela(p,.46,IMPACTO_JAJANKEN,.68,.90))
        destino = alvo.clone().add(recuo)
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
        const para = raiz.localToWorld(alvo.clone()).sub(origem).normalize()
        const q = new THREE.Quaternion().setFromUnitVectors(de,para).multiply(mao.getWorldQuaternion(new THREE.Quaternion()))
        mao.quaternion.copy(mao.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q))
        if (i === 0 && apoio && dedo.children[0]?.isBone)
          apoiarPalma(mao,dedo,v(0,1,0).applyQuaternion(orientacao),apoio)
      }
    }
    if (nome === "descarga" && p > .18 && p < .88) {
      if (!raio) { raio = faisca(); raiz.add(raio.malha) }
      raio.malha.visible = true
      raio.animar(local(bracos[0].dedo), local(bracos[1].dedo), p)
    }
  }
  const descartar = copia.descartar.bind(copia)
  copia.descartar = () => {
    raio?.malha.geometry.dispose()
    garrafa?.grupo.traverse(o => o.geometry?.dispose())
    descartar()
  }
}
