// The stadium's board (blender/lugares.py's `campo` leaves the frame): its name, nothing to play. What the stadium becomes
// is decided in a session of its own.
import * as THREE from "three"
import { ILHAS } from "../servidor/lugares.js"

export function criarPlaca(cena) {
  const t = document.createElement("canvas"); t.width = 1000; t.height = 340; const g = t.getContext("2d")
  g.fillStyle = "#0a1440"; g.fillRect(0, 0, 1000, 340); g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#f4f5f7"; g.font = "700 150px 'Space Grotesk', sans-serif"; g.fillText("Estádio", 500, 178)
  const mapa = new THREE.CanvasTexture(t); mapa.colorSpace = THREE.NoColorSpace; mapa.anisotropy = 4
  const placa = new THREE.Mesh(new THREE.PlaneGeometry(5, 1.7), new THREE.MeshBasicMaterial({ map: mapa, toneMapped: false })), { x, z } = ILHAS.estadio
  placa.position.set(x, 7.2, z - 11.27); cena.add(placa)
}
