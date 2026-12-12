import * as T from "three"

// Both the wardrobe and shared actions use these GLBs, their grip frames and their original colours.
export const instrumentosDe = {
  equilibrio_de_zen: { mao: "espada-nichirin" },
  diagnostico_orbital: { mao: "controle-de-inventor" },
  tocar_ocarina: { mao: "ocarina-do-tempo" },
  ajuste_de_precisao: { mao: "chave-de-boca" },
  acionar_inator: { mao: "controle-de-inventor" },
  banana_no_alto: { mao: "banana" },
  solo_de_ukulele: { mao: "ukulele" },
  abraco_no_tim: { mao: "urso-de-pelucia" },
  pedra_de_estimacao: { mao: "pedra-com-olhos" },
  analise_tatica: { mao: "prancheta-tatica" },
  truque_do_rico: { mao: "desentupidor" },
  peixe_de_presente: { mao: "peixe-prateado" },
  tres_espadas: { mao: "espada-nichirin", mao2: "espada-nichirin", face: "katana-de-boca" },
  laminas_do_deserto: { mao: "espada-nichirin", mao2: "espada-nichirin" },
  saudacao_da_lamina: { mao: "espada-nichirin" },
  floreio_do_gato: { mao: "espada-nichirin" },
  nuvem_de_chuva: { mao: "bastao-do-tempo" },
  zoltraak: { mao: "cajado-de-ramo" },
  machado_de_stark: { mao: "machado-largo" },
  centelha_final: { mao: "cajado-lunar" },
  solo_de_clarinete: { mao: "clarinete" },
}
const pontos = { mao: "maoE", mao2: "maoD", face: "rosto" }
const ponta = {
  "ocarina-do-tempo": [-.177, .328, .04],
  "chave-de-boca": [0,.38,0],
  "controle-de-inventor": [.095,.43,0],
  "urso-de-pelucia": [0, 0.4, 0],
  "pedra-com-olhos": [0, 0.21, 0],
  banana: [0.22, 0.53, 0],
  desentupidor: [0, 0.45, 0],
  "peixe-prateado": [0.34, 0.058, 0],
  ukulele: [0, 0.62, 0],
  "prancheta-tatica": [0, 0.5, 0],
  "espada-nichirin": [0.15, 1.46, 0],
  "katana-de-boca": [12.5, -1.81, 1.42],
  "bastao-do-tempo": [0, 1.06, 0],
  "cajado-de-ramo": [0.64, 1.81, -0.028],
  "machado-largo": [0.522, 1.6434, 0],
  "cajado-lunar": [0, 1.34, 0],
  clarinete: [0, 0.605, 0],
}

export function instrumentosDoAtor(raiz, ossos, med, pontosDoRig, escolhidas, malhasDe, gltfs, pintar) {
  const encaixes = {},
    temporarios = new Map(),
    visibilidade = new Map()
  for (const [slot, nome] of Object.entries(pontos)) {
    const osso = ossos.get(pontosDoRig[nome]),
      quadro = med.ponto(nome)
    if (!osso || !quadro) continue
    const encaixe = new T.Object3D()
    encaixe.matrix.copy(osso.matrixWorld).invert().multiply(quadro)
    encaixe.matrixAutoUpdate = false
    osso.add(encaixe)
    encaixes[slot] = encaixe
  }
  function exibir(o, sim) {
    if (!visibilidade.has(o)) visibilidade.set(o, o.visible)
    o.visible = sim
  }
  function restaurar() {
    for (const [o, antes] of visibilidade) o.visible = antes
    visibilidade.clear()
  }
  function mostrar(nome) {
    for (const [slot, id] of Object.entries(instrumentosDe[nome] ?? {})) {
      const p = escolhidas.find((op) => op.slot === slot)
      if (p) for (const m of malhasDe.get(p) ?? []) exibir(m, p.id === id)
      if (p?.id === id || !encaixes[slot]) continue
      const chave = slot + ":" + id
      if (!temporarios.has(chave)) {
        const modelo = gltfs.get(id)?.scene?.clone(true)
        if (!modelo) continue
        pintar(modelo, {})
        modelo.visible = false
        encaixes[slot].add(modelo)
        temporarios.set(chave, modelo)
      }
      exibir(temporarios.get(chave), true)
    }
  }
  function medir(slot, xyz) {
    const quadro = encaixes[slot]
    return raiz.worldToLocal(quadro.localToWorld(new T.Vector3(...xyz)))
  }
  function extremidade(nome, slot = "mao") {
    return medir(slot, ponta[instrumentosDe[nome][slot]])
  }
  // Rotate the grip together with the fingers; the calibrated prop frame can be mirrored.
  function apontar(nome, slot, alvo, pivo = medir(slot, [0, 0, 0])) {
    const osso = encaixes[slot]?.parent
    if (!osso) return
    const origem = raiz.localToWorld(pivo.clone())
    const de = raiz.localToWorld(extremidade(nome, slot)).sub(origem).normalize()
    const para = raiz.localToWorld(alvo.clone()).sub(origem).normalize()
    const q = osso.getWorldQuaternion(new T.Quaternion())
    const delta = new T.Quaternion().setFromUnitVectors(de, para)
    if (
      [
        "machado_de_stark",
        "solo_de_ukulele",
        "tocar_ocarina",
        "analise_tatica",
        "abraco_no_tim",
        "pedra_de_estimacao",
        "peixe_de_presente",
        "banana_no_alto",
      ].includes(nome)
    ) {
      // Keep the broad face readable while rotating about the wrist-to-edge axis.
      // A roll about this axis leaves the measured point of contact in place.
      const base = raiz.localToWorld(medir(slot, [0, 0, 0]))
      const normal = raiz
        .localToWorld(medir(slot, [0, 0, 1]))
        .sub(base)
        .applyQuaternion(delta)
        .projectOnPlane(para)
        .normalize()
      const frente = new T.Vector3(0, 0, 1)
        .applyQuaternion(raiz.getWorldQuaternion(new T.Quaternion()))
        .projectOnPlane(para)
        .normalize()
      if (nome === "machado_de_stark" && normal.dot(frente) < 0) frente.negate()
      const giro = Math.atan2(para.dot(normal.clone().cross(frente)), normal.dot(frente))
      delta.premultiply(new T.Quaternion().setFromAxisAngle(para, giro))
    }
    const local = osso.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(delta).multiply(q)
    osso.quaternion.copy(local)
    osso.updateMatrixWorld(true)
  }
  return { restaurar, mostrar, medir, extremidade, apontar }
}
