/**
 * The channel's roadmap at /canal/roadmap: what comes next and everything already released (the changelog), on the
 * site, on the live, in the videos and in RLR, each with the credit of whoever suggested it.
 *
 * One entry per feature, in the front it belongs to, with a line of copy and pictures of it working: an improvement is a
 * dated line in its feature's `news`, and fixes or tooling don't go in at all (AGENTS.md, "The roadmap and the changelog"). The channel exists only on the
 * Portuguese site, so the copy here is Portuguese only.
 */

/** The channel's fronts, in the order the page shows them. Every entry belongs to one. */
export type Front = "cenas" | "campeonato" | "camera" | "torcida" | "comunidade" | "pix" | "rocket-league" | "rlr" | "jogos" | "canal"

// TODO(Luan): rascunho dos nomes e das linhas das frentes, revisar
export const FRONTS: Record<Front, { title: string; text: string }> = {
  cenas: { title: "Cenas da live", text: "Os lugares pra onde a live vai com a torcida dentro." },
  campeonato: { title: "Campeonato da torcida", text: "Vocês jogam, eu narro." },
  camera: { title: "Câmera e efeitos", text: "O que acontece comigo na tela." },
  torcida: { title: "Arquibancada e personagens", text: "Você na live, em 3D." },
  comunidade: { title: "Comunidade e minijogos", text: "Os Σ, a sua página e o que dá pra jogar pelo chat." },
  pix: { title: "Pix e Natal", text: "O que o seu apoio faz na tela." },
  "rocket-league": { title: "Rocket League", text: "As minhas partidas, os lances e o que eu aprendo." },
  rlr: { title: "RLR", text: "O player de replays e os treinos no navegador." },
  jogos: { title: "Outros jogos", text: "Celeste, Terraria e o arquivo de Valorant." },
  canal: { title: "O canal", text: "O site, a agenda, os vídeos e a identidade." },
}

/** Someone who suggested something. A Twitch login shows their fan from the stream's crowd. */
export interface Person {
  name: string
  where: "twitch" | "youtube"
  /** Their Twitch login, for the fan they built on /perfil (or the one their login gives them). */
  login?: string
  /** Their channel. */
  url: string
  /** A word about who they are, after the name. */
  note?: string
}

export const PEOPLE = {
  woody_fdp: { name: "Woody_fdp", where: "twitch", login: "woody_fdp", url: "https://www.twitch.tv/woody_fdp" },
  victormendes: { name: "victormendes", where: "youtube", url: "https://www.youtube.com/@victormendes9510" },
  lucca_3098: { name: "lucca_3098", where: "twitch", login: "lucca_3098", url: "https://www.twitch.tv/lucca_3098" },
  maxchadoz: { name: "maxchadoz", where: "twitch", login: "maxchadoz", url: "https://www.twitch.tv/maxchadoz" },
  ccamara: { name: "ccamara", where: "twitch", login: "ccamara", url: "https://www.twitch.tv/ccamara" },
  leila_m_30: { name: "leila_m_30", where: "twitch", login: "leila_m_30", url: "https://www.twitch.tv/leila_m_30" },
  erikmd01: { name: "ErikMD01", where: "twitch", login: "erikmd01", url: "https://www.twitch.tv/erikmd01" },
  exp0nja: { name: "Exp0nja", where: "twitch", login: "exp0nja", url: "https://www.twitch.tv/exp0nja" },
  neilahm: { name: "neilahm", where: "twitch", login: "neilahm", url: "https://www.twitch.tv/neilahm" },
  o_jkxss: { name: "o_JKXSS", where: "twitch", login: "o_jkxss", url: "https://www.twitch.tv/o_jkxss" },
  nerixis: { name: "nerixis", where: "twitch", login: "nerixis", url: "https://www.twitch.tv/nerixis" },
  lufe_0407: { name: "Lufe", where: "twitch", login: "lufe_0407", url: "https://www.twitch.tv/lufe_0407" },
  talveztales: { name: "TalvezTales", where: "twitch", login: "talveztales", url: "https://www.twitch.tv/talveztales" },
  duolinggoo: { name: "Duolingo", where: "twitch", login: "duolinggoo", url: "https://www.twitch.tv/duolinggoo" },
} satisfies Record<string, Person>

export type PersonId = keyof typeof PEOPLE

export interface Credit {
  by: PersonId
  /** "report" when they told about a bug rather than suggesting something: "Avisado por" instead of "Ideia de". */
  as?: "idea" | "report"
  /** What they suggested, for their card on the page when the entry's title doesn't say it: a part of a bigger
   * feature ("Pintura e decalques nos carros" on the camera filters). */
  about?: string
  /** Where the idea was given, when there's a link to it (a YouTube comment, a moment of a live). */
  link?: string
}

/** A picture (or a short muted clip over it) of the thing, in public/canal/roadmap/. */
export interface Media {
  src: string
  alt: string
  /** An mp4 that plays, muted and looping, while the picture is hovered or opened. */
  video?: string
  /** Taller than wide (a short's frame): drawn narrower. */
  portrait?: boolean
}

export interface Shipped {
  /** Unique and kebab-case: the entry's address, /canal/roadmap#<id>. */
  id: string
  /** The day the feature first came out (YYYY-MM-DD); what improves it later goes in `news`. */
  date: string
  front: Front
  /** The feature's name, in a few words. */
  title: string
  /** One short line: what it is for whoever watches or visits. The pictures show the rest. */
  text: string
  /** What got better since it came out, newest first: a dated line each, only what a viewer or visitor notices. */
  news?: { date: string; text: string }[]
  /** The day it left the live or the site stopped following it (YYYY-MM-DD). Its entry stays, marked. */
  retired?: string
  /** Where to see it: a page of the site, or RLR. */
  href?: string
  /** Whoever had the idea, and whoever suggested a part of it later. */
  credits?: Credit[]
  /** A YouTube video or short about it, by id. */
  video?: string
  media?: Media[]
}

export type Status = "agora" | "proximo" | "ideia"

export const STATUSES: Record<Status, { title: string; text: string }> = {
  agora: { title: "Fazendo agora", text: "Já em andamento." },
  proximo: { title: "Em seguida", text: "Decidido, na fila." },
  ideia: { title: "Ideias", text: "Pode mudar, pode sair." },
}

export interface Upcoming {
  id: string
  status: Status
  front: Front
  title: string
  text: string
  credits?: Credit[]
}

/** public/canal/roadmap/<name>.webp, with <name>.mp4 as its clip when there's one. */
const media = (name: string, alt: string, { video = false, portrait = false } = {}): Media => ({
  src: `/canal/roadmap/${name}.webp`,
  alt,
  ...(video ? { video: `/canal/roadmap/${name}.mp4` } : {}),
  ...(portrait ? { portrait } : {}),
})

/**
 * What comes next, in order within each status. Every new feature Luan decides on and won't release the same day goes
 * here as soon as he decides it, and moves to SHIPPED when it's released (AGENTS.md, "The roadmap and the changelog").
 */
export const UPCOMING: Upcoming[] = [
  {
    id: "celeste-videos",
    status: "ideia",
    front: "jogos",
    title: "Vídeos da trajetória com Celeste",
    text: "Depois da platina, os vídeos preparados com toda a gameplay das lives.",
  },
  {
    id: "terraria-servidor",
    status: "proximo",
    front: "jogos",
    title: "Servidor de Terraria da torcida",
    text: "A run jogada junto com a torcida, num servidor com regras pra ninguém estragar o mundo nem pular etapa.",
  },
  {
    id: "terraria-filtro",
    status: "proximo",
    front: "camera",
    title: "Filtro de Terraria",
    text: "Eu no visual do Terraria na câmera, como nos filtros do Celeste.",
  },
]

