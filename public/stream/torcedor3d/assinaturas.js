// Momentary props on the shared skeleton. Each factory makes its geometry once per actor.
// Positions are expressed in the mannequin's frame, after the current clip and body morphs.
import * as T from "three"
import { amostradorDeLaminas, avancoTrovao, faixaDaLamina, temRastro } from "./rastros.js"

const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const IMPACTO_JAJANKEN = 0.60
export const CONTATO_SOCO = 0.46
export const CONTATO_SELO = 0.52
const TAU = 2 * Math.PI
const suave = T.MathUtils.smoothstep
const pulso = (p) => suave(p, 0, 0.2) * (1 - suave(p, 0.82, 1))
function parte(pai, geo, cor, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color: cor, side: T.DoubleSide }))
  pai.add(m)
  m.position.set(x, y, z)
  return m
}
function ovo(pai, cor, x, y, z, rx, ry, rz) {
  const m = parte(pai, new T.SphereGeometry(1, 14, 10), cor, x, y, z)
  m.scale.set(rx, ry, rz)
  return m
}
function curva(pai, pontos, r, cor) {
  const caminho = new T.CatmullRomCurve3(pontos.map(([x, y, z]) => v(x, y, z)))
  return parte(pai, new T.TubeGeometry(caminho, Math.max(12, pontos.length * 2), r, 6, false), cor)
}
function aro(pai, r, esp, cor) {
  return parte(pai, new T.TorusGeometry(r, esp, 7, 36), cor)
}
function grupo(pai) {
  const g = new T.Group()
  pai.add(g)
  return g
}
function esferaGiratoria(g) {
  ovo(g, 0x75caff, 0, 0, 0, 0.103, 0.103, 0.103)
  for (let i = 0; i < 4; i++) {
    const anel = aro(g, 0.104 + i * 0.001, 0.007, i % 2 ? 0xe2ffff : 0x78f5ff)
    anel.rotation.set(i * 0.86, i * 1.15, i * 0.45)
    anel.scale.y = 0.83
  }
  return (p, { direita }) => {
    g.position.copy(direita).add(v(0, 0.075, 0.05))
    g.scale.setScalar(pulso(p))
    g.rotation.set(0.4 + p * 5, p * 13, p * 3)
  }
}
function relampagos(g, cor, quantos, largura) {
  return Array.from({ length: quantos }, (_, i) => {
    const a = (TAU * i) / quantos
    const raio = curva(
      g,
      [
        [0, 0, 0],
        [0.05, 0.015, 0.01],
        [0.08, -0.024, 0],
        [0.13, 0.03, -0.015],
        [0.17, 0.012, 0],
        [0.21, 0.044, 0.01],
      ],
      largura,
      i % 2 ? cor : 0xfaffff,
    )
    raio.rotation.set(i * 0.54, Math.sin(a) * 0.8, a)
    return raio
  })
}
function chidori(g) {
  ovo(g, 0xc5f7ff, 0, 0, 0, 0.052, 0.05, 0.056)
  const ramos = relampagos(g, 0x59b5ff, 9, 0.006)
  return (p, { esquerda }) => {
    g.position.copy(esquerda)
    g.scale.setScalar(pulso(p))
    ramos.forEach((r, i) => {
      r.scale.x = 0.7 + 0.32 * Math.sin(p * 24 + i * 2)
    })
  }
}
function impacto(g) {
  const anel = aro(g, 0.31, 0.012, 0xe2b493)
  anel.rotation.x = -Math.PI / 2
  const fissuras = [],
    lascas = []
  for (let i = 0; i < 7; i++) {
    const a = (TAU * i) / 7
    const f = curva(
      g,
      [
        [0, 0.005, 0],
        [0.11, 0.005, 0.025],
        [0.16, 0.006, -0.01],
        [0.28, 0.007, 0.02],
      ],
      0.006,
      0x896d67,
    )
    f.rotation.y = a
    fissuras.push(f)
    lascas.push(parte(g, new T.DodecahedronGeometry(0.034 + (i % 2) * 0.014, 0), i % 2 ? 0xc29b82 : 0xac8677))
  }
  return (p, { chao }) => {
    const t = suave(p, CONTATO_SOCO, CONTATO_SOCO + 0.24)
    g.position.set(-0.14, chao + 0.012, 0.36)
    g.visible = p >= CONTATO_SOCO && p < 0.94
    anel.scale.setScalar(0.12 + t * 1.1)
    fissuras.forEach((f, i) => {
      const k = t * (1 - suave(p, 0.78, 0.94))
      f.scale.set(k * (0.7 + 0.19 * (i % 4)), k, k)
    })
    anel.visible = p < CONTATO_SOCO + 0.14
    lascas.forEach((o, i) => {
      const a = (TAU * i) / 7,
        r = 0.06 + 0.31 * t
      o.position.set(Math.cos(a) * r, 0.27 * Math.sin(Math.PI * t), Math.sin(a) * r)
      o.rotation.z = a + t * 4
      o.scale.setScalar(Math.sin(Math.PI * t) ** 0.5)
    })
  }
}
function pakkun(g) {
  const cao = grupo(g),
    pelo = 0xab805b,
    focinho = 0x675041,
    azul = 0x435875
  ovo(cao, pelo, 0, 0.102, 0, 0.106, 0.102, 0.128)
  ovo(cao, pelo, 0, 0.235, 0.062, 0.125, 0.113, 0.113)
  ovo(cao, focinho, 0, 0.201, 0.151, 0.074, 0.05, 0.055)
  ovo(cao, 0x332b2c, 0, 0.221, 0.201, 0.034, 0.021, 0.018)
  for (const s of [-1, 1]) {
    ovo(cao, focinho, s * 0.121, 0.247, 0.038, 0.035, 0.076, 0.045)
    ovo(cao, 0xebe2ca, s * 0.05, 0.251, 0.167, 0.026, 0.015, 0.012)
    ovo(cao, 0x342d28, s * 0.047, 0.25, 0.179, 0.011, 0.012, 0.007)
    ovo(cao, focinho, s * 0.051, 0.268, 0.166, 0.029, 0.008, 0.008).rotation.z = s * 0.15
    ovo(cao, pelo, s * 0.06, 0.042, 0.059, 0.04, 0.045, 0.056)
  }
  curva(
    cao,
    [
      [0, 0.135, -0.092],
      [0.03, 0.166, -0.137],
      [0.063, 0.184, -0.117],
      [0.057, 0.165, -0.092],
    ],
    0.019,
    pelo,
  )
  ovo(cao, azul, 0, 0.291, 0.077, 0.119, 0.039, 0.106)
  parte(cao, new T.BoxGeometry(0.085, 0.033, 0.011), 0xc0cad3, 0, 0.293, 0.177)
  const nuvem = grupo(g)
  const fumaca = Array.from({ length: 10 }, (_, i) => {
    const tufo = grupo(nuvem)
    ovo(tufo, 0xbac1cc, 0, 0, 0, 0.095, 0.066, 0.075)
    ovo(tufo, 0xf0ece5, 0.024, 0.035, 0.026, 0.091, 0.073, 0.076)
    ovo(tufo, 0xfff9ed, -0.025, 0.062, 0.031, 0.056, 0.052, 0.053)
    if (i % 2 === 0)
      curva(
        tufo,
        [
          [-0.07, 0.013, 0.051],
          [-0.09, 0.065, 0.045],
          [-0.052, 0.11, 0.025],
          [0.006, 0.114, 0.02],
          [0.027, 0.084, 0.045],
          [0.006, 0.071, 0.058],
        ],
        0.009,
        0xe2dcd7,
      )
    tufo.rotation.y = i * 2.1
    return tufo
  })
  const selo = aro(g, 0.18, 0.008, 0x443c42)
  selo.rotation.x = -Math.PI / 2
  const marca = ovo(g, 0xb93647, 0, 0, 0, 0.009, 0.011, 0.009)
  return (p, { chao, polegar }) => {
    const u = suave(p, CONTATO_SELO, CONTATO_SELO + 0.29)
    marca.position.copy(polegar)
    marca.visible = p > 0.22 && p < CONTATO_SELO + 0.03
    selo.position.set(-0.14, chao + 0.008, 0.36)
    selo.scale.setScalar(suave(p, CONTATO_SELO, CONTATO_SELO + 0.08) * (1 - suave(p, 0.65, 0.8)))
    nuvem.position.set(-0.35, chao, 0.4)
    cao.position.copy(nuvem.position)
    cao.position.x -= 0.05 + 0.075 * u
    cao.position.y += 0.085 * Math.sin(Math.PI * u)
    cao.rotation.y = 0.34 - 0.23 * u
    cao.scale.setScalar(suave(p, CONTATO_SELO + 0.035, CONTATO_SELO + 0.16) * (1 - suave(p, 0.94, 1)))
    fumaca.forEach((o, i) => {
      const fase = Math.max(0, Math.min(1, (p - CONTATO_SELO - (i % 3) * 0.012) / 0.28))
      const a = (TAU * i) / fumaca.length,
        r = 0.035 + fase * 0.24
      o.position.set(Math.cos(a) * r, 0.026 + fase * (0.1 + 0.04 * (i % 3)), Math.sin(a) * r * 0.7)
      o.scale.setScalar(Math.sin(Math.PI * fase) ** 0.7)
    })
  }
}
function espada(pai, dupla = false) {
  const g = grupo(pai)
  ovo(g, 0x414454, 0, -0.018, 0, 0.021, 0.074, 0.019)
  ovo(g, 0xb68b5c, 0, 0.05, 0, 0.052, 0.009, 0.033)
  const forma = new T.Shape()
  forma.moveTo(-0.017, 0.053)
  for (let i = 0; i < 13; i++) {
    const t = i / 12
    forma.lineTo(-0.017 + 0.028 * t * t + (dupla && i % 3 === 1 ? 0.014 : 0), 0.055 + 0.39 * t)
  }
  forma.lineTo(0.045, 0.5)
  forma.lineTo(0.037, 0.37)
  forma.lineTo(0.012, 0.053)
  forma.closePath()
  parte(g, new T.ExtrudeGeometry(forma, { depth: 0.009, bevelEnabled: false }), 0xc1d7e4)
  return g
}
const vertical = v(0, 1, 0)
function orientarLamina(o, amostra, deslocamento = 0) {
  o.position.copy(amostra.inicio)
  o.position.x -= deslocamento
  o.quaternion.setFromUnitVectors(vertical, amostra.direcao)
}
function agua(g) {
  const katana = espada(g)
  const fio = curva(
    katana,
    [
      [0.008, 0.08, 0.015],
      [0.015, 0.29, 0.015],
      [0.041, 0.486, 0.012],
    ],
    0.012,
    0x88f6ff,
  )
  const onda = faixaDaLamina(g, 0, [0x1763a3, 0x247dd4, 0x42bed9, 0x96edfd, 0xf7ffff], 0.075)
  // Curls peel off tangentially, with a foamy lip and a loose droplet.
  const cristas = Array.from({ length: 3 }, () => {
    const c = grupo(g)
    curva(
      c,
      [
        [-0.08, -0.025, 0],
        [-0.028, 0.02, 0],
        [0.013, 0.075, 0],
        [0.045, 0.083, 0],
        [0.056, 0.055, 0],
        [0.036, 0.042, 0],
      ],
      0.011,
      0xa8efff,
    )
    ovo(c, 0xe1fdff, 0.084, 0.087, 0.006, 0.013, 0.02, 0.01)
    return c
  })
  const ponta = (a) => a.inicio.clone().addScaledVector(a.direcao, 0.485)
  return (p, { trilha }) => {
    orientarLamina(katana, trilha.at(-1)[0])
    const forca = suave(p, 0.16, 0.28) * (1 - suave(p, 0.68, 0.82))
    fio.visible = forca > 0.04
    onda(trilha, forca)
    cristas.forEach((c, i) => {
      const j = Math.min(trilha.length - 1, 1 + i * 3),
        a = trilha[j][0]
      const pontaAtual = ponta(a),
        anterior = ponta(trilha[Math.max(0, j - 1)][0])
      const tangente = pontaAtual.clone().sub(anterior)
      const vel = tangente.length()
      c.visible = vel > 0.011 && forca > 0.05
      if (!c.visible) return
      tangente.normalize()
      const normal = tangente.clone().cross(a.direcao)
      if (normal.lengthSq() < 0.0001) {
        c.visible = false
        return
      }
      normal.normalize()
      const cima = normal.clone().cross(tangente)
      c.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(tangente, cima, normal))
      c.position.copy(pontaAtual)
      c.scale.setScalar(forca * Math.min(1.3, vel * 19) * (0.78 + 0.14 * i))
    })
  }
}
function lingua(pai, cor) {
  const forma = new T.Shape()
  forma.moveTo(-0.056, 0)
  forma.bezierCurveTo(-0.095, 0.085, 0.026, 0.104, -0.025, 0.216)
  forma.bezierCurveTo(0.042, 0.18, 0.058, 0.115, 0.042, 0.087)
  forma.quadraticCurveTo(0.11, 0.14, 0.084, 0.16)
  forma.bezierCurveTo(0.145, 0.06, 0.068, -0.018, -0.056, 0)
  return parte(pai, new T.ShapeGeometry(forma, 9), cor)
}
function chamas(g) {
  const linguas = Array.from({ length: 14 }, (_, i) => {
    const fogo = grupo(g)
    lingua(fogo, i % 2 ? 0xe33370 : 0xf74387)
    const miolo = lingua(fogo, 0xffafad)
    miolo.position.set(0.006, 0.008, 0.008)
    miolo.scale.set(0.48, 0.68, 1)
    return fogo
  })
  const brasas = Array.from({ length: 12 }, () => ovo(g, 0xff7294, 0, 0, 0, 0.014, 0.026, 0.012))
  return (p, { esquerda, direita, quadril, cabeca, luz }) => {
    const forte = suave(p, 0.04, 0.41) * (1 - suave(p, 0.73, 0.99))
    if (luz) {
      luz.uRim.value.copy(luz.rim).lerp(luz.rosa, forte)
      luz.uRimForca.value = luz.forca + forte * 0.9
      luz.uSombra.value.copy(luz.sombra).lerp(luz.magenta, forte * 0.58)
    }
    linguas.forEach((o, i) => {
      const a = i * 2.4 + p * 2.2,
        fase = (p * 2.4 + i * 0.382) % 1
      if (i < 2) o.position.copy(i ? direita : esquerda)
      else {
        const y = (cabeca.y + 0.12) * fase
        const raio = 0.21 + 0.065 * Math.sin(fase * Math.PI)
        o.position.set(quadril.x + Math.cos(a) * raio, y, quadril.z + Math.sin(a) * raio * 0.75)
      }
      o.rotation.set(0, 0.28 * Math.sin(a), 0.24 * Math.sin(2 * a))
      o.scale.setScalar(forte * (i < 2 ? 1.23 : 0.65 + Math.sin(Math.PI * fase) * 0.65))
    })
    brasas.forEach((o, i) => {
      const u = (p * 2 + i * 0.167) % 1,
        a = i * 2.4 + p * 3
      o.position.set(
        quadril.x + Math.cos(a) * (0.22 + 0.08 * u),
        0.12 + (cabeca.y + 0.23) * u,
        quadril.z + Math.sin(a) * 0.25,
      )
      const tamanho = forte * Math.sin(Math.PI * u)
      o.scale.set(0.014 * tamanho, 0.026 * tamanho, 0.012 * tamanho)
    })
  }
}
function trovao(g) {
  const katana = espada(g)
  const faixa = faixaDaLamina(g, 0, [0xfa9d2f, 0xffce38, 0xfff8cc, 0xffffff])
  const arcos = grupo(g)
  for (let i = 0; i < 3; i++) {
    const y = i * 0.036
    curva(
      arcos,
      [
        [0, y, 0],
        [-0.18, y + 0.014, 0.02],
        [-0.14, y - 0.048, 0.02],
        [-0.47, y - 0.075, 0],
        [-0.38, y - 0.013, 0.025],
        [-0.66, y - 0.07, 0.015],
      ],
      i === 1 ? 0.009 : 0.005,
      i === 1 ? 0xffb421 : 0xffe99a,
    )
  }
  const faiscas = relampagos(g, 0xffd35a, 6, 0.006)
  return (p, { trilha, raiz }) => {
    const x = avancoTrovao(p),
      lamina = trilha.at(-1)[0]
    raiz.position.x += raiz.scale.x * x
    orientarLamina(katana, lamina, x)
    const pulso = suave(p, 0.25, 0.36) * (1 - suave(p, 0.53, 0.68))
    faixa(trilha, pulso, x)
    arcos.position.copy(katana.position)
    arcos.scale.setScalar(pulso)
    faiscas.forEach((r, i) => {
      r.position.copy(katana.position).addScaledVector(lamina.direcao, 0.46)
      r.scale.setScalar(pulso * (0.46 + 0.12 * Math.cos(i + p * 18)))
    })
  }
}
function fera(g) {
  const espadas = [espada(g, true), espada(g, true)]
  const rastros = espadas.map((_, i) => faixaDaLamina(g, i, [0x5089a0, 0x9bdef0, 0xf8ffff]))
  // Two drawn tusks burst out of the crossing point on the final beat.
  const presas = grupo(g)
  for (const lado of [-1, 1]) {
    const forma = new T.Shape()
    forma.moveTo(0, 0)
    forma.quadraticCurveTo(lado * 0.2, 0.025, lado * 0.3, 0.24)
    forma.quadraticCurveTo(lado * 0.15, 0.068, 0, 0.034)
    forma.closePath()
    parte(presas, new T.ShapeGeometry(forma, 12), 0xcdfaff)
  }
  return (p, { trilha }) => {
    const golpe = (a, b) => suave(p, a, a + 0.045) * (1 - suave(p, b, b + 0.08))
    const pulso = golpe(0.21, 0.36) + golpe(0.46, 0.59) + golpe(0.64, 0.78)
    espadas.forEach((o, i) => {
      orientarLamina(o, trilha.at(-1)[i])
      rastros[i](trilha, Math.min(1, pulso))
    })
    const ultimo = trilha.at(-1)
    presas.position.copy(ultimo[0].inicio).lerp(ultimo[1].inicio, 0.5)
    presas.position.z += 0.17
    const eco = golpe(0.76, 0.81)
    presas.scale.set(1.5 * eco, 1.3 * eco, 1)
  }
}
function sabre(g) {
  const punho = parte(g, new T.CylinderGeometry(0.024, 0.021, 0.14, 14), 0x777d86)
  punho.position.y = -0.015
  const luz = grupo(g)
  luz.position.y = 0.055
  ovo(luz, 0xa2e8ff, 0, 0.238, 0, 0.018, 0.25, 0.018)
  ovo(luz, 0xe1faff, 0, 0.239, 0.008, 0.009, 0.245, 0.009)
  return (p, { esquerda }) => {
    const vem = 1 - suave(p, 0.05, 0.44)
    g.position.copy(esquerda).add(v(0.3 * vem, -0.28 * vem, 0.04 + 0.14 * vem))
    g.rotation.z = -0.5 - vem * 1.35
    luz.scale.y = suave(p, 0.41, 0.65)
  }
}
function holograma(g) {
  const pessoa = grupo(g),
    azul = 0xa7e6ff
  ovo(pessoa, azul, 0, 0.22, 0, 0.045, 0.054, 0.041)
  parte(pessoa, new T.ConeGeometry(0.075, 0.19, 18), azul, 0, 0.096, 0)
  for (const s of [-1, 1]) ovo(pessoa, 0x50acd8, s * 0.041, 0.22, 0, 0.015, 0.024, 0.021)
  const base = ovo(g, 0x77869a, 0, 0, 0, 0.067, 0.024, 0.045)
  const aneis = [0, 1, 2].map(() => aro(g, 0.061, 0.003, 0xb9fbff))
  return (p, { esquerda }) => {
    g.position.copy(esquerda).add(v(0, 0.031, 0.055))
    base.visible = true
    const liga = suave(p, 0.18, 0.39) * (1 - suave(p, 0.87, 1))
    pessoa.scale.setScalar(liga)
    pessoa.rotation.y = p * 4
    pessoa.position.y = 0.029
    aneis.forEach((r, i) => {
      const u = (p * 2 + i / 3) % 1
      r.rotation.x = Math.PI / 2
      r.position.y = 0.022 + 0.23 * u
      r.scale.setScalar(liga * (1 - 0.47 * u))
    })
  }
}
function destrocos(g) {
  const pedras = Array.from({ length: 7 }, (_, i) =>
    parte(g, new T.DodecahedronGeometry(0.039 + 0.013 * (i % 3), 0), i % 2 ? 0xb7a3a7 : 0x9496aa),
  )
  return (p, { chao }) =>
    pedras.forEach((o, i) => {
      const a = (i * TAU) / 7 + p * 0.7
      const t = pulso(p)
      o.scale.setScalar(t)
      o.position.set(
        Math.cos(a) * 0.37,
        chao + 0.04 + (0.35 + (i % 3) * 0.13) * t + 0.033 * Math.sin(i + p * 6),
        0.1 + Math.sin(a) * 0.24,
      )
      o.rotation.set(p * 4, i + p * 3, p * 2)
    })
}
function salto(g) {
  const bengala = curva(
    g,
    [
      [0, -0.41, 0],
      [-0.017, -0.25, 0],
      [0.007, -0.09, 0],
      [0, 0, 0],
      [0.035, 0.043, 0],
    ],
    0.016,
    0x776148,
  )
  return (p, { raiz, direita, chao }) => {
    const fase = suave(p, 0.07, 0.71)
    const altura = 0.19 * Math.sin(Math.PI * fase)
    raiz.position.y += altura * raiz.scale.y
    raiz.rotation.y += TAU * fase
    bengala.position.copy(direita)
    bengala.rotation.z = -0.26 * (1 - fase)
    const comprimento = Math.max(0.2, (direita.y - chao) / 0.41)
    bengala.scale.y = T.MathUtils.lerp(1, comprimento, suave(p, 0.53, 0.81))
  }
}
function jajanken(g) {
  const concentracao = grupo(g)
  const faiscas = Array.from({ length: 8 }, (_, i) => {
    const ponta = parte(concentracao, new T.ConeGeometry(.009, .07, 5), i % 2 ? 0xffa438 : 0xffe581)
    ponta.rotation.z = i*TAU/8 + Math.PI/2
    return ponta
  })
  const ondas = [0, 1].map(i => {
    const onda = grupo(g)
    for (let j = 0; j < 3; j++) {
      const arco = parte(onda, new T.TorusGeometry(1, i ? .031 : .044, 6, 26, 1.62), i ? 0xffe0a2 : 0xfff4cd)
      arco.rotation.z = j*TAU/3 + i*.7
      if (i === 0) {
        // The pressure front leaves tapered wakes, visible even edge-on.
        const a = arco.rotation.z+.23
        const cauda = v(.53*Math.cos(a),.53*Math.sin(a),-.60-.18*j)
        const ponta = v(.98*Math.cos(a),.98*Math.sin(a),0)
        const eixo = cauda.clone().sub(ponta)
        const rastro = parte(onda, new T.ConeGeometry(.041,eixo.length(),5), 0xffcc78)
        rastro.position.copy(ponta).lerp(cauda,.5)
        rastro.quaternion.setFromUnitVectors(v(0,1,0),eixo.normalize())
      }
    }
    for (const trecho of onda.children) {
      trecho.material.transparent = true
      trecho.material.depthWrite = false
    }
    return onda
  })
  return (p, { direita, punhoNoImpacto, rumoDoSoco }) => {
    const carga = suave(p,.12,.42)*(1-suave(p,IMPACTO_JAJANKEN,.68))
    concentracao.visible = carga > .01
    concentracao.position.copy(direita)
    faiscas.forEach((o, i) => {
      const a = i*TAU/faiscas.length, u = (p*4+i*.31)%1
      const r = .063 + .12*(1-u)
      o.position.set(Math.cos(a)*r,Math.sin(a)*r,.018*Math.sin(2*a))
      o.scale.setScalar(carga*Math.sin(Math.PI*u))
    })
    ondas.forEach((onda, i) => {
      const t = (p-IMPACTO_JAJANKEN-i*.052)/.21
      onda.visible = t >= 0 && t < 1
      if (!onda.visible) return
      onda.quaternion.setFromUnitVectors(v(0,0,1),rumoDoSoco)
      onda.position.copy(punhoNoImpacto).addScaledVector(rumoDoSoco,.045+.54*t)
      onda.scale.setScalar(.065+.24*t)
      for (const arco of onda.children) arco.material.opacity = 1-suave(t,.42,1)
    })
  }
}

