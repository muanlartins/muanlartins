import * as T from "three"
import { v, TAU, suave, pulso, grupo, parte, ovo, curva, aro } from "./formas-de-efeito.js"
import { faixaDaLamina } from "./rastros.js"

const fase = (p, a, b) => T.MathUtils.clamp((p - a) / (b - a), 0, 1)
const janela = (p, a, b, c, d) => suave(p, a, b) * (1 - suave(p, c, d))
const lista = (n, f) => Array.from({ length: n }, (_, i) => f(i))
const caixa = (g, cor, x, y, z, w, h, d) => parte(g, new T.BoxGeometry(w, h, d), cor, x, y, z)
const ponto = (a, x, y, z) => a.clone().add(v(x, y, z))

// A soft halo with an opaque chromatic centre stays readable on the white profile card.
function brilho(g, cor, raio) {
  const m = new T.Sprite(
    new T.SpriteMaterial({ color: cor, transparent: true, depthWrite: false, map: texturaDeLuz() }),
  )
  m.scale.set(raio, raio, 1)
  g.add(m)
  return m
}
let luz
function texturaDeLuz() {
  if (luz) return luz
  const n = 64,
    rgba = new Uint8Array(n * n * 4)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const dx = ((x + 0.5) / n) * 2 - 1,
        dy = ((y + 0.5) / n) * 2 - 1,
        r = Math.hypot(dx, dy),
        i = (y * n + x) * 4
      rgba.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - r) ** 2.1)], i)
    }
  luz = new T.DataTexture(rgba, n, n)
  luz.magFilter = T.LinearFilter
  luz.minFilter = T.LinearFilter
  luz.needsUpdate = true
  return luz
}

