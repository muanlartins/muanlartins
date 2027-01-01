// What people draw. TODO(Luan): rascunho — tire, troque e ponha as suas; cada linha é um tema e a ordem não importa.
export const TEMAS = {
  Bicho: "gato, cachorro, vaca, cavalo, porco, galinha, pinguim, girafa, elefante, tubarão, baleia, polvo, borboleta, aranha, cobra, jacaré, tartaruga, coruja, morcego, canguru, capivara, tamanduá, caranguejo, abelha, macaco, coelho, sapo, papagaio, camelo, unicórnio, dinossauro, lesma, ouriço, tucano",
  Comida: "pizza, hambúrguer, coxinha, pão de queijo, brigadeiro, sorvete, melancia, abacaxi, banana, milho, pipoca, sushi, ovo frito, bolo, pastel, churrasco, feijoada, picolé, macarrão, açaí, cachorro-quente, queijo, uva, café, chocolate, batata frita, paçoca, tapioca, espetinho, pudim",
  Coisa: "guarda-chuva, escada, tesoura, óculos, relógio, telefone, geladeira, ventilador, vassoura, chave, vela, mochila, balão, violão, bateria, câmera, foguete, bicicleta, helicóptero, submarino, trem, âncora, espada, martelo, abajur, sofá, chuveiro, espelho, microfone, teclado, fone de ouvido, cadeira de praia, ampulheta, bússola, pipa, dado, ímã, lâmpada, tomada, varal",
  Lugar: "praia, castelo, pirâmide, igreja, hospital, cemitério, circo, farol, vulcão, ilha deserta, floresta, cachoeira, posto de gasolina, elevador, piscina, parque de diversões, Cristo Redentor, Pão de Açúcar, Torre Eiffel, estádio, padaria, fazenda, caverna, ponte, metrô",
  Gente: "palhaço, pirata, astronauta, bombeiro, rei, bruxa, vampiro, múmia, ninja, sereia, robô, detetive, mágico, cozinheiro, bailarina, surfista, noiva, bebê, fantasma, zumbi, Papai Noel, Saci, lobisomem, dentista, caubói, professor, juiz, goleiro",
  Ação: "dormir, espirrar, pescar, nadar, cair da escada, tomar banho, escovar os dentes, chorar, tirar foto, soltar pipa, pular corda, pedir pizza, perder o ônibus, jogar videogame, dançar, roncar, fugir, abraçar, subir em árvore, andar de skate, levar um susto, passar roupa, regar planta",
  Cena: "arco-íris, tempestade, pôr do sol, eclipse, festa junina, carnaval, aniversário, acampamento, engarrafamento, casamento, aula de matemática, fila de banco, final de campeonato, invasão alienígena, dia de chuva, praia lotada, naufrágio, terremoto, neve",
  "Rocket League": "Octane, Fennec, bola, gol, gol contra, boost, demolição, voo aéreo, flip reset, drible, chute no ângulo, defesa na linha, replay, kickoff, bola na trave, prorrogação, arena, troféu, pneu, travessão, carro capotado, torcida",
  // TODO(Luan): o que só o canal entende
  Canal: "arquibancada, Galvão, Zosia e Lumi, divã, quadro branco, Papai Noel de trenó, faroeste, batalha de dança, Pix, chuva de dinheiro, cinema, tribunal, pódio, cartão vermelho, sala de aula, podcast, ringue, microfone, corrida de bolinhas, pedra papel e tesoura",
}
const LISTAS = Object.entries(TEMAS).map(([tema, l]) => l.split(", ").map((texto) => ({ tema, texto })))

/** Three to pick from, each of a theme of its own, none already offered in this game. */
export function sortearPalavras(usadas, sorte) {
  const temas = [...LISTAS]
  const sai = []
  while (sai.length < 3) {
    const [l] = temas.splice(Math.floor(sorte() * temas.length), 1)
    const boas = l.filter((p) => !usadas.includes(p.texto))
    if (boas.length) sai.push(boas[Math.floor(sorte() * boas.length)])
  }
  return sai
}