function corrente(g) {
  const material = new T.MeshBasicMaterial({ vertexColors: true })
  const elo = new T.TorusGeometry(1, 0.23, 6, 16)
  // A cool edge and a dark underside keep overlapping links legible at card size.
  const cores = []
  const normal = elo.attributes.normal
  for (let i = 0; i < normal.count; i++) {
    const luz = 0.27 + 0.73 * (normal.getY(i) * 0.5 + 0.5)
    cores.push(luz * 0.81, luz * 0.92, luz)
  }
  elo.setAttribute("color", new T.Float32BufferAttribute(cores, 3))
  const elos = new T.InstancedMesh(elo, material, 34)
  elos.frustumCulled = false
  elos.instanceMatrix.setUsage(T.DynamicDrawUsage)
  g.add(elos)
  const prumo = parte(g, new T.OctahedronGeometry(0.036), 0x9eaabf)
  // If the actor wears a second chain, it hangs from the right fist under gravity.
  const reserva = new T.InstancedMesh(elo, material, 13)
  reserva.frustumCulled = false
  reserva.instanceMatrix.setUsage(T.DynamicDrawUsage)
  g.add(reserva)
  const peso = parte(g, new T.OctahedronGeometry(.025), 0x9eaabf)
  const eloLocal = new T.Object3D(),
    eixoY = v(0, 1, 0),
    pontos = []
  const caminho = new T.CatmullRomCurve3(pontos)
  caminho.arcLengthDivisions = 90
  return (p, { cotoveloEsquerdo, pulsoEsquerdo, esquerda, direita, segundaCorrente }) => {
    const sair = suave(p, 0.26, 0.58) * (1 - suave(p, 0.67, 0.92))
    const mostrar = suave(p, 0.025, 0.16) * (1 - suave(p, 0.91, 0.99))
    g.visible = mostrar > 0.01
    if (!g.visible) return
    const eixo = pulsoEsquerdo.clone().sub(cotoveloEsquerdo).normalize()
    const lado = eixo
      .clone()
      .cross(Math.abs(eixo.z) < 0.85 ? v(0, 0, 1) : eixoY)
      .normalize()
    const cima = eixo.clone().cross(lado)
    pontos.length = 0
    for (let i = 0; i <= 22; i++) {
      const u = i / 22
      const a = u * TAU * (2.35 - 0.95 * sair) + p * 2
      pontos.push(
        cotoveloEsquerdo
          .clone()
          .lerp(pulsoEsquerdo, 0.22 + 0.78 * u)
          .addScaledVector(lado, 0.047 * Math.cos(a))
          .addScaledVector(cima, 0.047 * Math.sin(a)),
      )
    }
    pontos.push(esquerda.clone().add(v(0.025, 0.01, 0.027)))
    for (let i = 1; i <= 9; i++) {
      const u = i / 9
      pontos.push(
        esquerda
          .clone()
          .add(
            v(
              (0.07 + 0.35 * sair) * u,
              -0.26 * u + 0.24 * sair * Math.sin(Math.PI * u) + 0.13 * sair * u,
              0.04 + 0.18 * u * sair,
            ),
          ),
      )
    }
    caminho.updateArcLengths()
    const distancia = caminho.getLength() / (elos.count - 1)
    for (let i = 0; i < elos.count; i++) {
      const u = i / (elos.count - 1)
      caminho.getPointAt(u, eloLocal.position)
      eloLocal.quaternion.setFromUnitVectors(eixoY, caminho.getTangentAt(u))
      eloLocal.rotateY(i % 2 ? 1.18 : -0.15)
      eloLocal.scale.set(0.016 * mostrar, distancia * 0.78 * mostrar, 0.016 * mostrar)
      eloLocal.updateMatrix()
      elos.setMatrixAt(i, eloLocal.matrix)
    }
    elos.instanceMatrix.needsUpdate = true
    reserva.visible = peso.visible = segundaCorrente
    if (segundaCorrente) {
      const ponta = direita.clone().add(v(-.03-.024*Math.sin(TAU*p),-.31,.025))
      const queda = ponta.clone().sub(direita).normalize()
      for (let i=0; i<reserva.count; i++) {
        eloLocal.position.copy(direita).lerp(ponta,i/(reserva.count-1))
        eloLocal.quaternion.setFromUnitVectors(eixoY,queda)
        eloLocal.rotateY(i%2 ? 1.18 : -.15)
        eloLocal.scale.set(.012,.020,.012).multiplyScalar(mostrar)
        eloLocal.updateMatrix()
        reserva.setMatrixAt(i,eloLocal.matrix)
      }
      reserva.instanceMatrix.needsUpdate = true
      peso.position.copy(ponta)
      peso.scale.set(.7,1.25,.7).multiplyScalar(mostrar)
    }
    prumo.position.copy(pontos.at(-1))
    prumo.scale.set(0.63 * mostrar, 1.12 * mostrar, 0.63 * mostrar)
  }
}

