import { maosDosGuardioes, olharDosGuardioes, efeitosDosGuardioes } from "./gestos-dos-guardioes.js"
import { maosDeWinx, olharDeWinx, efeitosDeWinx } from "./gestos-de-winx.js"
import { maosDaVila, olharDaVila, efeitosDaVila } from "./gestos-da-vila.js"
import { maosDeDanville, olharDeDanville, efeitosDeDanville } from "./gestos-de-danville.js"
import { v, suave, TAU, grupo, curva, ovo } from "./formas-de-efeito.js"

const janela = (p, a, b, c, d) => suave(p, a, b) * (1 - suave(p, c, d))

// Alvos das mãos relativos à cabeça, na ordem esquerda/direita. A entrada e a saída
// se misturam ao clipe do esqueleto para o mesmo gesto caber em outro corpo.
export const gestosDeMascote = {
  ...maosDeDanville,
  ...maosDaVila,
  ...maosDeWinx,
  ...maosDosGuardioes,
  chuva_de_migalhas(p) {
    const jogar = janela(p, .25, .48, .64, .94)
    return [1,-1].map(s => v(s*(.12+.22*jogar), -.38+.27*jogar, .23+.06*jogar))
  },
  banana_no_alto(p) {
    const alto = janela(p, 0.18, 0.41, 0.77, 0.95)
    const impulso = janela(p, 0.02, 0.13, 0.16, 0.31)
    return [
      v(0.23 + 0.16 * alto, -0.36 - 0.085 * impulso + 0.54 * alto, 0.17),
      v(-0.19 - 0.08 * alto, -0.34 + 0.21 * impulso - 0.06 * alto, 0.22),
    ]
  },
  solo_de_ukulele(p) {
    const levada = Math.sin(TAU * 4 * p)
    return [v(0.24 + 0.025 * levada, -0.26, 0.28), v(-0.07, -0.36, 0.33)]
  },
  abraco_no_tim(p) {
    const abraco = janela(p, 0.13, 0.42, 0.71, 0.94)
    return [
      v(0.18 - 0.28 * abraco, -0.37 + 0.1 * abraco, 0.28 - 0.075 * abraco),
      v(-0.31 + 0.23 * abraco, -0.26 - 0.032 * abraco, 0.2 + 0.11 * abraco),
    ]
  },
  pedra_de_estimacao(p) {
    const exibir = janela(p, 0.37, 0.57, 0.79, 0.97)
    return [
      v(0.13 + 0.17 * exibir, -0.35 + 0.19 * exibir, 0.21 + 0.08 * exibir),
      v(-0.21 + 0.2 * exibir, -0.37 + 0.12 * exibir, 0.21 + 0.07 * exibir),
    ]
  },
  comando_do_capitao(p) {
    const continencia = janela(p, 0.02, 0.19, 0.34, 0.51),
      apontar = janela(p, 0.43, 0.59, 0.81, 0.99)
    return [
      v(0.17 + 0.34 * apontar, -0.36 + 0.26 * apontar, 0.13 + 0.13 * apontar),
      v(-0.21 - 0.024 * continencia, -0.35 + 0.43 * continencia, 0.14 + 0.105 * continencia),
    ]
  },
  analise_tatica(p) {
    return [v(0.1, -0.38, 0.3), v(-0.13 + 0.15 * suave(p, 0.16, 0.64), -0.29 + 0.055 * Math.sin(9 * p), 0.34)]
  },
  truque_do_rico(p) {
    const esconder = janela(p, 0.02, 0.16, 0.32, 0.47),
      revelar = janela(p, 0.36, 0.57, 0.73, 0.97)
    return [
      v(0.24 + 0.14 * revelar, -0.36 + 0.34 * revelar, 0.13 - 0.37 * esconder + 0.18 * revelar),
      v(-0.24 - 0.13 * revelar, -0.34 + 0.13 * revelar, 0.13 + 0.1 * revelar),
    ]
  },
  peixe_de_presente(p) {
    const dar = janela(p, 0.29, 0.51, 0.81, 0.97),
      aceno = janela(p, 0.05, 0.22, 0.72, 0.96)
    return [
      v(0.14 + 0.14 * dar, -0.32 + 0.19 * dar, 0.23 + 0.14 * dar),
      v(-0.25 - aceno * (0.04 + 0.077 * Math.sin(4 * TAU * p)), -0.35 + 0.39 * aceno, 0.13 + 0.05 * aceno),
    ]
  },
}

