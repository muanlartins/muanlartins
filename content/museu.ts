/**
 * O Museu (/canal/museu): the channel's historic moments, each one hung on the wall as a painting
 * (Exponja's idea, on the live of 2026-11-27, after Mukkal13's goal: "um mural de gols históricos do canal").
 * Goals first, but any moment fits (Luan, 2026-11-28: "além de gols queiramos registrar outros momentos épicos").
 *
 * A work's videos and poster are `scripts/museu.py`'s, from its roteiro in scripts/roteiros/museu/<id>.json, in
 * public/museu/: <id>-quadro.mp4 (the painting: the play alone, muted, looping in its frame), <id>-momento.mp4 (the
 * moment as it happened, with the live's sound) and <id>.webp. Newest first. The titles come from what Luan said on
 * the live (brand/voz.md: "his over ours").
 *
 * Since 2026-12-05 the Museu is the home of the chat's history in Rocket League (Luan: the viewers' matches and the
 * Museu "deveriam ser uma só", without bloating the site): three rooms, Obras (these works, picked by Luan), Títulos
 * (every series a team of the chat won, from the Σ API: lib/disputas.ts) and Ranking (the viewers' matches' records).
 * Since 2027-01-01 it lives in the channel (/canal/museu) and opens on a fourth room, Campeonatos: every draw with its
 * own address and everyone's numbers in it (lib/campeonatos.ts).
 * A work can be a title's decisive play (`disputa`), and names its authors' logins (`autores`), so it shows on their
 * page.
 */
export interface Obra {
  /** Its files in public/museu/ and its anchor on the page: never renamed. */
  id: string
  /** The plaque's title, in Luan's words from the live. */
  title: string
  /** Who made it: their name as it shows in the game, for a viewer who agreed to it. */
  artist: string
  /** Their Twitch logins, when known: the plaque links their page, and their page shows the work. */
  autores?: string[]
  /** The viewers' draw it decided (lib/disputas.ts, a Disputa's id): the title's painting in the Títulos room. */
  disputa?: string
  /** What it is, the plaque's "technique" line. */
  technique: string
  /** The live it happened in (content/lives/<date>.json) and the second of its video where it starts. */
  live: string
  at: number
  /** The painting's proportions (its crop in the roteiro), so the frame has its shape before the video loads. */
  width: number
  height: number
  /** What Luan said, as the live's transcript has it. */
  quote: string
}

export const OBRAS: Obra[] = [
  {
    id: "esponja-se-consagra-campeao",
    title: "O Esponja se consagra campeão",
    artist: "ExponjaBR",
    autores: ["exp0nja"],
    disputa: "2026-12-04T19:01:53.016Z#2518863511#0",
    technique: "Gol na prorrogação que fechou a MD5 em 3–2",
    live: "2026-12-04",
    // Live.mp4's second; check against the VOD when the live's page is made (the 11-26 VOD ran 6 s behind its Live.mp4).
    at: 13398,
    width: 1920,
    height: 960,
    quote: "A bola sobra no meio e o Esponja se consagra campeão! Vamos! Que recebimento, que leitura de bounce.",
  },
  {
    id: "this-is-rocket",
    title: "This is Rocket",
    artist: "Mukkal13",
    technique: "Double tap com leitura de bounce",
    live: "2026-11-27",
    at: 2848,
    width: 1240,
    height: 1000,
    quote: "Meu Deus, que que é isso? This is Rocket, olha isso. Leitura de bounce, dois com a parede.",
  },
  {
    id: "girada-puramente-estetica",
    title: "Girada puramente estética",
    artist: "muanlartins",
    autores: ["muanlartins"],
    technique: "Gol aéreo saindo da parede",
    live: "2026-11-26",
    at: 9252,
    width: 1200,
    height: 900,
    quote: "E golaço! Meu Deus. Aquela girada foi puramente estética.",
  },
]