function lequeDeCartas(g) {
  const cartas = Array.from({ length: 5 }, (_, i) => {
    const carta = grupo(g)
    parte(carta, new T.BoxGeometry(0.095, 0.148, 0.008), 0x504054)
    for (const sentido of [-1, 1]) {
      parte(carta, new T.PlaneGeometry(0.087, 0.14), 0xfff3db, 0, 0, sentido * 0.005)
      const tinta = i % 2 ? 0x3c3e5a : 0xaf3559
      const forma = new T.Shape()
      forma.moveTo(0, 0.029)
      if (i % 2) {
        forma.bezierCurveTo(0.013, 0.014, 0.031, 0, 0.018, -0.01)
        forma.quadraticCurveTo(0.009, -0.016, 0.003, -0.009)
        forma.lineTo(0.009, -0.025)
        forma.lineTo(-0.009, -0.025)
        forma.lineTo(-0.003, -0.009)
        forma.quadraticCurveTo(-0.025, -0.022, -0.021, 0)
        forma.quadraticCurveTo(-0.019, 0.008, 0, 0.029)
      } else {
        forma.lineTo(0.019, 0)
        forma.lineTo(0, -0.029)
        forma.lineTo(-0.019, 0)
      }
      forma.closePath()
      parte(carta, new T.ShapeGeometry(forma, 7), tinta, 0, 0, sentido * 0.006)
      parte(carta, new T.PlaneGeometry(0.009, 0.015), tinta, -0.03, 0.052, sentido * 0.006)
    }
    return carta
  })
  return (p, { esquerda }) => {
    const mostrar = suave(p, 0.025, 0.14) * (1 - suave(p, 0.91, 0.995))
    cartas.forEach((o, i) => {
      const n = (i - 2) / 2
      const t = suave(p, 0.24 + 0.022 * i, 0.79 + 0.021 * i)
      const voo = Math.sin(Math.PI * t)
      const abrir = suave(p, 0.08, 0.23) * (1 - suave(p, 0.86, 0.98))
      o.position
        .copy(esquerda)
        .add(
          v(
            n * 0.066 * abrir + voo * (0.12 + 0.19 * n),
            0.044 + voo * (0.18 + 0.13 * (1 - n * n)),
            0.035 + i * 0.005 + 0.15 * Math.sin(TAU * t),
          ),
        )
      o.rotation.set(0.06 + 0.2 * voo, 0.2 + TAU * t, -n * (0.57 * abrir + 0.52 * voo))
      o.scale.setScalar(mostrar)
    })
  }
}

