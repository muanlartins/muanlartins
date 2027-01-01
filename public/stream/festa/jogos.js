// The games room's games, played by the guests (festa/_projeto, stage 3): the baked room (casa/jogos.glb) leaves a
// mark on each table with its measures (scripts/festa/blender/moveis_jogos.py), and here the page draws what moves on
// it and who plays: the pool table's balls rolling and dropping, the cue in a bent-over player's hands; the foosball's
// rods and men, its ball, two players on the handles; table tennis, a rally with bats; truco at the card table, the
// cards dealt, held fanned and played. Everything is the page's own drawing (no textures from outside), deterministic
// enough to look played and never a real game's rules to the letter.
import * as THREE from "three"

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
const liso = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k) }
const sorteio = (a, b) => a + Math.random() * (b - a)
const angulo = (d) => Math.atan2(d.x, d.z)
function giroAte(de, para, max) {
  let d = para - de
  while (d > Math.PI) d -= Math.PI * 2
  while (d < -Math.PI) d += Math.PI * 2
  return de + Math.max(-max, Math.min(max, d))
}

// ---------------------------------------------------------------- a guest who walks, stands, bends and reaches
// The root (the hips) is put so the clip's lowest point is on the floor, measured once per clip; between clips the
// height glides, so nothing pops. `irPara` walks a path of floor points at the walk's own stride (nothing slides).
function atorDe(boneco) {
  const a = {
    b: boneco, pos: V(), giro: 0, giroAlvo: 0, clip: "em_pe", tocando: null, agora: 0, t0: 0, caminho: [], h: null, hAlvo: 0,
    olharPara: null, chegou: null,
    // another guest in this one's place (the dock, the chat's queue): the new character takes over where this one
    // stands and what it does; the one before is let go as it stands. `aoTrocar(novo, velho)`: what the game hangs on
    // the character (a bat) moving over.
    aoTrocar: null,
    trocar(novo) {
      const velho = a.b
      if (!novo || novo === velho) return null
      a.b = novo
      novo.raiz.position.copy(velho.raiz.position)
      novo.raiz.rotation.set(0, velho.raiz.rotation.y, 0)
      a.tocando = null
      a.h = null
      if (a.caminho.length) {
        a.hAlvo = a.pe("andar")
        a.tocar("andar", 0)
      } else a.fazer(a.clip, 0)
      a.aoTrocar?.(novo, velho)
      velho.alcancar({})
      velho.curvar?.(0)
      velho.olhar?.(0)
      return velho
    },
    // the hips' height that puts the clip's lowest point on the floor (measured before play: measuring plays the clip)
    pe(clip) {
      a.b.__pe ??= {}
      if (a.b.__pe[clip] == null) {
        const r = a.b.raiz
        const p = r.position.clone(), g = r.rotation.clone()
        a.b.acao(clip, { transicao: 0 })
        a.b.atualizar(0)
        r.position.set(0, 0, 0)
        r.rotation.set(0, 0, 0)
        r.updateMatrixWorld(true)
        r.traverse((m) => { if (m.isSkinnedMesh) m.skeleton.update() })
        a.b.__pe[clip] = -new THREE.Box3().setFromObject(r, true).min.y
        r.position.copy(p)
        r.rotation.copy(g)
        if (a.tocando) a.b.acao(a.tocando, { transicao: 0 })
      }
      return a.b.__pe[clip]
    },
    medir(clips) { for (const c of clips) if (a.b.tem(c)) a.pe(c) },
    tocar(clip, transicao = 0.3) {
      if (a.tocando === clip) return
      a.b.acao(clip, { transicao })
      a.tocando = clip
      a.t0 = a.agora
    },
    fazer(clip, transicao = 0.3) {
      if (!a.b.tem(clip)) clip = "em_pe"
      a.clip = clip
      a.hAlvo = a.pe(clip)
      if (!a.caminho.length) a.tocar(clip, transicao)
    },
    // a one-off clip again from its start (a swing after a swing)
    deNovo(clip, transicao = 0.08) {
      a.tocando = null
      a.b.acao("em_pe", { transicao: 0 })
      a.fazer(clip, transicao)
    },
    irPara(pontos, aoChegar = null) {
      a.caminho = pontos.map((p) => p.clone())
      a.chegou = aoChegar
      a.tocar("andar", 0.2)
    },
    virarPara(p) { a.giroAlvo = angulo(V(p.x - a.pos.x, 0, p.z - a.pos.z)) },
    // a hand turned after the clip (world directions): its fingers along `dedos`, its thumb towards `polegar`, the
    // wrist where the reach put it. Measured from its own finger bones, so it fits any character; null leaves it.
    maos: { L: null, R: null },
    girarMaos() {
      for (const lado of ["L", "R"]) {
        const quer = a.maos[lado]
        if (!quer) continue
        const mao = a.b.raiz.getObjectByName(`J_Bip_${lado}_Hand`)
        const meio = mao?.getObjectByName(`J_Bip_${lado}_Middle1`), pol = mao?.getObjectByName(`J_Bip_${lado}_Thumb1`)
        if (!meio || !pol) continue
        mao.parent.updateWorldMatrix(true, true)
        const o = mao.getWorldPosition(V())
        const f = meio.getWorldPosition(V()).sub(o).normalize()
        const t = pol.getWorldPosition(V()).sub(o)
        t.addScaledVector(f, -t.dot(f)).normalize()
        const f2 = quer.dedos.clone().normalize()
        const t2 = quer.polegar.clone().addScaledVector(f2, -quer.polegar.dot(f2)).normalize()
        const de = new THREE.Matrix4().makeBasis(f, t, V().crossVectors(f, t))
        const para = new THREE.Matrix4().makeBasis(f2, t2, V().crossVectors(f2, t2))
        const giro = new THREE.Quaternion().setFromRotationMatrix(para.multiply(de.transpose()))
        const mundo = mao.getWorldQuaternion(new THREE.Quaternion()).premultiply(giro)
        const pai = mao.parent.getWorldQuaternion(new THREE.Quaternion()).invert()
        mao.quaternion.copy(pai.multiply(mundo))
        mao.updateMatrixWorld(true)
      }
    },
    atualizar(t, dt) {
      a.agora = t
      if (a.caminho.length) {
        const vel = (a.b.passada("andar") || 0.5) * a.b.raiz.scale.x
        let passo = vel * dt
        while (passo > 0 && a.caminho.length) {
          const alvo = a.caminho[0]
          const d = V(alvo.x - a.pos.x, 0, alvo.z - a.pos.z)
          const L = d.length()
          if (L > 1e-4) a.giroAlvo = angulo(d)
          if (L <= passo) { a.pos.set(alvo.x, 0, alvo.z); a.caminho.shift(); passo -= L }
          else { a.pos.addScaledVector(d, passo / L); passo = 0 }
        }
        a.hAlvo = a.pe("andar")
        if (!a.caminho.length) {
          a.tocar(a.clip, 0.3)
          a.hAlvo = a.pe(a.clip)
          const f = a.chegou
          a.chegou = null
          f?.()
        }
      }
      a.giro = giroAte(a.giro, a.giroAlvo, dt * 5)
      if (a.h == null) a.h = a.hAlvo
      a.h += (a.hAlvo - a.h) * Math.min(1, dt * 6)
      a.b.raiz.position.set(a.pos.x, a.h, a.pos.z)
      a.b.raiz.rotation.set(0, a.giro, 0)
      if (a.olharPara) {
        const d = V(a.olharPara.x - a.pos.x, 0, a.olharPara.z - a.pos.z)
        let g = angulo(d) - a.giro
        while (g > Math.PI) g -= Math.PI * 2
        while (g < -Math.PI) g += Math.PI * 2
        a.b.olhar(Math.max(-1, Math.min(1, g)), 0.25)
      } else a.b.olhar(0)
      a.b.atualizar(t - a.t0)
      a.girarMaos()
    },
  }
  return a
}

// a short round shadow under what moves
const sombraTex = (() => {
  const c = document.createElement("canvas")
  c.width = c.height = 64
  const g = c.getContext("2d")
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
  r.addColorStop(0, "rgba(10,20,25,0.5)")
  r.addColorStop(1, "rgba(10,20,25,0)")
  g.fillStyle = r
  g.fillRect(0, 0, 64, 64)
  return new THREE.CanvasTexture(c)
})()
function sombra(tam) {
  const s = new THREE.Mesh(new THREE.PlaneGeometry(tam, tam), new THREE.MeshBasicMaterial({ map: sombraTex, transparent: true, depthWrite: false }))
  s.rotation.x = -Math.PI / 2
  return s
}
const toon = (cor) => new THREE.MeshLambertMaterial({ color: cor })

