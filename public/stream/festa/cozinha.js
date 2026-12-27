// The kitchen's life (festa/_projeto, stage 4), on the marks of casa/cozinha.glb (scripts/festa/blender/cozinha.py):
// - the cake's candles, lit by the page (Parabéns puts them out: `apagar`, `acender`);
// - a guest at the cooktop stirring the pot (the hands by reach, the spoon from the hand into the pot), tasting now
//   and then, steam rising;
// - open pizza boxes on the buffet, and guests who go and take a slice (UAL's PickUp_Table), walk back and eat it
//   bite by bite (the slice in the hand, jogos.js's criarNaMao).
//
// criarCozinha(cena, marcas, { pedir }) → { partes, bolo, atualizar(t) }.
import * as THREE from "three"
import { atorDe, V, liso, sorteio, toon, fatiaDePizza, criarNaMao } from "./jogos.js"

const CLIPES = ["em_pe", "andar", "pegar_mesa", "beber", "conversar"]
const Y = V(0, 1, 0)

// ---------------------------------------------------------------- the candles
function criarVelas(grupo, u, yMarca) {
  const velas = JSON.parse(u.velas ?? "[]")
  const chamas = velas.map(([x, z, y], i) => {
    const g = new THREE.Group()
    const nucleo = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 8), new THREE.MeshBasicMaterial({ color: "#fff4c2" }))
    const fora = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 8), new THREE.MeshBasicMaterial({ color: "#ffb52e", transparent: true, opacity: 0.85 }))
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho(), color: "#ffc86a", transparent: true, opacity: 0.55, depthWrite: false }))
    halo.scale.setScalar(0.09)
    g.add(fora, nucleo, halo)
    g.position.set(x, yMarca + y, z)
    grupo.add(g)
    return { g, nucleo, fora, halo, fase: i * 1.7 }
  })
  let acesas = 1
  return {
    nome: "bolo",
    apagar() { acesas = 0 },
    acender() { acesas = 1 },
    atualizar(t) {
      for (const c of chamas) {
        const s = 1 + Math.sin(t * 17 + c.fase) * 0.12 + Math.sin(t * 29 + c.fase * 2) * 0.08
        c.g.visible = acesas > 0
        c.fora.scale.set(s, 1.7 * s, s)
        c.nucleo.scale.set(1, 1.5, 1)
        c.fora.position.x = Math.sin(t * 9 + c.fase) * 0.0015
        c.halo.material.opacity = 0.45 + Math.sin(t * 13 + c.fase) * 0.1
      }
    },
  }
}
let _brilho = null
function brilho() {
  if (_brilho) return _brilho
  const c = document.createElement("canvas")
  c.width = c.height = 64
  const g = c.getContext("2d")
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  r.addColorStop(0, "rgba(255,220,150,1)")
  r.addColorStop(1, "rgba(255,200,120,0)")
  g.fillStyle = r
  g.fillRect(0, 0, 64, 64)
  return (_brilho = new THREE.CanvasTexture(c))
}

