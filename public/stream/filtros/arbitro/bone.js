// The Árbitro's cap (2026-12-29): the black cap with white piping of the striped-shirt referees, over his hair. The
// model is the character kit's own cap (scripts/criador), its piping and button drawn in its shader; a head of depth
// alone hides what's behind his.

export const PADRAO = { x: 0, y: 16.9, z: -7.4, k: 11.7, ky: 12.6, kz: 11.6, inclina: 0.06 }

export function criarBone(m, ajuste = {}) {
  const { THREE } = m
  const P = { ...PADRAO, ...ajuste }
  const scene = new THREE.Scene()
  scene.environment = m.roomEnv()
  scene.environmentIntensity = 0.55
  const luz = new THREE.DirectionalLight(0xffffff, 2.2)
  luz.position.set(-6, 16, 14)
  scene.add(luz)
  const raiz = new THREE.Group(), corpo = new THREE.Group()
  raiz.matrixAutoUpdate = false
  raiz.add(corpo)
  scene.add(raiz)
  // his skull, for the depth only
  const cranio = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 24), new THREE.MeshBasicMaterial({ colorWrite: false }))
  cranio.position.set(0, 1.5, -7.6)
  cranio.scale.set(8.3, 11.4, 9.6)
  cranio.renderOrder = -1
  raiz.add(cranio)

  const pano = (aba) => {
    const mat = new THREE.MeshStandardMaterial({ color: aba ? "#101116" : "#15161b", roughness: 0.82, side: THREE.DoubleSide })
    mat.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vMod;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvMod = position;")
      s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vMod;").replace(
        "#include <color_fragment>",
        aba
          ? /* glsl */ `#include <color_fragment>
            float trama = 0.5 + 0.5 * sin(vMod.x * 150.0) * sin(vMod.z * 150.0);
            diffuseColor.rgb *= 0.9 + 0.2 * trama;
            // the piping round the bill's edge
            float r = length(vec2(vMod.x / 0.97, (vMod.z + 0.08) / 1.76));
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9), smoothstep(0.925, 0.94, r));`
          : /* glsl */ `#include <color_fragment>
            float trama = 0.5 + 0.5 * sin(vMod.x * 170.0 + vMod.y * 60.0) * sin(vMod.y * 170.0);
            diffuseColor.rgb *= 0.9 + 0.2 * trama;
            // six panels: the piping down their seams, one in the middle of the front
            float ang = atan(vMod.x, vMod.z), gomo = 1.0471976;
            float d = abs(fract(ang / gomo + 0.5) - 0.5) * gomo * length(vMod.xz);
            float vivo = 1.0 - smoothstep(0.022, 0.034, d);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9), vivo);`,
      )
    }
    return mat
  }
  let pronto = false
  new m.GLTFLoader().load(
    new URL("./bone.glb", import.meta.url).href,
    ({ scene: g }) => {
      g.traverse((o) => o.isMesh && (o.material = pano(o.material.name === "T2")))
      corpo.add(g)
      pronto = true
    },
    undefined,
    (e) => m.fail("boné", e),
  )
  return {
    scene,
    P,
    get pronto() { return pronto },
    /** On his head's matrix; `entra` 0..1 as it drops on. */
    colocar(cabeca, entra) {
      raiz.matrix.copy(cabeca)
      raiz.matrixWorldNeedsUpdate = true
      const queda = entra < 0.7 ? 1 - (entra / 0.7) ** 2 : 0
      const quique = entra >= 0.7 ? Math.sin(((entra - 0.7) / 0.3) * Math.PI) * 0.7 : 0
      corpo.position.set(P.x, P.y + 24 * queda + quique, P.z)
      corpo.rotation.set(P.inclina - 0.3 * queda, 0, 0)
      corpo.scale.set(P.k, P.ky, P.kz)
      corpo.visible = entra > 0
    },
  }
}
