// The batatinha's uniform: the same teal tracksuit and white sneakers for everyone, whatever they usually wear; the head
// stays theirs. The number on the chest and the back is the scene's (batatinha.js, `numerar`).
import { carregarKit } from "../../torcedor3d/kit.js"
import { codigoDe, receitaDoCodigo, receitaPadrao } from "../../torcedor3d/receita.js"

export const VERDE = "#12806f"
export async function vestirAgasalho(ref) {
  const kit = await carregarKit()
  const r = ref.startsWith("KP:") ? receitaPadrao(ref.slice(3), kit.catalogo) : ref.startsWith("K1:") ? receitaDoCodigo(ref) : null
  if (!r) return ref
  const p = r.pecas
  r.gorroAutomatico = false
  // someone whose arms or feet are an animal's keeps them
  if (!/mascote|nadadeira/.test(p.cima?.id ?? "")) p.cima = { id: "jaqueta-de-gola", cores: [VERDE, "#0c5d52", "#f4f5f7"] }
  p.baixo = { id: "calca", cores: [VERDE, VERDE] }
  if (!/mascote|palmados/.test(p.pes?.id ?? "")) p.pes = { id: "tenis", cores: ["#f4f5f7", "#f4f5f7"] }
  for (const s of ["mao", "mao2", "peito", "cintura", "pescoco", "costas", "ombro"]) delete p[s]
  return codigoDe(r)
}
