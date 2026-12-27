// Feet that hold the floor (the podium, 2026-12-25; Luan: "revisar a física e as animações dos personagens"). A clip
// moves its feet as its actor's did, on that actor's floor and at that actor's pace; put on another body that speeds
// up, turns or climbs, they skate. Here, over any clip: whichever of a foot's ends (heel or ball) is down stays where
// it came down, the leg bending to it (bracos.js's two bones); as it lifts, it goes back to the clip's own path; who
// turns or shifts where they stand takes a small step when a foot is left too far behind; each foot comes down on the
// floor under it (a step up, a stair), the hips lowered when a leg wouldn't reach.
//
//   const pes = criarPes(raiz)            once the model is in, standing in em_pe with its soles at `solo`
//   pes.assentar(solo)                    measures the ankles' and balls' heights with the soles flat there
//   pes.pisar(dt, { solo, chao, solta })  each frame over the clip's pose (vivo.js's `sobreAPose`): `solo` the floor
//                                         the clip stands on (world height), `chao(x, z)` the floor's height there,
//                                         `solta`: leave the feet to the clip (a somersault)
import * as THREE from "three"
import { doisOssos } from "./bracos.js"

const Y = new THREE.Vector3(0, 1, 0)
const angulo = (d) => Math.atan2(Math.sin(d), Math.cos(d))
const suave = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k))

