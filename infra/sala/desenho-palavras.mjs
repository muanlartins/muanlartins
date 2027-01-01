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
  // TODO(Luan): rascunho — os temas daqui pra baixo são sugestões de 2027-01-01
  Fácil: "sol, lua, estrela, casa, árvore, flor, coração, nuvem, chuva, carro, barco, avião, peixe, gato, cachorro, cobra, borboleta, maçã, banana, uva, bolo, sorvete, pizza, ovo, bola, livro, lápis, cama, mesa, cadeira, porta, chave, óculos, chapéu, sapato, guarda-chuva, montanha, praia, olho, mão",
  Expressão: "pagar mico, engolir sapo, chutar o balde, viajar na maionese, pisar na bola, soltar a franga, quebrar o galho, encher linguiça, cara de pau, pé na jaca, dormir no ponto, segurar vela, chorar pitanga, abrir o coração, cabeça nas nuvens, pulga atrás da orelha, tirar o cavalo da chuva, acertar na mosca, lavar a roupa suja, trocar as bolas, pé de meia, mão de vaca, olho gordo, dor de cotovelo, banho de água fria, tempestade em copo d'água, amigo da onça, cabeça quente, queimar o filme, dar um gelo, chover canivete, cair a ficha, matar a cobra e mostrar o pau, língua solta, coração de pedra, bicho de sete cabeças",
  Brasil: "feijoada, capoeira, samba, carnaval, futebol, caipirinha, chimarrão, açaí, pão de queijo, Cristo Redentor, Pão de Açúcar, Amazônia, Pantanal, arara, onça-pintada, tucano, capivara, jangada, rede, berimbau, cangaceiro, Saci, Curupira, boto cor-de-rosa, festa junina, quadrilha, trio elétrico, baiana, acarajé, coxinha, brigadeiro, orelhão, fusca, vira-lata caramelo, filtro de barro, chinelo, urna eletrônica, Cataratas do Iguaçu, praia de Copacabana, mototáxi",
  Esporte: "futebol, vôlei, basquete, tênis, natação, surfe, skate, judô, boxe, caratê, ginástica, corrida, maratona, ciclismo, esgrima, arco e flecha, golfe, beisebol, sinuca, boliche, xadrez, pingue-pongue, paraquedismo, escalada, Fórmula 1, halterofilismo, salto com vara, mergulho, esqui, patinação, rugby, hipismo, pênalti, impedimento, cartão vermelho, medalha de ouro, pódio, juiz, torcida, tocha olímpica",
  "Filme e série": "Titanic, Tubarão, Star Wars, Harry Potter, Homem-Aranha, Batman, Jurassic Park, O Rei Leão, Procurando Nemo, Toy Story, Shrek, Frozen, King Kong, Godzilla, Matrix, Avatar, Piratas do Caribe, O Senhor dos Anéis, Esqueceram de Mim, Rocky, Indiana Jones, Caça-Fantasmas, O Exterminador do Futuro, De Volta para o Futuro, Breaking Bad, La Casa de Papel, Round 6, Stranger Things, Game of Thrones, Chaves, Os Simpsons, Barbie, Coringa, Tropa de Elite, O Auto da Compadecida, Cidade de Deus, E.T., Divertida Mente, A Era do Gelo, Velozes e Furiosos",
  "Desenho e anime": "Goku, Naruto, Pikachu, Luffy, Sailor Moon, Death Note, Attack on Titan, Dragon Ball, Pokémon, One Piece, Bob Esponja, Patrick, Scooby-Doo, Tom e Jerry, Pica-Pau, Mickey, Pato Donald, Pernalonga, Patolino, Garfield, Snoopy, Mônica, Cebolinha, Cascão, Magali, As Meninas Superpoderosas, Ben 10, Hora de Aventura, Os Flintstones, Pantera Cor-de-Rosa, Smurfs, Popeye, Homer Simpson, Totoro, Kirby, Doraemon, Frajola e Piu-Piu, Corrida Maluca, He-Man, Dora Aventureira",
  Videogame: "Mario, Luigi, Sonic, Pac-Man, Tetris, Minecraft, Creeper, Zelda, Donkey Kong, Yoshi, Bowser, Kirby, Pokébola, Street Fighter, Hadouken, Mortal Kombat, Among Us, Fortnite, Counter-Strike, GTA, FIFA, Angry Birds, Plants vs Zombies, Candy Crush, Guitar Hero, The Sims, Mario Kart, casca de banana, cogumelo, controle, fliperama, chefão, vida extra, game over, joystick, Celeste, Terraria, Rocket League, Hollow Knight, Space Invaders",
}
/** These come only when picked for the whole game: not everyone knows them, or they're too easy beside the others. */
const SO_ESCOLHIDOS = ["Fácil", "Filme e série", "Desenho e anime", "Videogame"]
const LISTAS = Object.fromEntries(Object.entries(TEMAS).map(([tema, l]) => [tema, l.split(", ").map((texto) => ({ tema, texto }))]))
const MISTURA = Object.keys(LISTAS).filter((t) => !SO_ESCOLHIDOS.includes(t))

/** Three to pick from: of the game's theme (`escolhido`), or each of a theme of its own. None was offered before in this
 *  game while there are others, and none already drawn comes back. */
export function sortearPalavras({ usadas, desenhadas, escolhido }, sorte) {
  const temas = escolhido ? [escolhido, escolhido, escolhido] : [...MISTURA]
  const sai = []
  while (sai.length < 3) {
    const [t] = temas.splice(Math.floor(sorte() * temas.length), 1)
    const livres = LISTAS[t].filter((p) => !desenhadas.includes(p.texto) && !sai.some((x) => x.texto === p.texto))
    const novas = livres.filter((p) => !usadas.includes(p.texto))
    const boas = novas.length ? novas : livres
    sai.push(boas[Math.floor(sorte() * boas.length)])
  }
  return sai
}
