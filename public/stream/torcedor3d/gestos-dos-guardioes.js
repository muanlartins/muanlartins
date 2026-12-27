import * as T from "three"
import { v, suave, TAU, curva, aro, ovo, grupo, parte } from "./formas-de-efeito.js"

const janela = (p, a, b, c, d) => suave(p, a, b) * (1 - suave(p, c, d))

export const maosDosGuardioes = {
  broto_na_palma(p) {
    const abrir = janela(p, .10, .50, .81, .99)
    return [v(.10 + .16 * abrir, -.40 + .27 * abrir, .28), v(-.10 - .12 * abrir, -.39 + .05 * abrir, .27)]
  },
  mix_galactico(p) {
    const batida = Math.sin(p * TAU * 3) * janela(p, .03, .18, .84, .99)
    return [v(.27 + .09 * batida, -.22 + .11 * batida, .19), v(-.22, -.32 - .05 * batida, .29)]
  },
  equilibrio_de_zen(p) {
    const abrir = janela(p, .08, .37, .77, .98)
    return [v(.24 + .25 * abrir, -.36 + .24 * abrir, .20), v(-.19 - .20 * abrir, -.32 + .18 * abrir, .28)]
  },
  diagnostico_orbital(p) {
    const toque = janela(p, .17, .42, .61, .95)
    return [v(.17, -.36, .32), v(-.23 + .29 * toque, -.25 - .035 * toque, .31 + .03 * toque)]
  },
}

export function olharDosGuardioes(nome, p) {
  const peso = janela(p, .04, .25, .8, .99)
  const angulos = {
    broto_na_palma: [.17, .22, -.10], mix_galactico: [.04, .18 * Math.sin(p * TAU * 3), .11 * Math.cos(p * TAU * 3)],
    equilibrio_de_zen: [-.09, -.25, .025], diagnostico_orbital: [.23, .18, -.06],
  }
  return v(...angulos[nome]).multiplyScalar(peso)
}

function broto(g) {
  const ramo = grupo(g)
  curva(ramo, [[0, 0, 0], [.012, .07, .006], [-.02, .15, 0], [.017, .23, 0]], .008, 0x78934b)
  for (const [i, lado] of [-1, 1, -1].entries()) {
    const folha = ovo(ramo, i % 2 ? 0x8ac668 : 0x608e44, lado * .028, .075 + i * .064, 0, .023, .046, .009)
    folha.rotation.z = -lado * .82
  }
  const flor = grupo(ramo)
  flor.position.set(.017, .23, 0)
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5
    const petala = ovo(flor, 0xffc28d, -.024 * Math.sin(a), .024 * Math.cos(a), 0, .015, .026, .011)
    petala.rotation.z = a
  }
  ovo(flor, 0xffdf68, 0, 0, .009, .015, .015, .013)
  return (p, { esquerda }) => {
    ramo.position.copy(esquerda)
    ramo.position.y += .02
    ramo.scale.setScalar(janela(p, .19, .58, .82, .98))
    flor.scale.setScalar(suave(p, .49, .69))
  }
}

function fita(g) {
  const tocaFitas = grupo(g)
  parte(tocaFitas, new T.BoxGeometry(.104, .084, .029), 0x3b495c)
  parte(tocaFitas, new T.BoxGeometry(.085, .046, .008), 0xdac18e, 0, .006, .019)
  for (const x of [-.022, .022]) aro(tocaFitas, .010, .003, 0x374357).position.set(x, .007, .024)
  const notas = [-1, 1, 1].map(lado => {
    const n = grupo(g)
    ovo(n, 0xffc44d, 0, 0, 0, .018, .012, .008)
    curva(n, [[.014,0,0],[.014,.041,0],[.033,.034,0]], .004, 0xffcd6b)
    n.rotation.z = lado * .19
    return n
  })
  return (p, { direita }) => {
    tocaFitas.position.copy(direita)
    tocaFitas.position.y += .035
    tocaFitas.scale.setScalar(janela(p, .03, .18, .85, .99))
    notas.forEach((n, i) => {
      const t = (p - .18 - i * .16) / .30
      n.visible = t > 0 && t < 1
      n.position.copy(direita).add(v(-.075 * (1+i*.32) * t, .08 + .19 * t, .04))
      n.scale.setScalar(janela(t, 0, .22, .77, 1))
    })
  }
}

function equilibrio(g) {
  const luzes = Array.from({ length: 6 }, (_, i) => ovo(g, i%2 ? 0xade8de : 0xe8f8ed, 0, 0, 0, .007, .018, .007))
  return (p, { direita }) => luzes.forEach((luz, i) => {
    const a = i * TAU / luzes.length + p * TAU
    const r = .046 + .028 * suave(p, .31, .61)
    luz.position.copy(direita).add(v(r * Math.cos(a), .095 + .022 * Math.sin(a), r * Math.sin(a)))
    luz.visible = p > .26 && p < .83
    const tamanho = janela(p, .26, .42, .68, .83)
    luz.scale.set(.007 * tamanho, .018 * tamanho, .007 * tamanho)
  })
}

function diagnostico(g) {
  const mapa = grupo(g)
  ovo(mapa, 0x59d8e3, 0, 0, 0, .028, .028, .028)
  const orbitas = [0, 1].map(i => {
    const orbita = grupo(mapa)
    orbita.rotation.set(.57 + i * .93, .24, i * .86)
    const raio = .072 + i * .047
    aro(orbita, raio, .0025, i ? 0x8ab9ea : 0x80e9df)
    const lua = ovo(orbita, 0xffbb65, 0, 0, 0, .011, .011, .011)
    return { lua, raio }
  })
  return (p, { esquerda }) => {
    mapa.position.copy(esquerda).add(v(0, .135, .035))
    mapa.scale.setScalar(janela(p, .25, .44, .78, .97))
    orbitas.forEach(({lua, raio}, i) => lua.position.set(raio * Math.cos(p * TAU * (1+i)), raio * Math.sin(p * TAU * (1+i)), 0))
  }
}

export const efeitosDosGuardioes = {
  broto_na_palma: broto, mix_galactico: fita, equilibrio_de_zen: equilibrio, diagnostico_orbital: diagnostico,
}