/** `tam`: the body's height in the scene, what the distances here are measured by. */
export function criarPes(raiz, { tam = 1.6 } = {}) {
  const osso = (n) => raiz.getObjectByName(n)
  const quadril = osso("J_Bip_C_Hips")
  const pernas = ["L", "R"].map((S) => ({
    coxa: osso(`J_Bip_${S}_UpperLeg`), canela: osso(`J_Bip_${S}_LowerLeg`), pe: osso(`J_Bip_${S}_Foot`), dedo: osso(`J_Bip_${S}_ToeBase`),
    altoPe: 0, altoDedo: 0, // their heights with the sole flat
    fora: new THREE.Vector3(), // how far the foot is from the clip's, on the floor
    giro: 0, // and turned
    antes: null, // { p, yaw, dedo } the clip's, last frame
    noChao: false, piso: 0, passo: null, nova: true,
  }))
  if (!quadril || pernas.some((p) => !p.coxa || !p.canela || !p.pe || !p.dedo)) return null
  const LIVRE = tam * 0.018 // off the floor by this, a foot is in the air
  const LONGE = tam * 0.055 // left behind by this, it steps
  const MAX = tam * 0.16 // further than this from the clip it lets go
  const v = () => new THREE.Vector3()
  const pontas = (p) => {
    const a = p.pe.getWorldPosition(v())
    const d = p.dedo.getWorldPosition(v())
    return { a, d, yaw: Math.atan2(d.x - a.x, d.z - a.z) }
  }
  let baixa = 0
  let onde = null // the body last frame: { x, z, giro }
  let peso = 1
  return {
    assentar(solo) {
      raiz.updateMatrixWorld(true)
      for (const p of pernas) {
        const { a, d } = pontas(p)
        p.altoPe = a.y - solo
        p.altoDedo = d.y - solo
      }
    },
    /** Somewhere else at once (the scene put them there): nothing of the old place is held. */
    soltar() {
      for (const p of pernas) {
        p.antes = null
        p.fora.set(0, 0, 0)
        p.giro = 0
        p.passo = null
        p.nova = true
      }
      baixa = 0
      onde = null
    },
    /** For checks (scripts/podio/auditoria.mjs): each ankle's and ball's height with the sole flat. */
    get alturas() {
      return pernas.map((p) => [p.altoPe, p.altoDedo])
    },
    pisar(dt, { solo, chao, solta = false }) {
      if (dt <= 0) return
      raiz.updateMatrixWorld(true)
      peso += ((solta ? 0 : 1) - peso) * (1 - Math.exp(-dt * 9))
      let falta = 0
      const { x: rx, z: rz } = raiz.position
      const anda = onde ? Math.hypot(rx - onde.x, rz - onde.z) / dt : 0
      const vira = onde ? Math.abs(angulo(raiz.rotation.y - onde.giro)) / dt : 0
      onde = { x: rx, z: rz, giro: raiz.rotation.y }
      // a foot going faster than the body is on its way forward, however low it's carried (short legs barely lift it)
      const vai = tam * 0.2 + anda * 0.8 + vira * tam * 0.16
      for (const [i, p] of pernas.entries()) {
        const c = pontas(p)
        const hPe = c.a.y - solo - p.altoPe
        const hDedo = c.d.y - solo - p.altoDedo
        const naPonta = hDedo < hPe
        const h = Math.min(hPe, hDedo)
        const antes = p.antes
        const ref = naPonta ? c.d : c.a
        // on the floor: low, with a little more room to leave it than to reach it
        const estava = p.noChao
        const rapido = antes ? Math.hypot(ref.x - (naPonta ? antes.d : antes.a).x, ref.z - (naPonta ? antes.d : antes.a).z) / dt : 0
        p.noChao = !solta && h < (estava ? LIVRE * 1.35 : LIVRE) && rapido < vai * (estava ? 1.25 : 1)
        if (antes && !p.nova) {
          if (p.noChao && !p.passo) {
            // it stays: what the clip and the body moved its foot since the last frame comes off
            const de = naPonta ? antes.d : antes.a
            const dy = angulo(c.yaw - antes.yaw)
            p.fora.x -= ref.x - de.x
            p.fora.z -= ref.z - de.z
            p.giro -= dy
          } else if (!p.passo) {
            const k = Math.exp(-dt * 13)
            p.fora.multiplyScalar(k)
            p.giro *= k
          }
        }
        const nova = p.nova
        p.antes = c
        p.nova = false
        // left behind (they turned, or shifted where they stand): a small step back under them, one foot at a time
        const outra = pernas[1 - i]
        const longe = Math.hypot(p.fora.x, p.fora.z)
        if (p.noChao && !p.passo && !outra.passo && outra.noChao && anda < tam * 0.1 && (longe > LONGE || Math.abs(p.giro) > 0.42) && (longe / LONGE + Math.abs(p.giro) >= Math.hypot(outra.fora.x, outra.fora.z) / LONGE + Math.abs(outra.giro) - 0.2))
          p.passo = { t: 0, dur: 0.26 + Math.min(0.1, longe * 0.4), fora: p.fora.clone(), giro: p.giro, alto: tam * (0.028 + Math.min(0.03, longe * 0.12)) }
        else if (p.noChao && longe > MAX && !p.passo) p.passo = { t: 0, dur: 0.16, fora: p.fora.clone(), giro: p.giro, alto: tam * 0.03 }
        let sobe = 0
        if (p.passo) {
          const s = p.passo
          s.t += dt / s.dur
          const k = suave(s.t)
          p.fora.copy(s.fora).multiplyScalar(1 - k)
          p.giro = s.giro * (1 - k)
          sobe = Math.sin(Math.PI * Math.min(1, s.t)) * s.alto
          if (s.t >= 1 || !p.noChao) p.passo = null
        }
        // the floor under the foot, not under the body: held while it's down, reached for while it's in the air
        const x = c.a.x + p.fora.x
        const z = c.a.z + p.fora.z
        const xd = c.d.x + p.fora.x
        const zd = c.d.z + p.fora.z
        const aqui = Math.max(chao(x, z), chao(xd, zd))
        if (nova) p.piso = aqui
        else if (!p.noChao || p.passo || !estava) {
          p.piso += (aqui - p.piso) * (aqui > p.piso ? 1 - Math.exp(-dt * 17) : 1 - Math.exp(-dt * 11))
        } else p.piso += (aqui - p.piso) * (1 - Math.exp(-dt * 30))
        // the sole never under the floor
        p.alvo = new THREE.Vector3(x, c.a.y + (p.piso - solo) + Math.max(0, -h) + sobe, z)
        const A = p.coxa.getWorldPosition(v())
        const J = p.canela.getWorldPosition(v())
        p.joelho = J.clone().sub(A.clone().lerp(c.a, 0.5))
        p.comp = A.distanceTo(J) + J.distanceTo(c.a)
        p.clipe = c
        // how much the hips must come down for this leg to get there
        const plano = Math.hypot(p.alvo.x - A.x, p.alvo.z - A.z)
        const L = p.comp * 0.992
        const cabe = Math.sqrt(Math.max(0.0001, L * L - Math.min(plano, L * 0.9) ** 2))
        if (p.noChao) falta = Math.max(falta, A.y - p.alvo.y - cabe)
      }
      falta = Math.min(falta, tam * 0.09)
      baixa += (falta - baixa) * (1 - Math.exp(-dt * (falta > baixa ? 24 : 9)))
      if (peso < 0.02) return
      if (baixa > 0.0005) {
        const w = quadril.getWorldPosition(v())
        w.y -= baixa * peso
        quadril.position.copy(quadril.parent.worldToLocal(w))
        quadril.updateMatrixWorld(true)
      }
      const frente = new THREE.Vector3(0, 0, 1).transformDirection(raiz.matrixWorld)
      for (const p of pernas) {
        const alvo = p.clipe.a.clone().lerp(p.alvo, peso)
        const noMundo = p.pe.getWorldQuaternion(new THREE.Quaternion())
        // the knee where the clip has it, never locked straight or bent back
        const polo = p.joelho.clone().addScaledVector(frente, tam * 0.03)
        doisOssos(p.coxa, p.canela, p.pe, alvo, polo)
        // the foot as the clip has it, turned as it was when it came down
        const gira = new THREE.Quaternion().setFromAxisAngle(Y, p.giro * peso).multiply(noMundo)
        p.pe.quaternion.copy(p.pe.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(gira))
        p.pe.updateMatrixWorld(true)
      }
    },
  }
}
