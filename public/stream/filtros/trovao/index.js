// Portais, ideia do nerixis. This destination has its own dock controls.
export { criarTrovao as criar } from "../portais/trovao.js"

export const filtros = [{
  id: "trovao", nome: "Trovão", jogo: "Efeitos", rosto: "filtros/trovao/icone.svg",
  acoes: [["par", "", "Abrir portal"], ["raio", "", "Invocar raio"], ["colapso", "", "Engolir a cena"],
    ["voltar", "", "Voltar"], ["fechar", "", "Fechar tudo"]],
  teclas: { p: "par", b: "colapso", v: "voltar", escape: "fechar" },
  opcoes: [["trovaoArmadura", "Armadura", true], ["portalEspelho", "Webcam espelhada"]],
  gestos: [
    ["Asgard", "Desenha um círculo com o indicador, do alto pra sua direita. Repete pra voltar."],
    ["Raio", "Em Asgard, ergue a mão aberta. Baixa a mão antes de chamar outro."],
    ["Buraco negro", "Gira do alto pra sua esquerda. Quando só sobrar a galáxia, gira pra sua direita."],
  ],
}]