// Pitch, turn and tilt are in the actor's frame. Each phrase returns to the underlying clip.
export function olharDeMascote(nome, p) {
  if (Object.hasOwn(maosDosGuardioes, nome)) return olharDosGuardioes(nome, p)
  if (Object.hasOwn(maosDeWinx, nome)) return olharDeWinx(nome, p)
  if (Object.hasOwn(maosDaVila, nome)) return olharDaVila(nome, p)
  if (Object.hasOwn(maosDeDanville, nome)) return olharDeDanville(nome, p)
  const pulso = janela(p, 0.04, 0.27, 0.78, 0.97)
  switch (nome) {
    case "chuva_de_migalhas":
      return v(-.12, .09, -.035).multiplyScalar(pulso)
    case "banana_no_alto": {
      const alto = janela(p, 0.14, 0.39, 0.76, 0.96)
      return v(-0.16 * alto, 0.3 * alto, -0.07 * alto)
    }
    case "solo_de_ukulele":
      return v(0.09 + 0.1 * Math.sin(4 * TAU * p), -0.07, 0.095 * Math.sin(2 * TAU * p)).multiplyScalar(pulso)
    case "abraco_no_tim":
      return v(0.19, 0.06, -0.16).multiplyScalar(janela(p, 0.17, 0.42, 0.69, 0.94))
    case "pedra_de_estimacao":
      return v(0.24, 0.31, -0.1).multiplyScalar(janela(p, 0.12, 0.39, 0.56, 0.8))
    case "comando_do_capitao":
      return v(-0.05, 0.42, 0).multiplyScalar(janela(p, 0.4, 0.55, 0.82, 0.97))
    case "analise_tatica":
      return v(0.32, 0.28, -0.065).multiplyScalar(janela(p, 0.06, 0.24, 0.67, 0.88))
    case "truque_do_rico":
      return v(0.18 - 0.38 * suave(p, 0.43, 0.59), 0.22, 0.18 * Math.cos(TAU * p)).multiplyScalar(pulso)
    case "peixe_de_presente":
      return v(0.17, 0.19, 0.13).multiplyScalar(janela(p, 0.17, 0.44, 0.61, 0.86))
  }
}

const rotaNaPrancheta = [
  [-0.124, 0.11, 0.055],
  [-0.044, 0.19, 0.055],
  [0.06, 0.16, 0.055],
  [0.135, 0.31, 0.055],
]

export function contatoNaPrancheta(p, instrumentos) {
  const fase = 3 * suave(p, 0.17, 0.73)
  const i = Math.min(2, Math.floor(fase))
  return instrumentos.medir("mao", rotaNaPrancheta[i]).lerp(instrumentos.medir("mao", rotaNaPrancheta[i + 1]), fase - i)
}

// Quatro notas nascem junto à caixa do ukulele. Cada nota acompanha uma batida.
function notasDoUkulele(g) {
  const notas = Array.from({ length: 4 }, () => {
    const nota = grupo(g)
    ovo(nota, 0xbd6d37, 0, 0, 0, 0.024, 0.017, 0.009)
    curva(
      nota,
      [
        [0.017, 0, 0],
        [0.016, 0.051, 0],
        [0.037, 0.045, 0],
      ],
      0.005,
      0xae6737,
    )
    return nota
  })
  return (p, { instrumentos }) => {
    const inicio = instrumentos.medir("mao", [0, -0.37, 0.11])
    notas.forEach((nota, i) => {
      const t = p * 4 - i
      nota.visible = t > 0 && t < 1
      if (!nota.visible) return
      nota.position.copy(inicio).add(v(-0.21 * t, 0.05 + 0.26 * t, 0.07 + 0.035 * Math.sin(Math.PI * t)))
      nota.scale.setScalar(1.5 * Math.sin(Math.PI * t))
      nota.rotation.z = 0.23 * Math.sin(t * 5 + i)
    })
  }
}

function festaDaBanana(g) {
  const leque = grupo(g)
  for (let i = 0; i < 7; i++) {
    const a = (i - 3) * 0.42
    curva(
      leque,
      [
        [0.088 * Math.sin(a), 0.084 * Math.cos(a), 0],
        [0.141 * Math.sin(a), 0.143 * Math.cos(a), 0],
        [0.18 * Math.sin(a), 0.18 * Math.cos(a), 0],
      ],
      0.007,
      i % 2 ? 0xe9aa37 : 0xffdb6b,
    )
  }
  return (p, { instrumentos }) => {
    leque.position.copy(instrumentos.extremidade("banana_no_alto"))
    leque.scale.setScalar(janela(p, 0.24, 0.42, 0.69, 0.86))
  }
}

function afetoDoUrso(g) {
  const coracao = curva(
    g,
    [
      [0, -0.034, 0],
      [-0.046, 0.009, 0],
      [-0.032, 0.042, 0],
      [0, 0.029, 0],
      [0.032, 0.042, 0],
      [0.046, 0.009, 0],
      [0, -0.034, 0],
    ],
    0.006,
    0xcf6d71,
  )
  return (p, { instrumentos }) => {
    const t = suave(p, 0.31, 0.9)
    coracao.position.copy(instrumentos.extremidade("abraco_no_tim")).add(v(0.09 + 0.08 * t, 0.065 + 0.15 * t, 0.035))
    coracao.rotation.z = -0.14 + 0.25 * t
    coracao.scale.setScalar(Math.sin(t * Math.PI))
  }
}

