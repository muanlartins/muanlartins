// Momentary props on the shared skeleton. Each factory makes its geometry once per actor.
// Positions are expressed in the mannequin's frame, after the current clip and body morphs.
import * as T from "three"

const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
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
      0.009,
      0x835d53,
    )
    f.rotation.y = a
    fissuras.push(f)
    lascas.push(parte(g, new T.DodecahedronGeometry(0.034 + (i % 2) * 0.014, 0), i % 2 ? 0xc29b82 : 0xac8677))
  }
  return (p, { chao }) => {
    const t = suave(p, 0.2, 0.77)
    g.position.set(0, chao + 0.012, 0.23)
    g.visible = p > 0.2 && p < 0.94
    anel.scale.setScalar(0.12 + t * 1.1)
    fissuras.forEach((f) => f.scale.setScalar(t))
    lascas.forEach((o, i) => {
      const a = (TAU * i) / 7,
        r = 0.06 + 0.31 * t
      o.position.set(Math.cos(a) * r, 0.27 * Math.sin(Math.PI * t), Math.sin(a) * r)
      o.rotation.z = a + t * 4
      o.scale.setScalar(pulso(p))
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
    ovo(cao, 0x332c29, s * 0.047, 0.255, 0.161, 0.014, 0.016, 0.01)
    ovo(cao, pelo, s * 0.06, 0.042, 0.059, 0.04, 0.045, 0.056)
  }
  ovo(cao, azul, 0, 0.291, 0.077, 0.119, 0.039, 0.106)
  parte(cao, new T.BoxGeometry(0.085, 0.033, 0.011), 0xc0cad3, 0, 0.293, 0.177)
  const fumaca = Array.from({ length: 7 }, () => ovo(g, 0xf1e5d2, 0, 0, 0, 0.05, 0.05, 0.05))
  return (p, { chao }) => {
    g.position.set(-0.36, chao, 0.24)
    cao.scale.setScalar(suave(p, 0.2, 0.43) * (1 - suave(p, 0.89, 1)))
    cao.rotation.y = 0.35 * Math.sin(p * 7)
    fumaca.forEach((o, i) => {
      const t = suave(p, 0.12, 0.6),
        a = (i * TAU) / 7
      o.position.set(Math.cos(a) * (0.04 + 0.12 * t), 0.04 + 0.12 * t, Math.sin(a) * 0.1)
      o.scale.setScalar(0.067 * Math.sin(Math.PI * t))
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
function agua(g) {
  const onda = grupo(g),
    katana = espada(g)
  for (let j = 0; j < 4; j++) {
    const pts = Array.from({ length: 31 }, (_, i) => {
      const t = i / 30,
        a = -2.5 + t * 4.75
      return [
        Math.sin(a) * (0.38 + j * 0.014),
        -0.14 + 0.23 * t + j * 0.013 + 0.04 * Math.sin(3 * a),
        0.2 + Math.cos(a) * 0.24,
      ]
    })
    curva(onda, pts, [0.035, 0.018, 0.011, 0.007][j], [0x2888c6, 0x6edeea, 0xd4ffff, 0xf4fcff][j])
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 0.65 - 0.6
    const x = Math.sin(a) * 0.42,
      y = 0.07 + i * 0.016,
      z = 0.2 + Math.cos(a) * 0.24
    curva(
      onda,
      [
        [x - 0.045, y - 0.04, z],
        [x, y + 0.042, z + 0.014],
        [x + 0.035, y + 0.058, z],
        [x + 0.048, y + 0.032, z - 0.016],
      ],
      0.009,
      0xbcf7fd,
    )
    ovo(onda, 0xb2f1ff, x + 0.052, y + 0.084, z, 0.013, 0.02, 0.011)
  }
  return (p, { direita, quadril }) => {
    onda.position.set(0, quadril.y + 0.13, 0)
    onda.scale.setScalar(pulso(p))
    onda.rotation.y = -0.68 + p * 1.9
    katana.position.copy(direita)
    katana.rotation.set(0.4 + 0.6 * p, 0, 0.9 - 1.9 * suave(p, 0.15, 0.83))
  }
}
function chamas(g) {
  const fogos = [grupo(g), grupo(g)]
  for (const fogo of fogos) {
    for (let i = 0; i < 5; i++) {
      const chama = parte(fogo, new T.ConeGeometry(0.043, 0.17, 7), i % 2 ? 0xffb7c9 : 0xf1518e)
      chama.position.set((i - 2) * 0.022, 0.054 + 0.018 * (i % 2), 0.016 * Math.cos(i))
      chama.rotation.z = (2 - i) * 0.2
    }
    ovo(fogo, 0xffd0d5, 0, 0, 0, 0.058, 0.032, 0.055)
  }
  return (p, { esquerda, direita }) =>
    fogos.forEach((o, i) => {
      o.position.copy(i ? direita : esquerda)
      o.scale.setScalar(pulso(p) * (0.87 + 0.18 * Math.sin(p * 15 + i)))
      o.rotation.y = p * 3 + i
    })
}
function trovao(g) {
  const faixas = []
  for (let i = 0; i < 5; i++) {
    const y = 0.055 * i
    faixas.push(
      curva(
        g,
        [
          [-0.44, y, 0],
          [-0.19, y + 0.035, 0],
          [-0.22, y - 0.009, 0.01],
          [0.13, y + 0.013, 0.01],
          [0.08, y - 0.026, 0.01],
          [0.4, y + 0.017, 0],
        ],
        i % 2 ? 0.005 : 0.01,
        i % 2 ? 0xfff4cd : 0xf9c33a,
      ),
    )
  }
  return (p, { quadril, raiz }) => {
    const t = suave(p, 0.15, 0.83)
    raiz.position.x += raiz.scale.x * 0.15 * Math.sin(TAU * t)
    g.position.set(-0.06, quadril.y, 0.27)
    g.scale.setScalar(Math.sin(Math.PI * t))
    g.rotation.z = -0.14
  }
}
function fera(g) {
  const espadas = [espada(g, true), espada(g, true)]
  const vulto = grupo(g)
  ovo(vulto, 0x657483, 0, 0.05, 0, 0.16, 0.115, 0.095)
  ovo(vulto, 0x768896, 0, 0.04, 0.085, 0.077, 0.06, 0.07)
  for (const s of [-1, 1]) {
    parte(vulto, new T.ConeGeometry(0.052, 0.12, 6), 0x687c8c, s * 0.107, 0.155, 0).rotation.z = -s * 0.34
    parte(vulto, new T.ConeGeometry(0.025, 0.082, 6), 0xf7dac3, s * 0.057, 0.05, 0.124).rotation.z = -s * 0.45
    ovo(vulto, 0xacdef0, s * 0.08, 0.089, 0.082, 0.021, 0.009, 0.008)
  }
  return (p, { cabeca, direita, esquerda }) => {
    const cruzar = suave(p, 0.24, 0.65)
    espadas.forEach((o, i) => {
      const s = i ? 1 : -1
      o.position.copy(i ? esquerda : direita)
      o.rotation.set(0.45, 0, s * (-0.34 + 1.45 * cruzar))
    })
    vulto.position.copy(cabeca).add(v(0.37, 0.02, 0.08))
    vulto.scale.setScalar(suave(p, 0.28, 0.61) * (1 - suave(p, 0.82, 1)))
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
const efeitos = {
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
  }
  const estado = { raiz, chao: 0 }
  for (const k of Object.keys(pontos)) estado[k] = v()
  const origem = raiz.position.clone(),
    giro = raiz.rotation.y
  let atual = null
  copia.tocar = (nome, t, passo) => {
    if (atual) {
      atual.grupo.visible = false
      raiz.position.copy(origem)
      raiz.rotation.y = giro
    }
    tocar(nome, t, passo)
    atual = null
    if (!temAssinatura(nome) || !copia.tem(nome)) return
    if (!guardados.has(nome)) {
      const g = grupo(raiz)
      guardados.set(nome, { grupo: g, animar: efeitos[nome](g) })
    }
    atual = guardados.get(nome)
    atual.grupo.visible = true
    raiz.updateWorldMatrix(true, true)
    for (const [k, n] of Object.entries(pontos)) raiz.worldToLocal(ossos.get(n).getWorldPosition(estado[k]))
    atual.animar(T.MathUtils.clamp(t / copia.duracao(nome), 0, 1), estado)
  }
  const descartar = copia.descartar.bind(copia)
  copia.descartar = () => {
    for (const fx of guardados.values()) {
      raiz.remove(fx.grupo)
      fx.grupo.traverse((o) => {
        o.geometry?.dispose()
        o.material?.dispose()
      })
    }
    descartar()
  }
}