// Spell props live in the actor's frame. Both the wand and its point of light
// use the same grip and rotation during the swish and the final flick.
export function varinhaNaEsquerda(receita) {
  const pecas = receita?.pecas
  return pecas?.mao?.id === "varinha" || (!pecas?.mao && Boolean(pecas?.mao2))
}

function varinhaDeFeitico(g, patrono) {
  const haste = grupo(g)
  parte(haste, new T.CylinderGeometry(.006,.014,.29,10),0x614638,0,.12,0)
  parte(haste, new T.CylinderGeometry(.018,.015,.09,10),0x86694f,0,-.012,0)
  const ponta = ovo(haste,patrono ? 0xc4f4ff : 0xffdf85,0,.266,0,.016,.016,.016)
  return (p, { direita, esquerda, varinhaEsquerda }) => {
    // Work in one hand frame and reflect the whole spell for a left-handed caster.
    g.scale.x = varinhaEsquerda ? -1 : 1
    const mao = (varinhaEsquerda ? esquerda : direita).clone()
    mao.x *= g.scale.x
    const giro = suave(p,.10,.40), golpe = suave(p,.36,.54)
    haste.position.copy(mao)
    haste.rotation.set(.30+.40*golpe,0,.04+.78*giro-.37*golpe)
    const brilho = Math.sin(Math.PI*suave(p,.27,.85))
    ponta.scale.setScalar(.009+.021*brilho)
    return ponta.position.clone().applyQuaternion(haste.quaternion).add(mao)
  }
}

