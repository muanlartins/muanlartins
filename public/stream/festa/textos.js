// The Festa's words, in one place for Luan to rewrite (AGENTS.md: Luan writes the copy). DRAFT: every line here was
// written by Claude as a placeholder; change any of them freely, the scene reads them as they are. A `{nome}` is
// whoever it is about.

// The pizza (festa/entrega.js): a Pix brings the delivery.
export const PIZZA = {
  faixa: "CHEGOU PIZZA", // the banner on the top of the screen while the delivery is on
  de: "Pix de {nome}", // under it, and on the plate over the delivery guy
  caixas: (n) => (n === 1 ? "1 pizza" : `${n} pizzas`),
  van: "Chegou a van!", // R$ 50 and up
}

// The birthday (festa/aniversario.js): what the screen says and the room shouts. The song's words are letra.js's.
export const ANIVERSARIO = {
  titulo: "Parabéns, {nome}!", // the banner, and the picture's caption
  motivoPadrao: "Feliz aniversário!", // on the panel under the name, when the dock gives no reason
  montando: "Arrumando a festa…",
  esperando: "Chega mais, já vai começar",
  contagem: "O parabéns começa em {tempo}",
  presenteDiz: "traz um presente (escreve um recado junto)",
  presentes: (n) => (n === 1 ? "1 presente" : `${n} presentes`),
  presenteDe: "Presente de {nome}",
  presenteJa: "{nome}, o seu presente já está na mesa",
  balaoDiz: "solta um balão",
  apaga: "Apaga a luz!",
  parabens: "Parabéns!",
  pique: "É pique!",
  hora: "É hora!",
  ratimbum: "Rá-tim-bum!",
  pedido: "Faz um pedido…",
  foto: "Todo mundo na foto!",
  primeiro: "O primeiro pedaço vai pra {nome}!",
  servindo: "Tem bolo pra todo mundo!", // while the line goes by the table
  brinde: "Um brinde pra {nome}!", // the toast, at the end
  viva: "Viva!", // what the room shouts at it
}

// The gifts as they're opened (festa/presentes.js): each rarity (Rocket League's ladder) and each thing inside a box.
export const PRESENTES = {
  titulo: "Hora dos presentes!",
  de: "de {nome}", // under the item's name: who gave it
  recado: "{nome}", // who signs the card
  conta: (i, n) => `Presente ${i} de ${n}`,
  raridades: {
    incomum: "Incomum",
    raro: "Raro",
    muito_raro: "Muito raro",
    importado: "Importado",
    exotico: "Exótico",
    mercado_negro: "Mercado Negro",
  },
  itens: {
    meias: "Par de meias",
    caneca: "Caneca do Sigma",
    panetone: "Panetone que sobrou do Natal",
    cacto: "Cacto de estimação",
    despertador: "Despertador",
    bone: "Boné do Sigma",
    urso: "Urso de pelúcia",
    headset: "Headset",
    bola: "Bola do jogo",
    violao: "Violão",
    skate: "Skate",
    controle: "Controle novo",
    luminaria: "Luminária de lava",
    fliperama: "Fliperama",
    vitrola: "Vitrola",
    robo: "Robô de brinquedo",
    roda: "Roda de ouro",
    corrente: "Corrente do Sigma",
    foguete: "Foguete",
    carro: "Carro com turbo de foguete",
    gata: "Gata de ouro",
    trofeu: "Troféu de aniversário",
  },
}

// The toast's story of whoever's birthday it is, from what the site already shows of them (/canal/torcida)
export const HISTORIA = {
  desde: (data) => `Com a gente desde ${data}`,
  lives: (n) => (n === 1 ? "1 live assistida" : `${n} lives assistidas`),
  horas: (n) => (n === 1 ? "1 hora de companhia" : `${n} horas de companhia`),
  seguidas: (n) => `${n} lives seguidas sem faltar`,
}

// The string of photographs in the yard (festa/varal.js): the last card on it
export const VARAL = {
  proximo: ["O próximo", "pode ser você"],
  comando: "!aniversario 12/03",
}

// The conversations (festa/conversas.js): now and then two guests next to each other talk, a line each, in turns.
// Nothing comes from the chat (Luan, 2026-12-14: "padronizado e aleatório"). Each conversation is a list of lines,
// said in turns by the first and the second guest.
export const CONVERSAS = [
  ["Cê viu aquele gol de teto?", "Vi! Eu ainda não sei como entrou", "Nem ele sabe"],
  ["Tem mais coxinha?", "Acabou faz tempo", "Mentira…"],
  ["Bora sinuca depois?", "Só se for valendo", "Valendo o quê?", "Orgulho"],
  ["Essa música é boa demais", "Pede pra repetir!"],
  ["Quem trouxe o refri?", "Eu trouxe gelo", "Gelo não é refri", "Mas ajuda"],
  ["Você caiu na piscina de roupa?", "Eu pulei. É diferente"],
  ["Já pegou bolo?", "Tô guardando espaço"],
  ["Achei que você não vinha", "Eu nunca perco uma festa"],
  ["Cadê o dono da festa?", "Tá andando por aí", "Ele tá controlando o boneco dele"],
  ["Você joga ranqueada?", "Jogo. Perco também"],
  ["Que horas acaba?", "Festa boa não acaba"],
  ["Ali no pebolim tá roubado", "Quem tá ganhando?", "Eu", "Então não tá roubado"],
  ["Tá calor, hein", "Por isso eu vim de sunga"],
  ["Tem pizza?", "Só se alguém mandar um Pix"],
]