// ---------------------------------------------------------------- the pool table
const CORES_BOLA = ["#f3efe4", "#f2c12e", "#2156c8", "#d23a2a", "#6a3d9a", "#f07a22", "#1f8a4c", "#8a2b2b", "#1a1a1a"]
function texturaBola(n) {
  const c = document.createElement("canvas")
  c.width = 256
  c.height = 128
  const g = c.getContext("2d")
  const cor = CORES_BOLA[n > 8 ? n - 8 : n]
  g.fillStyle = n > 8 ? "#f3efe4" : cor
  g.fillRect(0, 0, 256, 128)
  if (n > 8) { g.fillStyle = cor; g.fillRect(0, 34, 256, 60) }
  if (n > 0) {
    for (const u of [64, 192]) {
      g.fillStyle = "#f8f5ec"
      g.beginPath(); g.ellipse(u, 64, 19, 22, 0, 0, Math.PI * 2); g.fill()
      g.fillStyle = "#16161a"
      g.font = "bold 24px system-ui, sans-serif"
      g.textAlign = "center"; g.textBaseline = "middle"
      g.fillText(String(n), u, 65)
    }
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function criarSinuca(grupo, u, atores) {
  const cx = u.campo_x, cz = u.campo_z, h = u.altura
  const r = 0.026
  const cacapas = JSON.parse(u.cacapas)
  const atrito = 0.75 // m/s² while rolling
  const bolas = []
  const geo = new THREE.SphereGeometry(r, 24, 16)
  for (let n = 0; n <= 15; n++) {
    const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: texturaBola(n) }))
    const s = sombra(r * 3.2)
    grupo.add(m, s)
    bolas.push({ n, m, s, x: 0, z: 0, vx: 0, vz: 0, dentro: true, cai: 0 })
  }
  const branca = bolas[0]
  function arrumar() {
    // the triangle at the foot spot, the 8 in the middle, the cue ball at the head spot
    const ordem = [1, 9, 2, 10, 8, 3, 11, 4, 12, 5, 13, 6, 14, 7, 15]
    let k = 0
    const px = cx / 4
    for (let fila = 0; fila < 5; fila++)
      for (let i = 0; i <= fila; i++) {
        const b = bolas[ordem[k++]]
        b.x = px + fila * r * 1.75
        b.z = (i - fila / 2) * r * 2.02
      }
    for (const b of bolas) { b.vx = b.vz = 0; b.dentro = true; b.cai = 0; b.m.visible = b.s.visible = true; b.m.quaternion.random() }
    branca.x = -cx / 4
    branca.z = 0
    branca.m.quaternion.identity()
  }
  arrumar()
  const eixo = V(), q = new THREE.Quaternion()
  function fisica(dt) {
    for (const b of bolas) {
      if (!b.dentro) continue
      const v = Math.hypot(b.vx, b.vz)
      if (v > 0) {
        const nv = Math.max(0, v - atrito * dt)
        b.vx *= nv / v
        b.vz *= nv / v
        b.x += b.vx * dt
        b.z += b.vz * dt
        // rolling: about the axis across its way, by the distance over the radius
        eixo.set(b.vz, 0, -b.vx).normalize()
        q.setFromAxisAngle(eixo, (nv * dt) / r)
        b.m.quaternion.premultiply(q)
      }
      // the pockets first (a ball heading into one isn't sent back by the cushion's line)
      for (const [px, pz] of cacapas) {
        if (Math.hypot(b.x - px, b.z - pz) < 0.05) { b.dentro = false; b.cai = 0.001; b.px = px; b.pz = pz; break }
      }
      if (!b.dentro) continue
      const perto = cacapas.some(([px, pz]) => Math.hypot(b.x - px, b.z - pz) < 0.085)
      if (!perto) {
        if (Math.abs(b.x) > cx / 2 - r) { b.x = Math.sign(b.x) * (cx / 2 - r); b.vx *= -0.78; b.vz *= 0.95 }
        if (Math.abs(b.z) > cz / 2 - r) { b.z = Math.sign(b.z) * (cz / 2 - r); b.vz *= -0.78; b.vx *= 0.95 }
      } else if (Math.abs(b.x) > cx / 2 + 0.02 || Math.abs(b.z) > cz / 2 + 0.02) { b.dentro = false; b.cai = 0.001; b.px = b.x; b.pz = b.z }
    }
    for (let i = 0; i < bolas.length; i++) {
      const a = bolas[i]
      if (!a.dentro) continue
      for (let j = i + 1; j < bolas.length; j++) {
        const b = bolas[j]
        if (!b.dentro) continue
        const dx = b.x - a.x, dz = b.z - a.z
        const d = Math.hypot(dx, dz)
        if (d >= 2 * r || d < 1e-6) continue
        const nx = dx / d, nz = dz / d
        const sobra = (2 * r - d) / 2
        a.x -= nx * sobra; a.z -= nz * sobra; b.x += nx * sobra; b.z += nz * sobra
        const rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz
        if (rel <= 0) continue
        const imp = rel * 0.96
        a.vx -= imp * nx; a.vz -= imp * nz; b.vx += imp * nx; b.vz += imp * nz
        estado.batidas++
      }
    }
  }
  function desenhar(dt) {
    for (const b of bolas) {
      if (b.cai > 0) {
        b.cai += dt
        const k = Math.min(1, b.cai / 0.35)
        b.m.position.set(b.px + (b.x - b.px) * (1 - k), h + r - k * 0.09, b.pz + (b.z - b.pz) * (1 - k))
        b.s.visible = false
        if (k >= 1) { b.m.visible = false; b.cai = 0 }
        continue
      }
      if (!b.dentro) continue
      b.m.position.set(b.x, h + r, b.z)
      b.s.position.set(b.x + 0.006, h + 0.002, b.z + 0.004)
    }
  }
  const parado = () => bolas.every((b) => !b.dentro || Math.hypot(b.vx, b.vz) < 0.004) && bolas.every((b) => b.cai === 0)

  // ---- picking a shot: a ball into a pocket by the ghost ball, the path clear, the cut not too thin, standing room
  const livre = (ax, az, bx, bz, fora) => bolas.every((o) => {
    if (!o.dentro || fora.includes(o)) return true
    const dx = bx - ax, dz = bz - az, L = Math.hypot(dx, dz)
    const t = Math.max(0, Math.min(1, ((o.x - ax) * dx + (o.z - az) * dz) / (L * L)))
    return Math.hypot(ax + dx * t - o.x, az + dz * t - o.z) > 2 * r * 1.02
  })
  const fx = u.fora_x / 2, fz = u.fora_z / 2
  function saida(x, z, dx, dz) {
    // how far back along -dir the cue ball's line leaves the table's outside
    const t1 = dx ? (Math.sign(-dx) * fx - x) / -dx : Infinity
    const t2 = dz ? (Math.sign(-dz) * fz - z) / -dz : Infinity
    return Math.min(t1, t2)
  }
  function escolher(abertura) {
    if (abertura) {
      const d = V(cx / 4 - branca.x, 0, sorteio(-0.012, 0.012) - branca.z).normalize()
      return { d, v: 3.4 }
    }
    const opcoes = []
    for (const b of bolas) {
      if (!b.dentro || b === branca) continue
      for (const [px, pz] of cacapas) {
        const ex = px - b.x, ez = pz - b.z, el = Math.hypot(ex, ez)
        const gx = b.x - (ex / el) * 2 * r, gz = b.z - (ez / el) * 2 * r
        const ax = gx - branca.x, az = gz - branca.z, al = Math.hypot(ax, az)
        if (al < 0.05) continue
        const cos = (ax * ex + az * ez) / (al * el)
        if (cos < 0.35) continue
        if (!livre(branca.x, branca.z, gx, gz, [branca, b]) || !livre(b.x, b.z, px, pz, [b])) continue
        const s = saida(branca.x, branca.z, ax / al, az / al)
        const nota = (cos * cos) / (al + el + 0.3) * Math.exp(-Math.max(0, s - 0.25) * 2.2)
        const v = Math.min(3.2, Math.max(0.7, Math.sqrt(2 * atrito * (el + 0.25)) / cos + Math.sqrt(2 * atrito * al) * 0.8))
        opcoes.push({ nota, d: V(ax / al, 0, az / al), v })
      }
    }
    opcoes.sort((a, b) => b.nota - a.nota)
    let tiro = opcoes[Math.floor(Math.random() * Math.min(3, opcoes.length))]
    if (!tiro) {
      // nothing on: a safe hit on the nearest ball
      const alvo = bolas.filter((b) => b.dentro && b !== branca).sort((a, b) => Math.hypot(a.x - branca.x, a.z - branca.z) - Math.hypot(b.x - branca.x, b.z - branca.z))[0]
      tiro = { d: V(alvo.x - branca.x, 0, alvo.z - branca.z).normalize(), v: 1.4 }
    }
    // a human's aim: a degree or two off
    const e = sorteio(-1, 1) * 0.022
    tiro.d.applyAxisAngle(V(0, 1, 0), e)
    return tiro
  }

  // ---- the walk round the table: a rectangle 0.42 off its outside, corners as waypoints
  const ax = fx + 0.42, az = fz + 0.42
  const perimetro = 2 * (2 * ax + 2 * az)
  function param(p) {
    // the point's place along the rectangle, from (-ax, -az) going +x
    const x = Math.max(-ax, Math.min(ax, p.x)), z = Math.max(-az, Math.min(az, p.z))
    const dx = Math.min(ax - Math.abs(x), az - Math.abs(z))
    if (Math.abs(z + az) <= dx + 1e-6 || z <= -az + 1e-6) return x + ax
    if (Math.abs(x - ax) <= dx + 1e-6 || x >= ax - 1e-6) return 2 * ax + z + az
    if (Math.abs(z - az) <= dx + 1e-6 || z >= az - 1e-6) return 2 * ax + 2 * az + (ax - x)
    return 4 * ax + 2 * az + (az - z)
  }
  function ponto(s) {
    s = ((s % perimetro) + perimetro) % perimetro
    if (s < 2 * ax) return V(-ax + s, 0, -az)
    s -= 2 * ax
    if (s < 2 * az) return V(ax, 0, -az + s)
    s -= 2 * az
    if (s < 2 * ax) return V(ax - s, 0, az)
    s -= 2 * ax
    return V(-ax, 0, az - s)
  }
  const cantos = [0, 2 * ax, 2 * ax + 2 * az, 4 * ax + 2 * az]
  function caminho(de, para) {
    const a = param(de), b = param(para)
    let ida = b - a
    if (ida > perimetro / 2) ida -= perimetro
    if (ida < -perimetro / 2) ida += perimetro
    const pts = [ponto(a)]
    const passos = []
    for (const c of cantos) {
      for (const k of [-1, 0, 1]) {
        const cc = c + k * perimetro
        const rel = cc - a
        if (ida > 0 ? rel > 0.01 && rel < ida - 0.01 : rel < -0.01 && rel > ida + 0.01) passos.push(rel)
      }
    }
    passos.sort((x, y) => (ida > 0 ? x - y : y - x))
    for (const p of passos) pts.push(ponto(a + p))
    pts.push(ponto(b), para.clone())
    return pts
  }

  // ---- the cues: a long tapering stick drawn by the page while it's in someone's hands
  function taco() {
    const g = new THREE.Group()
    const cabo = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.0125, 0.5, 10), toon("#5a3421"))
    cabo.position.y = -0.25
    const haste = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.009, 0.7, 10), toon("#e8d9b8"))
    haste.position.y = 0.35
    const ponta = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.012, 8), toon("#3d6fd0"))
    ponta.position.y = 0.706
    g.add(cabo, haste, ponta)
    // its length along +y from the joint, the tip at +0.71, the butt at -0.5
    return g
  }
  const jogadores = atores.map((a, i) => ({ a, taco: taco(), espera: ponto(i ? perimetro * 0.62 : perimetro * 0.12), modo: null, ultima: null, troca: null }))
  for (const j of jogadores) grupo.add(j.taco)
  const estado = { vez: 0, fase: "inicio", desde: 0, tiro: null, abertura: true, batidas: 0, caidas: 0, recuo: 0 }
  const local = (p) => grupo.localToWorld(p.clone())
  const deMundo = (p) => grupo.worldToLocal(p.clone())

  // ---- the cue, in two ways: down on the shot (its tip behind where the cue ball was, `recuo` back, resting on the
  // bridge hand), or held upright by the right hand at the side, the butt on the floor (walking, waiting, watching).
  // Between the two it glides over 0.45 s, so it never jumps or flies off with the ball.
  const dirTaco = V(), Y = V(0, 1, 0)
  const ALCANCE = 0.3 // how far ahead of their stance a guest's bridge hand reaches
  function poseDoTiro(j) {
    const d = estado.tiro.d, b = estado.base
    const corpo = estado.saida + 0.13 // the stance from the cue ball, back along the line
    const atras = r + 0.008 + estado.recuo
    // the bridge as near the ball as the left arm reaches from the shoulder (bent over the table, last frame's)
    let dPonte = Math.max(0.13, corpo - ALCANCE)
    const ombro = j.a.b.raiz.getObjectByName("J_Bip_L_UpperArm")
    if (ombro) {
      const S = deMundo(ombro.getWorldPosition(V()))
      const braco = 0.3 * j.a.b.raiz.scale.x
      // the point on the line back from the ball, at the hand's height, `braco` from the shoulder, nearest the ball
      const dy = S.y - (h + 0.04)
      const px = S.x - b.x, pz = S.z - b.z
      const tm = -(px * d.x + pz * d.z) // the shoulder's place along the line back
      const lat2 = px * px + pz * pz - tm * tm
      const resto = braco * braco - dy * dy - lat2
      dPonte = resto > 0 ? tm - Math.sqrt(resto) : tm
      dPonte = Math.max(atras + 0.09, Math.min(corpo, dPonte))
    }
    const ponte = V(b.x - d.x * dPonte, 0, b.z - d.z * dPonte)
    const naBorda = Math.abs(ponte.x) > cx / 2 - 0.005 || Math.abs(ponte.z) > cz / 2 - 0.005
    const chao = naBorda ? h + 0.035 : h // the cloth, or the rail's top
    const ponta = V(b.x - d.x * atras, h + r * 1.05, b.z - d.z * atras)
    // the cue lies over the knuckles, 4.5 cm over what the hand rests on, down onto the ball
    const elev = Math.max(0.03, Math.min(0.4, Math.atan2(chao + 0.045 - ponta.y, dPonte - atras)))
    dirTaco.set(d.x * Math.cos(elev), -Math.sin(elev), d.z * Math.cos(elev)).normalize() // butt → tip
    // the left wrist a little behind the bridge, the hand flat on the cloth or the rail; the right on the butt, at the hip
    const L = V(ponte.x - d.x * 0.07, chao + 0.022, ponte.z - d.z * 0.07)
    const R = ponta.clone().addScaledVector(dirTaco, -(corpo + 0.1 - atras) / Math.cos(elev))
    return { pos: ponta.clone().addScaledVector(dirTaco, -0.71), q: new THREE.Quaternion().setFromUnitVectors(Y, dirTaco), L, R }
  }
  function poseEmPe(j) {
    const P = deMundo(j.a.pos)
    const g = j.a.giro - grupo.rotation.y
    const fr = V(Math.sin(g), 0, Math.cos(g)), dir = V(-Math.cos(g), 0, Math.sin(g)) // forward, their right
    const pe = P.clone().addScaledVector(dir, 0.17).addScaledVector(fr, 0.1).setY(0.01)
    const up = V(0, 1, 0).addScaledVector(dir, -0.1).addScaledVector(fr, 0.04).normalize()
    return { pos: pe.clone().addScaledVector(up, 0.5), q: new THREE.Quaternion().setFromUnitVectors(Y, up), L: null, R: pe.clone().addScaledVector(up, 0.72) }
  }
  function porTaco(j, pose) {
    if (j.modo !== pose.modo) { j.modo = pose.modo; j.troca = j.ultima ? { t: j.a.agora, de: j.ultima } : null }
    let p = pose
    if (j.troca) {
      const k = liso((j.a.agora - j.troca.t) / 0.45)
      if (k < 1) {
        const de = j.troca.de
        p = { pos: de.pos.clone().lerp(pose.pos, k), q: de.q.clone().slerp(pose.q, k), L: pose.L && de.L ? de.L.clone().lerp(pose.L, k) : pose.L, R: de.R.clone().lerp(pose.R, k) }
      } else j.troca = null
    }
    j.ultima = { pos: p.pos.clone(), q: p.q.clone(), L: p.L?.clone() ?? null, R: p.R.clone() }
    j.taco.position.copy(p.pos)
    j.taco.quaternion.copy(p.q)
    j.taco.visible = true
    j.a.b.alcancar({ L: p.L ? local(p.L) : null, R: local(p.R) })
    if (pose.modo === "tiro" && (!j.troca)) {
      const d = estado.tiro.d
      const g = j.a.giro
      const rot = grupo.rotation.y
      const dm = V(d.x, -0.12, d.z).applyAxisAngle(Y, rot)
      j.a.maos.L = { dedos: dm, polegar: V(-Math.cos(g), -0.3, Math.sin(g)) }
    } else j.a.maos.L = null
  }

  function proximo(t) {
    const j = jogadores[estado.vez]
    estado.tiro = escolher(estado.abertura)
    const d = estado.tiro.d
    estado.saida = saida(branca.x, branca.z, d.x, d.z)
    // the stance: on the line back from the cue ball, just off the rail, facing the shot
    const lugar = V(branca.x - d.x * (estado.saida + 0.13), 0, branca.z - d.z * (estado.saida + 0.13))
    estado.fase = "andando"
    j.a.fazer("mirar_taco")
    j.a.irPara(caminho(deMundo(j.a.pos), lugar).map(local), () => {
      j.a.virarPara(local(V(branca.x, 0, branca.z)))
      estado.base = { x: branca.x, z: branca.z }
      estado.fase = "mirando"
      estado.desde = j.a.agora
    })
    // the other one steps aside only when standing where the shot is played
    const o = jogadores[1 - estado.vez]
    o.a.fazer("em_pe")
    if (deMundo(o.a.pos).distanceTo(lugar) < 1.0) {
      const longe = ponto(param(lugar) + perimetro * sorteio(0.3, 0.42) * (Math.random() < 0.5 ? 1 : -1))
      o.a.irPara(caminho(deMundo(o.a.pos), longe).map(local), () => o.a.fazer(Math.random() < 0.5 ? "conversar" : "em_pe"))
    }
  }

  return {
    nome: "sinuca",
    estado,
    jogadores,
    atualizar(t, dt) {
      const j = jogadores[estado.vez]
      if (estado.fase === "inicio") {
        jogadores.forEach((x, i) => { x.a.pos.copy(local(x.espera)); x.a.virarPara(local(V())); x.a.giro = x.a.giroAlvo; x.a.fazer("em_pe") })
        estado.fase = "pausa"
        estado.desde = t
      } else if (estado.fase === "pausa" && t - estado.desde > 1.2) proximo(t)
      else if (estado.fase === "mirando") {
        // two practice strokes, then the pull back and the stroke
        const td = t - estado.desde
        if (td < 2.2) estado.recuo = 0.05 + 0.05 * Math.sin(td * 4.2)
        else if (td < 2.6) estado.recuo = 0.05 + 0.08 * liso((td - 2.2) / 0.4)
        else if (td < 2.68) estado.recuo = 0.13 * (1 - (td - 2.6) / 0.08)
        else {
          estado.recuo = 0
          branca.vx = estado.tiro.d.x * estado.tiro.v
          branca.vz = estado.tiro.d.z * estado.tiro.v
          estado.caidas = bolas.filter((b) => !b.dentro).length
          estado.fase = "rolando"
          estado.desde = t
          estado.abertura = false
        }
      } else if (estado.fase === "rolando") {
        const td = t - estado.desde
        // the follow-through: the tip on through where the ball was, held there, then up
        estado.recuo = -0.07 * liso(td / 0.12)
        if (td > 0.8 && j.a.clip === "mirar_taco") j.a.fazer("em_pe", 0.4)
        if (parado() && td > 1.0) {
          const caiu = bolas.filter((b) => !b.dentro).length > estado.caidas
          const riscou = !branca.dentro
          if (riscou) { branca.dentro = true; branca.m.visible = branca.s.visible = true; branca.x = -cx / 4; branca.z = 0; branca.vx = branca.vz = 0 }
          const restam = bolas.filter((b) => b.dentro && b !== branca).length
          if (restam <= 2) { arrumar(); estado.abertura = true }
          if (!caiu || riscou) estado.vez = 1 - estado.vez
          if (caiu && !riscou) { j.a.fazer("passinho"); setTimeout(() => j.a.clip === "passinho" && j.a.fazer("em_pe"), 1300) }
          estado.fase = "pausa"
          estado.desde = t + (caiu ? 1.0 : 0)
        }
      }
      // the balls in fixed small steps, so a fast break never tunnels
      const n = Math.ceil(dt / (1 / 240))
      for (let i = 0; i < n; i++) fisica(dt / n)
      desenhar(dt)
      for (const x of jogadores) {
        const noTiro = x === j && (estado.fase === "mirando" || (estado.fase === "rolando" && t - estado.desde < 0.8))
        porTaco(x, noTiro ? { ...poseDoTiro(x), modo: "tiro" } : { ...poseEmPe(x), modo: "em_pe" })
        // bent over the table on the shot, up again after it
        x.curva = (x.curva ?? 0) + ((noTiro ? 0.62 : 0) - (x.curva ?? 0)) * Math.min(1, dt * 4)
        x.a.b.curvar(x.curva)
        x.a.olharPara = local(V(branca.x, 0, branca.z))
        x.a.atualizar(t, dt)
      }
    },
  }
}