function patronoCervo(g) {
  const varinha = varinhaDeFeitico(g,true), cervo = grupo(g)
  const gelo = 0xa9ebff, sombra = 0x70bdda, prata = 0xe5fbff
  ovo(cervo,gelo,0,.18,0,.16,.078,.067)
  const pescoco = ovo(cervo,gelo,-.12,.25,0,.055,.11,.042)
  pescoco.rotation.z = .42
  ovo(cervo,prata,-.18,.34,0,.066,.057,.048)
  ovo(cervo,gelo,-.237,.32,0,.052,.032,.033)
  const cauda = ovo(cervo,prata,.14,.21,0,.048,.028,.026)
  cauda.rotation.z = .5
  const pernas = []
  for (const lado of [-1,1]) {
    ovo(cervo,0x477e9d,-.20,.35,lado*.043,.010,.013,.005)
    ovo(cervo,prata,-.137,.365,lado*.044,.049,.019,.017).rotation.z = .5
    curva(cervo,[[-.165,.375,lado*.028],[-.13,.43,lado*.06],[-.08,.48,lado*.083],[-.047,.51,lado*.095]],.009,prata)
    for (const [x,y,z] of [[-.135,.425,.056],[-.093,.466,.077]])
      curva(cervo,[[x,y,lado*z],[x-.018,y+.033,lado*(z+.004)],[x-.034,y+.058,lado*z]],.006,prata)
    for (const frente of [true,false]) {
      const perna = grupo(cervo)
      perna.position.set(frente ? -.10 : .094,.16,lado*.042)
      const joelho = frente ? -.014 : -.041
      curva(perna,[[0,0,0],[joelho,-.082,0],[.026,-.146,0],[.015,-.177,0]],.011,frente ? gelo : sombra)
      pernas.push(perna)
    }
  }
  const centelhas = Array.from({length:8},(_,i)=>parte(g,new T.OctahedronGeometry(.008+.002*(i%3)),i%2 ? gelo : prata))
  return (p,estado) => {
    const inicio = varinha(p,estado), corrida = suave(p,.34,.89)
    const aparicao = suave(p,.28,.47)*(1-suave(p,.86,.99))
    cervo.visible = aparicao>.002
    cervo.position.copy(inicio).add(v(.08-.13*corrida,-.26+.075*Math.sin(Math.PI*corrida),.04+.21*corrida))
    cervo.scale.setScalar(.92*aparicao)
    cervo.rotation.y = .43
    const flanco = cervo.position.clone().add(v(.12,.18,.01))
    centelhas.forEach((o,i)=>{
      const t=(p*2.7+i/centelhas.length)%1
      o.position.copy(inicio).lerp(flanco,t)
      o.position.y+=.027*Math.sin(t*TAU+i)
      o.scale.setScalar(aparicao*Math.sin(Math.PI*t))
    })
    pernas.forEach((o,i)=>{ o.rotation.z = .47*Math.sin(3*TAU*corrida+([0,2.1,2.8,.8][i])) })
  }
}