/** Every feature released, newest first. */
export const SHIPPED: Shipped[] = [
  {
    id: "bomba-nuclear",
    date: "2027-01-02",
    front: "camera",
    // TODO(Luan): rascunho da linha, revisar
    title: "Bomba nuclear",
    text: "Uma bomba cai na minha cabeça, falha e fica lá até eu mandar explodir. Sobra fuligem pra mim e pra torcida.",
    credits: [{ by: "duolinggoo" }],
    media: [
      media("bomba-nuclear", "Luan na câmera com uma bomba equilibrada na cabeça, o visor em 00 e o recado “com carinho, o chat”, enquanto o jogo segue", { video: true }),
      media("bomba-nuclear-fuligem", "Depois da explosão: Luan de cabelo arrepiado e coberto de cinza, e a torcida empoeirada dando nota"),
    ],
  },
  {
    id: "camarote",
    date: "2027-01-02",
    front: "torcida",
    // TODO(Luan): rascunho da linha, revisar
    title: "Camarote",
    text: "Os três com mais Σ na live ganham sofá, segurança e garçom no meio da arquibancada, e chegam de helicóptero, limusine, tapete vermelho ou paraquedas.",
    href: "/canal/comandos",
    credits: [{ by: "duolinggoo" }],
    media: [
      media("camarote-helicoptero", "O camarote no meio da arquibancada: um torcedor desce do helicóptero no sofá, com o segurança de óculos escuros do lado", { video: true }),
      media("camarote-limusine", "A limusine branca para na frente do camarote e o torcedor sai pelo teto solar", { video: true }),
      media("camarote-binoculo", "Dois torcedores do camarote acompanham o jogo de binóculo, com o segurança na corda"),
    ],
  },
  {
    id: "xadrez-na-praca",
    date: "2027-01-01",
    front: "cenas",
    // TODO(Luan): rascunho da linha, revisar
    title: "Xadrez na praça",
    text: "Minhas partidas do chess.com na live, num tabuleiro de praça em 3D com a torcida em volta da mesa.",
    media: [
      media("xadrez-na-praca", "A mesa de xadrez na praça: os dois jogadores debruçados no tabuleiro, o relógio entre eles e a torcida em volta"),
      media("xadrez-na-praca-cima", "O tabuleiro visto de cima, com as peças de madeira e latão e as mãos dos dois na beirada"),
    ],
  },
  {
    id: "jogar-na-live",
    date: "2026-12-30",
    front: "comunidade",
    // TODO(Luan): rascunho da linha, revisar
    title: "Jogos pelo celular",
    text: "Quiz, STOP, Último de Pé, desenho, bomba das palavras, dança, faroeste, damas, pista da maldade e pedra, papel e tesoura: vocês jogam no celular ou no computador e o resultado sai na live.",
    href: "/jogar",
    credits: [
      { by: "talveztales", about: "O relógio do desenho, que cai a cada acerto, e a escolha do tema" },
      { by: "lufe_0407", about: "As damas" },
      { by: "exp0nja", about: "A pista da maldade" },
    ],
    news: [
      // TODO(Luan): rascunho da linha, revisar
      { date: "2027-01-02", text: "Pista da maldade: eu corro uma pista de obstáculos e cada um de vocês deixa mais uma armadilha por rodada." },
      { date: "2027-01-02", text: "STOP na redação do jornal, com voto nas respostas, e Último de Pé: três provas seguidas (batatinha frita 1, 2, 3, biscoito e ponte de vidro) até sobrar um." },
      { date: "2027-01-02", text: "Damas na praça: dois jogam com tampinhas de garrafa e a sala escolhe pra quem torcer." },
      { date: "2027-01-01", text: "Entre um jogo e outro, a live fica num fliperama com uma máquina de cada jogo: vocês votam no próximo pelo celular e o seu personagem vai até a máquina escolhida." },
      { date: "2027-01-01", text: "Cada jogo que termina fica no Museu e no perfil de quem jogou, com a foto do pódio, e a bomba das palavras ganhou o pódio dela." },
      { date: "2027-01-01", text: "No desenho, cada acerto tira 10 segundos do relógio e dá pra escolher o tema. No celular ficou mais fácil ver, desenhar e digitar, com mais tempo." },
      { date: "2026-12-31", text: "Dois jogos novos pra sala inteira: um desenha e o resto adivinha, no ateliê, e a bomba das palavras, no São João." },
      { date: "2026-12-31", text: "Fila pra quem quer jogar, a sala aparece de perto na live com o nome de todo mundo, e a sua página toca e vibra quando te chamam." },
    ],
    media: [
      media("jogos-celular-maldade", "A pista da maldade: o personagem do Luan passa embaixo do martelo de camiscf, com mola e piso falso logo adiante, e a torcida corre junto na galeria"),
      media("jogos-celular-ultimodepe", "Último de Pé: a gata gigante de corda se vira com os olhos acesos e a galera de agasalho numerado congela no pátio"),
      media("jogos-celular-vidro", "A ponte de vidro, no circo à noite: um pula por vez, de memória, e quem caiu vota no lado"),
      media("jogos-celular-stop", "O STOP na redação do jornal: cada um na sua mesa, batendo as respostas na máquina de escrever"),
      media("jogos-celular-damas", "As damas na mesa da praça: os dois jogadores, as tampinhas amarelas e vermelhas no tabuleiro e a torcida em volta"),
      media("jogos-celular-podio", "A foto do pódio da bomba das palavras: os três primeiros nos degraus de palha, no São João, e o resto da roda em volta"),
      media("jogos-celular-desenho", "O desenho no ateliê: o artista de boina pinta a tela gigante e a galera de avental dá os palpites"),
      media("jogos-celular-bomba", "A bomba das palavras no São João: a roda de chapéu de palha em volta da fogueira e a sílaba da vez"),
      media("jogos-celular-danca", "A batalha de dança: o personagem dançando na pista, as notas dos dois nas laterais e o combo de 52"),
      media("jogos-celular-quiz", "O quiz: cada um na plataforma da resposta que escolheu, com a silhueta no telão"),
      media("jogos-celular-faroeste", "O duelo de faroeste na frente do saloon, no instante do Fogo!"),
      media("jogos-celular-jokenpo", "Pedra, papel e tesoura: as duas mãos enormes no papel, com o golpe em tinta"),
    ],
  },
  {
    id: "sala-de-analise",
    date: "2026-12-30",
    front: "cenas",
    // TODO(Luan): rascunho da linha, revisar
    title: "Sala de Análise",
    text: "Um estúdio em 3D pra analisar os replays da torcida: o RLR no telão, a mesa tática, o raio-x e o paciente do dia.",
    media: [
      media("sala-de-analise", "O estúdio em 3D: o replay no telão, a bancada com três comentaristas, a mesa tática no meio e o paciente na cadeira"),
      media("sala-de-analise-calor", "A mesa tática vista de cima com o mapa de calor em relevo, de azul a vermelho, por onde o jogador mais andou"),
      media("sala-de-analise-chapa", "A chapa do paciente: o carro em raio-x e os exames da partida, do boost médio ao tempo no ataque"),
    ],
  },
  {
    id: "galvao-comentarista",
    date: "2026-12-30",
    front: "rocket-league",
    // TODO(Luan): rascunho da linha, revisar
    title: "Galvão comentarista",
    text: "Uma IA assiste à partida, ouve a minha narração, comenta por voz e conversa comigo e com o chat.",
    // TODO(Luan): rascunho da linha, revisar
    news: [{ date: "2027-01-01", text: "Agora ele só fala quando chamam: manda !galvao no chat e ele te responde por voz. E ganhou um personagem do lado da call, que mostra quando está ouvindo, pensando ou falando." }],
    media: [media("galvao-comentarista", "O replay de um gol na final da torcida, com a fala do Galvão numa placa embaixo do placar e o aviso de voz de IA")],
  },
  {
    id: "destaque-conversa",
    date: "2026-12-27",
    front: "torcida",
    // TODO(Luan): rascunho da linha, revisar
    title: "Personagem em destaque",
    text: "Na Conversa, o personagem de alguém salta da arquibancada e aparece grandão em 3D do lado da minha câmera.",
    media: [media("destaque-conversa", "Um personagem em 3D, quase do tamanho da câmera, de pé ao lado do Luan sobre uma placa com o nome", { video: true })],
  },
  {
    id: "retrospectiva",
    date: "2026-12-27",
    front: "comunidade",
    // TODO(Luan): rascunho da linha, revisar
    title: "Retrospectiva 2026",
    text: "O seu ano na torcida em telas pra passar e uma imagem pra compartilhar: lives, horas, Σ, duelos e corridas.",
    href: "/retrospectiva",
    media: [media("retrospectiva", "Três telas da Retrospectiva: desde quando a pessoa está na torcida, a imagem do ano pra compartilhar e as horas de live")],
  },
  {
    id: "ringue",
    date: "2026-12-25",
    front: "cenas",
    title: "Ringue",
    text: "Discussão no chat se resolve no boxe em 3D: a torcida apoia com !vermelho ou !azul, e quem ganha tem a razão.",
    news: [{ date: "2026-12-30", text: "Rounds de 30 segundos, cinco estilos com golpe especial, o grito do chat carregando o golpe e um cinturão pra quem ganha." }],
    media: [
      media("ringue", "Dois viewers lutam boxe numa arena lotada, com o juiz ao lado e o placar no alto", { video: true }),
      media("ringue-torcida", "A torcida do canto azul sentada na primeira fila, com o nome de cada um em cima, e a barra do apoio"),
    ],
  },
  {
    id: "arbitro",
    date: "2026-12-25",
    front: "campeonato",
    title: "Árbitro no campeonato da torcida",
    text: "Demoliu de propósito? Eu dou o cartão num campo de futebol em 3D, com enfermeiros de maca e o VAR em câmera lenta.",
    news: [{ date: "2026-12-29", text: "O VAR fecha na explosão e diz quem demoliu quem, e eu ergo o cartão com a própria mão, de camisa listrada e boné." }],
    media: [
      media("arbitro", "O árbitro apita, corre até quem demoliu e ergue o cartão amarelo num estádio lotado", { video: true }),
      media("arbitro-var", "O árbitro desenha no ar, com a ponta dos dedos, a tela do VAR"),
      media("arbitro-cartao-na-mao", "Luan na câmera de árbitro, com camisa listrada e boné, segurando um cartão vermelho entre os dedos"),
      media("arbitro-enfermeiros", "Dois enfermeiros de boné vermelho põem na maca quem foi demolido, que está vendo estrelas"),
    ],
  },
  {
    id: "teatro",
    date: "2026-12-18",
    front: "cenas",
    title: "Palco da Fofoca",
    text: "Um teatrinho em 3D com palco de madeira e holofotes: quem manda !fofoca sobe no palco e conta a novidade ou a piada em destaque, e a plateia vota com !riu, que vira gargalhada e confete, ou !tomate, que deixa a pessoa vermelha da cabeça aos pés.",
    media: [media("teatro", "O Palco da Fofoca: a pessoa no palco, sob os holofotes, coberta de tomate depois da \"Tomatada!\", e a plateia sentada de costas")],
  },
  {
    id: "arquibancada-viva",
    date: "2026-12-18",
    front: "torcida",
    title: "Arquibancada viva",
    text: "A torcida vive entre os lances: conversa, cochila, vai ao banheiro e compra pipoca, hambúrguer, refri e pizza dos vendedores, e pede pelo chat com !pipoca, !banheiro e !soneca.",
    news: [
      { date: "2026-12-30", text: "Chegaram sushi, suco e cerveja (com documento na mão), brinde, bola de praia e lanche de presente pra quem você quiser" },
    ],
    credits: [{ by: "leila_m_30" }],
    media: [media("arquibancada-viva", "A arquibancada da live: o pipoqueiro passa pela grade gritando \"Pipoca quentinha!\", um torcedor come do balde e cada um tem o nome num crachá no peito")],
  },
  {
    id: "cortina",
    date: "2026-12-18",
    front: "cenas",
    title: "Cortina entre as cenas",
    text: "As cenas em 3D só carregam quando entram, atrás de uma cortina que mostra o que vem aí e quem está chegando.",
    media: [media("cortina", "A cortina entre as cenas: \"A seguir: Festa\", o passo do carregamento numa barra e os nomes de quem está chegando")],
  },
  {
    id: "festa",
    date: "2026-12-17",
    front: "cenas",
    // TODO(Luan): rascunho da linha, revisar
    title: "Festa da torcida",
    text: "Uma casa em 3D com quem está na live dentro: piscina, sinuca, pista de dança, churrasco, e você escolhe pelo chat aonde ir.",
    news: [
      // TODO(Luan): rascunho da linha, revisar
      { date: "2027-01-01", text: "No aniversário o bolo é servido pra todo mundo, os presentes do chat são abertos um por um com raridade e recado, a foto sai com o nome da galera e fica pendurada no quintal" },
      { date: "2026-12-31", text: "Aniversário de verdade: mesa de bolo na pista, parabéns no escuro, música nossa, foto com todo mundo, presentes do chat, e o !aniversario pra anotar o seu dia" },
      { date: "2026-12-18", text: "A casa ganhou banheiro, com fila e tudo" },
    ],
    credits: [{ by: "leila_m_30" }],
    media: [
      media("festa-aniversario", "Um aniversário na Festa: a mesa do bolo com as velas acesas no escuro e a torcida de chapeuzinho em volta, dançando", { video: true }),
      media("festa", "Dois torcedores conversando dentro da piscina, com a varanda e a rede da casa atrás", { video: true }),
      media("festa-sala", "A sala da casa vista de cima, com o sofá, a TV e gente em volta"),
    ],
  },
  {
    id: "tribunal",
    date: "2026-12-15",
    front: "cenas",
    title: "Tribunal",
    text: "Eu de juiz numa corte em 3D: réu, denunciante, defesa e promotoria escolhidos da torcida, os atos na tela, sentença no martelo e cadeia pra quem for culpado, com direito a fuga.",
    credits: [{ by: "o_jkxss" }],
    media: [
      media("tribunal", "O Tribunal: o réu serra as grades da cela, foge pela porta lateral com o alarme vermelho e vira cartaz de procurado", { video: true }),
      media("tribunal-sessao", "Uma sessão do Tribunal: o juiz na bancada, o réu no banco, a defesa e a acusação nas mesas e a torcida sentada na plateia, com a ordem da sessão na tela"),
    ],
  },
  {
    id: "oficina-do-claudinho",
    date: "2026-12-14",
    front: "cenas",
    title: "Oficina do Claudinho",
    // TODO(Luan): rascunho da linha e da novidade, revisar
    text: "O que está sendo feito pro canal, ao vivo: um bloco pra cada coisa, com a etapa e as prévias.",
    news: [{ date: "2026-12-27", text: "Virou um mosaico ligado a este roadmap, com o que saiu hoje e o que vem em seguida." }],
    media: [
      media("oficina-mosaico", "A Oficina em mosaico: um bloco pra cada coisa sendo feita, com a prévia, o nome e a etapa, e a câmera do Luan no canto", { video: true }),
    ],
  },
  {
    id: "cinema",
    date: "2026-12-13",
    front: "cenas",
    title: "Cinema da live",
    text: "Uma sala de cinema pra assistir conteúdos especiais com o chat nas poltronas, com uma fita animada antes de cada sessão.",
    media: [
      media("cinema", "A sala do Cinema: a transmissão na tela entre cortinas de veludo, a torcida sentada nas poltronas comemorando e o cartaz da sessão ao lado", { video: true }),
      media("cinema-fita-chave", "A fita da Grande Final do RLCS: a chave do Kick-Off com o caminho da Gentle Mates aceso, série por série"),
      media("cinema-fita-jogador", "A fita da Grande Final do RLCS: um jogador da Gentle Mates em destaque, com a foto e os números dele no torneio"),
    ],
  },
  {
    id: "pos-creditos",
    date: "2026-12-12",
    front: "cenas",
    title: "O fim da live numa cena só",
    text: "Os melhores lances do dia na tela, e depois o quadro de quem assistiu: seu tempo, seu rank de Σ e há quanto tempo você está com a gente, com o !tchau na contagem que fecha a live.",
    credits: [{ by: "exp0nja" }],
    media: [
      media("fim-da-live", "O quadro de quem esteve hoje: cada torcedor com o personagem, o rank de Σ, as lives, desde quando e o tempo de hoje, ao lado da contagem e dos números da live", { video: true }),
      media("fim-da-live-lances", "Um dos melhores lances do dia na tela inteira, com a câmera no canto e o rótulo Meu gol, 79 km/h"),
    ],
  },
  {
    id: "pre-jogo-da-torcida",
    date: "2026-12-12",
    front: "campeonato",
    title: "Pré-jogo do campeonato da torcida",
    text: "Antes de cada partida da torcida, os times, cada jogador com o rank e o seu melhor número, e os dois lados comparados.",
    media: [
      media("pre-jogo-torcida", "O frente a frente do pré-jogo: Time phantonzxy de azul contra Time phstone_ de laranja, os personagens 3D e o rank médio de cada time", { video: true }),
      media("pre-jogo-torcida-ficha", "TalvezTales no pré-jogo: Campeão 3, 2,3 gols por jogo em destaque, títulos, vitórias e defesas por jogo"),
      media("pre-jogo-torcida-lado-a-lado", "Os dois times lado a lado em barras: rank médio, títulos, vitórias e gols por jogo"),
    ],
  },
  {
    id: "rlcs-costream",
    date: "2026-12-11",
    front: "cenas",
    title: "RLCS com a torcida",
    text: "Assistir o RLCS juntos: pré-jogo animado de cada série, estúdio 3D com a call na bancada e o replay oficial no telão, arquibancada por time e bolão valendo Σ. Virou o Cinema.",
    retired: "2026-12-12",
    media: [
      media("rlcs-pre-jogo", "O pré-jogo animado de uma série: os números de FURIA e Gentle Mates lado a lado, em barras", { video: true }),
      media("rlcs-estudio", "O estúdio 3D do RLCS: o personagem do canal na bancada de análise, com o ranking do bolão no telão"),
      media("rlcs-chave", "O telão do estúdio mostrando a chave do campeonato vista de cima, com a bancada e o personagem em primeiro plano"),
    ],
  },
  {
    id: "comemoracao-do-gol",
    date: "2026-12-11",
    front: "torcida",
    title: "A comemoração do seu gol",
    text: "Quando o gol é dedicado a você, seu personagem aparece em destaque com a animação que você escolheu no perfil.",
    href: "/perfil#torcedor",
    media: [media("comemoracao-do-gol", "O torcedor em destaque na arquibancada durante a comemoração do gol", { video: true })],
  },
  {
    id: "call-do-discord",
    date: "2026-12-11",
    front: "cenas",
    title: "A call do Discord na live",
    text: "Quem está na call aparece na live como o seu personagem, a boca mexendo com a voz, e um podcast num estúdio 3D.",
    credits: [{ by: "leila_m_30" }],
    media: [
      media("call-podcast", "O podcast no estúdio 3D: cinco personagens da call na mesa em arco, a câmera indo de um close pro plano aberto", { video: true }),
      media("call-overlay", "Os personagens de quem está na call no canto do jogo, com a aba NA CALL e o card de quem fala aceso"),
    ],
  },
  {
    id: "chuva-de-pix",
    date: "2026-12-11",
    front: "pix",
    title: "Chuva de Pix",
    text: "Cada Pix faz chover dinheiro na tela inteira, com o seu personagem 3D jogando as notas. Sem login, entra um ninja.",
    media: [
      media("chuva-de-pix", "A personagem da Leila de gorro de Natal fazendo chover notas verdes do canal sobre a tela inteira, com a placa Chuva de Pix e o valor", { video: true }),
      media("chuva-de-pix-ninja", "O ninja de um Pix anônimo jogando notas sobre a cena de conversa, com a placa Anônimo e o valor"),
    ],
  },
  {
    id: "gatas",
    date: "2026-12-09",
    front: "torcida",
    title: "Zosia e Lumi, minhas gatas",
    text: "As minhas gatas na mesa, do lado do meu torcedor: cochilam, se espreguiçam, pulam nos nossos gols e dão patada nos Pix.",
    credits: [{ by: "neilahm" }],
    media: [media("gatas", "A Zosia deitada e a Lumi sentada em cima do teclado, uma de cada lado do torcedor do canal de gorro de Natal", { video: true })],
  },
  {
    id: "terraria-trilha",
    date: "2026-12-07",
    front: "jogos",
    title: "Minha trajetória com Terraria",
    text: "Do primeiro dia ao Senhor da Lua, com um guia aberto pra cada etapa, as lutas filmadas no jogo e um card em cada nome.",
    href: "/conteudo/diversos/terraria",
    media: [
      media("terraria-trilha", "A trilha do Terraria: o próximo passo e o mapa do mundo com as doze etapas"),
      media("terraria-card", "O card do altar do mal do mundo na página do Esqueletron: o que é, onde aparece na trilha e o link da wiki"),
      media("terraria-senhor-da-lua", "O Senhor da Lua filmado no jogo, na página da última etapa", { video: true }),
    ],
  },
  {
    id: "aula",
    date: "2026-12-06",
    front: "cenas",
    title: "Aula na lousa",
    text: "Eu de professor no quadro branco, com projetor e ar-condicionado, a torcida nas carteiras, !pergunta pra levantar a mão, detenção e hora da merenda.",
    news: [
      // TODO(Luan): rascunho, revisar
      { date: "2026-12-29", text: "O jogo no projetor, com pausa pra desenhar em cima, e o quadro de perto" },
      { date: "2026-12-18", text: "Quadro branco, projetor e ar-condicionado" },
      { date: "2026-12-12", text: "Hora da merenda, e lugar pra todo mundo do chat" },
    ],
    media: [media("aula", "A sala de aula: o kickoff desenhado a giz na lousa e a torcida de gorro de Natal nas carteiras, duas mãos levantadas com pergunta")],
  },
  {
    id: "chute-forte",
    date: "2026-12-04",
    front: "rlr",
    title: "Chute forte",
    text: "Onde bater com o carro, qual flip dar e como chutar de lado pra bola sair o mais forte possível.",
    href: "/rlr/?chute",
    media: [
      media("chute-forte-onde", "O Chute forte no RLR: quatro chutes a 2300 lado a lado, do pulinho que bate com a quina de baixo do bico a 117 km/h ao retrovisor a 82"),
      media("chute-forte-lado", "O Chute forte no RLR, vista de cima: quatro jeitos de mandar a bola a 45° pro lado, de abrir antes a 117 km/h a só bater de lado a 79"),
    ],
  },
  {
    id: "arvore-da-torcida",
    date: "2026-12-04",
    front: "pix",
    title: "Árvore da torcida de dezembro",
    text: "Uma bolinha na árvore de Natal do mural pra cada torcedor que assistiu a pelo menos uma live de dezembro.",
    href: "/mural#arvore",
    media: [media("arvore-da-torcida", "A árvore da torcida no mural: uma árvore de Natal em três andares com a bolinha de cada torcedor de gorro de Natal, a estrela no topo")],
    credits: [{ by: "exp0nja" }],
  },
  {
    id: "girar-no-ar",
    date: "2026-12-03",
    front: "rlr",
    title: "Girar no ar",
    text: "Como as teclas giram o carro no ar, conferido no jogo, e sombras pra treinar o encaixe do carro.",
    href: "/rlr/?girar",
    media: [
      media("girar-no-ar-sombras", "As Sombras no RLR: um Octane transparente vem pelo caminho de argolas e o carro gira pra encaixar nele, sobre um chão quadriculado"),
      media("girar-no-ar-movimento", "O Movimento no RLR: o nariz virando 90° sem air roll e com air roll direcional lado a lado, com a caixa das forças das teclas desenhada na ponta do nariz"),
    ],
  },
  {
    id: "tecnicas-speedflip",
    date: "2026-12-03",
    front: "rlr",
    title: "Speedflip no teclado",
    text: "O speedflip em partes, tecla por tecla, e os seus kickoffs do jogo comparados com o ideal.",
    href: "/rlr/?tecnicas",
    media: [media("tecnicas-speedflip", "As Técnicas no RLR: o kickoff do meio com a receita do speedflip, cada tecla numa faixa do tempo")],
  },
  {
    id: "treno",
    date: "2026-12-03",
    front: "pix",
    title: "Trenó do Papai Noel",
    text: "Num Pix de Natal, o trenó joga um presente por real e a torcida vira elfo pra levar até a árvore. E as renas passam atrás de mim na câmera.",
    href: "/pix",
    media: [
      media("treno", "O trenó do Papai Noel cruzando a tela do jogo num Pix de Natal: os torcedores de gorro de elfo levam pilhas de presentes até a árvore, grande no canto da arquibancada", { video: true }),
      media("treno-camera", "O trenó com as renas passando atrás de mim na câmera, o Rudolph na frente com o nariz aceso e as patas sumindo atrás do meu cabelo"),
    ],
    credits: [{ by: "neilahm" }],
  },
  {
    id: "consultorio",
    date: "2026-12-01",
    front: "cenas",
    title: "Terapia no consultório",
    text: "Eu de terapeuta (óculos e barba de Freud) dentro do consultório, a torcida que fala no chat no sofá e quem mais fala deitado no divã.",
    news: [
      { date: "2026-12-14", text: "As falas do paciente num fio ao lado do divã" },
    ],
    media: [media("consultorio", "O consultório: o paciente deitado no divã com as falas dele ao lado, e três torcedores esperando no sofá debaixo do diploma de Doutor em Lance Ruim")],
  },
  {
    id: "museu",
    date: "2026-11-29",
    front: "rocket-league",
    title: "Museu",
    text: "Os lances históricos do canal emoldurados, e a sala de troféus das partidas da torcida, com os títulos e o ranking.",
    news: [{ date: "2027-01-01", text: "Cada campeonato com a sua página, e os números de cada um nele e no perfil" }],
    href: "/canal/museu#obras",
    media: [
      media("museu", "A parede do Museu: o double tap do Mukkal13 e o meu gol aéreo saindo da parede, em molduras douradas com as plaquinhas embaixo", { video: true }),
    ],
    credits: [{ by: "exp0nja" }],
  },
  {
    id: "sorteio-da-torcida",
    date: "2026-11-28",
    front: "campeonato",
    title: "Partidas da torcida",
    text: "Manda !jogar e o seu !rank: os times saem equilibrados na roleta, e eu narro o campeonato na live até o pódio.",
    news: [
      { date: "2027-01-01", text: "Tabela com o rosto e o nome de cada um do time, e a próxima partida em destaque" },
      { date: "2026-12-31", text: "Times montados na mão e partidas desiguais, tipo 2v4" },
      { date: "2026-12-30", text: "Rodízio de duplas, todos contra todos, grupos, quem ganha fica e repescagem" },
      { date: "2026-12-29", text: "Pódio também nas partidas de dois times" },
      { date: "2026-12-25", text: "Pódio em 3D, com medalha, taça e narração" },
      { date: "2026-12-15", text: "Tambor, palmas e hinos da torcida no estádio" },
      { date: "2026-12-11", text: "Palpites do chat e a call na cabine de narração" },
    ],
    href: "/canal/museu",
    media: [media("podio-cerimonia", "A cerimônia do pódio: o campeão ergue a taça ao lado do parceiro, com o segundo lugar de medalha no degrau e a torcida cheia atrás", { video: true })],
  },
  {
    id: "torcedor-3d",
    date: "2026-11-23",
    front: "torcida",
    // TODO(Luan): rascunho do título e da linha, revisar
    title: "Personagens 3D da torcida",
    text: "Monta o seu personagem 3D peça por peça, nas cores do seu time, e ele torce na arquibancada, senta na aula e espera na terapia. Dá pra começar com um personagem famoso, como o Perry, e escolher como comemorar os gols e títulos. O canal também pode montar o personagem pra você.",
    news: [
      { date: "2026-12-26", text: "Veterinária e um gatinho de ombro" },
      { date: "2026-12-18", text: "Personagens de Gotham e os três iniciais de Kanto" },
      { date: "2026-12-12", text: "Winx, a Vila do Chaves, Zelda e os Guardiões da Galáxia" },
    ],
    href: "/perfil",
    media: [
      media("torcedor-3d-criador", "O criador de personagem no perfil: o personagem de boné e camisa azul ao lado dos estilos prontos, Cozinheiro, Pescadora, Pirata, Skatista, Arquibancada, Gamer e Praia"),
      media("torcedor-3d", "Três personagens chibi de gorro de Natal sentados no sofá do consultório e uma paciente deitada no divã, debaixo da manta"),
      media("torcedor-3d-aula", "A sala de aula cheia de personagens chibi de gorro nas carteiras, dois com a mão levantada e um balão de pergunta"),
    ],
  },
  {
    id: "universo-valorant",
    date: "2026-11-23",
    front: "jogos",
    title: "Universo Valorant",
    text: "Os agentes com a história, as vozes e todas as falas na dublagem e no original, com fonte. Começa pela Raze.",
    href: "/conteudo/valorant/universo",
    media: [
      media("universo-valorant", "A página da Raze: a ficha, a apresentação dela no jogo em português e inglês e o retrato"),
      media("universo-valorant-falas", "Todas as falas da Raze, filtradas por momento, cada uma pra ouvir na dublagem e no original"),
      media("universo-valorant-agentes", "Os 30 agentes do Universo Valorant na ordem do Protocolo, com a Raze em destaque"),
    ],
    credits: [{ by: "leila_m_30" }],
  },
  {
    id: "celeste-roteiro",
    date: "2026-11-22",
    front: "jogos",
    title: "Minha trajetória com Celeste",
    text: "O meu caminho até a platina e os 202 morangos, marcado pelo save, com as técnicas filmadas no jogo e a história de cada capítulo.",
    news: [
      { date: "2026-12-15", text: "A lore de Celeste" },
    ],
    href: "/conteudo/diversos/celeste",
    credits: [{ by: "leila_m_30", about: "A lore de Celeste" }],
    media: [
      media("celeste-historia", "A página do Prólogo: as falas da Vovó em português e inglês, e a casa dela filmada no jogo com a caixa de diálogo"),
      media("celeste-roteiro", "O roteiro do Celeste: o próximo passo, a montanha com as oito etapas e os meus números lidos do save"),
      media("celeste-tecnica", "A página do coyote time: a Madeline pula 5 frames depois de sair da beirada, no jogo, e chega no pilar", { video: true }),
    ],
  },
  {
    id: "jogos-diversos",
    date: "2026-11-21",
    front: "jogos",
    title: "Jogos diversos",
    text: "Tudo que eu jogo além de Rocket League e Valorant, com as lives, as horas e a meta de cada jogo.",
    href: "/conteudo/diversos",
    media: [media("jogos-diversos", "A lista dos jogos diversos: o card do Celeste, com a capa e a platina em 6 de 32 conquistas")],
  },
  {
    id: "estatisticas-da-partida",
    date: "2026-11-21",
    front: "rocket-league",
    title: "Estatísticas da partida na tela",
    text: "Meus números da partida ao lado da câmera, o resumo quando ela acaba e os da live inteira nos créditos.",
    media: [
      media("estatisticas-da-partida", "Ao lado da câmera, Nesta partida: score 443, 3 gols, 5 chutes, 28 toques e 3 aéreos numa partida de Rocket League"),
      media("estatisticas-da-partida-fim", "Na Conversa, o fim de partida: vitória por 7 a 2 e os meus números em quadros, de score a demolições"),
      media("estatisticas-da-partida-creditos", "Nos créditos do fim, os números de hoje: 16 gols, 11 defesas, 541 toques, 61 aéreos e o gol mais forte a 118 km/h"),
    ],
  },
  {
    id: "teclado-e-mouse",
    date: "2026-11-20",
    front: "torcida",
    title: "Teclado e mouse na tela",
    text: "As teclas e os cliques que eu aperto aparecem do lado da câmera, com o meu torcedor digitando, segurando o mouse e comemorando os gols.",
    credits: [{ by: "erikmd01" }],
    media: [
      media("teclado-e-mouse-torcedor", "O torcedor do canal atrás do teclado: a mão esquerda no W aceso e a direita segurando o mouse", { video: true }),
      media("teclado-e-mouse", "O teclado e o mouse acima da câmera: W e A acesos e o clique esquerdo do mouse apertado", { video: true }),
    ],
  },
  {
    id: "servidor-do-discord",
    date: "2026-11-19",
    front: "comunidade",
    title: "Servidor do Discord",
    text: "O aviso de quando a live abre, as próximas lives como eventos, papo e canais de voz. Conectando o Discord no perfil, o seu rank Σ vira cargo lá.",
    href: "/perfil",
    media: [media("servidor-do-discord", "O servidor no Discord: os canais da comunidade e a mensagem de boas-vindas")],
  },
  {
    id: "video-de-boas-vindas",
    date: "2026-11-19",
    front: "canal",
    title: "Trailer na Twitch",
    text: "Quem chega no canal fora da live vê quem eu sou e o que a gente faz aqui.",
    media: [media("video-de-boas-vindas", "A intro tocando como trailer do canal: eu na câmera, sobre o fundo azul do canal, dando boas-vindas", { video: true })],
  },
  {
    id: "analise-de-mira",
    date: "2026-11-18",
    front: "jogos",
    title: "Análise de mira",
    text: "Flick por flick, dos replays do Aimlabs e das minhas partidas de Valorant: onde a mira para, quanto passa do alvo, e se o treino chega no jogo.",
    href: "/conteudo/valorant/aim",
    media: [
      media("analise-de-mira-partidas", "No treino e nas partidas: cada medida em duas colunas, Aimlabs e Valorant, e o flick típico de cada um no mesmo gráfico"),
      media("analise-de-mira", "A seção nova: o primeiro movimento leva a mira a 88% do caminho, paro antes do alvo em 62% dos flicks e passo em 32%, e acerto 46% clicando em movimento contra 62% parado"),
      media("analise-de-mira-primeiro", "Onde o primeiro movimento termina: colunas por faixa do caminho até o alvo, a maioria um pouco antes da linha do alvo"),
    ],
  },
  {
    id: "corrida-de-bolinhas",
    date: "2026-11-18",
    front: "comunidade",
    title: "Corrida de bolinhas",
    text: "Entre as partidas, todo mundo do chat corre numa pista 3D sorteada entre quatro mapas, com a cabeça do seu torcedor como bolinha.",
    news: [
      { date: "2026-11-27", text: "Mapas novos, e a cabeça do seu torcedor como bolinha" },
    ],
    href: "/canal/minijogos",
    credits: [{ by: "lucca_3098" }],
    media: [
      media("corrida-templo", "No mapa Templo, as bolinhas com a cabeça de cada torcedor saem do portão e descem a escadaria", { video: true }),
      media("corrida-fliperama", "No Fliperama, as cabeças rolam pela pista roxa rumo aos batedores rosa"),
      media("corrida-fabrica", "Na Fábrica, as bolinhas descem a esteira cinza em direção à ponte sem grade"),
    ],
  },
  {
    id: "casa-da-comunidade",
    date: "2026-11-18",
    front: "comunidade",
    title: "Uma página pra cada viewer",
    text: "O seu torcedor, os Σ, as medalhas, as lives que você assistiu, os duelos, os Pix e as partidas comigo, com um cartão que você monta no perfil.",
    href: "/torcedor/jpmartins_1",
    media: [
      media("casa-da-comunidade", "A página do jpmartins_1: o cartão com o torcedor de camisa do Fluminense, 721 Σ em Ouro III, as horas, as lives, a sequência e as medalhas"),
      media("casa-da-comunidade-cartao", "No mural, o mouse no nome do tiago_dantty abre o cartão dele: o torcedor, 444 Σ, Ouro I, 6 horas e 5 lives, e o link pra página"),
    ],
  },
  {
    id: "duelo-de-bolinhas",
    date: "2026-11-15",
    front: "comunidade",
    title: "Duelo de bolinhas",
    text: "Entre as partidas, dois do chat se enfrentam, revezando com a corrida. A classe da sua bolinha você escolhe no site, onde ficam o ranking e o replay de cada luta.",
    href: "/canal/minijogos",
    credits: [{ by: "lucca_3098" }],
    media: [
      media("duelo-com-cabecas", "Arco contra Arco: cada bolinha é a cabeça do torcedor de quem luta, com o torcedor inteiro ao lado da vida"),
      media("duelo-com-fisica", "A bolinha de Punho, atordoada pela Clava, fica parada com estrelas na cabeça e as luvas apagadas", { video: true }),
      media("minijogos-com-cara-de-jogo", "A tela de seleção no site: a arena, a ficha da Adaga com as barras e os visuais da arma, e as classes embaixo"),
    ],
  },
  {
    id: "natal-na-live",
    date: "2026-11-15",
    front: "pix",
    title: "Natal na live",
    text: "Em dezembro, cada Pix pendura um presente na árvore da meta, e a cada R$ 10 sai um sub de presente. Com gorro na câmera.",
    href: "/mural",
    credits: [{ by: "leila_m_30" }, { by: "neilahm", about: "Guirlanda e pisca-pisca na arquibancada" }],
    media: [
      media("natal-arquibancada", "A arquibancada da live em dezembro: pisca-pisca no alto, atrás da torcida de gorro, e uma guirlanda com laços vermelhos e luzes no parapeito"),
      media("natal-na-live-comecando", "O Começando em dezembro: o S de gorro, quantos dias faltam pro Natal, e quem fala no chat chegando na arquibancada de gorro, com a neve acumulando embaixo"),
      media("natal-na-live", "A live com a árvore de Natal no canto, acesa até a metade, e o Pix da Ana chegando com o presente dela, um sino vermelho listrado de amarelo"),
      media("gorro-de-natal", "Um gorro de Papai Noel cai na minha cabeça na câmera; com o filtro do Octane ele vai pro teto do carro, e numa Demolição voa e volta", { video: true }),
      media("natal-na-live-presente", "O /pix na meta de Natal: o presente sendo montado, com o formato, a cor, o detalhe e a estampa, e a prévia ao lado"),
    ],
  },
  {
    id: "comandos-da-live",
    date: "2026-11-15",
    front: "comunidade",
    title: "Comandos da live",
    text: "Todo jeito de participar pelo chat numa página só, com a arquibancada pra testar.",
    href: "/canal/comandos",
    media: [media("comandos-da-live", "A página de comandos: a arquibancada de exemplo, com o torcedor do meio soltando o grito, em cima da lista de comandos")],
  },
  {
    id: "anuncio-no-intervalo",
    date: "2026-11-11",
    front: "canal",
    title: "Anúncio só no intervalo",
    text: "Quem chega na live não vê anúncio: o intervalo é de 3 min por hora, entre uma partida e outra.",
    media: [media("anuncio-no-intervalo", "A tela de Começando contando 3:10 até o fim do anúncio de abertura, quando a live começa")],
  },
  {
    id: "musica-no-pix",
    date: "2026-11-10",
    front: "pix",
    title: "Música no Pix",
    text: "A partir de R$ 5, a IA faz uma música no estilo e no tema que você escolher, e ela toca na live com a letra.",
    href: "/pix",
    media: [
      media("musica-no-pix", "O Pix com a opção de música: os estilos, de funk a pop, e o campo pra dizer sobre o que é a música"),
      media("letra-da-musica", "Uma música do Pix tocando na live: embaixo do nome de quem mandou, a linha que está sendo cantada e a próxima"),
    ],
  },
  {
    id: "loadout-dos-sonhos",
    date: "2026-11-10",
    front: "jogos",
    title: "Loadout dos sonhos no Valorant",
    text: "Escolha a skin de cada arma entre todas do jogo e exporte numa imagem.",
    href: "/conteudo/valorant/inventory#montar",
    credits: [{ by: "maxchadoz" }],
    media: [media("loadout-dos-sonhos", "A minha coleção dos sonhos exportada como imagem: as 21 armas, 13 com skin escolhida")],
  },
  {
    id: "creditos-da-live",
    date: "2026-11-10",
    front: "cenas",
    title: "Créditos no fim da live",
    text: "Quem seguiu, se inscreveu, mandou Pix e assistiu sobe nos créditos, e o seu torcedor comemora.",
    media: [media("creditos-da-live", "Os créditos subindo ao lado da câmera, com a arquibancada de quem assistiu embaixo", { video: true })],
  },
  {
    id: "roadmap",
    date: "2026-11-10",
    front: "canal",
    title: "Roadmap",
    text: "Esta página: o que vem por aí, o que já saiu e quem deu cada ideia.",
    credits: [{ by: "lucca_3098" }],
    media: [media("roadmap", "As ideias da comunidade no roadmap: o torcedor de cada um que deu uma ideia, na arquibancada")],
  },
  {
    id: "filtros-na-camera",
    date: "2026-11-10",
    front: "camera",
    title: "Filtros na câmera",
    text: "Phoenix, Sova e Sage com as habilidades, Madeline e Badeline reagindo ao meu Celeste, a bola, os carros, o Sigma, o John Rocket League, o Papai Noel, o elfo, o Grinch, o mímico, o professor, o juiz ou o seu torcedor da arquibancada. Minha voz muda junto. Abro portais com o dedo e ganho um poder diferente em cada mundo.",
    news: [
      { date: "2026-12-30", text: "O mímico leva torta na cara, esbugalha os olhos e chora até encher a tela" },
      { date: "2026-12-29", text: "O Absolute Cinema agora também fica ligado como filtro" },
      { date: "2026-12-27", text: "Portais desenhados com o dedo, com um poder diferente em cada mundo" },
      { date: "2026-12-27", text: "O seu personagem aparece inteiro no lugar da câmera e segue o meu rosto" },
      { date: "2026-12-18", text: "O filtro do juiz, pro Tribunal" },
      { date: "2026-12-05", text: "O seu personagem virou filtro de câmera" },
      { date: "2026-12-03", text: "O Grinch e o mímico" },
      { date: "2026-12-02", text: "O elfo do Papai Noel" },
    ],
    credits: [
      { by: "woody_fdp" },
      { by: "ccamara", about: "Pintura e decalques nos carros" },
      { by: "neilahm", about: "Filtro de elfo" },
      { by: "leila_m_30", about: "Filtro do Grinch" },
      { by: "nerixis", about: "Portais na câmera" },
    ],
    media: [
      media("filtros-herois", "Luan atravessa o portal e experimenta seis poderes na câmera. Trovão, Teia, Escudo, Reator, Fúria e Arcano.", { video: true }),
      media("filtros-portais", "Dois portais dourados com uma galáxia no meio. Um buraco negro engole a cena do jogo e outro portal traz a live de volta.", { video: true }),
      media("filtros-juiz", "Luan de juiz supremo na câmera: peruca branca empoada de cachos enrolados caindo até o peito, toga preta com debrum dourado, jabô de renda e o colar de ouro com o medalhão Σ"),
      media("filtros-torcedor", "O torcedor de jaqueta amarela e fone acena, pisca e bate palmas. A câmera se afasta e ele pula pra comemorar o gol.", { video: true }),
      media("filtros-mimico-palhaco", "Luan de mímico num filme mudo em preto e branco, com nariz de palhaço vermelho e os dois olhos saltando para fora do rosto"),
      media("filtros-mimico-torta", "Luan de mímico com a cara coberta de creme de torta, só os olhos arregalados e o nariz vermelho aparecendo"),
      media("filtros-mimico", "Luan de mímico num filme mudo em preto e branco: rosto branco, sobrancelhas pintadas, uma linha atravessando cada olho, boca escura, boina e camisa listrada, num palco escuro de cortinas"),
      media("filtros-mimico-parede", "Luan de mímico atrás de uma parede invisível: um vidro com reflexos na diagonal entre ele e quem assiste"),
      media("filtros-grinch", "Luan de Grinch na câmera: o rosto verde no meio do pelo, os olhos amarelos e as luzes de Natal roubadas piscando no pescoço, com neve caindo", { video: true }),
      media("filtros-elfo", "Luan de elfo na câmera: gorro verde com faixa vermelha de pontas e guizo dourado, orelhas pontudas e sardas"),
      media("filtros-papai-noel", "Luan de Papai Noel na câmera: gorro, barba branca cheia, óculos dourados, bochechas rosadas e o casaco vermelho com gola de pelo, com neve caindo"),
      media("filtros-john", "Luan de John Rocket League na câmera: sem camisa e bombadão no próprio corpo, com a aura roxa em volta"),
      media("filtros-celeste", "Luan de Madeline na câmera, com o cabelo azul e o rastro vermelho do dash do Celeste"),
      media("filtros-celeste-cidade", "Luan de Badeline com os olhos vermelhos, na frente da Cidade Abandonada do Celeste nevando"),
      media("filtros-phoenix", "Luan com o cabelo e a jaqueta do Phoenix na câmera da live", { video: true }),
      media("filtros-sova-habilidades", "Luan de Sova com as habilidades do jogo: o arco puxado com a flecha de reconhecimento, a flecha de choque, o drone coruja e a Fúria do Caçador"),
      media("filtros-60fps", "Luan acenando com a cara de Octane na câmera", { video: true }),
      media("carros-decalques", "O Octane na cabeça do Luan com decalques animados: chamas, neon, arco-íris e listras"),
    ],
  },
  {
    id: "var",
    date: "2026-11-10",
    front: "camera",
    title: "VAR",
    text: "Num lance polêmico, o replay passava na tela e o chat votava o veredito.",
    retired: "2026-11-24",
    media: [
      media("var-com-replay", "O VAR no canto da live: o replay do lance em câmera lenta a 50% e, embaixo, a votação do chat com !1 ou !2"),
      media("var", "A cabine do VAR: o replay do gol no monitor, a câmera ao vivo e a votação do chat"),
    ],
  },
  {
    id: "inventario-valorant",
    date: "2026-11-09",
    front: "jogos",
    title: "Inventário do Valorant",
    text: "A coleção de skins que estou montando, arma por arma, lida do próprio jogo.",
    href: "/conteudo/valorant/inventory",
    media: [
      media("inventario", "O inventário: as skins da coleção e as que faltam"),
      media("loadout-no-perfil", "O loadout dos sonhos na página de cada um: o do canal, 14 das 21 armas com skin"),
    ],
  },
  {
    id: "jogar-o-replay",
    date: "2026-11-08",
    front: "rlr",
    title: "Jogar o replay",
    text: "Em qualquer momento de um replay, assuma o carro de um jogador e tente de novo, com a física do Rocket League no navegador.",
    retired: "2026-12-30",
    href: "/rlr/",
    credits: [{ by: "victormendes", link: "https://www.youtube.com/watch?v=v4ZrX_l4xD0&lc=Ugwm9jRNHRZMf7VFmQh4AaABAg" }],
    media: [media("jogar-o-replay", "Jogando com o carro do muanlartins a partir de um momento do replay, no RLR")],
  },
  {
    id: "mira-valorant",
    date: "2026-11-08",
    front: "jogos",
    title: "Mira no Valorant",
    text: "O treino do Voltaic no Aimlabs todo dia e o benchmark de domingo, com o meu ranque de mira.",
    href: "/conteudo/valorant/aim",
    video: "39EpzaB0598",
    media: [media("mira", "A página de mira: o ranque do Voltaic, a energia e onde focar")],
  },
  {
    id: "valorant",
    date: "2026-11-08",
    front: "jogos",
    title: "Valorant, o segundo jogo",
    text: "Aprendendo do Prata, com o ranque na tela, a arquibancada torcendo pelos rounds e cada partida no site.",
    retired: "2026-11-24",
    href: "/conteudo/valorant",
    media: [media("valorant", "A página do Valorant, com o estande de tiro")],
  },
  {
    id: "afiliado",
    date: "2026-11-07",
    front: "canal",
    title: "Emotes e selos",
    text: "Afiliado da Twitch, com emotes e selos de inscrito na identidade do canal.",
    video: "Wq6clV_6UGA",
    media: [media("emotes", "Os emotes do canal na Twitch")],
  },
  {
    id: "efeitos",
    date: "2026-11-07",
    front: "camera",
    title: "Efeitos na live",
    text: "No Lance ruim eu viro o John Rocket League, no Absolute Cinema a câmera vira filme em preto e branco, a Respiração acalma e os sons saem com os pontos do canal.",
    news: [
      { date: "2026-12-14", text: "Absolute Cinema" },
    ],
    media: [
      media("efeitos-cinema", "Absolute Cinema: a câmera do Luan vira um filme antigo em preto e branco, com ABSOLUTE CINEMA escrito embaixo do rosto", { video: true }),
      media("lance-ruim-john", "Luan virando John Rocket League no Lance ruim: o corpo incha de músculo, os olhos acendem em roxo e o emblema do Champion explode em luz", { video: true }),
      media("terapia-repaginada", "A cena da Terapia: Luan no meio do círculo de respiração, com os passos de um lado e o chat do outro", { video: true }),
    ],
  },
  {
    id: "audiencia",
    date: "2026-11-07",
    front: "comunidade",
    title: "A torcida no mural",
    text: "Todo mundo que já assistiu, num ranking por Σ com pódio.",
    news: [
      { date: "2026-12-18", text: "Uma arquibancada só pra comemorar os 100 seguidores na Twitch" },
    ],
    href: "/mural#torcida",
    media: [media("mural-ranking", "O pódio dos três com mais Σ e o ranking da torcida no mural")],
  },
  {
    id: "legendas",
    date: "2026-11-06",
    front: "camera",
    title: "Legendas ao vivo",
    text: "O que eu falo aparece na tela na hora, e pode sair traduzido.",
    media: [media("legendas-traduzidas", "A legenda da live em inglês, \"Whoa! What is that?\", enquanto eu falava em português no menu do Rocket League")],
  },
  {
    id: "shorts",
    date: "2026-11-06",
    front: "canal",
    title: "Shorts e vídeos comentados",
    text: "Gravados no estúdio do RLR, com legenda palavra por palavra.",
    video: "f3GpRWPPr8w",
    media: [media("shorts", "O short do melhor gol da carreira", { video: true, portrait: true })],
  },
  {
    id: "pix",
    date: "2026-11-05",
    front: "pix",
    title: "Pix na live",
    text: "Sua mensagem na tela, escrita ou gravada, na voz que você escolher, sem taxa.",
    href: "/pix",
    video: "PuE0yF9oIEc",
    media: [
      media("pix", "Um Pix com voz na tela, durante uma partida", { video: true }),
      media("pix-pagina", "A página do Pix, com as vozes para escolher"),
    ],
  },
  {
    id: "mural",
    date: "2026-11-05",
    front: "pix",
    title: "Mural do Pix",
    text: "Cada meta com todo Pix que chegou, com o nome, a mensagem e o seu torcedor.",
    news: [{ date: "2027-01-01", text: "A torcida também por ordem de chegada" }],
    href: "/mural",
    media: [media("mural-pix-valores", "A meta atual no mural, com cada Pix, seu valor e sua mensagem")],
  },
  {
    id: "agenda",
    date: "2026-11-05",
    front: "canal",
    title: "Agenda das lives",
    text: "Cada live com horário, jogo e roteiro, no site, no calendário do celular e na Twitch.",
    news: [{ date: "2027-01-01", text: "As lives que já passaram ficam no calendário, desde a primeira" }],
    href: "/canal/agenda",
    media: [
      media("agenda-editavel", "A agenda no site: o calendário com as lives de cada dia e o dia escolhido com a live dele"),
      media("agenda-editavel-editor", "Planejando um dia na agenda: o horário, o jogo, o título e o roteiro de cada live"),
    ],
  },
  {
    id: "estudio-rlr",
    date: "2026-11-05",
    front: "rlr",
    title: "Estúdio de análise",
    text: "A gravação da live sincronizada com o replay em 3D, pra comentar as partidas de qualquer ângulo.",
    href: "/rlr/",
    video: "v4ZrX_l4xD0",
    media: [media("estudio", "O estúdio do RLR: uma jogada desenhada por cima do replay em 3D")],
  },
  {
    id: "arquibancada",
    date: "2026-11-04",
    front: "torcida",
    title: "Arquibancada",
    text: "Quem está no chat vira torcedor na tela e comemora os gols.",
    video: "qbLnRqsucUI",
    media: [
      media("arquibancada-uma-fila", "A arquibancada em uma fila só, ocupando toda a faixa embaixo do jogo, com 24 torcedores de gorro de Natal e o nome de cada um"),
      media("arquibancada", "A arquibancada da live no começo de uma partida", { video: true }),
    ],
  },
  {
    id: "galvao",
    date: "2026-11-04",
    front: "rocket-league",
    title: "Narração dos gols",
    text: "Um narrador de voz conhecida grita os nossos gols, com a velocidade do chute, e toca a música do gol do canal.",
    media: [media("galvao", "A arquibancada comemorando um gol de 124 km/h")],
  },
  {
    id: "perfil",
    date: "2026-11-04",
    front: "torcida",
    title: "Perfil e torcedor",
    text: "Entre com a Twitch e monte o seu torcedor, até com a camisa do seu time.",
    href: "/perfil",
    media: [media("perfil", "O editor de torcedor no perfil", { video: true })],
  },
  {
    id: "sigma",
    date: "2026-11-04",
    front: "comunidade",
    title: "Σ, os pontos do canal",
    text: "Cada minuto de live vale Σ, que nunca se gasta e vira ranque na arquibancada e medalhas no perfil.",
    news: [
      { date: "2026-12-27", text: "Dá pra ver de onde veio cada Σ, também com !origem" },
    ],
    href: "/perfil",
    media: [media("sigma", "Os Σ e as medalhas na página da leila_m_30: 598 Σ, 6 horas, 6 lives, 5 seguidas e as medalhas com o próximo nível")],
    credits: [{ by: "exp0nja", about: "Ver de onde vieram os Σ de cada um" }],
  },
  {
    id: "lives",
    date: "2026-11-04",
    front: "canal",
    title: "As lives no site",
    text: "Cada live inteira, com um capítulo por partida e a transcrição pesquisável.",
    href: "/canal/lives",
    media: [media("lives", "A página de uma live, com o vídeo e os capítulos")],
  },
  {
    id: "ranqueadas",
    date: "2026-10-28",
    front: "rocket-league",
    title: "Ranqueadas",
    text: "Cada partida registrada sozinha, com a evolução do rank separada por temporada e o replay pra ver no RLR.",
    news: [
      { date: "2026-12-25", text: "Todas as temporadas no mesmo gráfico" },
      { date: "2026-12-15", text: "A evolução separada por temporada" },
    ],
    href: "/conteudo/rocket-league/ranked",
    video: "5GMvMT8wvo4",
    media: [
      media("ranqueadas-replays", "As partidas de 20/11 no 3v3, cada uma com o placar, os pontos e “Assistir no RLR” pra abrir o replay"),
      media("ranqueadas", "O gráfico de pontos da página de ranqueadas", { video: true }),
    ],
  },
  {
    id: "paineis-e-alertas",
    date: "2026-10-27",
    front: "canal",
    title: "Painéis e alertas da Twitch",
    text: "Os painéis do canal e os alertas da live na identidade.",
    media: [media("paineis", "Os painéis do canal na Twitch")],
  },
  {
    id: "overlays",
    date: "2026-10-24",
    front: "cenas",
    title: "Overlays da live",
    text: "O jogo enquadrado, sem nada por cima: em volta, a câmera, o chat, o placar do jogo e a arquibancada.",
    media: [
      media(
        "cenas-enquadradas",
        "A cena do Celeste: o jogo enquadrado, a chamada do Pix, o chat e a câmera numa coluna à esquerda, o capítulo e a arquibancada embaixo",
      ),
    ],
  },
  {
    id: "arte-da-twitch",
    date: "2026-10-20",
    front: "canal",
    title: "Arte do canal na Twitch",
    text: "Banner, foto e tela offline na identidade.",
    media: [media("banner", "O banner do canal na Twitch")],
  },
  {
    id: "rlr",
    date: "2026-10-09",
    front: "rlr",
    title: "RLR, o player de replays",
    // TODO(Luan): rascunho da linha e das novidades, revisar
    text: "Replays do Rocket League em 3D no navegador, no Champions Field do jogo, com câmera de diretor, o som do jogo e a prancheta tática.",
    news: [
      { date: "2026-12-30", text: "O volume do som do jogo e o dos gols dá pra ajustar no player" },
      { date: "2026-12-30", text: "O Champions Field do jogo, com a torcida sentada, as paredes de força e os LEDs acesos" },
      { date: "2026-12-30", text: "O som do jogo: motor e boost de cada carro, bola, boost pads, gols, torcida e a contagem do kickoff" },
      { date: "2026-12-30", text: "O Diretor cortando entre as câmeras dos jogadores, como no jogo" },
      { date: "2026-12-30", text: "Carros, bola e boost pads com os modelos do jogo, a pintura refletindo o estádio e a bola marcando o chão e a parede" },
      { date: "2026-12-25", text: "Estádio cheio e o hitbox de cada carro" },
      { date: "2026-12-11", text: "Câmera de diretor" },
    ],
    href: "/rlr/",
    media: [
      media("rlr-champions-field", "O Fennec azul e um Octane ao lado da bola no gramado do Champions Field do jogo, com o anel branco aceso embaixo da bola, o troféu e a arquibancada cheia ao fundo"),
      media("rlr-indicadores", "A bola quicando no gramado do Champions Field com o anel branco cheio embaixo dela e o carro logo atrás, a arquibancada e os LEDs azuis ao fundo"),
      media("rlr-parede-de-forca", "A bola colada na parede de força do Champions Field, com os hexágonos laranja acesos perto dela, o carro na parede e a arquibancada ao fundo"),
    ],
  },
  {
    id: "thumbnails",
    date: "2026-10-08",
    front: "canal",
    title: "Thumbnails",
    text: "Cada vídeo com a sua thumbnail na identidade.",
    media: [media("thumbnail", "A thumbnail de um tópico do Rocket League")],
  },
  {
    id: "fundamentos-rocket-league",
    date: "2026-10-07",
    front: "rocket-league",
    title: "Fundamentos do Rocket League",
    text: "O caminho rank a rank, com um vídeo por tópico.",
    href: "/conteudo/rocket-league/fundamentals",
    media: [media("fundamentos", "O roadmap de fundamentos do Rocket League")],
  },
  {
    id: "site",
    date: "2026-10-06",
    front: "canal",
    title: "O site no ar",
    text: "muanlartins.com.br, com a marca: “Luan” num traço só que vira um Σ.",
    href: "/canal/backstage",
    media: [media("marca", "A marca do canal, as cores e a tipografia")],
  },
]

/** The day the site went up: the changelog counts days from it. */
export const FIRST_DAY = "2026-10-06"