// ---------------------------------------------------------------- foosball
function homem(cor, pele) {
  // a foosball man: a head, a body in the team's shirt, legs pressed together into one block, hung on the rod
  const g = new THREE.Group()
  const corpo = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.02), toon(cor))
  corpo.position.y = 0.0
  const cabeca = new THREE.Mesh(new THREE.SphereGeometry(0.014, 12, 10), toon(pele))
  cabeca.position.y = 0.045
  const pernas = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.07, 0.016), toon("#f1ece2"))
  pernas.position.y = -0.062
  const pe = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.016, 0.03), toon("#1b1a1c"))
  pe.position.set(0, -0.092, 0.004)
  g.add(corpo, cabeca, pernas, pe)
  return g
}
const TIMES = { azul: { cor: "#2f4fb8", lado: -1, ataca: 1 }, laranja: { cor: "#e8792f", lado: 1, ataca: -1 } }
const ESPACOS = { 1: [0], 2: [-0.12, 0.12], 3: [-0.19, 0, 0.19], 5: [-0.24, -0.12, 0, 0.12, 0.24] }

const CURVA_PEBOLIM = 0.8
function criarPebolim(grupo, u, atores) {
  const L = u.campo_x, Lz = u.campo_z, piso = u.piso, yH = u.altura_haste, par = u.parede
  const hastes = JSON.parse(u.hastes).map((h, i) => {
    const time = TIMES[h.time]
    const g = new THREE.Group()
    g.position.set(h.x, yH, 0)
    const comp = Lz + 2 * par + 0.34
    const barra = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, comp, 8), toon("#c9ccd2"))
    barra.rotation.x = Math.PI / 2
    const cabo = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.11, 12), toon("#1d1d22"))
    cabo.rotation.x = Math.PI / 2
    cabo.position.z = time.lado * (comp / 2 - 0.055)
    g.add(barra, cabo)
    const giro = new THREE.Group()
    g.add(giro)
    const zs = ESPACOS[h.bonecos]
    const homens = zs.map((z) => { const m = homem(time.cor, i % 2 ? "#e0b48a" : "#c98b5e"); m.position.set(0, -0.0, z); giro.add(m); return m })
    grupo.add(g)
    const folga = Lz / 2 - 0.035 - Math.max(...zs.map(Math.abs))
    return { ...h, time, g, giro, zs, folga: h.bonecos === 1 ? 0.11 : folga, z: 0, ang: 0, chute: 0, cabo, comp }
  })
  const rb = 0.017
  const bola = new THREE.Mesh(new THREE.SphereGeometry(rb, 16, 12), toon("#f4efe2"))
  const sb = sombra(rb * 3)
  grupo.add(bola, sb)
  const placar = { azul: 0, laranja: 0 }
  const B = { x: 0, z: 0, vx: 0, vz: 0, fora: 0, parada: 0 }
  function saque() {
    const lado = Math.random() < 0.5 ? -1 : 1
    B.x = sorteio(-0.03, 0.03); B.z = lado * (Lz / 2 - rb - 0.01); B.vx = sorteio(-0.15, 0.15); B.vz = -lado * sorteio(0.5, 0.8); B.fora = 0
  }
  saque()
  const placa = (() => {
    const c = document.createElement("canvas")
    c.width = 256; c.height = 64
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }))
    s.scale.set(0.5, 0.125, 1)
    s.position.set(0, 1.25, 0)
    s.visible = false
    grupo.add(s)
    return { s, c, t }
  })()
  function mostrarPlacar(t) {
    const g = placa.c.getContext("2d")
    g.clearRect(0, 0, 256, 64)
    g.fillStyle = "#14213dd9"
    g.beginPath(); g.roundRect(4, 4, 248, 56, 14); g.fill()
    g.font = "bold 34px system-ui, sans-serif"; g.textBaseline = "middle"; g.textAlign = "center"
    g.fillStyle = "#7d95ff"; g.fillText(String(placar.azul), 70, 34)
    g.fillStyle = "#fffdf8"; g.fillText("×", 128, 33)
    g.fillStyle = "#f4a065"; g.fillText(String(placar.laranja), 186, 34)
    placa.t.needsUpdate = true
    placa.s.visible = true
    placa.ate = t + 2.6
  }
  const jogadores = atores.map((a, i) => {
    const time = i === 0 ? TIMES.azul : TIMES.laranja
    return { a, time, nome: i === 0 ? "azul" : "laranja", x: 0, zona: "def", maos: { L: null, R: null }, segura: [] }
  })
  let iniciado = false
  return {
    nome: "pebolim",
    jogadores,
    grupo,
    atualizar(t, dt) {
      if (!iniciado) {
        for (const j of jogadores) {
          j.a.pos.copy(grupo.localToWorld(V(0, 0, j.time.lado * (Lz / 2 + par + 0.17))))
          j.a.giro = j.a.giroAlvo = angulo(V(0, 0, -j.time.lado).transformDirection(grupo.matrixWorld))
          j.a.fazer("debrucado", 0)
        }
        iniciado = true
      }
      const n = Math.ceil(dt / (1 / 240))
      for (let i = 0; i < n; i++) passo(t, dt / n)
      bola.position.set(B.x, piso + rb - Math.min(0.03, B.fora * 0.1), B.z)
      bola.visible = B.fora < 0.5
      sb.position.set(B.x + 0.004, piso + 0.002, B.z + 0.003)
      sb.visible = B.fora === 0
      for (const h of hastes) {
        h.g.position.z = h.z
        h.giro.rotation.z = h.ang
      }
      if (placa.s.visible && t > placa.ate) placa.s.visible = false
      // the players, as one plays it alone: the keeper and the defence in hand while the ball is in their own third,
      // the midfield and the attack once it's past; the hands travel between handles in an arc, the body behind them
      const cabo = (h) => V(h.x, yH + 0.014, h.z + h.time.lado * (h.comp / 2 - 0.055 + 0.012)) // the wrist, on the grip
      for (const j of jogadores) {
        const frente = B.x * j.time.ataca // the ball's place along the table from their side (−: at their goal)
        if (j.zona === "def" && frente > -0.05) j.zona = "ata"
        else if (j.zona === "ata" && frente < -0.16) j.zona = "def"
        const meus = hastes.filter((h) => h.time === j.time).sort((a, b) => (a.x - b.x) * j.time.ataca) // own goal first
        j.segura = j.zona === "def" ? [meus[0], meus[1]] : [meus[2], meus[3]]
        const alvoX = (j.segura[0].x + j.segura[1].x) / 2
        j.x += (alvoX - j.x) * Math.min(1, dt * 3)
        j.a.pos.copy(grupo.localToWorld(V(j.x, 0, j.time.lado * (Lz / 2 + par + 0.17))))
        // facing the table their left hand is at +x for blue (looking +z), at −x for orange
        const [esq, dir] = (j.time.lado < 0) === (j.segura[0].x > j.segura[1].x) ? j.segura : [j.segura[1], j.segura[0]]
        for (const [lado, h] of [["L", esq], ["R", dir]]) {
          const alvo = cabo(h)
          // a kick twists the wrist: the hand dips and comes back with the rod
          if (h.chute > 0) alvo.y += -0.012 * Math.sin(Math.min(1, h.chute / 0.46) * Math.PI)
          const m = j.maos[lado] ?? (j.maos[lado] = { p: alvo.clone(), de: alvo.clone(), para: h, t: 1 })
          if (m.para !== h) { m.de = m.p.clone(); m.para = h; m.t = 0 }
          m.t = Math.min(1, m.t + dt / 0.28)
          const k = liso(m.t)
          m.p.lerpVectors(m.de, alvo, k)
          m.p.y += Math.sin(k * Math.PI) * 0.06 * Math.min(1, m.de.distanceTo(alvo) / 0.15)
        }
        j.a.b.alcancar({ L: grupo.localToWorld(j.maos.L.p.clone()), R: grupo.localToWorld(j.maos.R.p.clone()) })
        // bent over the table to the handles (a guest's arms are short), up for a goal's dance or sulk
        j.curva = (j.curva ?? 0) + ((j.a.tocando === "debrucado" ? CURVA_PEBOLIM : 0) - (j.curva ?? 0)) * Math.min(1, dt * 4)
        j.a.b.curvar(j.curva)
        j.a.olharPara = grupo.localToWorld(V(B.x, 0, B.z))
        j.a.atualizar(t, dt)
      }
    },
  }
  function passo(t, dt) {
    if (B.fora > 0) {
      B.fora += dt
      if (B.fora > 1.6) saque()
      return
    }
    // the rods in someone's hands: the man nearest the ball slides across to it, the rest of the rod with him; the
    // others stay where they were left
    const nasMaos = new Set(jogadores.flatMap((j) => j.segura))
    for (const h of hastes) {
      if (!nasMaos.has(h)) continue
      const perto = h.zs.reduce((m, z) => (Math.abs(B.z - (z + h.z)) < Math.abs(B.z - (m + h.z)) ? z : m), h.zs[0])
      const alvo = Math.max(-h.folga, Math.min(h.folga, B.z - perto))
      const vmax = Math.abs(B.x - h.x) < 0.3 ? 1.3 : 0.6
      h.z += Math.max(-vmax * dt, Math.min(vmax * dt, alvo - h.z))
    }
    for (const h of hastes) {
      // a kick: swung back then through; at rest the men hang straight down
      if (h.chute > 0) {
        h.chute += dt
        const k = h.chute
        h.ang = h.time.ataca * (k < 0.08 ? -1.1 * (k / 0.08) : k < 0.16 ? -1.1 + 2.0 * ((k - 0.08) / 0.08) : 0.9 * (1 - liso((k - 0.16) / 0.3)))
        if (k > 0.46) { h.chute = 0; h.ang = 0 }
      }
    }
    const v = Math.hypot(B.vx, B.vz)
    if (v > 0) { const nv = Math.max(0, v - 0.18 * dt); B.vx *= nv / v; B.vz *= nv / v }
    B.x += B.vx * dt
    B.z += B.vz * dt
    if (Math.abs(B.z) > Lz / 2 - rb) { B.z = Math.sign(B.z) * (Lz / 2 - rb); B.vz *= -0.8 }
    if (Math.abs(B.x) > L / 2 - rb) {
      if (Math.abs(B.z) < 0.095) {
        const marcou = B.x > 0 ? "azul" : "laranja"
        placar[marcou]++
        B.fora = 0.001
        mostrarPlacar(t)
        const j = jogadores.find((x) => x.nome === marcou), o = jogadores.find((x) => x.nome !== marcou)
        j.a.fazer("passinho", 0.2)
        o.a.fazer("emburrado", 0.2)
        setTimeout(() => { j.a.fazer("debrucado"); o.a.fazer("debrucado") }, 1500)
        return
      }
      B.x = Math.sign(B.x) * (L / 2 - rb)
      B.vx *= -0.8
    }
    // the men: a block, and a kick when the ball comes within the feet of a man hanging down
    for (const h of hastes) {
      if (Math.abs(B.x - h.x) > rb + 0.016) continue
      for (const z0 of h.zs) {
        const z = z0 + h.z
        if (Math.abs(B.z - z) > rb + 0.014) continue
        if (Math.abs(h.ang) > 0.8 && h.chute === 0) continue // swung up: the ball goes under
        const sentido = h.time.ataca
        // behind the man (between him and his own goal) it's only blocked, back the way it came
        if ((B.x - h.x) * sentido < 0) {
          B.vx = -sentido * Math.max(0.1, Math.abs(B.vx) * 0.5)
          B.x = h.x - sentido * (rb + 0.017)
          continue
        }
        if (h.chute === 0 && nasMaos.has(h) && Math.random() < 0.8) {
          h.chute = 0.001
          const alvoZ = sorteio(-0.12, 0.12)
          const vel = sorteio(1.3, 2.6)
          const dx = sentido * L, dz = alvoZ - B.z
          const dl = Math.hypot(dx, dz)
          B.vx = (dx / dl) * vel
          B.vz = (dz / dl) * vel + sorteio(-0.25, 0.25)
        } else {
          B.vx = sentido * Math.abs(B.vx) * 0.6 + sentido * 0.15
          B.vz += sorteio(-0.2, 0.2)
        }
        B.x = h.x + sentido * (rb + 0.017)
      }
    }
    if (v < 0.04) {
      B.parada += dt
      if (B.parada > 1.2) { B.vx = sorteio(-0.5, 0.5); B.vz = sorteio(-0.5, 0.5); B.parada = 0 }
    } else B.parada = 0
  }
}