function penaLevitando(g) {
  const varinha = varinhaDeFeitico(g,false), pena = grupo(g)
  const contorno = new T.Shape()
  contorno.moveTo(0,0)
  contorno.bezierCurveTo(-.046,.039,-.084,.11,-.068,.17)
  contorno.lineTo(-.047,.158)
  contorno.bezierCurveTo(-.060,.22,-.014,.29,.042,.33)
  contorno.bezierCurveTo(.06,.25,.069,.21,.046,.155)
  contorno.lineTo(.030,.146)
  contorno.bezierCurveTo(.054,.098,.023,.037,0,0)
  parte(pena,new T.ExtrudeGeometry(contorno,{depth:.006,bevelEnabled:false}),0xf7edce)
  curva(pena,[[0,-.046,.009],[-.005,.053,.01],[.001,.156,.011],[.018,.243,.01],[.042,.322,.009]],.004,0xb28e66)
  for(let i=0;i<4;i++) for(const s of [-1,1]){
    const y=.057+i*.044, x=.007*i
    curva(pena,[[x,y,.009],[x+.025*s,y+.030,.009],[x+.043*s,y+.054,.009]],.0025,0xcebd99)
  }
  return (p,estado)=>{
    const inicio=varinha(p,estado), subir=suave(p,.26,.66), mostrar=pulso(p)
    pena.position.copy(inicio).add(v(-.13-.09*subir,.008+.19*subir+.017*Math.sin(p*TAU*2),.035))
    pena.scale.setScalar(mostrar)
    pena.rotation.set(.16,.28*Math.sin(p*TAU),-.44+.48*Math.sin(p*TAU*1.4))
  }
}

