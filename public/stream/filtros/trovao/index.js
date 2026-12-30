// Portais, ideia do nerixis. All destinations share one camera and gesture tracker.
import { escolhas } from "../portais/destinos.js"
export { criarTrovao as criar } from "../portais/trovao.js"

// Only Aleatório is on the dock (Luan, 2026-12-29). The six worlds it draws from stay
// here for trovao.html, where one can be picked for a repeated take.
export const filtros = escolhas.map(({ id, nome, mundo, acao, gesto }) => ({
  id, nome, fora: id !== "surpresa", jogo: "Efeitos", rosto: "filtros/trovao/" + (id === "trovao" ? "icone" : id) + ".svg",
  acoes: [["par", "", "Abrir portal"], ["raio", "", acao], ["colapso", "", "Engolir a cena"],
    ["voltar", "", "Voltar"], ["fechar", "", "Fechar tudo"]],
  teclas: { p: "par", b: "colapso", v: "voltar", escape: "fechar" },
  opcoes: [["trovaoArmadura", "Armadura", true], ["portalEspelho", "Webcam espelhada"]],
  gestos: [
    [mundo, "Desenha um círculo com o indicador, do alto pra sua direita. Repete pra voltar."],
    [acao, gesto ?? "Depois da transformação, ergue a mão aberta. Baixa a mão antes de repetir."],
    ["Buraco negro", "Gira do alto pra sua esquerda. Quando só sobrar a galáxia, gira pra sua direita."],
  ],
}))