// ---------------------------------------------------------------- table tennis
function raquete() {
  const g = new THREE.Group()
  const cabo = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.07, 10), toon("#c98b55"))
  cabo.position.y = 0.0
  const face = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.008, 24), toon("#c0392b"))
  face.rotation.z = Math.PI / 2
  face.position.y = 0.085
  const verso = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.004, 24), toon("#1b1a1c"))
  verso.rotation.z = Math.PI / 2
  verso.position.set(-0.006, 0.085, 0)
  g.add(cabo, face, verso)
  return g
}
function criarPingpong(grupo, u, atores) {
  const L = u.campo_x, Lz = u.campo_z, h = u.altura
  const rb = 0.014
  const bola = new THREE.Mesh(new THREE.SphereGeometry(rb, 12, 10), toon("#f7f3e8"))
  const sb = sombra(rb * 4)
  grupo.add(bola, sb)
  const X = L / 2 + 0.62 // the players' distance from the net: the swing meets the ball past the table's end
  const jogadores = atores.map((a, i) => ({ a, lado: i ? 1 : -1, z: 0, zAlvo: 0, raq: raquete(), batida: -1, fim: 0 }))
  // the bat in the right hand. Where the swing meets the ball (when into the clip its face is furthest forward, and
  // where it is then from their feet) is learnt from their own swings as they play: a first guess, then each swing
  // measured, so the ball goes to the very bat
  const naMao = (j, b) => {
    const r = b.raiz
    const mao = r.getObjectByName("J_Bip_R_Hand")
    mao.add(j.raq)
    r.updateMatrixWorld(true)
    const s = mao.getWorldScale(V())
    j.raq.scale.set(1 / s.x, 1 / s.y, 1 / s.z)
  }
  for (const j of jogadores) {
    naMao(j, j.a.b)
    j.a.aoTrocar = (novo) => {
      naMao(j, novo)
      j.swing = null
      j.a.fazer("pronto", 0)
    }
    j.face = j.raq.children[1]
    j.contato = 0.42
    j.off = V(-0.12, 0.95, 0.3)
    j.swing = null
    j.a.fazer("pronto", 0)
  }
  const giroDe = (j) => (j.lado < 0 ? Math.PI / 2 : -Math.PI / 2) // facing the net
  // the bat's face now, in the table's frame and from the player's feet in their own frame
  const faceAgora = (j) => grupo.worldToLocal(j.face.getWorldPosition(V()))
  const doCorpo = (j, p) => p.clone().sub(V(j.lado * X, 0, j.z)).applyAxisAngle(V(0, 1, 0), -giroDe(j))
  // where a player's bat meets the ball, in the table's frame, standing at z
  const naRaquete = (j, z) => V(j.lado * X, 0, z).add(j.off.clone().applyAxisAngle(V(0, 1, 0), giroDe(j)))
  const R = { fase: "inicio", de: V(), quique: V(), ate: V(), t0: 0, t1: 0, t2: 0, golpes: 0, limite: 6, quem: 0 }
  function golpe(t, quem, saque) {
    const j = jogadores[quem], o = jogadores[1 - quem]
    R.quem = quem
    R.de.copy(saque ? naRaquete(j, j.z) : faceAgora(j))
    const erra = R.golpes >= R.limite
    // the bounce on the other half, then on to where the other one's bat will be
    const qz = sorteio(-0.42, 0.42)
    R.quique.set(-j.lado * sorteio(0.3, 0.8), h + rb, qz)
    if (erra && Math.random() < 0.5) R.quique.x = -j.lado * sorteio(L / 2 + 0.05, L / 2 + 0.3) // long: off the end
    const chegaZ = Math.max(-0.6, Math.min(0.6, qz * 1.3 + sorteio(-0.1, 0.1)))
    // they step so their bat, not their body, is where it comes
    o.zAlvo = chegaZ - naRaquete(o, 0).z
    R.ate.copy(naRaquete(o, o.zAlvo))
    R.t0 = t
    R.t1 = t + (saque ? 0.6 : sorteio(0.42, 0.52))
    R.t2 = R.t1 + 0.36
    R.erra = erra
    R.fimErro = null
    R.fase = "voando"
    R.golpes++
    // the receiver's swing starts so the bat is furthest forward as the ball arrives
    if (!erra) o.batida = R.t2 - o.contato
  }
  const noAr = (a, b, k, alto) => V(a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k + 4 * alto * k * (1 - k), a.z + (b.z - a.z) * k)
  let iniciado = false
  return {
    nome: "pingpong",
    jogadores,
    estado: R,
    atualizar(t, dt) {
      if (!iniciado) {
        for (const j of jogadores) {
          j.a.pos.copy(grupo.localToWorld(V(j.lado * X, 0, 0)))
          j.a.giro = j.a.giroAlvo = giroDe(j) + grupo.rotation.y
        }
        iniciado = true
        R.fase = "pausa"
        R.t0 = t
      }
      if (R.fase === "pausa" && t - R.t0 > 1.2) {
        R.golpes = 0
        R.limite = Math.floor(sorteio(3, 11))
        const j = jogadores[R.quem]
        j.batida = t + 0.35 // the toss first
        R.fase = "sacando"
        R.t0 = t
      }
      let p = null
      if (R.fase === "sacando") {
        // the toss: up from the free hand's side and down onto where the bat will meet it
        const j = jogadores[R.quem]
        const alvo = naRaquete(j, j.z)
        const T = 0.35 + j.contato
        const k = Math.min(1, (t - R.t0) / T)
        p = alvo.clone().add(V(0, 0.22 * Math.sin(k * Math.PI) - 0.08 * (1 - k), 0))
        if (k >= 1) golpe(t, R.quem, true)
      }
      if (R.fase === "voando") {
        if (t < R.t1) p = noAr(R.de, R.quique, (t - R.t0) / (R.t1 - R.t0), 0.2)
        else if (R.erra && Math.abs(R.quique.x) > L / 2) {
          R.fase = "caindo"; R.t0 = t; R.cai0 = R.quique.clone(); R.cai = V(R.quique.x * 1.6, rb, R.quique.z * 1.3)
        } else if (t < R.t2) {
          // the last stretch homes in on the receiver's bat as it really swings, so they meet whatever the clip does
          const k = (t - R.t1) / (R.t2 - R.t1)
          if (!R.erra) R.ate.lerp(faceAgora(jogadores[1 - R.quem]), liso(Math.min(1, k * 1.4)))
          const fim = R.erra ? (R.fimErro ??= V(R.ate.x * 1.5, h + 0.1, R.ate.z + sorteio(-0.2, 0.2))) : R.ate
          p = noAr(R.quique, fim, k, 0.14)
        } else if (R.erra) {
          R.fase = "caindo"; R.t0 = t; R.cai0 = V(R.ate.x * 1.5, h + 0.1, R.ate.z); R.cai = V(R.ate.x * 1.9, rb, R.ate.z)
        } else golpe(t, 1 - R.quem, false)
      }
      if (R.fase === "caindo") {
        const k = (t - R.t0) / 0.5
        const fim = R.cai.clone().multiplyScalar(1.15).setY(rb)
        p = k < 1 ? noAr(R.cai0, R.cai, k, 0.05) : t - R.t0 < 1 ? noAr(R.cai, fim, (t - R.t0 - 0.5) / 0.5, 0.08) : fim
        if (t - R.t0 > 1.8) {
          // whoever missed sulks, the other dances; the one who won the point serves
          jogadores[1 - R.quem].a.fazer("emburrado", 0.2)
          jogadores[R.quem].a.fazer("passinho", 0.2)
          setTimeout(() => { for (const j of jogadores) j.a.fazer("pronto") }, 1400)
          R.fase = "pausa"
          R.t0 = t + 1.2
          for (const j of jogadores) j.zAlvo = 0
        }
      }
      if (p) {
        bola.position.copy(p)
        sb.position.set(p.x, Math.abs(p.x) < L / 2 && Math.abs(p.z) < Lz / 2 ? h + 0.002 : 0.004, p.z)
        sb.material.opacity = Math.max(0.2, 1 - (p.y - h) * 2)
      }
      for (const j of jogadores) {
        // side-steps along the end to where their bat will meet the ball
        j.z += Math.max(-1.6 * dt, Math.min(1.6 * dt, j.zAlvo - j.z))
        j.a.pos.copy(grupo.localToWorld(V(j.lado * X, 0, j.z)))
        if (j.batida >= 0 && t >= j.batida) {
          j.batida = -1
          j.a.deNovo("raquetada", 0.06)
          j.fim = t + (j.a.b.duracao("raquetada") || 1) * 0.75
          j.swing = { t0: t, melhor: null }
        }
        if (j.fim && t > j.fim) {
          j.fim = 0
          j.a.fazer("pronto", 0.25)
          // what this swing taught: when and where the bat was furthest forward
          const m = j.swing?.melhor
          if (m) { j.contato += (m.t - j.contato) * 0.7; j.off.lerp(m.p, 0.7) }
          j.swing = null
        }
        j.a.olharPara = grupo.localToWorld(bola.position.clone())
        j.a.atualizar(t, dt)
        if (j.swing) {
          const p = doCorpo(j, faceAgora(j))
          // furthest forward while above the table (the swing's low sweep doesn't count)
          if (p.y > h + 0.1 && (!j.swing.melhor || p.z > j.swing.melhor.p.z)) j.swing.melhor = { t: t - j.swing.t0, p }
        }
      }
    },
  }
}