// Sample a curved stroke in three dimensions. The narrow highlight and coloured skirt share its path.
function fita(g, cor, borda, n = 19) {
  const geo = new T.BufferGeometry(),
    p = new T.Float32BufferAttribute(new Float32Array(n * 9), 3)
  p.setUsage(T.DynamicDrawUsage)
  geo.setAttribute("position", p)
  const cores = [],
    indices = []
  for (let i = 0; i < n; i++) {
    for (const c of [borda, cor, borda]) new T.Color(c).toArray(cores, cores.length)
    for (let k = 0; i && k < 2; k++) {
      const j = i * 3 + k
      indices.push(j - 3, j, j - 2, j - 2, j, j + 1)
    }
  }
  geo.setAttribute("color", new T.Float32BufferAttribute(cores, 3))
  geo.setIndex(indices)
  const m = new T.Mesh(
    geo,
    new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true, depthWrite: false }),
  )
  m.frustumCulled = false
  g.add(m)
  const pts = new Array(n),
    normal = v(),
    tangente = v()
  const perfil = lista(n, (i) => 0.045 + 0.955 * Math.sin((i / (n - 1)) * Math.PI) ** 0.58)
  return (amostra, largura, alpha = 1) => {
    m.visible = largura > 0.0003 && alpha > 0.01
    if (!m.visible) return
    for (let i = 0; i < n; i++) pts[i] = amostra(i / (n - 1))
    for (let i = 0; i < n; i++) {
      tangente.subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)])
      normal
        .set(-tangente.y, tangente.x, 0.19 * tangente.x)
        .normalize()
        .multiplyScalar(largura * perfil[i])
      const { x, y, z } = pts[i]
      p.setXYZ(i * 3, x - normal.x, y - normal.y, z - normal.z)
      p.setXYZ(i * 3 + 1, x, y, z)
      p.setXYZ(i * 3 + 2, x + normal.x, y + normal.y, z + normal.z)
    }
    p.needsUpdate = true
    m.material.opacity = alpha
  }
}
function selo(g, cor) {
  const s = grupo(g)
  for (const r of [0.078, 0.119]) aro(s, r, 0.0026, cor)
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6
    curva(
      s,
      [
        [0.08 * Math.cos(a), 0.08 * Math.sin(a), 0],
        [0.108 * Math.cos(a + 0.12), 0.108 * Math.sin(a + 0.12), 0],
        [0.082 * Math.cos(a + 0.25), 0.082 * Math.sin(a + 0.25), 0],
      ],
      0.002,
      cor,
    )
  }
  return s
}
export function laminasEmMovimento(cores, quantas) {
  return (g) => {
    const rastros = lista(quantas, (i) => faixaDaLamina(g, i, cores))
    return (p, { trilha }) => {
      if (!trilha?.length) return
      for (let i = 0; i < rastros.length; i++) {
        const deslocamento = trilha[0][i].fim.distanceTo(trilha.at(-1)[i].fim)
        rastros[i](trilha, suave(deslocamento, 0.045, 0.29) * pulso(p))
      }
    }
  }
}
export function pressaoDoPunho(g) {
  const ar = lista(4, () => fita(g, 0xe4eff6, 0x91a8b4))
  return (p, { direita }) => {
    const t = fase(p, 0.4, 0.72)
    ar.forEach((f, i) =>
      f(
        (u) => {
          const a = ((i + u * 0.65) * Math.PI) / 2,
            rad = 0.03 + 0.09 * t
          return ponto(direita, -0.03 * t + rad * Math.cos(a), rad * Math.sin(a), 0.03 + 0.04 * t)
        },
        0.006 * Math.sin(Math.PI * t),
      ),
    )
  }
}
export function tempoDeChuva(g) {
  const nevoa = grupo(g)
  for (const [x, y, r] of [
    [-0.12, 0, 0.078],
    [-0.061, 0.035, 0.084],
    [0.02, 0.058, 0.096],
    [0.094, 0.03, 0.065],
    [0.14, 0, 0.055],
    [0, -0.014, 0.114],
  ])
    ovo(nevoa, y > 0 ? 0xbbd4db : 0x839ead, x, y, 0, r, r * 0.7, r * 0.59)
  const vapor = lista(3, () => fita(g, 0xe0edf2, 0x86bac7)),
    chuva = lista(15, () => fita(g, 0xc7ecf4, 0x619bad, 5))
  return (p, { instrumentos, cabeca }) => {
    const de = instrumentos.extremidade("nuvem_de_chuva"),
      nuvem = ponto(cabeca, 0.38, 0.3, 0.1)
    nevoa.position.copy(nuvem)
    nevoa.scale.setScalar(janela(p, 0.16, 0.48, 0.88, 1))
    vapor.forEach((f, i) =>
      f(
        (u) => {
          const t = suave(p, 0.05, 0.46) * u,
            a = u * TAU * 1.5 + i * 2 + p * 9
          return de
            .clone()
            .lerp(nuvem, t)
            .add(v(0.035 * Math.cos(a), 0.02 * Math.sin(a), 0.032 * Math.sin(a)))
        },
        0.013 * janela(p, 0.04, 0.19, 0.48, 0.65),
      ),
    )
    chuva.forEach((f, i) => {
      const t = (2.6 * p + i * 0.347) % 1,
        a = i * 2.4
      f(
        (u) =>
          ponto(
            nuvem,
            0.13 * Math.cos(a) - 0.052 * t - 0.013 * u,
            -0.025 - 0.38 * t - 0.052 * u,
            0.06 * Math.sin(a),
          ),
        0.006 * janela(p, 0.38, 0.57, 0.88, 1),
      )
    })
  }
}
export function zoltraak(g) {
  const circulo = selo(g, 0xbca3df),
    centro = brilho(g, 0xcab2ff, 0.35)
  const tiros = lista(3, () => [fita(g, 0xfffbfc, 0x8263a4), fita(g, 0xfff4ff, 0xc8a5e5)])
  return (p, { instrumentos }) => {
    const de = instrumentos.extremidade("zoltraak")
    const dir = de
      .clone()
      .sub(instrumentos.medir("mao", [0, 0, 0]))
      .normalize()
    circulo.position.copy(de)
    circulo.quaternion.setFromUnitVectors(v(0, 0, 1), dir)
    circulo.rotateZ(p * 3)
    circulo.scale.setScalar(pulso(p))
    centro.position.copy(de)
    centro.material.opacity = pulso(p) * 0.9
    tiros.forEach(([raio, espiral], i) => {
      const t = fase(p, 0.23 + i * 0.18, 0.46 + i * 0.18),
        avanco = suave(t, 0, 0.46),
        recuo = suave(t, 0.45, 1)
      const amostra = (u) => de.clone().addScaledVector(dir, 0.81 * (recuo + (avanco - recuo) * u))
      const peso = Math.sin(t * Math.PI)
      raio(amostra, 0.043 * peso)
      espiral((u) => {
        const q = amostra(u),
          a = TAU * (1.7 * u - t)
        return q.add(v(-0.017 * Math.sin(a), 0.027 * Math.cos(a), 0.026 * Math.sin(a)))
      }, 0.009 * peso)
    })
  }
}
export function impactoDoMachado(g) {
  const trincas = lista(9, () => fita(g, 0x846650, 0xb8a088, 9))
  const po = lista(16, (i) => ovo(g, i % 3 ? 0xbfaa90 : 0x937557, 0, 0, 0, 1, 1, 1))
  return (p, { impactoDoMachado: pos, chao }) => {
    if (!pos) return
    const t = fase(p, 0.52, 0.97),
      explosao = suave(t, 0, 0.32)
    trincas.forEach((f, i) =>
      f(
        (u) => {
          const a = i * 2.4 + 0.095 * Math.sin(u * 16 + i),
            r = (0.035 + (0.24 + 0.09 * (i % 3)) * u) * explosao
          return v(pos.x + r * Math.cos(a), chao + 0.012 + 0.02 * Math.sin(u * Math.PI), pos.z + r * Math.sin(a))
        },
        0.012 * janela(t, 0, 0.08, 0.69, 1),
      ),
    )
    po.forEach((m, i) => {
      const a = i * 2.4,
        r = ((0.08 + 0.32 * t) * ((i % 3) + 3)) / 5
      m.position.set(
        pos.x + r * Math.cos(a),
        chao + 0.02 + (0.11 + 0.048 * (i % 4)) * Math.sin(Math.PI * t),
        pos.z + r * Math.sin(a),
      )
      m.scale.set(0.061, 0.043, 0.047).multiplyScalar(Math.sin(Math.PI * t) * (0.6 + 0.19 * (i % 4)))
    })
  }
}
export function orbeDaRaposa(g) {
  const foco = grupo(g)
  ovo(foco, 0x87d9eb, 0, 0, 0, 0.047, 0.06, 0.047)
  brilho(foco, 0x57abdf, 0.26)
  const lume = lista(4, (i) => fita(g, i % 2 ? 0xe0f7fc : 0xd5a8ed, i % 2 ? 0x649cd4 : 0x9562c6))
  return (p, { direita, esquerda }) => {
    function caminho(t) {
      const u = suave(t, 0.15, 0.83),
        a = u * Math.PI
      return direita
        .clone()
        .lerp(esquerda, u)
        .add(v(-0.57 * Math.sin(2 * a), 0.045 + 0.084 * Math.sin(a), 0.42 * Math.sin(a)))
    }
    const c = caminho(p)
    foco.position.copy(c)
    foco.scale.setScalar(pulso(p))
    lume.forEach((f, i) =>
      f(
        (u) => {
          const q = caminho(Math.max(0, p - u * 0.18)),
            a = p * 12 + i * Math.PI * 0.5 + u * 4,
            r = 0.044 * (1 - u)
          return ponto(q, r * Math.cos(a), r * Math.sin(a) + 0.075 * u * u, r * Math.sin(a * 0.9))
        },
        0.031 * pulso(p),
      ),
    )
  }
}
export function centelhaFinal(g) {
  const anel = selo(g, 0xd5ab4e),
    estrela = brilho(g, 0xffdb65, 0.47)
  const feixe = fita(g, 0xffffec, 0xe3a845),
    raios = lista(4, (i) => fita(g, 0xffffda, [0xf9c650, 0xc6a4e0, 0x81cedf, 0xffdf7b][i]))
  return (p, { instrumentos }) => {
    const de = instrumentos.extremidade("centelha_final"),
      dir = v(0.82, 0.26, 0.56).normalize()
    anel.position.copy(de)
    anel.rotation.set(-0.26, 0.78, p * 2)
    anel.scale.setScalar(janela(p, 0.03, 0.36, 0.66, 0.9))
    estrela.position.copy(de)
    estrela.material.opacity = pulso(p)
    const peso = janela(p, 0.43, 0.5, 0.68, 0.83),
      t = suave(p, 0.42, 0.52)
    const linha = (u) => de.clone().addScaledVector(dir, 0.97 * t * u)
    feixe(linha, 0.065 * peso)
    raios.forEach((f, i) =>
      f((u) => {
        const a = (i * Math.PI) / 2 + u * 5 - p * 7,
          r = 0.043 * Math.sin(Math.PI * u)
        return linha(u).add(v(-r * Math.sin(a), r * Math.cos(a), r * Math.sin(a)))
      }, 0.012 * peso),
    )
  }
}
export function fogueteDeFesta(g) {
  const peixe = grupo(g)
  ovo(peixe, 0x69719b, 0, 0, 0, 0.047, 0.108, 0.05)
  ovo(peixe, 0xd44f85, 0, 0.068, 0, 0.046, 0.061, 0.05)
  for (const s of [-1, 1]) {
    const fin = parte(peixe, new T.ConeGeometry(0.043, 0.1, 3), 0x6bbdce, s * 0.039, -0.064, 0)
    fin.rotation.z = -s * 0.58
    ovo(peixe, 0xf9cc63, s * 0.034, 0.071, 0.034, 0.013, 0.013, 0.009)
  }
  const fumaca = lista(6, (i) => brilho(g, i % 2 ? 0xae9ccf : 0x84b6ca, 0.14))
  const artificio = lista(25, (i) => fita(g, 0xffefcb, [0xd84a8e, 0x74b6d4, 0x9f83c9, 0xe0ac4a][i % 4], 10))
  return (p, { direita, cabeca }) => {
    const alvo = ponto(cabeca, -0.34, 0.33, 0.12)
    const rota = (t) =>
      direita
        .clone()
        .lerp(alvo, t)
        .add(v(-0.09 * Math.sin(t * Math.PI), 0.07 * Math.sin(t * Math.PI), 0.13 * Math.sin(t * Math.PI)))
    const t = suave(p, 0.13, 0.52)
    peixe.position.copy(rota(t))
    peixe.rotation.z = 0.54 - 0.22 * t
    peixe.visible = p > 0.03 && p < 0.52
    fumaca.forEach((m, i) => {
      const u = t - i * 0.063
      m.position.copy(rota(Math.max(0, u)))
      m.material.opacity = janela(p, 0.15, 0.27, 0.53, 0.64) * fase(u, 0, 0.1) * 0.72
    })
    artificio.forEach((f, i) => {
      const a = i * 2.4,
        r = 0.32 + (0.18 * (i % 4)) / 3,
        t = fase(p, 0.5 + (i % 3) * 0.023, 0.85 + (i % 4) * 0.045)
      f(
        (u) => {
          const k = (1 - (1 - t) ** 2) * (0.34 + 0.66 * u)
          return ponto(alvo, Math.cos(a) * r * k, Math.sin(a) * r * k - 0.095 * k * k, 0.08 * Math.cos(i) * k)
        },
        0.021 * Math.sin(Math.PI * t),
      )
    })
  }
}
const fraseDoOrgao = [
  [2, 5, 3, 6, 4, 1, 3, 5],
  [11, 8, 12, 9, 13, 10, 12, 8],
]
export function teclaDoOrgao(p, sinal) {
  const frase = fraseDoOrgao[sinal > 0 ? 0 : 1],
    tempo = 8 * p + (sinal > 0 ? 0 : 0.26)
  const indice = Math.floor(tempo),
    fase = tempo - indice,
    atual = frase[indice % 8],
    proxima = frase[(indice + 1) % 8]
  const deslize = suave(fase, 0.54, 0.96)
  return {
    indice: atual,
    x: (atual + (proxima - atual) * deslize - 7) * 0.03,
    altura: 0.035 * Math.sin(deslize * Math.PI),
    pressao: janela(fase, 0, 0.14, 0.45, 0.61),
  }
}
export function orgaoDeTubos(g) {
  const console = grupo(g)
  caixa(console, 0x553d39, 0, -0.024, 0, 0.54, 0.08, 0.19)
  caixa(console, 0x976b48, 0, -0.073, -0.02, 0.49, 0.035, 0.17)
  const teclas = lista(15, (i) => caixa(console, 0xe9ddbb, (i - 7) * 0.03, 0.024, 0.032, 0.027, 0.015, 0.086))
  for (let i = 0; i < 14; i++)
    if (i % 7 !== 2 && i % 7 !== 6) caixa(console, 0x373439, (i - 6.5) * 0.03, 0.042, 0.011, 0.016, 0.017, 0.052)
  const tubos = lista(14, (i) => {
    const s = i % 2 ? 1 : -1,
      j = Math.floor(i / 2),
      x = s * (0.105 + j * 0.032),
      h = 0.12 + 0.047 * j + 0.033 * Math.cos(j * 1.4)
    const perfil = [
      [0.018, 0],
      [0.021, 0.04],
      [0.012, 0.074],
      [0.021, 0.091],
      [0.021, h],
      [0.023, h + 0.008],
      [0.016, h + 0.008],
      [0.015, h - 0.025],
    ]
    const m = parte(
      console,
      new T.LatheGeometry(
        perfil.map(([r, y]) => new T.Vector2(r, y)),
        12,
      ),
      j % 2 ? 0x75938c : 0x8ea79c,
      x,
      0.026,
      -0.074,
    )
    const cores = []
    const normal = m.geometry.getAttribute("normal")
    for (let k = 0; k < normal.count; k++) {
      const faixa = 0.54 + 0.42 * Math.max(0, -0.64 * normal.getX(k) - 0.77 * normal.getZ(k)) ** 3
      cores.push(faixa, faixa, faixa)
    }
    m.geometry.setAttribute("color", new T.Float32BufferAttribute(cores, 3))
    m.material.vertexColors = true
    caixa(console, 0x46443e, x, 0.135, -0.095, 0.026, 0.018, 0.004)
    caixa(console, 0xd5b37f, x, 0.124, -0.095, 0.027, 0.004, 0.004)
    parte(console, new T.CylinderGeometry(0.0235, 0.0235, 0.009, 12), 0xb69c70, x, 0.032 + h, -0.074)
    return m
  })
  const base = grupo(console)
  caixa(base, 0x594a3f, 0, 0.15, 0, 0.44, 0.28, 0.12)
  for (const s of [-1, 1]) {
    caixa(base, 0x795a46, s * 0.234, 0.5, -0.017, 0.048, 1, 0.085)
    curva(
      base,
      [
        [s * 0.21, 0.11, -0.072],
        [s * 0.145, 0.27, -0.072],
        [s * 0.055, 0.32, -0.072],
        [0, 0.26, -0.072],
      ],
      0.01,
      0xb29872,
    )
  }
  for (const s of [-1, 1]) {
    curva(
      console,
      [
        [s * 0.275, -0.02, -0.03],
        [s * 0.28, 0.14, -0.07],
        [s * 0.29, 0.22, -0.07],
      ],
      0.012,
      0xad8b5b,
    )
  }
  return (p, { quadril }) => {
    const t = pulso(p)
    console.position.copy(quadril).add(v(0, 0.125, 0.31))
    base.position.y = -console.position.y
    base.scale.y = console.position.y
    console.rotation.y = Math.PI
    console.scale.setScalar(t)
    const acorde = [teclaDoOrgao(p, 1), teclaDoOrgao(p, -1)]
    teclas.forEach((m, i) => {
      m.rotation.x = 0.19 * (acorde.find((n) => n.indice === i)?.pressao ?? 0)
    })
    tubos.forEach((m, i) =>
      m.material.color
        .set(i % 2 ? 0x75938c : 0x8ea79c)
        .lerp(new T.Color(0xbbe8d6), 0.45 * Math.max(0, Math.sin(p * 23 + i * 1.27)) ** 8),
    )
  }
}
export function solo(g) {
  const notas = lista(4, () => {
    const n = grupo(g)
    ovo(n, 0x6f94a3, 0, 0, 0, 0.021, 0.014, 0.005)
    caixa(n, 0x577984, 0.017, 0.028, 0, 0.006, 0.058, 0.005)
    return n
  })
  return (p, { instrumentos }) => {
    const boca = instrumentos.medir("mao", [0, -0.66, 0])
    notas.forEach((n, i) => {
      const t = (1.65 * p + i / 4) % 1
      n.position.copy(boca).add(v(-0.23 * t, 0.21 * t + 0.028 * Math.sin(t * 9), 0.12 * t))
      n.rotation.z = -0.24 + 0.25 * t
      n.scale.setScalar(pulso(p) * Math.sin(t * Math.PI))
    })
  }
}
export function planoGenial(g) {
  const folha = grupo(g)
  caixa(folha, 0x305468, 0, 0, 0, 0.25, 0.18, 0.012)
  const tinta = 0xa4dad6
  for (let i = 0; i < 5; i++) caixa(folha, 0x51777d, -0.1 + i * 0.05, 0, 0.009, 0.002, 0.15, 0.002)
  curva(
    folha,
    [
      [-0.1, -0.045, 0.012],
      [-0.055, 0.018, 0.012],
      [0.025, 0, 0.012],
      [0.085, 0.059, 0.012],
    ],
    0.004,
    tinta,
  )
  const alvo = aro(folha, 0.019, 0.003, 0xf0cf73)
  alvo.position.set(0.085, 0.059, 0.013)
  return (p, { esquerda }) => {
    folha.position.copy(esquerda).add(v(0.05, 0.075, 0.035))
    folha.rotation.set(-0.18, 0.18, -0.11)
    folha.scale.setScalar(pulso(p))
  }
}
export function estrelaDoMar(g) {
  const spray = lista(5, () => fita(g, 0xeef8ed, 0x85c9d4))
  return (p, { quadril, chao }) =>
    spray.forEach((f, i) => {
      const t = fase(p, 0.25, 0.88),
        a = (i * TAU) / 5
      f(
        (u) => {
          const k = (0.3 + 0.7 * u) * t
          return v(
            quadril.x + 0.4 * k * Math.cos(a),
            chao + 0.014 + 0.16 * Math.sin(k * Math.PI),
            quadril.z + 0.32 * k * Math.sin(a),
          )
        },
        0.013 * Math.sin(t * Math.PI),
      )
    })
}

