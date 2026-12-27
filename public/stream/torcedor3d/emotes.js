import * as THREE from "three"
import { IMPACTO_JAJANKEN, CONTATO_SELO, CONTATO_SOCO, temAssinatura, varinhaNaEsquerda } from "./assinaturas.js"
import { cruzarPresas } from "./rastros.js"
import { teclaDoOrgao } from "./efeitos-de-palco.js"
import { contatoNaPrancheta, gestosDeMascote, olharDeMascote } from "./gestos-de-mascotes.js"
import { instrumentosDe } from "./instrumentos.js"
import { doisOssos } from "./bracos.js"
import { folhaDaNota } from "./dinheiro.js"

const DANCA = new Set(["danca", "passinho"])
export const maoLivre = (nome) => temAssinatura(nome) || DANCA.has(nome) || nome === "descarga" || nome === "champanhe" || nome === "erguer_taca" || nome === "chuva"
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
  const bacia = ossos.get("J_Bip_C_Hips")
  const cabeca = ossos.get("J_Bip_C_Head")
  const coluna = ossos.get("J_Bip_C_Spine")
  const dedosDe = lado => ["Index","Middle","Ring","Little"].flatMap(nome =>
    [1,2,3].map(i=>ossos.get("J_Bip_"+lado+"_"+nome+i)).filter(Boolean))
  const dedosDireitos = dedosDe("R"), dedosEsquerdos = dedosDe("L")
  const polegar = ossos.get("J_Bip_R_Thumb1"), pontaPolegar = ossos.get("J_Bip_R_Thumb3")
  const indicador = ossos.get("J_Bip_R_Index2")
  const pernas = ["L","R"].map(lado => ["UpperLeg","LowerLeg","Foot"].map(n => ossos.get("J_Bip_"+lado+"_"+n)))
  const perna = pernas[1]
  const pranchas = []
  raiz.traverse(o => { if (o.userData.adereco === "prancha-de-surfe") pranchas.push([o, o.visible]) })
  const pessoais = []
  raiz.traverse((o) => { if (o.userData.naMao && !o.parent?.userData.naMao) pessoais.push(o) })
  const local = (o) => raiz.worldToLocal(o.getWorldPosition(new THREE.Vector3()))
  const tocar = copia.tocar.bind(copia)
  const salvos = bracos.flatMap(({a,b,mao}) => [a,b,mao]).concat(coluna,cabeca,dedosDireitos,dedosEsquerdos,polegar,pernas.flatMap(ossos => ossos.slice(0,2))).filter(Boolean).map(osso => [osso, new THREE.Quaternion()])
  const maoElastica=bracos[1].mao
  let antesDeEsticar=null
  let ativo = false, visibilidade = [], taca, garrafa, raio, maco
  copia.tocar = (nome,t,passo) => {
    copia.instrumentos?.restaurar()
    if(antesDeEsticar){maoElastica.position.copy(antesDeEsticar.posicao);maoElastica.scale.copy(antesDeEsticar.escala);antesDeEsticar=null}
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
    const surfando = ["marola_do_joao", "aereo_do_cody", "resgate_na_onda", "tubo_do_big_z"].includes(nome)
    for (const [m, visivel] of pranchas) m.visible = visivel && !surfando
    ativo = livre
    if (taca) taca.visible = nome === "erguer_taca"
    if (garrafa) garrafa.grupo.visible = nome === "champanhe"
    if (raio) raio.malha.visible = false
    if (maco) {
      maco.grupo.visible = maco.voando.visible = nome === "chuva"
      if (nome !== "chuva") maco.esconder()
    }
    if (!livre) return
    copia.instrumentos?.mostrar(nome)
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
    if (Object.hasOwn(gestosDeMascote, nome) && cabeca) {
      const giro = olharDeMascote(nome, p)
      const eixos = cabeca.parent.getWorldQuaternion(new THREE.Quaternion()).invert()
        .multiply(raiz.getWorldQuaternion(new THREE.Quaternion()))
      const delta = new THREE.Quaternion().setFromEuler(new THREE.Euler(giro.x, giro.y, giro.z))
      cabeca.quaternion.premultiply(eixos.clone().multiply(delta).multiply(eixos.invert()))
      cabeca.updateMatrixWorld(true)
    }
    const h = local(cabeca)
    const orientacao = raiz.getWorldQuaternion(new THREE.Quaternion())
    const alvos = []
    let apoio = 0
    const miras = [] // where a hand's fingers point, when not at its target (the flicking thumb)
    if (nome === "braco_elastico") {
      const socar=janela(p,.22,.43,.57,.85)
      alvos[1]=v(h.x-.19-.34*socar,h.y-.37+.22*socar,h.z+.05+.33*socar)
      miras[1]=alvos[1].clone().add(v(-.80,.21,.73))
      if(polegar) polegar.rotateY(-.61*socar)
      for (const osso of dedosDireitos) osso.rotateZ(.99)
      const segurar = janela(p,.02,.22,.76,.97)
      alvos[0] = local(bracos[0].dedo).lerp(v(h.x+.24,h.y+.12,h.z+.10),segurar)
    } else if ((nome === "perna_em_chamas" || nome === "coice_festeiro") && perna.every(Boolean)) {
      const peso = janela(p,.12,.44,.65,.92)
      const traseiro = nome === "coice_festeiro"
      const destino = local(perna[2]).add(v(traseiro?-.08:-.36,.32,traseiro?-.29:.21).multiplyScalar(peso))
      doisOssos(...perna,raiz.localToWorld(destino),v(-.32,.3,.8).applyQuaternion(orientacao))
    } else if (nome==="machado_de_stark") {
      const subir=suave(p,.04,.27), descer=suave(p,.34,.52), voltar=suave(p,.68,.95)
      const alvo=v(h.x+.19,h.y-.29+.30*subir-.53*descer+.22*voltar,h.z+.15+.20*descer)
      alvos[0]=alvo;alvos[1]=alvo.clone().add(v(-.11,-.045,.025))
    } else if (nome==="zoltraak" || nome==="centelha_final" || nome==="nuvem_de_chuva") {
      const carga=janela(p,.08,.39,.81,.97)
      const altura=nome==="nuvem_de_chuva"?.23:nome==="centelha_final"?.11:-.02
      const recuo=nome==="zoltraak"?[.23,.41,.59].reduce((a,inicio)=>a+janela(p,inicio,inicio+.022,inicio+.048,inicio+.12),0):0
      alvos[0]=v(h.x+.21+.12*carga-.068*recuo,h.y-.31+altura*carga+.036*recuo,h.z+.11+.16*carga-.046*recuo)
      alvos[1]=nome==="centelha_final"?v(h.x-.33,h.y-.24+.22*carga,h.z+.07):v(h.x-.18,h.y-.33,h.z+.17)
    } else if (nome==="orbe_da_raposa" || nome==="vazio_roxo" || nome==="cao_divino") {
      const t=janela(p,.06,.37,.81,.96), reunir=nome==="vazio_roxo"?suave(p,.21,.55):0
      for(const {sinal} of bracos){
        const x=nome==="cao_divino"?.073:.29-.21*reunir
        const altura=nome==="orbe_da_raposa"?.105*Math.sin(p*6+sinal):.045
        alvos.push(v(h.x+sinal*x,h.y-.30+t*altura,h.z+.16+.17*t))
      }
      if(nome==="cao_divino") for(const osso of dedosEsquerdos.slice(3,9)) osso.rotateZ(-.91*t)
    } else if (Object.hasOwn(gestosDeMascote, nome)) {
      const peso = janela(p, 0, .10, .88, 1)
      const destinos = gestosDeMascote[nome](p)
      for (const [i, braco] of bracos.entries()) {
        alvos[i] = local(braco.dedo).lerp(destinos[i].add(h), peso)
      }
    } else if (nome === "tocar_ocarina") {
      const tocar = janela(p, .03, .26, .80, .98)
      alvos[0] = h.clone().add(v(.17 - .115*tocar, -.32 + .26*tocar, .23 + .07*tocar))
      alvos[1] = h.clone().add(v(-.18, -.32 + .20*tocar, .22))
    } else if (nome === "luz_da_sabedoria") {
      const erguer = janela(p, .04, .4, .76, .98)
      alvos[0] = h.clone().add(v(.21 + .07*erguer, -.33 + .53*erguer, .18 + .06*erguer))
      alvos[1] = h.clone().add(v(-.20 + .16*erguer, -.32 + .18*erguer, .19))
    } else if(nome==="solo_de_clarinete"){
      alvos[0]=v(h.x+.04,h.y-.24,h.z+.24)
      alvos[1]=v(h.x-.035,h.y-.30,h.z+.25)
    } else if (surfando) {
      const balanco = Math.sin(p*Math.PI*2)*.06
      if (pernas.every(lado=>lado.every(Boolean))) {
        // Both soles share the deck even when the capture tucks one knee.
        const meio = local(pernas[0][2]).lerp(local(pernas[1][2]),.5)
        for (const [i,ossosDaPerna] of pernas.entries()) {
          const sinal = i ? -1 : 1
          const alvo = meio.clone().add(v(.14*sinal,0,-.047*sinal))
          doisOssos(...ossosDaPerna,raiz.localToWorld(alvo),v(.28*sinal,.05,.9).applyQuaternion(orientacao))
        }
      }
      for (const {sinal} of bracos) {
        const curva=Math.sin(Math.PI*p)
        if(nome==="resgate_na_onda") {
          alvos.push(sinal>0?v(h.x+.16,h.y-.31,h.z+.19):v(h.x-.34,h.y-.23+.37*curva,h.z+.15))
        } else if(nome==="tubo_do_big_z") {
          alvos.push(v(h.x+sinal*(.17+.29*suave(p,.51,.77)),h.y-.26-.15*curva+sinal*balanco,h.z+.16+sinal*.17*curva))
        } else alvos.push(v(h.x+sinal*.46,h.y-.26+sinal*balanco,h.z+.10))
      }
      if (nome === "marola_do_joao") {
        // Index, middle and ring fold in; the thumb and little finger stay extended.
        for (const osso of dedosEsquerdos.slice(0,9)) osso.rotateZ(-.92*janela(p,.08,.28,.78,.98))
      }
    } else if(nome==="orgao_fantasma") {
      for(const {sinal} of bracos) {
        const {x, altura}=teclaDoOrgao(p,sinal)
        alvos.push(local(bacia).add(v(-x,.161+altura,.278)))
      }
    } else if(nome==="plano_genial") {
      alvos[0]=v(h.x+.09,h.y-.33,h.z+.26)
      alvos[1]=v(h.x-.18+.21*janela(p,.23,.45,.67,.91),h.y-.21,h.z+.28)
    } else if(nome==="estrela_do_mar") {
      for(const {sinal} of bracos) alvos.push(v(h.x+sinal*(.21+.31*janela(p,.09,.24,.63,.87)),h.y-.27+.23*Math.sin(p*Math.PI),h.z+.11))
    } else if (["mapa_pirata","espuma_do_barril","harpa_das_asas"].includes(nome)) {
      const abrir = janela(p,.05,.31,.78,.98)
      for (const {sinal} of bracos) {
        const sacudir = nome === "espuma_do_barril" ? .040*Math.sin(p*21)*abrir : 0
        const distancia = nome === "mapa_pirata" ? .09+.09*abrir : .12
        alvos.push(v(h.x+sinal*distancia,h.y-.31+sinal*sacudir,h.z+.25+.11*(copia.receita?.corpo.cheinho??0)))
      }
    } else if (nome === "erguer_taca" && modeloTaca) {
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
    } else if (nome === "patrono_cervo" || nome === "pena_levitando" || nome === "xadrez_de_bruxo") {
      const apontar = janela(p,.02,.32,.80,.99), golpe = suave(p,.33,.55)
      const xadrez = nome === "xadrez_de_bruxo"
      const mao = !xadrez && varinhaNaEsquerda(copia.receita) ? 0 : 1
      const sinal = bracos[mao].sinal
      alvos[mao] = local(bracos[mao].dedo).lerp(v(h.x+sinal*(.21+.095*golpe),
        h.y-(xadrez ? .32 : .25)+.12*Math.sin(Math.PI*golpe),h.z+.22+.12*golpe),apontar)
      alvos[1-mao] = local(bracos[1-mao].dedo).lerp(v(h.x-sinal*.18,h.y-.35,h.z+.10),apontar)
      if (!xadrez) for (const osso of (mao === 0 ? dedosEsquerdos : dedosDireitos)) osso.rotateZ(-sinal*.95*apontar)
    } else if (nome === "passaro_de_papel") {
      const sopro = janela(p,.04,.33,.44,.70)
      alvos[0] = local(bracos[0].dedo).lerp(v(h.x+.13,h.y-.10,h.z+.29),sopro)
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
      if (i === 1 && copia.instrumentos && ["solo_de_ukulele", "analise_tatica", "abraco_no_tim"].includes(nome)) {
        // The supporting hand has settled. The free hand now follows a point on the moving prop.
        const instrumento = copia.instrumentos
        const punho = instrumento.medir("mao", [0, 0, 0])
        let contato
        if (nome === "solo_de_ukulele") {
          const batida = Math.sin(p * Math.PI * 8)
          const direcao = v(.54, .28 + .04 * batida, .025)
          instrumento.apontar(nome, "mao", punho.clone().add(direcao))
          contato = instrumento.medir("mao", [.12 * batida, -.40 + .034 * batida, .105])
        } else if (nome === "analise_tatica") {
          instrumento.apontar(nome, "mao", punho.clone().add(v(.05, .39, -.033)))
          contato = contatoNaPrancheta(p, instrumento)
        } else {
          instrumento.apontar(nome, "mao", punho.clone().add(v(-.05, .42, .024)))
          contato = instrumento.medir("mao", [-.13, .07, .12])
        }
        const peso = nome === "abraco_no_tim" ? janela(p, .16, .43, .71, .93) : janela(p, .04, .17, .83, .96)
        alvos[i].lerp(contato, peso)
      }
      if (i === 1 && nome === "tocar_ocarina" && copia.instrumentos) {
        const instrumento = copia.instrumentos
        const boca = h.clone().add(v(0, -.015, .17))
        instrumento.apontar(nome, "mao", boca)
        const contato = instrumento.medir("mao", [-.19, .082, .12])
        alvos[i].lerp(contato, janela(p, .03, .24, .81, .98))
      }
      if (i === 1 && (nome === "ajuste_de_precisao" || nome === "acionar_inator")) {
        const instrumento = copia.instrumentos
        const punho = instrumento.medir("mao", [0,0,0])
        const chave = nome === "ajuste_de_precisao"
        const direcao = chave ? v(-.31,.17+.16*Math.sin(p*Math.PI*5),.07) : v(.09,.40,.03)
        instrumento.apontar(nome,"mao",punho.clone().add(direcao))
        const contato = chave ? instrumento.extremidade(nome) : instrumento.medir("mao",[0,.11,.095])
        alvos[i].lerp(contato, chave ? janela(p,.13,.28,.74,.90) : janela(p,.31,.43,.49,.59))
      }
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
        const para = raiz.localToWorld((miras[i] ?? alvo).clone()).sub(origem).normalize()
        const q = new THREE.Quaternion().setFromUnitVectors(de,para).multiply(mao.getWorldQuaternion(new THREE.Quaternion()))
        mao.quaternion.copy(mao.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q))
        if (i === 0 && apoio && dedo.children[0]?.isBone)
          apoiarPalma(mao,dedo,v(0,1,0).applyQuaternion(orientacao),apoio)
      }
    }
    if(nome==="braco_elastico"){
      antesDeEsticar={posicao:maoElastica.position.clone(),escala:maoElastica.scale.clone()}
      const alcance=janela(p,.29,.44,.56,.77)
      // Stretch the real skinned forearm past the elbow along the punch, keeping the knuckles in front.
      const destino=local(maoElastica).addScaledVector(v(-.80,.21,.73).normalize(),.49*alcance)
      maoElastica.position.copy(maoElastica.parent.worldToLocal(raiz.localToWorld(destino)))
      maoElastica.scale.multiplyScalar(1+.90*alcance)
      maoElastica.updateMatrixWorld(true)
    }
    const instrumentos=copia.instrumentos
    if(instrumentosDe[nome] && instrumentos){
      for(const [slot,dedos] of [["mao",dedosEsquerdos],["mao2",dedosDireitos]])
        if(instrumentosDe[nome][slot]) for(const osso of dedos) osso.rotateZ(slot==="mao"?-.78:.78)
      const punho=nome==="machado_de_stark"?local(bracos[0].mao):instrumentos.medir("mao",[0,0,0])
      const alvo=punho.clone()
      if(nome==="machado_de_stark"){
        const contato=janela(p,.33,.52,.65,.91)
        const comprimento=instrumentos.extremidade(nome).distanceTo(punho)
        const baixo=Math.min(comprimento-.001,punho.y-.009)
        const frente=Math.sqrt(Math.max(0,comprimento*comprimento-baixo*baixo))
        alvo.add(v(.14,.61,.04).lerp(v(0,-baixo,frente),contato))
      } else if(nome==="zoltraak") alvo.add(v(.56,.09,.38))
      else if(nome==="centelha_final") alvo.add(v(.57,.30,.30))
      else if(nome==="nuvem_de_chuva"){
        const giro=Math.PI*2*suave(p,.02,.40)
        alvo.add(v(.25+.26*Math.sin(giro),.32+.22*Math.cos(giro),.16+.14*Math.sin(giro)))
      }
      else if (nome === "pedra_de_estimacao") alvo.add(v(.06 * Math.sin(p*Math.PI*2),.42,.035))
      else if (nome === "peixe_de_presente") alvo.add(v(.48,.13 + .06*Math.sin(p*Math.PI),.06))
      else if (nome === "banana_no_alto") alvo.add(v(.16,.38,.035))
      else if (nome === "truque_do_rico") alvo.add(v(.18,.45,.09))
      else if(nome==="solo_de_clarinete") alvo.copy(h).add(v(0,-.015,.17))
      if(alvo.distanceToSquared(punho)>.00001) instrumentos.apontar(nome,"mao",alvo,punho)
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
    maco?.descartar()
    descartar()
  }
}
