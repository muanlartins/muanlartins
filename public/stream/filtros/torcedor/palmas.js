import * as T from "three"
import { doisOssos } from "../../torcedor3d/bracos.js"

// Quatro batidas em 1,6 s. Começa e termina com as mãos afastadas.
const PERIODO = 0.33
const CONTATO = 0.06
const BATIDAS = 4

export function criarPalmas(corpo) {
  const lados = ["L", "R"].map((lado) => {
    const osso = (nome) => corpo.getObjectByName("J_Bip_" + lado + "_" + nome)
    const dedos = ["Index", "Middle", "Ring", "Little"].flatMap((nome) => [1, 2, 3].map((i) => osso(nome + i)))
    return {
      s: lado === "L" ? 1 : -1,
      braco: osso("UpperArm"),
      cotovelo: osso("LowerArm"),
      mao: osso("Hand"),
      dedos,
      polegar: osso("Thumb1"),
    }
  })
  const centro = new T.Vector3(),
    alvo = new T.Vector3(),
    polo = new T.Vector3()
  const giro = new T.Quaternion(),
    angulos = new T.Euler(),
    reto = new T.Quaternion()
  const inclinar = new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), 0.2)
  return (tempo) => {
    const batida = T.MathUtils.clamp(Math.round(tempo / PERIODO), 1, BATIDAS)
    const intervalo = Math.abs(tempo - batida * PERIODO) - CONTATO / 2
    const abertura = Math.sin((Math.PI / 2) * T.MathUtils.clamp((2 * intervalo) / (PERIODO - CONTATO), 0, 1))

    // Acompanhar o peito antes do giro do tronco, que depois leva os dois braços juntos.
    corpo.updateMatrixWorld(true)
    centro.setFromMatrixPosition(lados[0].braco.matrixWorld).lerp(alvo.setFromMatrixPosition(lados[1].braco.matrixWorld), 0.5)
    for (const { s, braco, cotovelo, mao, dedos, polegar } of lados) {
      // Os alvos são os pulsos. A distância no contato inclui a espessura das palmas do kit.
      const escala = braco.getWorldScale(alvo).x
      alvo.set(s * (0.0288 + 0.135 * abertura), s * 0.006 - 0.025 * abertura, 0.28 + 0.028 * abertura).applyQuaternion(inclinar)
      alvo.y -= 0.108
      alvo.multiplyScalar(escala).add(centro)
      doisOssos(braco, cotovelo, mao, alvo, polo.set(0.55 * s, -1, -0.25))

      // Palmas opostas, uma mão um pouco mais inclinada que a outra. Desdobrar os dedos.
      angulos.set(0.64 + s * 0.19, -s * (Math.PI / 2 - 0.04 - 0.4 * abertura), s * (0.092 - 0.23 * abertura), "XZY")
      giro.setFromEuler(angulos).premultiply(inclinar)
      cotovelo.getWorldQuaternion(mao.quaternion).invert().multiply(giro)
      for (const dedo of dedos) dedo.quaternion.slerp(reto, 0.83)
      polegar.rotateX(-0.22)
    }
  }
}
