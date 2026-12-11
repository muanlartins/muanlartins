import * as T from "three"
import { v, TAU, suave, pulso, parte, ovo, curva, aro, grupo } from "./formas-de-efeito.js"

const fase = (p, inicio, fim) => T.MathUtils.clamp((p - inicio) / (fim - inicio), 0, 1)
const sequencia = (n, criar) => Array.from({ length: n }, (_, i) => criar(i))
const caixa = (g, cor, x, y, z, w, h, d) => parte(g, new T.BoxGeometry(w, h, d), cor, x, y, z)

function haste(g, cor, raio, comprimento) {
  return parte(g, new T.CylinderGeometry(raio * 0.88, raio, comprimento, 12), cor, 0, comprimento * 0.35)
}
function espada(g) {
  haste(g, 0x623d34, 0.015, 0.11)
  ovo(g, 0xd8aa55, 0, 0.074, 0, 0.047, 0.012, 0.024)
  const ponta = parte(g, new T.ConeGeometry(0.028, 0.46, 4), 0xc8e1e6, 0, 0.3, 0)
  ponta.scale.z = 0.37
}
function entrePontos(m, a, b) {
  m.position.copy(a).lerp(b, 0.5)
  const delta = v().subVectors(b, a)
  m.scale.y = delta.length()
  if (m.scale.y > 0.00001) m.quaternion.setFromUnitVectors(v(0, 1, 0), delta.normalize())
}
function chuva(g) {
  const nuvem = grupo(g)
  for (const [x, y, r] of [
    [-0.09, 0, 0.076],
    [0, 0.036, 0.094],
    [0.09, 0, 0.068],
    [0, -0.01, 0.095],
  ])
    ovo(nuvem, 0xb5ccd7, x, y, 0, r, r * 0.66, r * 0.55)
  const gotas = sequencia(15, (i) => ovo(g, i % 2 ? 0x58b5e4 : 0x8dd4f4, 0, 0, 0, 0.008, 0.026, 0.008))
  return (p, { cabeca }) => {
    nuvem.position.copy(cabeca).add(v(0.34, 0.31, 0.08))
    nuvem.scale.setScalar(pulso(p))
    gotas.forEach((m, i) => {
      const u = (p * 2.7 + i * 0.383) % 1
      m.position
        .copy(nuvem.position)
        .add(v(0.12 * Math.sin(2.4 * i) - 0.04 * u, -0.025 - 0.45 * u, 0.06 * Math.cos(i)))
      m.visible = p > 0.18 && p < 0.93 && u < 0.94
    })
  }
}
function elastico(g) {
  const pele = parte(g, new T.CylinderGeometry(0.034, 0.033, 1, 14), 0xe3ae87)
  const punho = ovo(g, 0xe3ae87, 0, 0, 0, 0.056, 0.057, 0.056)
  return (p, { direita, pele: cor }) => {
    const alcance = suave(p, 0.18, 0.45) * (1 - suave(p, 0.6, 0.87))
    const ponta = direita.clone().add(v(-0.34, 0.37, 0.26).multiplyScalar(alcance))
    entrePontos(pele, direita, ponta)
    punho.position.copy(ponta)
    for (const m of [pele, punho]) {
      m.material.color.set(cor ?? "#e3ae87")
      m.visible = alcance > 0.025
    }
  }
}
function laminas(quantas) {
  return (g) => {
    const armas = sequencia(quantas, () => {
      const arma = grupo(g)
      espada(arma)
      return arma
    })
    return (p, { direita, esquerda, cabeca }) => {
      const golpe = Math.sin(Math.PI * suave(p, 0.2, 0.83))
      armas.forEach((arma, i) => {
        arma.scale.setScalar(pulso(p))
        arma.position.copy([direita, esquerda, cabeca][i])
        if (i === 2) arma.position.add(v(-0.055, -0.037, 0.205))
        arma.rotation.set(0.34 + 0.55 * golpe, 0, i === 2 ? 1.49 : (i === 0 ? 1 : -1) * (0.37 + 1.18 * golpe))
      })
    }
  }
}
function chute(g) {
  const fogo = sequencia(11, (i) => parte(g, new T.ConeGeometry(0.034, 0.13, 7), i % 2 ? 0xffa32b : 0xf85c32))
  return (p, { pe, raiz }) => {
    const giro = suave(p, 0.17, 0.77)
    raiz.rotation.y += giro * TAU
    fogo.forEach((m, i) => {
      const a = i * 2.4 + p * 18
      m.position.copy(pe).add(v(0.062 * Math.cos(a), 0.02 + 0.012 * i, 0.063 * Math.sin(a)))
      m.rotation.z = 0.55 * Math.sin(a)
      m.scale.setScalar(pulso(p) * (0.62 + 0.42 * Math.abs(Math.sin(i + p * 13))))
    })
  }
}
function vento(g) {
  const batuta = grupo(g)
  haste(batuta, 0xe7ddbb, 0.008, 0.27)
  const fitas = sequencia(3, (i) =>
    curva(
      g,
      sequencia(24, (j) => {
        const a = (j / 23) * 4.9
        return [0.22 * Math.cos(a), 0.031 * a, 0.14 * Math.sin(a)]
      }),
      0.006,
      i % 2 ? 0x9ddcca : 0xd6f0dd,
    ),
  )
  return (p, { direita }) => {
    batuta.position.copy(direita)
    batuta.rotation.z = 0.8 * Math.sin(p * TAU)
    fitas.forEach((m, i) => {
      const u = (p * 1.3 + i / 3) % 1
      m.position.copy(direita).add(v(-0.05 - 0.22 * u, 0.04 + 0.14 * u, 0.15 + 0.17 * u))
      m.rotation.y = p * 8 + i * 2
      m.scale.setScalar(Math.sin(Math.PI * u) * pulso(p))
    })
  }
}
function mapa(g) {
  const papel = grupo(g)
  caixa(papel, 0xe6cb8e, 0, 0, 0, 0.35, 0.21, 0.009)
  curva(
    papel,
    [
      [-0.14, 0, 0.011],
      [-0.08, 0.045, 0.011],
      [-0.02, -0.035, 0.011],
      [0.09, 0.029, 0.011],
    ],
    0.005,
    0x9d6043,
  )
  for (const s of [-1, 1]) {
    const x = caixa(papel, 0xa84c3a, 0.093, 0.032, 0.014, 0.047, 0.007, 0.006)
    x.rotation.z = s * 0.8
    parte(papel, new T.CylinderGeometry(0.021, 0.021, 0.225, 12), 0xc7a772, s * 0.178, 0, 0)
  }
  return (p, { esquerda, direita }) => {
    papel.position.copy(esquerda).lerp(direita, 0.5)
    papel.position.z += 0.045
    papel.scale.set(0.12 + 0.88 * pulso(p), pulso(p), 1)
    papel.rotation.x = -0.42
  }
}
function harpa(g) {
  const arco = grupo(g)
  curva(
    arco,
    [
      [-0.04, -0.04, 0],
      [0.17, 0.02, 0],
      [0.17, 0.24, 0],
      [0.06, 0.2, 0],
      [-0.04, -0.04, 0],
    ],
    0.015,
    0xcc9a52,
  )
  for (let i = 1; i <= 5; i++)
    curva(
      arco,
      [
        [i * 0.026, -0.035 + i * 0.009, 0],
        [i * 0.026, 0.15 + i * 0.012, 0],
      ],
      0.0025,
      0xffde8e,
    )
  const asas = [-1, 1].map((s) => {
    const asa = grupo(g)
    for (let i = 0; i < 5; i++) {
      const pena = ovo(
        asa,
        i % 2 ? 0xe7dcca : 0xf6efd9,
        s * (0.056 + i * 0.039),
        -0.015 * i,
        0,
        0.115,
        0.026,
        0.015,
      )
      pena.rotation.z = s * (0.49 - 0.12 * i)
    }
    return asa
  })
  const notas = sequencia(5, (i) => {
    const n = grupo(g)
    ovo(n, 0xcbb778, 0, 0, 0, 0.021, 0.014, 0.009)
    haste(n, 0xab9958, 0.004, 0.061).position.x = 0.014
    n.rotation.z = -0.16 * i
    return n
  })
  return (p, { esquerda, cabeca }) => {
    asas.forEach((asa, i) => {
      const s = i ? 1 : -1,
        abrir = pulso(p)
      asa.position.copy(cabeca).add(v(s * 0.15, -0.23, -0.09))
      asa.rotation.y = s * (1.45 - 1.24 * abrir)
      asa.rotation.z = s * (-0.54 + 0.65 * abrir)
      asa.scale.setScalar(abrir * 1.45)
    })
    arco.position.copy(esquerda)
    arco.rotation.z = -0.23
    arco.scale.setScalar(pulso(p))
    notas.forEach((n, i) => {
      const t = (p * 1.4 + 0.2 * i) % 1
      n.position.copy(esquerda).add(v(0.13 + 0.23 * t, 0.12 + 0.24 * t + 0.035 * Math.sin(t * 10), 0.07))
      n.scale.setScalar(Math.sin(t * Math.PI) * pulso(p))
    })
  }
}
function flores(quantas) {
  return (g) => {
    const jardim = sequencia(quantas, (i) => {
      const flor = grupo(g)
      haste(flor, 0x6c955f, 0.005, 0.085)
      for (let k = 0; k < 5; k++) {
        const a = (k * TAU) / 5
        ovo(
          flor,
          i % 3 === 0 ? 0xe694a8 : i % 3 === 1 ? 0xa0a4dc : 0xf5e4ae,
          0.024 * Math.cos(a),
          0.066 + 0.015 * Math.sin(a),
          0.018 * Math.sin(a),
          0.023,
          0.017,
          0.019,
        )
      }
      ovo(flor, 0xe2b45b, 0, 0.066, 0.003, 0.015, 0.015, 0.015)
      return flor
    })
    return (p, { quadril, chao, esquerda }) =>
      jardim.forEach((m, i) => {
        const a = i * 2.4,
          r = 0.15 + (0.26 * (i % 7)) / 6
        if (quantas === 1) m.position.copy(esquerda)
        else m.position.set(quadril.x + Math.cos(a) * r, chao + 0.007, quadril.z + Math.sin(a) * r)
        m.scale.setScalar(
          suave(p, 0.06 + i * 0.015, 0.35 + i * 0.016) * (1 - suave(p, 0.87, 1)) * (quantas === 1 ? 2 : 1),
        )
      })
  }
}
function magiaLinear(cor, quantas) {
  return (g) => {
    const raios = sequencia(quantas, () => {
      const r = grupo(g)
      ovo(r, cor, 0, 0, 0, 0.034, 0.034, 0.24)
      ovo(r, 0xfff7dc, 0, 0, 0, 0.017, 0.017, 0.27)
      return r
    })
    const circulo = aro(g, 0.107, 0.008, cor)
    return (p, { direita }) => {
      circulo.position.copy(direita)
      circulo.rotation.y = -0.88
      circulo.scale.setScalar(pulso(p))
      raios.forEach((m, i) => {
        const t = fase(p, 0.25 + i * 0.13, 0.61 + i * 0.11)
        m.position.copy(direita).add(v(-0.4 * t, 0.03 + (i - 1) * 0.035 * t, 0.52 * t))
        m.rotation.y = -0.7
        m.scale.setScalar(Math.sin(t * Math.PI) * (quantas === 1 ? 1.7 : 1))
      })
    }
  }
}
function impacto(g, tipo) {
  const mao = grupo(g)
  if (tipo !== "lama") {
    haste(mao, 0x794f39, 0.014, 0.3)
    if (tipo === "machado") {
      const lua = parte(mao, new T.CylinderGeometry(0.092, 0.084, 0.027, 6), 0xb8cbd2, 0, 0.165, 0)
      lua.rotation.x = Math.PI / 2
      lua.scale.x = 1.32
    } else caixa(mao, 0x7e818e, 0, 0.15, 0, 0.14, 0.06, 0.065)
  }
  const cor = tipo === "lama" ? 0x936844 : tipo === "machado" ? 0xc9b68e : 0xc7866e
  const detritos = sequencia(14, (i) => ovo(g, cor, 0, 0, 0, 0.016 + (i % 3) * 0.006, 0.016, 0.018))
  return (p, { direita, chao }) => {
    mao.position.copy(direita)
    mao.rotation.z = 0.72 - 2.7 * suave(p, 0.25, 0.55)
    mao.scale.setScalar(pulso(p))
    detritos.forEach((m, i) => {
      const t = fase(p, 0.43 + (i % 4) * 0.023, 0.92 + (i % 3) * 0.02),
        a = i * 2.4
      m.position.set(
        direita.x + 0.27 * t * Math.cos(a),
        chao + 0.018 + (0.18 + (i % 3) * 0.06) * Math.sin(t * Math.PI),
        direita.z + 0.15 + 0.23 * t * Math.sin(a),
      )
      m.scale.setScalar(Math.sin(t * Math.PI) * (0.02 + (i % 3) * 0.005))
    })
  }
}
function estatua(g) {
  const base = parte(g, new T.CylinderGeometry(0.23, 0.28, 0.065, 8), 0xadb6b5)
  const estrelas = sequencia(6, (i) => parte(g, new T.OctahedronGeometry(0.027), i % 2 ? 0xf7d17a : 0xf7e9b3))
  return (p, { quadril, cabeca, chao }) => {
    base.position.set(quadril.x, chao + 0.015, quadril.z)
    base.scale.setScalar(pulso(p))
    estrelas.forEach((m, i) => {
      const a = (i * TAU) / 6 + p * 0.65
      m.position.copy(cabeca).add(v(0.37 * Math.cos(a), 0.05 + 0.34 * Math.sin(a), 0.1))
      m.scale.setScalar(pulso(p) * (0.4 + 0.6 * Math.sin(i + p * 8) ** 2))
    })
  }
}
function barril(g) {
  const tonel = grupo(g)
  parte(tonel, new T.CylinderGeometry(0.103, 0.103, 0.22, 14), 0xa16d48)
  for (const y of [-0.086, 0.086]) parte(tonel, new T.CylinderGeometry(0.108, 0.108, 0.024, 14), 0x555d65, 0, y)
  const espuma = sequencia(18, (i) => ovo(g, i % 2 ? 0xffecba : 0xfff7db, 0, 0, 0, 0.018, 0.021, 0.018))
  return (p, { direita, esquerda }) => {
    tonel.position.copy(direita).lerp(esquerda, 0.5)
    tonel.position.z += 0.07
    tonel.rotation.z = 0.16 + 0.53 * Math.sin(p * 21) * pulso(p)
    tonel.scale.setScalar(pulso(p))
    espuma.forEach((m, i) => {
      const t = fase(p, 0.29 + 0.016 * i, 0.7 + 0.015 * i)
      m.position
        .copy(tonel.position)
        .add(
          v(
            0.28 * t * Math.cos(i * 2.4),
            0.11 + 0.35 * Math.sin(t * Math.PI) - 0.11 * t,
            0.04 + 0.18 * t * Math.sin(i * 2.4),
          ),
        )
      m.visible = t > 0 && t < 1
    })
  }
}
function orbe(g, roxo = false) {
  const energias = (roxo ? [0xe05f92, 0x63aee8, 0xa36bef] : [0x7cc6f6]).map((c) => {
    const bola = grupo(g)
    ovo(bola, c, 0, 0, 0, 0.074, 0.074, 0.074)
    const halo = aro(bola, 0.092, 0.006, 0xdfedff)
    halo.rotation.x = 0.8
    return bola
  })
  return (p, { direita, esquerda }) =>
    energias.forEach((m, i) => {
      const t = roxo ? suave(p, 0.2, 0.55) : 0.5 - 0.5 * Math.cos(p * TAU * 1.45)
      m.position.copy(i === 1 ? esquerda : direita).lerp(i === 1 ? direita : esquerda, roxo ? t * 0.5 : t)
      m.position.y += 0.07 + 0.15 * Math.sin(t * Math.PI)
      if (roxo && i === 2) m.position.z += 0.48 * suave(p, 0.57, 0.9)
      const tamanho = roxo ? (i === 2 ? suave(p, 0.39, 0.62) : 1 - suave(p, 0.35, 0.6)) : 1
      m.scale.setScalar(tamanho * pulso(p))
      m.rotation.y = p * 8
    })
}
function foguete(g) {
  const nave = grupo(g)
  haste(nave, 0xbf5483, 0.032, 0.14)
  parte(nave, new T.ConeGeometry(0.042, 0.075, 9), 0x645b9c, 0, 0.12)
  const faixas = sequencia(16, (i) => ovo(g, [0xe694c3, 0x85cae9, 0xffcd74][i % 3], 0, 0, 0, 0.011, 0.035, 0.011))
  return (p, { direita, cabeca }) => {
    const alvo = cabeca.clone().add(v(-0.32, 0.35, 0.12)),
      u = suave(p, 0.12, 0.56)
    nave.position.copy(direita).lerp(alvo, u)
    nave.rotation.z = 0.37
    nave.visible = p > 0.04 && p < 0.56
    faixas.forEach((m, i) => {
      const t = fase(p, 0.54, 0.97),
        a = (i * TAU) / 16
      m.position
        .copy(alvo)
        .add(v(0.24 * t * Math.cos(a), 0.24 * t * Math.sin(a) - 0.055 * t * t, 0.045 * t * Math.cos(i)))
      m.rotation.z = a - Math.PI / 2
      m.visible = t > 0 && t < 1
    })
  }
}
function bussola(g) {
  const caixaDaBussola = caixa(g, 0x76523b, 0, 0, 0, 0.105, 0.036, 0.1)
  const mostrador = ovo(g, 0xd4b778, 0, 0, 0, 0.043, 0.009, 0.043)
  const ponteiro = caixa(g, 0x63363d, 0, 0, 0, 0.012, 0.008, 0.068)
  return (p, { esquerda, raiz }) => {
    caixaDaBussola.position.copy(esquerda)
    mostrador.position.copy(esquerda)
    mostrador.position.y += 0.021
    ponteiro.position.copy(mostrador.position)
    ponteiro.position.y += 0.01
    ponteiro.rotation.y = 5 * Math.sin(p * 5)
    raiz.rotation.y += 0.7 * Math.sin(p * TAU) * pulso(p)
    for (const m of [caixaDaBussola, mostrador, ponteiro]) m.visible = p > 0.04 && p < 0.96
  }
}
function bandeira(g) {
  const pau = grupo(g)
  haste(pau, 0x976c48, 0.012, 0.58)
  const pano = caixa(pau, 0x36323c, 0.106, 0.32, 0, 0.21, 0.14, 0.008)
  ovo(pano, 0xf6e8cb, 0, 0.012, 0.008, 0.034, 0.029, 0.005)
  for (const s of [-1, 1]) caixa(pano, 0xf6e8cb, 0, -0.026, 0.01, 0.082, 0.009, 0.007).rotation.z = s * 0.42
  return (p, { esquerda }) => {
    pau.position.copy(esquerda)
    pau.rotation.z = -0.26 - 0.12 * Math.sin(p * 7)
    pano.rotation.y = 0.35 * Math.sin(p * 14)
    pau.scale.setScalar(pulso(p))
  }
}
function orgao(g) {
  const piano = grupo(g)
  caixa(piano, 0x477d79, 0, 0, 0, 0.39, 0.08, 0.16)
  for (let i = 0; i < 9; i++) {
    const x = i * 0.04 - 0.16
    caixa(piano, 0xceddcc, x, 0.048, 0.035, 0.035, 0.016, 0.083)
    const h = 0.15 + 0.11 * Math.cos(i * 0.7)
    parte(piano, new T.CylinderGeometry(0.015, 0.015, h, 10), 0x87b7a7, x, 0.06 + h / 2, -0.065)
  }
  return (p, { esquerda, direita }) => {
    piano.position.copy(esquerda).lerp(direita, 0.5)
    piano.position.y -= 0.06
    piano.position.z += 0.065
    piano.scale.setScalar(pulso(p))
  }
}
function surfe(estilo) {
  return (g) => {
    const prancha = grupo(g)
    ovo(prancha, estilo === "resgate" ? 0xf0b453 : 0x62b5b5, 0, 0, 0, 0.39, 0.024, 0.125)
    ovo(prancha, 0xffe9b7, 0, 0.018, 0, 0.36, 0.008, 0.019)
    const boia = estilo === "resgate" ? ovo(g, 0xe85f45, 0, 0, 0, 0.065, 0.13, 0.045) : null
    // Cross sections grow from the trough behind the board into a curling lip.
    const tubo = estilo === "tubo"
    const pos = [],
      indices = []
    const linhas = 19,
      colunas = 9
    for (let i = 0; i < linhas; i++) {
      const x = i / (linhas - 1),
        onda = Math.sin(Math.PI * x)
      for (let j = 0; j < colunas; j++) {
        const t = j / (colunas - 1)
        pos.push(
          (x - 0.5) * 1.02,
          onda * (tubo ? 0.64 : 0.16) * Math.sin(t * (tubo ? 2.12 : 1.47)),
          -0.07 - 0.19 * Math.sin(t * Math.PI) + (tubo ? 0.22 : 0.045) * t * t,
        )
        if (i && j) {
          const k = i * colunas + j
          indices.push(k - colunas - 1, k - 1, k, k - colunas - 1, k, k - colunas)
        }
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3))
    geo.setIndex(indices)
    const onda = grupo(g)
    parte(onda, geo, tubo ? 0x4796a8 : 0x68b9c7)
    for (const j of [2, 5, 8]) {
      const borda = sequencia(linhas, (i) => pos.slice((i * colunas + j) * 3, (i * colunas + j) * 3 + 3))
      curva(onda, borda, j === 8 ? 0.014 : 0.006, j === 8 ? 0xd3f2ef : 0x96d6dc)
    }
    return (p, { pe, peEsquerdo, esquerda, raiz }) => {
      const apoio = pe.clone().lerp(peEsquerdo, 0.5)
      prancha.position.copy(apoio)
      prancha.position.y -= 0.068
      prancha.rotation.y = 0.31
      const ar = estilo === "aereo" ? Math.sin(p * Math.PI) : 0
      raiz.position.y += 0.13 * ar
      prancha.rotation.z = 0.12 * Math.sin(p * TAU)
      if (ar) prancha.rotation.y += TAU * suave(p, 0.25, 0.74)
      prancha.scale.setScalar(pulso(p))
      if (boia) {
        boia.position.copy(esquerda)
        boia.scale.set(0.065, 0.13, 0.045).multiplyScalar(pulso(p))
      }
      onda.position.copy(apoio)
      onda.position.y -= 0.065 + ar * 0.1
      onda.position.x += 0.07 * Math.sin(p * TAU)
      onda.scale.setScalar(pulso(p))
    }
  }
}
function particulas(tipo) {
  return (g) => {
    const bolhas = tipo === "bolhas",
      escuro = tipo === "fulgor",
      coice = tipo === "coice"
    const pontos = sequencia(12, (i) => {
      if (bolhas) {
        const b = grupo(g)
        aro(b, 0.027 + (i % 3) * 0.009, 0.003, 0x91cfe1)
        ovo(b, 0xe4f6fa, -0.013, 0.016, 0, 0.006, 0.006, 0.004)
        return b
      }
      if (escuro)
        return curva(
          g,
          [
            [0, 0, 0],
            [0.025, 0.033, 0],
            [0.018, 0.056, 0],
            [0.043, 0.087, 0.01],
          ],
          0.007,
          i % 2 ? 0xc54152 : 0x392e43,
        )
      return parte(
        g,
        new T.OctahedronGeometry(0.02 + (i % 3) * 0.006),
        coice ? 0xc4b092 : i % 2 ? 0xe6a969 : 0xc45150,
      )
    })
    return (p, { direita, pe, cabeca }) =>
      pontos.forEach((m, i) => {
        const t = fase(p, 0.2 + i * 0.018, 0.68 + i * 0.023),
          a = i * 2.4
        const origem = bolhas || escuro ? direita : coice ? pe : cabeca
        m.position
          .copy(origem)
          .add(
            v(
              (bolhas ? -0.23 * t : 0) + (0.07 + 0.21 * t) * Math.cos(a),
              bolhas ? 0.36 * t : coice ? 0.15 * Math.sin(t * Math.PI) : (0.09 + 0.21 * t) * Math.sin(a),
              0.15 + 0.08 * t,
            ),
          )
        m.scale.setScalar(Math.sin(t * Math.PI))
        m.rotation.z = a + p * (escuro ? 3 : 0.5)
      })
  }
}
function caoDivino(g) {
  const lobo = grupo(g)
  ovo(lobo, 0x41495c, 0, 0.02, 0, 0.09, 0.1, 0.09)
  ovo(lobo, 0x667386, 0, -0.01, 0.077, 0.057, 0.04, 0.071)
  for (const s of [-1, 1]) {
    parte(lobo, new T.ConeGeometry(0.041, 0.095, 4), 0x495064, s * 0.058, 0.11, 0)
    ovo(lobo, 0xaacddd, s * 0.039, 0.035, 0.083, 0.012, 0.008, 0.006)
  }
  const sombra = aro(g, 0.11, 0.012, 0x706880)
  sombra.rotation.x = -Math.PI / 2
  return (p, { quadril, chao }) => {
    const t = suave(p, 0.22, 0.6)
    sombra.position.set(quadril.x - 0.24, chao + 0.012, quadril.z + 0.17)
    sombra.scale.setScalar(pulso(p))
    lobo.position.copy(sombra.position)
    lobo.position.y += 0.018 + 0.22 * t
    lobo.position.z += 0.14 * t
    lobo.scale.setScalar(pulso(p) * t * 1.4)
  }
}
export const comemoracoesDaGaleria = {
  braco_elastico: elastico,
  tres_espadas: laminas(3),
  nuvem_de_chuva: chuva,
  perna_em_chamas: chute,
  batuta_dos_ventos: vento,
  mapa_pirata: mapa,
  harpa_das_asas: harpa,
  laminas_do_deserto: laminas(2),
  campo_de_flores: flores(24),
  zoltraak: magiaLinear(0xbf96e1, 3),
  machado_de_stark: (g) => impacto(g, "machado"),
  estatua_do_heroi: estatua,
  espuma_do_barril: barril,
  orbe_da_raposa: (g) => orbe(g),
  foguete_de_festa: foguete,
  centelha_final: magiaLinear(0xf2cd71, 1),
  rumo_da_bussola: bussola,
  cores_piratas: bandeira,
  saudacao_da_lamina: laminas(1),
  orgao_fantasma: orgao,
  marola_do_joao: surfe("marola"),
  aereo_do_cody: surfe("aereo"),
  resgate_na_onda: surfe("resgate"),
  tubo_do_big_z: surfe("tubo"),
  banho_de_lama: (g) => impacto(g, "lama"),
  flor_do_pantano: flores(1),
  coice_festeiro: particulas("coice"),
  floreio_do_gato: laminas(1),
  fulgor_negro: particulas("fulgor"),
  cao_divino: caoDivino,
  ressonancia: (g) => impacto(g, "martelo"),
  vazio_roxo: (g) => orbe(g, true),
  festa_do_su: particulas("festa"),
  bolhas_de_sabao: particulas("bolhas"),
}