// ---------------------------------------------------------------- truco
const NAIPES = [["♠", "#16161a"], ["♥", "#c0392b"], ["♦", "#c0392b"], ["♣", "#16161a"]]
const VALORES = ["4", "5", "6", "7", "Q", "J", "K", "A", "2", "3"] // truco's order, weakest first
function texturasDeCartas() {
  const W = 128, H = 180
  const frente = new Map()
  const face = (valor, naipe, cor) => {
    const c = document.createElement("canvas")
    c.width = W; c.height = H
    const g = c.getContext("2d")
    g.fillStyle = "#fbf8f1"
    g.beginPath(); g.roundRect(2, 2, W - 4, H - 4, 12); g.fill()
    g.strokeStyle = "#d6cfc0"; g.lineWidth = 3; g.stroke()
    g.fillStyle = cor
    g.textAlign = "center"; g.textBaseline = "middle"
    g.font = "bold 30px Georgia, serif"
    g.fillText(valor, 22, 26)
    g.font = "24px serif"
    g.fillText(naipe, 22, 54)
    g.save(); g.translate(W - 22, H - 26); g.rotate(Math.PI)
    g.font = "bold 30px Georgia, serif"; g.fillText(valor, 0, 0)
    g.font = "24px serif"; g.fillText(naipe, 0, -28)
    g.restore()
    g.font = valor.match(/[QJK]/) ? "bold 64px Georgia, serif" : "72px serif"
    g.fillText(valor.match(/[QJK]/) ? valor : naipe, W / 2, H / 2 + 4)
    if (valor.match(/[QJK]/)) { g.font = "30px serif"; g.fillText(naipe, W / 2, H / 2 + 50) }
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    t.anisotropy = 4
    return t
  }
  for (const v of VALORES) for (const [n, cor] of NAIPES) frente.set(v + n, face(v, n, cor))
  // the back: Klein with a gold lattice and the Σ
  const c = document.createElement("canvas")
  c.width = W; c.height = H
  const g = c.getContext("2d")
  g.fillStyle = "#fbf8f1"; g.beginPath(); g.roundRect(2, 2, W - 4, H - 4, 12); g.fill()
  g.fillStyle = "#2f4fb8"; g.beginPath(); g.roundRect(10, 10, W - 20, H - 20, 8); g.fill()
  g.save(); g.beginPath(); g.roundRect(10, 10, W - 20, H - 20, 8); g.clip()
  g.strokeStyle = "#e8b33a88"; g.lineWidth = 2
  for (let i = -H; i < W + H; i += 16) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + H, H); g.stroke(); g.beginPath(); g.moveTo(i, H); g.lineTo(i + H, 0); g.stroke() }
  g.restore()
  g.fillStyle = "#2f4fb8"; g.beginPath(); g.arc(W / 2, H / 2, 26, 0, Math.PI * 2); g.fill()
  g.fillStyle = "#e8b33a"; g.font = "bold 40px Georgia, serif"; g.textAlign = "center"; g.textBaseline = "middle"
  g.fillText("Σ", W / 2, H / 2 + 2)
  const verso = new THREE.CanvasTexture(c)
  verso.colorSpace = THREE.SRGBColorSpace
  verso.anisotropy = 4
  return { frente, verso }
}