function xadrezDeBruxo(g) {
  const cavalo=grupo(g), tabuleiro=grupo(g)
  for(let linha=0;linha<2;linha++) for(let col=0;col<3;col++)
    parte(tabuleiro,new T.BoxGeometry(.205,.022,.205),(col+linha)%2 ? 0x5e6770 : 0xcbd1c8,
      (col-1)*.207,0,(linha-.5)*.207)
  const pedra=0x35495a, claro=0x718594
  const perfil=[[.138,0],[.143,.026],[.125,.045],[.115,.069],[.084,.086],[.086,.103]]
  parte(cavalo,new T.LatheGeometry(perfil.map(([x,y])=>new T.Vector2(x,y)),24),claro)
  const forma=new T.Shape()
  forma.moveTo(-.087,.093)
  forma.bezierCurveTo(-.107,.17,-.086,.24,-.002,.279)
  forma.lineTo(-.069,.252);forma.lineTo(-.146,.274);forma.lineTo(-.136,.310)
  forma.lineTo(-.078,.361);forma.lineTo(-.047,.388);forma.lineTo(-.042,.440)
  forma.lineTo(-.006,.410);forma.lineTo(.031,.442);forma.lineTo(.043,.381)
  forma.bezierCurveTo(.136,.307,.129,.187,.090,.096);forma.closePath()
  parte(cavalo,new T.ExtrudeGeometry(forma,{depth:.084,bevelThickness:.009,bevelSize:.008,bevelSegments:2}),pedra,0,0,-.042)
  for(const lado of [-1,1]){
    ovo(cavalo,0xe4c780,-.057,.348,lado*.052,.009,.009,.004)
    curva(cavalo,[[.026,.386,lado*.046],[.069,.327,lado*.052],[.082,.26,lado*.053]],.008,claro)
  }
  return (p,{chao,quadril})=>{
    const avanco=suave(p,.29,.66)
    tabuleiro.position.set(quadril.x-.40,chao+.012,quadril.z+.31)
    tabuleiro.scale.setScalar(pulso(p))
    cavalo.position.copy(tabuleiro.position).add(v(.207-.414*avanco,.012+.23*Math.sin(Math.PI*avanco),-.104+.208*suave(p,.49,.66)))
    cavalo.scale.setScalar(1.3*pulso(p))
    cavalo.rotation.set(0,.38, .16*Math.sin(TAU*avanco))
  }
}

function passaroDePapel(g) {
  const papel=grupo(g)
  function dobra(pai,a,b,c,cor){
    const geo=new T.BufferGeometry()
    geo.setAttribute("position",new T.Float32BufferAttribute([...a,...b,...c],3))
    geo.computeVertexNormals()
    return parte(pai,geo,cor)
  }
  const frente=[-.125,.035,0], peito=[-.018,-.021,0], cauda=[.104,.041,0]
  const asas=[]
  for(const lado of [-1,1]){
    const junta=[.006,.016,.023*lado]
    dobra(papel,frente,peito,junta,0xfff4db)
    dobra(papel,peito,junta,cauda,0xb8ad96)
    const asa=grupo(papel);asa.position.set(...junta)
    dobra(asa,[-.058,.005,0],[.077,.012,0],[.121,.051,.154*lado],0xfff9e9)
    dobra(asa,[-.058,.005,0],[.121,.051,.154*lado],[-.023,.055,.104*lado],0xd6cdb9)
    asas.push(asa)
  }
  return (p,{esquerda,cabeca})=>{
    const voo=suave(p,.40,.88)
    const partida=cabeca.clone().add(v(.16,-.098,.31))
    papel.position.copy(esquerda).add(v(0,.04,.025)).lerp(partida,suave(p,.32,.40))
    papel.position.add(v(.40*voo,.13*Math.sin(Math.PI*voo)+.07*voo,.24*voo))
    papel.rotation.set(.51+.22*Math.sin(2*TAU*voo),Math.PI-.62*voo,.14*Math.sin(TAU*voo))
    papel.scale.setScalar(1.26*pulso(p))
    asas.forEach((asa,i)=>{asa.rotation.x=(i ? -1 : 1)*(.23+.68*Math.sin(4*TAU*voo))})
  }
}