export function vazioRoxo(g) {
  const cargas = [0xef456b, 0x538df2].map((c) => brilho(g, c, 0.26))
  const plasma = brilho(g, 0xab51ee, 0.43)
  const cascas = lista(5, (i) => fita(g, 0xe8cffa, i % 2 ? 0x875ed4 : 0xb262cc))
  return (p, { direita, esquerda }) => {
    const unir = suave(p, 0.19, 0.52),
      disparo = suave(p, 0.56, 0.87)
    const centro = direita
      .clone()
      .lerp(esquerda, 0.5)
      .add(v(0, 0.036, 0.065))
    const projetil = ponto(centro, -0.32 * disparo, 0.08 * disparo, 0.64 * disparo)
    const aceso = janela(p, 0.34, 0.54, 0.81, 0.99)
    for (const [i, m] of cargas.entries()) {
      m.position.copy(i ? esquerda : direita).lerp(centro, unir)
      m.material.opacity = janela(p, 0.02, 0.18, 0.48, 0.58)
    }
    plasma.position.copy(projetil)
    plasma.material.opacity = aceso
    cascas.forEach((f, i) =>
      f((u) => {
        const a = p * 17 + (i * TAU) / 5 + u * 4.5,
          r = 0.068 + 0.03 * Math.sin(u * Math.PI)
        return ponto(
          projetil,
          r * Math.cos(a) + 0.13 * u * disparo,
          r * Math.sin(a) - 0.025 * u * disparo,
          r * Math.sin(a + i) - 0.29 * u * disparo,
        )
      }, 0.017 * aceso),
    )
  }
}