function criarTruco(grupo, u, sentados, cena) {
  // `sentados`: the guests on the four chairs round it, each { b, giro } (their place round the table)
  const h = u.altura, raio = u.raio
  const TAM = [0.07, 0.098]
  const tex = texturasDeCartas()
  const geo = new THREE.PlaneGeometry(TAM[0], TAM[1])
  const matVerso = new THREE.MeshBasicMaterial({ map: tex.verso, transparent: true, alphaTest: 0.3 })
  const baralho = []
  for (const v of VALORES) for (const [n] of NAIPES) {
    const g = new THREE.Group()
    const f = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex.frente.get(v + n), transparent: true, alphaTest: 0.3 }))
    const c = new THREE.Mesh(geo, matVerso)
    c.rotation.y = Math.PI
    g.add(f, c)
    g.visible = false
    cena.add(g)
    baralho.push({ g, v, n, forca: VALORES.indexOf(v), de: null, para: null, t0: 0, dur: 0 })
  }
  // each player's angle round the table (from the table's centre to them), in order round it
  const centro = grupo.localToWorld(V(0, h, 0))
  const lugares = sentados.map((s) => {
    const p = s.b.raiz.position
    return { ...s, ang: Math.atan2(p.x - centro.x, p.z - centro.z), mao: [] }
  }).sort((a, b) => a.ang - b.ang)
  // on the felt, whose top is 4 mm over the wooden ring (the mark's height), each card a hair over the one under it
  const naMesa = (ang, d, alto = 0.0015) => V(centro.x + Math.sin(ang) * d, h + 0.0055 + alto, centro.z + Math.cos(ang) * d)
  const deitada = (ang, cima) => new THREE.Quaternion().setFromEuler(new THREE.Euler(cima ? -Math.PI / 2 : Math.PI / 2, 0, 0)).premultiply(new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), ang + Math.PI))
  // cards fly from a pose to a pose
  function mover(c, pos, q, t, dur, arco = 0.06) {
    c.de = { pos: c.g.position.clone(), q: c.g.quaternion.clone() }
    c.para = { pos, q }
    c.t0 = t; c.dur = dur; c.arco = arco
    c.g.visible = true
  }
  // the hand: fanned in front of the chest, faces towards the player
  function poseNaMao(l, i, n) {
    const b = l.b
    const cab = b.osso("cabeca", V()) ?? l.b.raiz.position.clone()
    const fr = V(-Math.sin(l.ang), 0, -Math.cos(l.ang)) // towards the table
    const lado = V(Math.cos(l.ang), 0, -Math.sin(l.ang))
    const k = n > 1 ? i / (n - 1) - 0.5 : 0
    const pos = cab.clone().addScaledVector(fr, 0.2).add(V(0, -0.2 + Math.abs(k) * -0.01, 0)).addScaledVector(lado, k * 0.05).addScaledVector(fr, i * 0.002)
    const q = new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), l.ang) // the face to the player
    q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), -k * 0.6))
    q.premultiply(new THREE.Quaternion().setFromAxisAngle(lado, -0.35))
    return { pos, q }
  }
  const S = { fase: "inicio", desde: 0, dealer: 0, fila: [], vez: 0, rodada: [], vazas: 0, monte: [], fala: null }
  // a balloon over a player: "Truco!", "Seis!", "Desce!"
  const balao = (() => {
    const c = document.createElement("canvas")
    c.width = 256; c.height = 96
    const t = new THREE.CanvasTexture(c)
    t.colorSpace = THREE.SRGBColorSpace
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }))
    s.scale.set(0.34, 0.13, 1)
    s.visible = false
    s.renderOrder = 5
    cena.add(s)
    return { s, c, t, ate: 0 }
  })()
  function falar(l, texto, t) {
    const g = balao.c.getContext("2d")
    g.clearRect(0, 0, 256, 96)
    g.fillStyle = "#fffdf8"; g.strokeStyle = "#14213d"; g.lineWidth = 5
    g.beginPath(); g.roundRect(6, 6, 244, 66, 22); g.fill(); g.stroke()
    g.beginPath(); g.moveTo(110, 70); g.lineTo(128, 92); g.lineTo(140, 70); g.fill()
    g.fillStyle = "#14213d"; g.font = "bold 40px system-ui, sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"
    g.fillText(texto, 128, 40)
    balao.t.needsUpdate = true
    const p = l.b.osso("cabeca", V()) ?? l.b.raiz.position
    balao.s.position.copy(p).add(V(0, 0.5, 0))
    balao.s.visible = true
    balao.ate = t + 1.6
  }
  function embaralhar() {
    for (let i = baralho.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [baralho[i], baralho[j]] = [baralho[j], baralho[i]] }
  }
  function distribuir(t) {
    embaralhar()
    for (const c of baralho) { c.g.visible = false; c.para = null }
    const d = lugares[S.dealer]
    const monte = naMesa(d.ang, raio * 0.55, 0.004)
    let k = 0
    S.fila = []
    for (let volta = 0; volta < 3; volta++)
      for (let i = 1; i <= 4; i++) {
        const l = lugares[(S.dealer + i) % 4]
        const c = baralho[k++]
        c.g.position.copy(monte)
        c.g.quaternion.copy(deitada(d.ang, false))
        c.g.visible = true
        l.mao.push(c)
        S.fila.push({ c, quando: t + 0.3 + (volta * 4 + i) * 0.22, pos: naMesa(l.ang, raio * 0.62, 0.002 + volta * 0.001), q: deitada(l.ang + sorteio(-0.2, 0.2), false) })
      }
    // the vira, face up beside the deck
    S.vira = baralho[k++]
    S.vira.g.position.copy(monte)
    S.vira.g.quaternion.copy(deitada(d.ang, false))
    S.vira.g.visible = true
    S.fila.push({ c: S.vira, quando: t + 0.3 + 13 * 0.22, pos: naMesa(d.ang + 0.6, raio * 0.3, 0.002), q: deitada(d.ang + 0.6 + 0.3, true) })
    // the rest of the deck, face down by the dealer
    S.resto = baralho.slice(k)
    S.resto.forEach((c, i) => { c.g.position.copy(monte).add(V(0, i * 0.0006, 0)); c.g.quaternion.copy(deitada(d.ang, false)); c.g.visible = true })
    S.fase = "dando"
    S.desde = t
  }
  return {
    nome: "cartas",
    atualizar(t, dt) {
      if (S.fase === "inicio") { if (t > 1.5) distribuir(t); return seguir(t) }
      if (S.fase === "dando" && !S.fila.length && t - S.desde > 3.8) {
        // pick up the hands
        for (const l of lugares) l.mao.forEach((c, i) => { const p = poseNaMao(l, i, l.mao.length); mover(c, p.pos, p.q, t + i * 0.08, 0.4, 0.04) })
        S.fase = "pensando"; S.desde = t; S.vez = (S.dealer + 1) % 4; S.rodada = []; S.vazas = 0
      } else if (S.fase === "pensando" && t - S.desde > sorteio(0.9, 1.6)) {
        const l = lugares[S.vez]
        if (S.rodada.length === 0 && S.vazas === 0 && Math.random() < 0.3) falar(l, ["Truco!", "Seis!", "Truco, ladrão!"][Math.floor(Math.random() * 3)], t)
        // a card from the hand onto the table in front of them, face up
        const c = l.mao.splice(Math.floor(Math.random() * l.mao.length), 1)[0]
        mover(c, naMesa(l.ang, raio * 0.4, 0.003 + S.rodada.length * 0.001), deitada(l.ang + sorteio(-0.25, 0.25), true), t, 0.35, 0.08)
        S.rodada.push({ c, l })
        l.mao.forEach((x, i) => { const p = poseNaMao(l, i, l.mao.length); mover(x, p.pos, p.q, t, 0.25, 0.01) })
        S.vez = (S.vez + 1) % 4
        S.desde = t
        if (S.rodada.length === 4) S.fase = "vaza"
      } else if (S.fase === "vaza" && t - S.desde > 1.6) {
        // the strongest takes the trick: the four slide to their side, face down, between their chips
        const ganha = S.rodada.reduce((a, b) => (b.c.forca > a.c.forca ? b : a))
        S.rodada.forEach(({ c }, i) => mover(c, naMesa(ganha.l.ang + 0.3, raio * 0.74, 0.003 + S.vazas * 0.004 + i * 0.001), deitada(ganha.l.ang + 0.3 + i * 0.04, false), t + i * 0.05, 0.45, 0.03))
        if (Math.random() < 0.4) falar(ganha.l, ["É nóis!", "Toma!", "Zap!"][Math.floor(Math.random() * 3)], t)
        S.vazas++
        S.rodada = []
        S.vez = lugares.indexOf(ganha.l)
        S.desde = t
        S.fase = S.vazas < 3 ? "pensando" : "recolhe"
      } else if (S.fase === "recolhe" && t - S.desde > 1.8) {
        S.dealer = (S.dealer + 1) % 4
        for (const l of lugares) l.mao = []
        distribuir(t)
      }
      seguir(t)
      if (balao.s.visible && t > balao.ate) balao.s.visible = false
      // the hands on the fan: both hands under it
      for (const l of lugares) {
        if (l.mao.length && S.fase !== "dando") {
          const p = poseNaMao(l, (l.mao.length - 1) / 2, l.mao.length).pos
          const lado = V(Math.cos(l.ang), 0, -Math.sin(l.ang))
          l.b.alcancar({ L: p.clone().addScaledVector(lado, 0.035).add(V(0, -0.035, 0)), R: p.clone().addScaledVector(lado, -0.035).add(V(0, -0.035, 0)) })
        } else l.b.alcancar({})
      }
    },
  }
  function seguir(t) {
    while (S.fila.length && t >= S.fila[0].quando) {
      const f = S.fila.shift()
      mover(f.c, f.pos, f.q, t, 0.3, 0.05)
    }
    for (const c of baralho) {
      if (!c.para) continue
      const k = liso((t - c.t0) / c.dur)
      if (t < c.t0) continue
      c.g.position.lerpVectors(c.de.pos, c.para.pos, k).add(V(0, Math.sin(k * Math.PI) * c.arco, 0))
      c.g.quaternion.slerpQuaternions(c.de.q, c.para.q, k)
      if (k >= 1) c.para = null
    }
    // the cards in a hand follow its owner's breathing
    for (const l of lugares) {
      if (S.fase === "dando") continue
      l.mao.forEach((c, i) => {
        if (c.para) return
        const p = poseNaMao(l, i, l.mao.length)
        c.g.position.copy(p.pos)
        c.g.quaternion.copy(p.q)
      })
    }
  }
}