const efeitos = {
  patrono_cervo: patronoCervo,
  pena_levitando: penaLevitando,
  xadrez_de_bruxo: xadrezDeBruxo,
  passaro_de_papel: passaroDePapel,
  jajanken,
  corrente_escarlate: corrente,
  leque_de_cartas: lequeDeCartas,
  rasengan: esferaGiratoria,
  chidori,
  impacto_flor: impacto,
  invocar_pakkun: pakkun,
  respiracao_agua: agua,
  chamas_rosadas: chamas,
  trovao_dourado: trovao,
  presas_duplas: fera,
  chamar_sabre: sabre,
  mensagem_holografica: holograma,
  levitar_destrocos: destrocos,
  salto_do_mestre: salto,
}
export const temAssinatura = (nome) => Object.hasOwn(efeitos, nome)

export function instalarAssinaturas(copia, raiz, ossos) {
  const tocar = copia.tocar.bind(copia)
  const guardados = new Map()
  const pontos = {
    direita: "J_Bip_R_Middle1",
    esquerda: "J_Bip_L_Middle1",
    cabeca: "J_Bip_C_Head",
    quadril: "J_Bip_C_Hips",
    polegar: "J_Bip_R_Thumb3",
  }
  const amostrar = amostradorDeLaminas(raiz, ossos)
  const u = copia.gmeshes[0]?.material?.uniforms
  const luz = u?.uRim && {
    ...u,
    rim: u.uRim.value.clone(),
    sombra: u.uSombra.value.clone(),
    forca: u.uRimForca.value,
    rosa: new T.Color(0xff6694),
    magenta: new T.Color(0xb74e86),
  }
  const estado = { raiz, chao: 0, luz }
  for (const k of Object.keys(pontos)) estado[k] = v()
  const origem = raiz.position.clone(),
    giro = raiz.rotation.y
  let atual = null
  copia.tocar = (nome, t, passo) => {
    if (atual) {
      if (atual.corrente && u?.uEscarlate) u.uEscarlate.value = 0
      atual.grupo.visible = false
      raiz.position.copy(origem)
      raiz.rotation.y = giro
      if (atual.chamas && luz) {
        luz.uRim.value.copy(luz.rim)
        luz.uRimForca.value = luz.forca
        luz.uSombra.value.copy(luz.sombra)
      }
    }
    const dur = copia.duracao(nome)
    // Sample the release once per activation, including when a thumbnail seeks straight
    // past the impact. The air moves on from here while the arm returns to guard.
    if (nome === "jajanken" && dur > 0 && (atual !== guardados.get(nome) || estado.receitaDoSoco !== copia.receita)) {
      estado.receitaDoSoco = copia.receita
      tocar(nome, dur*IMPACTO_JAJANKEN, 0)
      raiz.updateWorldMatrix(true, true)
      estado.punhoNoImpacto = raiz.worldToLocal(ossos.get(pontos.direita).getWorldPosition(v()))
      const cotovelo = raiz.worldToLocal(ossos.get("J_Bip_R_LowerArm").getWorldPosition(v()))
      estado.rumoDoSoco = estado.punhoNoImpacto.clone().sub(cotovelo).normalize()
    }
    if (temRastro(nome) && dur > 0) {
      estado.trilha = amostrar(nome, t % dur, dur, tocar)
    } else tocar(nome, t, passo)
    atual = null
    if (!temAssinatura(nome) || !copia.tem(nome)) return
    if (!guardados.has(nome)) {
      const g = grupo(raiz)
      guardados.set(nome, {
        grupo: g,
        animar: efeitos[nome](g),
        chamas: nome === "chamas_rosadas",
        corrente: nome === "corrente_escarlate",
      })
    }
    atual = guardados.get(nome)
    atual.grupo.visible = true
    raiz.updateWorldMatrix(true, true)
    for (const [k, n] of Object.entries(pontos)) raiz.worldToLocal(ossos.get(n).getWorldPosition(estado[k]))
    if (nome === "corrente_escarlate") {
      const p = (t % dur) / dur
      estado.segundaCorrente = copia.receita?.pecas.mao2?.id === "corrente-de-elos"
      const intensidade = suave(p, 0.08, 0.32) * (1 - suave(p, 0.8, 0.95))
      if (u?.uEscarlate) u.uEscarlate.value = intensidade
      for (const [chave, osso] of [
        ["cotoveloEsquerdo", "J_Bip_L_LowerArm"],
        ["pulsoEsquerdo", "J_Bip_L_Hand"],
      ]) {
        estado[chave] ??= v()
        raiz.worldToLocal(ossos.get(osso).getWorldPosition(estado[chave]))
      }
    }
    if (nome === "patrono_cervo" || nome === "pena_levitando") estado.varinhaEsquerda = varinhaNaEsquerda(copia.receita)
    atual.animar((t % dur) / dur, estado)
  }
  const descartar = copia.descartar.bind(copia)
  copia.descartar = () => {
    for (const fx of guardados.values()) {
      raiz.remove(fx.grupo)
      fx.grupo.traverse((o) => {
        if (o.isInstancedMesh) o.dispose()
        o.geometry?.dispose()
        o.material?.dispose()
      })
    }
    descartar()
  }
}
