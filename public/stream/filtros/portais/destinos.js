// Shared by the dock, the camera and the rehearsal page. The shader uses the
// explicit number, so the order of the buttons can change independently.
export const destinos = [
  { id: "trovao", estilo: 0, nome: "Trovão", mundo: "Asgard", fundo: "asgard", traje: "armadura", acao: "Invocar raio", cor: "#83e5ff" },
  { id: "teia", estilo: 1, nome: "Teia", mundo: "Nova York", fundo: "cidade", traje: "fibra", gesto: "Estende o indicador e o mindinho. Dobra o médio e o anelar pra lançar pelo pulso.", acao: "Lançar teia", cor: "#ff9091" },
  { id: "escudo", estilo: 2, nome: "Escudo", mundo: "Porta-aviões", fundo: "hangar", traje: "vigia", acao: "Arremessar escudo", cor: "#8ccbff" },
  { id: "reator", estilo: 3, nome: "Reator", mundo: "Estação orbital", fundo: "orbita", traje: "propulsor", acao: "Disparar feixe", cor: "#ffac56" },
  { id: "furia", estilo: 4, nome: "Fúria", mundo: "Laboratório gama", fundo: "laboratorio", traje: "ruptura", gesto: "Levanta o punho fechado pra criar uma onda de choque.", acao: "Abalar a terra", cor: "#b4ff54" },
  { id: "arcano", estilo: 5, nome: "Arcano", mundo: "Dimensão espelhada", fundo: "espelho", acao: "Conjurar selo", cor: "#ffbe62" },
]

// An option in the dock, never a seventh world in the draw.
export const surpresa = { id: "surpresa", nome: "Aleatório", mundo: "Portal surpresa", acao: "Usar poder", cor: "#ffd166" }
export const escolhas = [surpresa, ...destinos]

export function sortear(anterior) {
  const candidatos = destinos.filter(d => d !== anterior)
  return candidatos[Math.floor(Math.random()*candidatos.length)]
}