/** The Museu's words (drafts for Luan, brand/voz.md). */
export const MUSEU = {
  rooms: { campeonatos: "Campeonatos", obras: "Obras", titulos: "Títulos", jogos: "Jogos", ranking: "Ranking" },
  // TODO(Luan): rascunho, revisar
  campeonatos: {
    none: "Nenhum campeonato ainda. Manda !jogar na live: quando o sorteio sai e os times jogam, os números aparecem aqui.",
    error: "Não deu pra carregar os campeonatos.",
    missing: "Não achei esse campeonato.",
    filter: "Filtrar os campeonatos",
    filters: { todos: "Todos", torneios: "Torneios", series: "Séries", meus: "Os meus" },
    totals: { disputas: "Campeonatos", jogos: "Jogos", gols: "Gols", pessoas: "Torcedores em campo" },
    all: "Ver todos",
    less: "Ver menos",
    back: "Todos os campeonatos",
    teams: (n: number) => `${n} times`,
    players: (n: number) => `${n} jogadores`,
    jogos: (n: number) => `${n} ${n === 1 ? "jogo" : "jogos"}`,
    gols: (n: number) => `${n} ${n === 1 ? "gol" : "gols"}`,
    champion: "Campeão",
    unfinished: "Sem campeão",
    highlights: "Destaques",
    mvp: "MVP",
    scorer: "Mais gols",
    assists: "Mais assistências",
    saves: "Mais defesas",
    widest: "Maior goleada",
    average: "Gols por jogo",
    numbers: "Números de cada um",
    numbersNote: "Escolhe um nome pra ver jogo a jogo. O título de cada coluna muda a ordem.",
    choose: "Escolher a partida",
    series: "Jogos da série",
    winner: "Vencedor",
    table: "Classificação",
    group: "Grupo {g}",
    tableColumns: { time: "Time", j: "J", v: "V", d: "D", gp: "GP", gc: "GC" },
    tableTitles: { j: "Partidas", v: "Vitórias", d: "Derrotas", gp: "Gols a favor", gc: "Gols contra" },
    matches: "Partidas",
    watch: "Ver na live",
    columns: { nome: "Jogador", jogos: "J", vitorias: "V", gols: "G", assistencias: "A", defesas: "D", chutes: "Ch", acerto: "%", pontos: "Pts" },
    columnTitles: { nome: "Jogador", jogos: "Jogos", vitorias: "Vitórias", gols: "Gols", assistencias: "Assistências", defesas: "Defesas", chutes: "Chutes", acerto: "Chutes que viraram gol", pontos: "Pontuação" },
    game: "Jogo {n}",
    against: "contra {time}",
    place: (n: number) => (n === 1 ? "Campeão" : n === 2 ? "Vice" : `${n}º lugar`),
    /** A tournament with single games before its series. */
    finalSeries: (n: number) => `final MD${n}`,
    profile: "Ver a página de {nome}",
    full: "Ver os números do campeonato",
  },
  recordes: {
    title: "Recordes de um jogo só",
    label: { gols: "Gols", assistencias: "Assistências", defesas: "Defesas", chutes: "Chutes", pontos: "Pontuação" },
    more: (n: number) => `e mais ${n}`,
  },
  // The phone's games (/jogar), and each viewer's page's showcase of them.
  // TODO(Luan): rascunho, revisar
  jogos: {
    none: "Nenhum jogo registrado ainda. Entra em /jogar durante a live: cada jogo que termina vem pra cá, com a foto do pódio.",
    error: "Não deu pra carregar os jogos.",
    filter: "Filtrar os jogos",
    all: "Todos",
    more: (n: number) => `Ver todos (${n})`,
    less: "Ver menos",
    draw: "Empate",
    noPhoto: "Sem foto",
    noAccount: "jogou só com o nome",
    watch: "Ver na live",
    ranking: "Quem mais ganhou",
    profile: "Jogos da live",
    see: "Ver todos no Museu",
    noneMine: "Os jogos que você jogar em /jogar durante a live aparecem aqui, com a foto do pódio.",
    took: "Participou",
    tiles: { wins: "Vitórias", podiums: "Pódios", games: "Jogos" },
    alt: (jogo: string, quem: string) => `O fim do jogo ${jogo}: ${quem}`,
    place: (n: number) => `${n}º lugar`,
    people: (n: number) => `${n} pessoas`,
    wins: (n: number) => `${n} ${n === 1 ? "vitória" : "vitórias"}`,
    games: (n: number) => `${n} ${n === 1 ? "jogo" : "jogos"}`,
    pontos: (t: string, n: number) => `${t} ${n === 1 ? "ponto" : "pontos"}`,
    certas: (n: number, total: number) => `${n} de ${total} certas`,
    palavras: (n: number) => `${n} ${n === 1 ? "palavra" : "palavras"}`,
    maior: (p: string) => `a maior: ${p}`,
    desenhos: (n: number) => `${n} ${n === 1 ? "desenho" : "desenhos"}`,
    tomadas: (n: number) => `tomou ${n} ${n === 1 ? "peça" : "peças"}`,
    rodadas: (n: number) => `${n} ${n === 1 ? "rodada" : "rodadas"}`,
    votos: (n: number) => `${n} ${n === 1 ? "voto" : "votos"}`,
    unicas: (n: number) => `${n} ${n === 1 ? "resposta única" : "respostas únicas"}`,
    paradas: (n: number) => `gritou STOP ${n === 1 ? "1 vez" : `${n} vezes`}`,
    // TODO(Luan): rascunho
    passou: (n: number, total: number) => `correu: passou ${n} de ${total} rodadas`,
    mortes: (n: number) => `pegou ${n === 1 ? "1 vez" : `${n} vezes`}`,
    passes: (n: number) => `${n} ${n === 1 ? "assistência" : "assistências"}`,
    /** Último de Pé, by how many trials they got through. */
    caiu: ["caiu na batatinha frita", "caiu no biscoito", "caiu na ponte de vidro"],
    dePe: "ficou de pé",
    nobody: "Ninguém ficou de pé",
    crowd: "A torcida",
  },
  titulos: {
    label: "Sala de troféus",
    champion: "Campeão",
    against: "contra {rival}",
    series: "Ver a série",
    goal: "O gol do título",
    none: "Nenhum título ainda. Manda !jogar na live: quando o sorteio sai, os times jogam e quem leva a série entra aqui.",
    error: "Não deu pra carregar os títulos.",
  },
  ranking: {
    label: "Ranking das partidas da torcida",
    tabs: { titulos: "Títulos", vitorias: "Vitórias", gols: "Gols", assistencias: "Assistências", defesas: "Defesas", mvps: "MVP", participacoes: "Participações" },
    titulos: (n: number) => `${n} ${n === 1 ? "título" : "títulos"}`,
    vitorias: (n: number) => `${n} ${n === 1 ? "vitória" : "vitórias"}`,
    gols: (n: number) => `${n} ${n === 1 ? "gol" : "gols"}`,
    assistencias: (n: number) => `${n} ${n === 1 ? "assistência" : "assistências"}`,
    defesas: (n: number) => `${n} ${n === 1 ? "defesa" : "defesas"}`,
    mvps: (n: number) => `${n}× MVP`,
    porJogo: (n: string) => `${n} por jogo`,
    participacoes: (n: number) => `${n} ${n === 1 ? "sorteio" : "sorteios"}`,
    jogos: (n: number) => `${n} ${n === 1 ? "jogo" : "jogos"}`,
    series: (n: number) => `${n} ${n === 1 ? "série" : "séries"}`,
    sorteado: (n: number) => `sorteado em ${n}`,
    none: "Ninguém no ranking ainda: ele começa com a primeira série jogada.",
    note: "Das partidas da torcida, desde 04/12. Gols só dos jogos que o jogo contou.",
  },
}