// ---------------------------------------------------------------- the cook
// The group sits on the pot, its +z the mark's facing (toward the wall); the cook stands back from the pot, facing it.
function criarCozinheiro(grupo, u, yRim, a) {
  const colher = new THREE.Group()
  const cabo = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.008, 1, 8), toon("#b97c48"))
  cabo.position.y = 0.5
  const concha = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), toon("#b97c48"))
  concha.scale.set(1, 0.5, 1.4)
  colher.add(cabo, concha)
  grupo.parent.add(colher)
  // steam: soft puffs rising out of the pot
  const vapor = Array.from({ length: 7 }, (_, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: brilho(), color: "#ffffff", transparent: true, opacity: 0, depthWrite: false }))
    grupo.add(s)
    return { s, fase: i / 7 }
  })
  const lugar = grupo.localToWorld(V(0, 0, -0.42))
  a.pos.copy(lugar)
  a.giro = a.giroAlvo = grupo.rotation.y
  a.fazer("em_pe", 0)
  let prova = { proxima: sorteio(6, 10), desde: -1 }
  const v = V()
  return {
    nome: "fogao",
    atualizar(t, dt) {
      // a taste now and then: the spoon up to the mouth, a nod
      if (prova.desde < 0 && t > prova.proxima) prova.desde = t
      const tp = prova.desde >= 0 ? (t - prova.desde) / 2.2 : -1
      if (tp > 1) { prova.desde = -1; prova.proxima = t + sorteio(8, 14) }
      const sobe = tp >= 0 ? liso(Math.min(1, tp * 3)) * liso(Math.min(1, (1 - tp) * 3)) : 0
      const giro = t * 2.4
      const mexe = V(Math.cos(giro) * 0.035, yRim - 0.045, Math.sin(giro) * 0.035) // the spoon's bowl in the pot
      const cabeca = a.b.osso("cabeca", V()) ?? grupo.localToWorld(V(0, 1, -0.4))
      const boca = cabeca.clone().add(V(0, -0.06, 0)).add(V(Math.sin(a.giro), 0, Math.cos(a.giro)).multiplyScalar(0.07))
      const concha = grupo.localToWorld(mexe.clone()).lerp(boca, sobe)
      // the right hand 20 cm up the handle from the bowl, toward the cook; the left on the pot's handle
      const mao = concha.clone().add(grupo.localToWorld(V(-0.03, 0, -0.1)).sub(grupo.localToWorld(V())).add(V(0, 0.2, 0)).multiplyScalar(1 - sobe * 0.5))
      const alca = grupo.localToWorld(V(0.1, yRim - 0.03, 0))
      a.b.alcancar({ R: mao, L: alca })
      a.b.curvar(0.22 - sobe * 0.15)
      a.olharPara = sobe > 0.1 ? null : grupo.localToWorld(V(0, 0, 0))
      a.atualizar(t, dt)
      // the spoon from the hand down to its bowl
      a.b.pegada("R", v)
      const d = concha.clone().sub(v)
      const L = Math.max(0.08, d.length())
      colher.position.copy(concha)
      colher.quaternion.setFromUnitVectors(Y, d.clone().multiplyScalar(-1).normalize())
      cabo.scale.y = L + 0.04
      cabo.position.y = (L + 0.04) / 2
      for (const p of vapor) {
        const k = (t * 0.35 + p.fase) % 1
        p.s.position.set(Math.sin(k * 6 + p.fase * 9) * 0.03, yRim + 0.02 + k * 0.35, Math.cos(k * 5 + p.fase * 7) * 0.03)
        p.s.scale.setScalar(0.05 + k * 0.14)
        p.s.material.opacity = 0.22 * Math.sin(k * Math.PI)
      }
    },
  }
}

// ---------------------------------------------------------------- the pizza buffet
// open boxes along it, the pizza in each (a slice or two gone), and the guests who come for a slice
function caixaDePizza(sabor) {
  const g = new THREE.Group()
  const L = 0.4, h = 0.035
  const kraft = toon("#cfa676")
  const fundo = new THREE.Mesh(new THREE.BoxGeometry(L, 0.006, L), kraft)
  fundo.position.y = 0.003
  g.add(fundo)
  for (const [x, z, w, d] of [[0, L / 2, L, 0.006], [0, -L / 2, L, 0.006], [L / 2, 0, 0.006, L], [-L / 2, 0, 0.006, L]]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), kraft)
    p.position.set(x, h / 2, z)
    g.add(p)
  }
  // the lid, open up past upright at the back
  const tampa = new THREE.Group()
  const t = new THREE.Mesh(new THREE.BoxGeometry(L, 0.006, L), toon("#d9b382"))
  t.position.set(0, 0, L / 2)
  const marca = new THREE.Mesh(new THREE.CircleGeometry(0.09, 24), new THREE.MeshLambertMaterial({ color: "#c8302b" }))
  marca.rotation.x = -Math.PI / 2
  marca.position.set(0, 0.004, L / 2)
  tampa.add(t, marca)
  tampa.position.set(0, h, -L / 2)
  tampa.rotation.x = -1.95
  g.add(tampa)
  // the pizza: eight slices, `faltam` of them gone
  const faltam = 1 + (sabor % 3)
  for (let i = faltam; i < 8; i++) {
    const f = fatiaDePizza(0.18, sabor)
    f.rotation.x = -Math.PI / 2
    f.rotation.z = (i / 8) * Math.PI * 2 - Math.PI / 2
    f.position.y = 0.012
    g.add(f)
  }
  return g
}