const CLIPES = ["em_pe", "andar", "debrucado", "mirar_taco", "pronto", "raquetada", "passinho", "emburrado", "conversar"]

/**
 * The games on a room's marks: `marcas` (Object3D with userData.tipo), `pedir(n)` gives n new guests (vivo.js) already
 * in the scene, `sentados` the seated ones ({ b, marca }) for the card table. Returns { atualizar(t, dt) }.
 */
export function criarJogos(cena, marcas, { pedir, sentados = [] }) {
  const jogos = []
  for (const m of marcas) {
    const u = m.userData
    const fazer = { sinuca: criarSinuca, pebolim: criarPebolim, pingpong: criarPingpong }[u.tipo]
    const grupo = new THREE.Group()
    const p = m.getWorldPosition(V())
    grupo.position.set(p.x, 0, p.z)
    grupo.rotation.y = new THREE.Euler().setFromQuaternion(m.getWorldQuaternion(new THREE.Quaternion()), "YXZ").y
    cena.add(grupo)
    grupo.updateMatrixWorld(true)
    if (fazer) {
      const atores = pedir(2).map(atorDe)
      Promise.all(atores.map((a) => a.b.pronto)).then(() => {
        for (const a of atores) { a.medir(CLIPES); a.tocar("em_pe", 0) }
        const jogo = fazer(grupo, u, atores)
        jogo.vagas = atores
        jogos.push(jogo)
      })
    } else if (u.tipo === "cartas") {
      const perto = sentados.filter((s) => s.b.raiz.position.distanceTo(V(p.x, s.b.raiz.position.y, p.z)) < 1.2)
      if (perto.length >= 2) jogos.push(criarTruco(grupo, u, perto, cena))
    }
  }
  let antes = null
  return {
    jogos,
    atualizar(t) {
      const dt = antes == null ? 0 : Math.min(0.05, t - antes)
      antes = t
      for (const j of jogos) j.atualizar(t, dt)
    },
  }
}