// The party's activities (festa/atividades.js): each one's name (the dock, the screen) and the chat's commands that
// queue for it, the first the one shown. A pool's place puts whoever asks in swimwear first.
export const ATIVIDADES = {
  sinuca: { nome: "Sinuca", cmd: ["!sinuca"] },
  pingpong: { nome: "Ping-pong", cmd: ["!pingpong", "!ping-pong", "!pingue"] },
  pebolim: { nome: "Pebolim", cmd: ["!pebolim"] },
  dj: { nome: "DJ", cmd: ["!dj"] },
  danca: { nome: "Pista de dança", cmd: ["!danca", "!dança"] },
  churrasco: { nome: "Churrasqueira", cmd: ["!churrasco", "!churras"] },
  fogao: { nome: "Fogão", cmd: ["!cozinhar"] },
  buffet: { nome: "Pizza no buffet", cmd: ["!comer"] },
  banhistas: { nome: "Piscina", cmd: ["!nadar"] },
  deitado: { nome: "Espreguiçadeira", cmd: ["!sol"] },
  rede: { nome: "Rede", cmd: ["!rede"] },
  balanco: { nome: "Balanço", cmd: ["!balanco", "!balanço"] },
}

// The lavabo (festa/banheiro.js): the chat's !banheiro (random), !xixi and !cocô, or the dock's Banheiro. A cartoon:
// the words over the scene, never anything shown.
export const BANHEIRO = {
  cmd: { "!banheiro": 0, "!xixi": 1, "!cocô": 2, "!coco": 2 }, // the command → its number (0: the house picks)
  n1: "Nº 1", // the badge over whoever goes for number 1
  n2: "Nº 2",
  ocupado: "OCUPADO", // the sign over the door while someone is in
  naFila: (n) => (n === 1 ? "1 na fila" : `${n} na fila`),
  alivio: "Aaaah…", // number 1's end
  forca: "HN", // number 2's strain: HNNNG
  ploft: "PLOFT!",
  descarga: "FLUSH!",
  jornal: "JORNAL DA FESTA", // the newspaper read on the toilet
  manchete: "Festa bomba no canal",
  foi: "{nome} foi ao banheiro ({numero})",
  fila: "{nome} na fila do banheiro ({vez}º)",
  ja: "{nome} já está no banheiro",
  lotado: "Banheiro lotado, {nome}! Tenta daqui a pouco",
}

// What the screen says back to the chat's commands (a line by the person's name, bottom left)
export const RESPOSTAS = {
  entrou: "{nome} foi pra {atividade}",
  fila: "{nome} na fila: {atividade} ({vez}º)",
  ja: "{nome} já está em {atividade}",
  foi: "{nome} foi pra {lugar}",
}

// The chat's commands at the party (festa.html), shown on the screen's card in turns (the Festa is a surprise: not on
// /canal/comandos until it's out). `cmd` is the chip, `diz` the line beside it.
export const COMANDOS = [
  { cmd: "!ir cozinha", diz: "anda até um lugar: sala, cozinha, jogos, varanda, piscina, pista, quintal" },
  { cmd: "!sinuca", diz: "entra na vez de uma atividade: !pingpong, !pebolim, !dj, !danca, !churrasco, !comer, !nadar, !sol, !rede, !balanco" },
  { cmd: "!banho", diz: "põe roupa de banho e vai pra piscina (!roupa volta)" },
  { cmd: "!banheiro", diz: "vai ao banheiro (!xixi ou !cocô pra escolher)" },
  { cmd: "Pix", diz: "chega pizza pra todo mundo, com o seu nome" },
]
export const CARTAO = "Como participar" // the card's title
export const CARTAO_CURTO = "!ir · !sinuca · !danca · !nadar · !banho · !banheiro" // folded, after the title
// over each activity on the screen, under its command
export const NA_FILA = (n) => (n === 1 ? "1 na fila" : `${n} na fila`)

// The living room's TV (festa/tv.js): the Museu's works in a loop, their titles and authors from content/museu.ts.
export const TV = {
  selo: "MUSEU DO CANAL", // over each work's card and its plate
  controle: "no controle", // the bug with the two on the sofa's controllers: "{a} e {b} no controle"
}