function criarBuffet(grupo, u, yTampo, atores, cena) {
  const livre = u.comprimento ?? 2.4
  const caixas = []
  const n = Math.max(1, Math.min(4, Math.floor(livre / 0.48)))
  for (let i = 0; i < n; i++) {
    const c = caixaDePizza(i)
    c.position.set(-livre / 2 + 0.24 + (i * (livre - 0.48)) / Math.max(1, n - 1), yTampo, 0)
    c.rotation.y = (i % 2 ? 0.06 : -0.05)
    grupo.add(c)
    caixas.push(c)
  }
  // where they eat: spots in the room they walk back to (in the room, toward +z from the buffet)
  const pontos = [V(-0.9, 0, 1.7), V(0.9, 0, 1.9), V(0.1, 0, 2.5)].map((p) => grupo.localToWorld(p))
  // they eat facing each other, round the middle of their spots
  const roda = grupo.localToWorld(V(0, 0, 2.0))
  const jogadores = atores.map((a, i) => {
    const casa = pontos[i % pontos.length]
    a.pos.copy(casa)
    a.virarPara(roda)
    a.giro = a.giroAlvo
    a.fazer("em_pe", 0)
    const mao = criarNaMao(cena, a, `pizza${i}`, "fatia")
    mao.mostrar(false)
    return { a, casa, mao, fase: "comendo", desde: sorteio(-6, 0), mordidas: 0, proxima: sorteio(1, 4), caixa: i % n }
  })
  return {
    nome: "buffet",
    jogadores,
    atualizar(t, dt) {
      for (const j of jogadores) {
        const a = j.a
        if (j.fase === "comendo") {
          // bites every few seconds; when the slice is gone, a pause, then off for another
          if (!j.mao.g.visible && t - j.desde > 4) {
            const cx = caixas[j.caixa].position.x
            const frente = grupo.localToWorld(V(cx, 0, 0.62))
            j.fase = "indo"
            a.irPara([frente], () => {
              a.virarPara(grupo.localToWorld(V(cx, 0, 0)))
              a.deNovo("pegar_mesa", 0.2)
              j.fase = "pegando"
              j.desde = a.agora
            })
          } else if (j.mao.g.visible && !j.mao.ocupado && t > j.proxima) {
            j.mao.comer(t)
            j.proxima = t + sorteio(3.5, 6.5)
          }
          if (j.mao.g.visible && !j.mao.ocupado && j.mao.resta <= 0.01) { j.mao.mostrar(false); j.desde = t }
        } else if (j.fase === "pegando") {
          const dur = a.b.duracao("pegar_mesa") || 0.83
          if (t - j.desde > dur * 0.55 && !j.mao.g.visible) { j.mao.nova(); j.mao.mostrar(true) }
          if (t - j.desde > dur) {
            j.fase = "voltando"
            a.fazer("em_pe", 0.2)
            a.irPara([j.casa], () => {
              a.virarPara(roda)
    a.giro = a.giroAlvo
              j.fase = "comendo"
              j.proxima = a.agora + 1.2
            })
          }
        }
        a.atualizar(t, dt)
        if (j.mao.g.visible) j.mao.atualizar(t)
      }
    },
  }
}

export function criarCozinha(cena, marcas, { pedir }) {
  const partes = []
  let bolo = null
  for (const m of marcas) {
    const u = m.userData
    if (!["bolo", "fogao", "buffet"].includes(u.tipo)) continue
    const grupo = new THREE.Group()
    const p = m.getWorldPosition(V())
    grupo.position.set(p.x, 0, p.z)
    grupo.rotation.y = new THREE.Euler().setFromQuaternion(m.getWorldQuaternion(new THREE.Quaternion()), "YXZ").y
    cena.add(grupo)
    grupo.updateMatrixWorld(true)
    if (u.tipo === "bolo") partes.push((bolo = criarVelas(grupo, u, p.y)))
    else {
      const atores = pedir(u.tipo === "fogao" ? 1 : 2).map(atorDe)
      Promise.all(atores.map((a) => a.b.pronto)).then(() => {
        for (const a of atores) { a.medir(CLIPES); a.tocar("em_pe", 0) }
        const parte = u.tipo === "fogao" ? criarCozinheiro(grupo, u, p.y, atores[0]) : criarBuffet(grupo, u, p.y, atores, cena)
        parte.vagas = atores
        partes.push(parte)
      })
    }
  }
  let antes = null
  return {
    partes,
    get bolo() { return bolo },
    atualizar(t) {
      const dt = antes == null ? 0 : Math.min(0.05, t - antes)
      antes = t
      for (const j of partes) j.atualizar(t, dt)
    },
  }
}