// ---------------------------------------------------------------- a drink or a bite in hand
// The guests drink and eat with UAL's Consume (the left hand to the mouth, 1.33 s). Looped, with nothing in the hand,
// it read as a fist pump: so a glass (or a slice of pizza, a coxinha, a pão de queijo) in the left palm, upright,
// tipping to the mouth as the hand comes up, and a sip or a bite only now and then, held between. Food gets smaller
// with each bite (`morder`) and comes back whole (`nova`).
const BEBIDAS = [
  { liquido: "#e2a12b", espuma: "#f6efdc", r: 0.05, alto: 0.15 }, // a beer
  { liquido: "#f08a3c", r: 0.04, alto: 0.18 }, // a long drink
  { liquido: "#dfe9b8", r: 0.047, alto: 0.11, limao: true }, // a caipirinha
]
const COMIDAS = ["fatia", "coxinha", "pao_de_queijo"]
function fazerBebida(tipo) {
  const g = new THREE.Group()
  const vidro = new THREE.Mesh(new THREE.CylinderGeometry(tipo.r, tipo.r * 0.86, tipo.alto, 16, 1, true), new THREE.MeshBasicMaterial({ color: "#e8f4f6", transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }))
  vidro.position.y = tipo.alto / 2
  const liq = new THREE.Mesh(new THREE.CylinderGeometry(tipo.r * 0.92, tipo.r * 0.8, tipo.alto * 0.72, 16), toon(tipo.liquido))
  liq.position.y = tipo.alto * 0.37
  g.add(liq, vidro)
  if (tipo.espuma) {
    const e = new THREE.Mesh(new THREE.CylinderGeometry(tipo.r * 0.95, tipo.r * 0.92, tipo.alto * 0.16, 16), toon(tipo.espuma))
    e.position.y = tipo.alto * 0.8
    g.add(e)
  }
  if (tipo.limao) {
    const l = new THREE.Mesh(new THREE.SphereGeometry(tipo.r * 0.45, 10, 8), toon("#6fb33a"))
    l.position.set(tipo.r * 0.3, tipo.alto * 0.62, 0)
    g.add(l)
  }
  return { g, alto: tipo.alto }
}
// a slice of pizza standing on its crust, the tip up (tipped to the mouth as it's eaten)
export function fatiaDePizza(raio = 0.17, sabor = 0) {
  const g = new THREE.Group()
  const ang = Math.PI / 4
  const massa = new THREE.Mesh(new THREE.CircleGeometry(raio, 10, Math.PI / 2 - ang / 2, ang), new THREE.MeshLambertMaterial({ color: "#f2c45a", side: THREE.DoubleSide }))
  const borda = new THREE.Mesh(new THREE.TorusGeometry(raio, 0.012, 6, 10, ang), toon("#c98a4a"))
  borda.rotation.z = Math.PI / 2 - ang / 2
  g.add(massa, borda)
  const cobertura = sabor % 2 ? "#3f7d4e" : "#b2271c"
  for (let i = 0; i < 4; i++) {
    const d = raio * (0.3 + i * 0.17), a = Math.PI / 2 + (i % 2 ? 0.12 : -0.12)
    const p = new THREE.Mesh(new THREE.CircleGeometry(raio * 0.12, 10), new THREE.MeshLambertMaterial({ color: cobertura, side: THREE.DoubleSide }))
    p.position.set(Math.cos(a) * d, Math.sin(a) * d, 0.002)
    g.add(p)
  }
  return g
}
function fazerComida(oque, sabor) {
  const g = new THREE.Group()
  let alto
  if (oque === "fatia") {
    // facing forward, so it reads from the front (edge-on it was a stick)
    const f = fatiaDePizza(0.17, sabor)
    f.position.y = -0.03
    g.add(f)
    alto = 0.14
  } else if (oque === "coxinha") {
    const c = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), toon("#d08a3a"))
    c.scale.set(1, 1.5, 1)
    c.position.y = 0.06
    const ponta = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.07, 12), toon("#d08a3a"))
    ponta.position.y = 0.12
    g.add(c, ponta)
    alto = 0.15
  } else {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), toon("#f0c46a"))
    p.scale.set(1, 0.85, 1)
    p.position.y = 0.04
    g.add(p)
    alto = 0.08
  }
  return { g, alto }
}
// `oque`: "bebida" (by login, one of three), "comida" (a slice, a coxinha or a pão de queijo, by login too) or one
// of those by name ("fatia", "coxinha", "pao_de_queijo")
export function criarNaMao(cena, quem, login = "", oque = "bebida") {
  // \`quem\`: a character, or a game's guest (atorDe), whose character can be swapped: the hand is always theirs now
  const corpo = () => (quem.raiz ? quem : quem.b)
  const n = [...login].reduce((s, c) => s + c.charCodeAt(0), 0)
  const comida = oque !== "bebida"
  const tipoComida = COMIDAS.includes(oque) ? oque : COMIDAS[n % COMIDAS.length]
  let item = comida ? fazerComida(tipoComida, n) : fazerBebida(BEBIDAS[n % BEBIDAS.length])
  const g = new THREE.Group()
  g.add(item.g)
  cena.add(g)
  const v = new THREE.Vector3()
  let repouso = null
  let resta = 1
  let dono = corpo()
  // a sip or a bite: the left hand brought up to the mouth by reach (UAL's Consume, retargeted onto the chibi's big
  // head, swings the fist out at shoulder height, short of the mouth: the "soquinho"). `gesto`: its start and length.
  let gesto = null
  const inicio = new THREE.Vector3(), cabeca = new THREE.Vector3(), alvo = new THREE.Vector3()
  const giroCorpo = new THREE.Quaternion()
  return {
    g,
    comida,
    get resta() { return resta },
    get ocupado() { return !!gesto },
    // from `t` (any clock, the same `atualizar` gets), `dur` seconds; a bite at the top
    comer(t, dur = 1.5) { gesto = { t0: t, dur, mordeu: false, inicio: null } },
    // a bite: smaller and smaller; the last one leaves nothing in the hand
    morder() {
      if (!comida) return
      resta = Math.max(0, resta - 0.34)
      item.g.scale.setScalar(Math.max(0.001, 0.35 + 0.65 * resta))
      item.g.visible = resta > 0.01
    },
    nova() {
      resta = 1
      item.g.scale.setScalar(1)
      item.g.visible = true
    },
    mostrar(sim) { g.visible = sim },
    // in the palm, upright, tipped towards the face as the hand comes up to it
    atualizar(t = 0) {
      // another guest took the place: a fresh hand
      if (corpo() !== dono) {
        dono = corpo()
        gesto = null
        repouso = null
      }
      corpo().raiz.updateMatrixWorld(true)
      if (gesto) {
        const k = (t - gesto.t0) / gesto.dur
        if (k >= 1 || k < 0) { gesto = null; corpo().alcancar({}) }
        else {
          if (!gesto.inicio && corpo().pegada("L", inicio)) gesto.inicio = inicio.clone()
          // up in the first third, held at the mouth, down in the last third
          const sobe = liso(k / 0.33) * liso((1 - k) / 0.3)
          if (gesto.inicio && corpo().osso("cabeca", cabeca)) {
            corpo().raiz.getWorldQuaternion(giroCorpo)
            const frente = new THREE.Vector3(0, 0, 1).applyQuaternion(giroCorpo)
            // the hand under the mouth, so what it holds comes to the lips; a little to the left
            alvo.copy(cabeca).addScaledVector(frente, 0.13).add(new THREE.Vector3(0, 0.02 - item.alto * 0.55, 0))
              .addScaledVector(new THREE.Vector3(1, 0, 0).applyQuaternion(giroCorpo), 0.03)
            corpo().alcancar({ L: gesto.inicio.clone().lerp(alvo, sobe) })
          }
          if (!gesto.mordeu && k > 0.5) { gesto.mordeu = true; this.morder() }
        }
      }
      if (!corpo().pegada("L", v)) return
      const y = v.y - corpo().raiz.position.y
      repouso = repouso == null ? y : Math.min(repouso, y)
      const sobe = Math.max(0, Math.min(1, (y - repouso) / 0.28))
      g.position.copy(v).add(new THREE.Vector3(0, -item.alto * 0.35, 0))
      // the body's heading, tipped about its side axis
      g.quaternion.copy(corpo().raiz.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -1.2 * sobe * sobe))
    },
  }
}
export const criarBebida = (cena, b, login = "") => criarNaMao(cena, b, login, "bebida")

export { atorDe, V, liso, sorteio, angulo, toon }