function brilhoDaPedra(g) {
  const estrela = grupo(g)
  for (const a of [0, Math.PI / 2]) {
    const raio = ovo(estrela, 0xffdd83, 0, 0, 0, 0.011, 0.058, 0.006)
    raio.rotation.z = a
  }
  return (p, { instrumentos }) => {
    estrela.position.copy(instrumentos.extremidade("pedra_de_estimacao")).add(v(0.021, 0.037, 0.026))
    estrela.rotation.z = 0.4 + p
    estrela.scale.setScalar(janela(p, 0.4, 0.56, 0.66, 0.77) + 0.53 * janela(p, 0.71, 0.8, 0.84, 0.91))
  }
}

function rotaDoCapitao(g) {
  const setas = Array.from({ length: 3 }, () =>
    curva(
      g,
      [
        [-0.044, 0, -0.032],
        [0, 0.006, 0.035],
        [0.044, 0, -0.032],
      ],
      0.007,
      0x75b7bd,
    ),
  )
  return (p, { quadril, chao }) => {
    setas.forEach((seta, i) => {
      seta.position.set(quadril.x + 0.17 + 0.085 * i, chao + 0.014, quadril.z + 0.14 + 0.087 * i)
      seta.rotation.y = 0.73
      seta.scale.setScalar(1.55 * janela(p, 0.46 + i * 0.046, 0.59 + i * 0.046, 0.79 + i * 0.031, 0.9 + i * 0.03))
    })
  }
}

function calculoDaRota(g) {
  const marca = ovo(g, 0xf6b64f, 0, 0, 0, 0.011, 0.011, 0.011)
  return (p, { instrumentos }) => {
    marca.position.copy(contatoNaPrancheta(p, instrumentos))
    marca.visible = p > 0.09 && p < 0.9
  }
}

function patoDeBorracha(g) {
  const pato = grupo(g)
  ovo(pato, 0xefbe4a, 0, 0, 0, 0.063, 0.045, 0.051)
  ovo(pato, 0xf3cc5d, -0.024, 0.05, 0.012, 0.039, 0.04, 0.037)
  ovo(pato, 0xde8047, -0.056, 0.046, 0.025, 0.028, 0.012, 0.017)
  ovo(pato, 0x37333b, -0.042, 0.062, 0.041, 0.008, 0.008, 0.005)
  return (p, { instrumentos }) => {
    const t = suave(p, 0.42, 0.84)
    pato.position
      .copy(instrumentos.extremidade("truque_do_rico"))
      .add(v(-0.21 * t, 0.045 + 0.28 * Math.sin(Math.PI * t), 0.04 + 0.04 * t))
    pato.rotation.z = 0.47 * Math.sin(TAU * t)
    pato.scale.setScalar(1.28 * janela(p, 0.4, 0.49, 0.8, 0.94))
  }
}

function gotasDoPeixe(g) {
  const gotas = Array.from({ length: 5 }, () => ovo(g, 0x7ab6c5, 0, 0, 0, 0.008, 0.019, 0.008))
  return (p, { instrumentos }) => {
    const cauda = instrumentos.extremidade("peixe_de_presente")
    gotas.forEach((gota, i) => {
      const t = suave(p, 0.29 + i * 0.045, 0.57 + i * 0.051)
      gota.position.copy(cauda).add(v(0.025 * (i - 2) * t, 0.075 * Math.sin(t * Math.PI) - 0.18 * t * t, 0.035 * t))
      gota.visible = t > 0 && t < 1
    })
  }
}

export const efeitosDeMascote = {
  ...efeitosDeDanville,
  ...efeitosDaVila,
  ...efeitosDeWinx,
  chuva_de_migalhas(g) {
    const migalhas = Array.from({length: 12}, (_,i) => ovo(g, i%3 ? 0xe9b769 : 0xbe844c, 0,0,0, .01,.013,.008))
    return (p, { esquerda, direita }) => migalhas.forEach((m,i) => {
      const t = (p - .38 - i%3*.023) / .42
      m.visible = t > 0 && t < 1
      if (!m.visible) return
      const sinal = i%2 ? 1 : -1
      m.position.copy(sinal > 0 ? esquerda : direita).add(v(sinal*t*(.11+.022*i), (.83*t-1.04*t*t)*(.65+.055*i), t*.08))
      m.rotation.z = i+t*5
      m.scale.set(.012,.016,.009).multiplyScalar(1-suave(t,.76,1))
    })
  },
  ...efeitosDosGuardioes,
  banana_no_alto: festaDaBanana,
  solo_de_ukulele: notasDoUkulele,
  abraco_no_tim: afetoDoUrso,
  pedra_de_estimacao: brilhoDaPedra,
  comando_do_capitao: rotaDoCapitao,
  analise_tatica: calculoDaRota,
  truque_do_rico: patoDeBorracha,
  peixe_de_presente: gotasDoPeixe,
}
