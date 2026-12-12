import { aro, curva, grupo, ovo, suave, TAU, v } from "./formas-de-efeito.js"

const frase = (p, a, b, c, d) => suave(p, a, b) * (1 - suave(p, c, d))

export const maosDeDanville = {
  agente_a_postos(p) {
    const aba = frase(p, 0.04, 0.25, 0.39, 0.56),
      cruzar = frase(p, 0.42, 0.64, 0.84, 0.99)
    return [
      v(0.21 - 0.26 * cruzar, -0.34 + 0.09 * cruzar, 0.15 + 0.11 * cruzar),
      v(-0.2 - 0.03 * aba + 0.26 * cruzar, -0.34 + 0.48 * aba + 0.13 * cruzar, 0.16 + 0.095 * (aba + cruzar)),
    ]
  },
  ideia_de_verao(p) {
    const lembrar = frase(p, 0.02, 0.17, 0.27, 0.46),
      mostrar = frase(p, 0.31, 0.5, 0.8, 0.98)
    return [
      v(0.18 + 0.19 * mostrar, -0.35 + 0.31 * mostrar, 0.17 + 0.11 * mostrar),
      v(-0.18 - 0.035 * lembrar, -0.36 + 0.4 * lembrar, 0.16 + 0.08 * lembrar),
    ]
  },
  ajuste_de_precisao(p) {
    const aperto = frase(p, 0.08, 0.25, 0.8, 0.98),
      giro = Math.sin(p * TAU * 2.5)
    return [
      v(0.18 - 0.052 * aperto + 0.035 * giro * aperto, -0.35 + 0.12 * aperto, 0.18 + 0.12 * aperto),
      v(-0.18 + 0.14 * aperto, -0.34 + 0.12 * aperto, 0.16 + 0.12 * aperto),
    ]
  },
  acionar_inator(p) {
    const exibir = frase(p, 0.09, 0.3, 0.78, 0.96),
      susto = frase(p, 0.58, 0.65, 0.74, 0.93)
    return [
      v(0.22 + 0.12 * susto, -0.35 + 0.2 * exibir, 0.16 + 0.15 * exibir),
      v(-0.2 + 0.24 * exibir - 0.36 * susto, -0.37 + 0.21 * exibir + 0.2 * susto, 0.15 + 0.15 * exibir),
    ]
  },
}

export function olharDeDanville(nome, p) {
  switch (nome) {
    case "agente_a_postos":
      return v(0.17, -0.18, 0.065).multiplyScalar(frase(p, 0.05, 0.26, 0.39, 0.64))
    case "ideia_de_verao":
      return v(-0.17, 0.28, -0.12).multiplyScalar(frase(p, 0.22, 0.47, 0.77, 0.95))
    case "ajuste_de_precisao":
      return v(0.29, 0.16, 0.06 * Math.sin(2.5 * TAU * p)).multiplyScalar(frase(p, 0.04, 0.22, 0.79, 0.96))
    case "acionar_inator":
      return v(0.24 - 0.48 * suave(p, 0.53, 0.67), 0.27, 0.08).multiplyScalar(frase(p, 0.07, 0.24, 0.78, 0.96))
  }
}

function sinalDoAgente(g) {
  const sinal = grupo(g)
  for (const s of [-1, 1])
    curva(
      sinal,
      [
        [s * 0.04, 0, 0],
        [s * 0.09, 0.014, 0],
        [s * 0.14, 0.017, 0],
      ],
      0.008,
      0xdfaa54,
    )
  return (p, { cabeca }) => {
    sinal.position.copy(cabeca).add(v(-0.24, 0.14, 0.15))
    sinal.scale.setScalar(frase(p, 0.22, 0.29, 0.33, 0.43))
  }
}

function lampada(g) {
  const luz = grupo(g)
  ovo(luz, 0xffcc48, 0, 0.047, 0, 0.054, 0.066, 0.054)
  ovo(luz, 0x777f85, 0, -0.018, 0, 0.027, 0.032, 0.028)
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 0.48
    curva(
      luz,
      [
        [0.077 * Math.sin(a), 0.047 + 0.083 * Math.cos(a), 0],
        [0.112 * Math.sin(a), 0.047 + 0.12 * Math.cos(a), 0],
      ],
      0.004,
      0xe6a332,
    )
  }
  return (p, { esquerda }) => {
    luz.position.copy(esquerda).add(v(0, 0.14 + 0.025 * Math.sin(TAU * p), 0))
    luz.scale.setScalar(frase(p, 0.36, 0.47, 0.79, 0.94))
  }
}

function porca(g) {
  const anel = grupo(g)
  const pontos = Array.from({ length: 7 }, (_, i) => [
    0.043 * Math.cos((TAU * i) / 6),
    0.043 * Math.sin((TAU * i) / 6),
    0,
  ])
  curva(anel, pontos, 0.012, 0x789397)
  return (p, { instrumentos }) => {
    anel.position.copy(instrumentos.extremidade("ajuste_de_precisao"))
    anel.rotation.z = 0.51 * Math.sin(TAU * p * 2.5)
    anel.scale.setScalar(frase(p, 0.12, 0.26, 0.75, 0.91))
  }
}

function espiral(g) {
  const aneis = Array.from({ length: 4 }, () => aro(g, 0.055, 0.007, 0x7fcf72))
  return (p, { instrumentos }) => {
    const botao = instrumentos.medir("mao", [0, 0.11, 0.095])
    aneis.forEach((anel, i) => {
      const t = suave(p, 0.45 + i * 0.033, 0.68 + i * 0.04)
      anel.position.copy(botao).add(v(0.24 * t, 0.17 * t - 0.07 * t * t, 0.045 + 0.28 * t))
      anel.rotation.y = 0.65
      anel.rotation.x = -0.48
      anel.scale.setScalar((0.5 + 1.6 * t) * Math.sin(Math.PI * t))
    })
  }
}

export const efeitosDeDanville = {
  agente_a_postos: sinalDoAgente,
  ideia_de_verao: lampada,
  ajuste_de_precisao: porca,
  acionar_inator: espiral,
}
