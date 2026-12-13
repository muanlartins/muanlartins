// The pre-show's research: what the replays can't tell (who each player is, the team's history and best title, its
// standing, the past meetings, the series' stories). Gathered from the web on 2026-12-11 (BLAST, Liquipedia, Sheep
// Esports, esportsearnings and the like); the sources are in each entry's `fontes`. Copy is a draft for Luan.
//
// Pictures are BLAST's own, the organizer's (assets.blast.tv: the teams' logos by BLAST's team id, which the hub has,
// and the players' cut-out portraits by BLAST's player id, `blast`), loaded from there and never copied into the
// repository; a missing one falls back to the team's colours and the player's initial.
//
// TIMES[<BLAST's team name>] = { exibir, regiao, melhorTitulo, posicao: [label, value], tecnico,
//   jogadores: [{ ign (as shown; matched to the replays' names), nome, pais, blast, nota }], fontes }
// CONFRONTOS["<A>|<B>"] (either order) = { series: [{ data, evento, vencedor, placar }], recorde: { [time]: n },
//   desde, semJogos, notas: [line], fontes }
// HISTORIAS["<A>|<B>"] = [line]: the series' stories, one at a time on their own slide.

export const EVENTO = {
  nome: "RLCS Kick-Off",
  local: "Londres",
  arena: "Copper Box Arena",
  datas: "9 a 13 de dezembro",
  premiacao: "US$ 300 mil",
  times: 24,
}

export const foto = (id) => (id ? `https://assets.blast.tv/images/players/${id}?height=720&format=auto` : null)
export const logo = (id) => (id ? `https://assets.blast.tv/images/teams/${id}?width=512&format=auto` : null)

export const TIMES = {
  Furia: {
    exibir: "FURIA",
    regiao: "América do Sul",
    melhorTitulo: "Campeã do Gamers8 2022",
    posicao: ["Cabeça de chave", "10º de 24, 1º da América do Sul"],
    tecnico: "brunovisqui",
    jogadores: [
      { ign: "yANXNZ", nome: "Yan Nolasco", pais: "Brasil", blast: "d64be276-ec87-442a-b9aa-299bded889df", nota: "Na FURIA desde 2021: campeão do Gamers8 2022 e top 4 no Mundial de 2022" },
      { ign: "swiftt.", nome: "Pedro Henrique Lewy", pais: "Brasil", blast: "4a35f3a5-5924-45cd-93f6-b70f4f0d848c", nota: "18 anos, o mais novo da série. Top 4 no Mundial de 2v2 de 2026" },
      { ign: "kv1", nome: "Danilo Michelini", pais: "Brasil", blast: "fe0a4d6a-a7f0-41b9-8c09-c84e9350dba2", nota: "Chegou em outubro no lugar do Lostt. Top 4 no Mundial de 1v1 de 2026" },
    ],
    fontes: [
      "https://liquipedia.net/rocketleague/Rocket_League_Championship_Series/Club_Championship/2027/Kick-Off",
      "https://liquipedia.net/rocketleague/FURIA_Esports",
      "https://www.esportsearnings.com/players/",
    ],
  },
  "Gentle Mates": {
    exibir: "Gentle Mates",
    regiao: "Europa",
    melhorTitulo: "2 Majors: Copenhague 2024 e Boston 2026",
    posicao: ["Cabeça de chave", "3º de 24, 1º da Europa"],
    tecnico: "Ferra",
    jogadores: [
      { ign: "Vatira", nome: "Axel Touret", pais: "França", blast: "f7933072-6eac-43d9-9365-143e57f932f8", nota: "4 Majors e o MVP do RLCS 2026. Falta o Mundial" },
      { ign: "Atow", nome: "Tristan Soyez", pais: "Bélgica", blast: "bdfcb8fc-3cc8-4c56-9160-293b8e81b716", nota: "Campeão mundial de 2v2 em 2026 e 2 Majors com o Vatira na KC" },
      { ign: "zen", nome: "Alexis Bernier", pais: "França", blast: "0f1c26cc-73e9-4d5f-8436-ce9a7c0213ab", nota: "Campeão mundial e MVP aos 16 anos, pela Vitality, em 2023" },
    ],
    fontes: [
      "https://liquipedia.net/rocketleague/Gentle_Mates",
      "https://www.strafe.com/news/read/karmine-corp-vatira-atow-juicy-departures/",
    ],
  },
  "Twisted Minds": {
    exibir: "Twisted Minds",
    regiao: "Oriente Médio",
    melhorTitulo: "Vice do Major de Paris 2026",
    posicao: ["Ranking da BLAST", "9º do mundo"],
    tecnico: "creepy",
    jogadores: [
      { ign: "Nwpo", nome: "Hisham Alqadi", pais: "Arábia Saudita", blast: "dd734e4e-2c43-4c74-a233-d928e1a8ab1b", nota: "Campeão mundial de 1v1 em 2025, vice em 2026" },
      { ign: "trk511", nome: "Mohammed Alotaibi", pais: "Arábia Saudita", blast: "ec09b1a1-3201-4b20-9964-3b16fd71278b", nota: "Campeão do Major de Raleigh 2025 pela Falcons" },
      { ign: "Ghaazi", nome: "Ghazi Al-Otaibi", pais: "Arábia Saudita", blast: "e78e151f-fde7-4fae-9302-91e286524a10", nota: "Primeiro evento pela TM. Veio da R8" },
    ],
    fontes: [
      "https://rocketleague.blast.tv/ranking",
      "https://fieldlevelmedia.com/esports/karmine-corp-bests-twisted-minds-to-win-rlcs-paris-major/",
      "https://www.sheepesports.com/us/articles/twisted-minds-return-to-full-saudi-roster-for-the-first-time-in-two-years/en",
    ],
  },
  "Team Heretics": {
    exibir: "Team Heretics",
    regiao: "Europa",
    melhorTitulo: "Estreia no RL. O trio venceu a última chance da Europa pro Mundial 2026",
    posicao: ["Ranking da BLAST", "13º do mundo, como Mate y Tapa"],
    tecnico: "Braan",
    jogadores: [
      { ign: "AtomiK", nome: "Sergio Pérez", pais: "Espanha", blast: "56d7bc6f-b281-4598-84b3-53a771dd27b5", nota: "Jogou na Twisted Minds em 2025, ao lado do Nwpo" },
      { ign: "ajg", nome: "Lautaro Gusinsky", pais: "Argentina", blast: "f70397af-fc5c-4d46-ac18-016e2e6cb948", nota: "Campeão sul-americano do RLCS em 2021" },
      { ign: "Dorito", nome: "Iván Ruiz", pais: "Espanha", blast: "42ff6fe2-8ed6-4009-b686-739bbcf24dbe", nota: "Vice do Gamers8 2022" },
    ],
    fontes: [
      "https://www.sheepesports.com/es/articles/team-heretics-sign-atomik-ajg-and-dorito-as-part-of-first-entry-into-rocket-league/en",
      "https://liquipedia.net/rocketleague/Team_Heretics",
    ],
  },
  "Team Falcons": {
    exibir: "Team Falcons",
    regiao: "Oriente Médio",
    melhorTitulo: "Campeã mundial de 2026, 4–0 na Spacestation",
    posicao: ["Cabeça de chave", "1º de 24"],
    tecnico: "d7oom-24",
    jogadores: [
      { ign: "Rw9", nome: "Saleh Bakhashwin", pais: "Arábia Saudita", blast: "80f94b85-e13e-4ddf-8fec-5991fa5ea95a", nota: "Campeão mundial 2026 e MVP da final. Gêmeo do Kiileerrz" },
      { ign: "Kiileerrz", nome: "Yazeed Bakhashwin", pais: "Arábia Saudita", blast: "3e2798c8-2d6c-4df0-8664-13bc5094a18b", nota: "MVP do Mundial de 2026. Joga com o irmão desde 2021" },
      { ign: "dralii", nome: "Samy Hajji", pais: "Marrocos", blast: "237a2673-159a-45a5-bcf9-dd6878c8e052", nota: "Bicampeão mundial aos 19 (BDS 2024, Falcons 2026). Nunca perdeu uma final" },
    ],
    fontes: [
      "https://liquipedia.net/rocketleague/Team_Falcons",
      "https://rocketleague.blast.tv/ranking",
    ],
  },
  "Gen.G Mobil1 Racing": {
    exibir: "Gen.G",
    regiao: "América do Norte",
    melhorTitulo: "Major de outono 2022-23, em Roterdã",
    posicao: ["Cabeça de chave", "4º de 24"],
    tecnico: "ApparentlyJack",
    jogadores: [
      { ign: "BeastMode", nome: "Landon Konerman", pais: "EUA", blast: "00affd39-07d3-4627-a9dd-259181170329", nota: "Campeão mundial 2025 pela NRG e MVP do Major de Londres 2024, nesta arena" },
      { ign: "Chronic", nome: "Nicholas Iwanski", pais: "EUA", blast: "7ac21d10-9136-49bf-8b86-e17ba6f2fd2e", nota: "Campeão do Major de 2022 pela Gen.G. Top 4 no Mundial de 2026" },
      { ign: "Tawk", nome: "Cohen Hawco", pais: "Canadá", blast: "4fe446c4-55b3-4639-b52b-ef2f6a4f61e6", nota: "19 anos. 5º–6º no Mundial de 2026 pela Virtus.pro" },
    ],
    fontes: [
      "https://liquipedia.net/rocketleague/Gen.G_Mobil1_Racing",
      "https://liquipedia.net/rocketleague/Rocket_League_Championship_Series/Club_Championship/2027/Kick-Off",
    ],
  },
  Vitality: {
    exibir: "Vitality",
    regiao: "Europa",
    melhorTitulo: "Bicampeã mundial: 2019 e 2023",
    posicao: ["Cabeça de chave", "5º de 24, 2º da Europa"],
    tecnico: "Eversax",
    jogadores: [
      { ign: "nass", nome: "Nassim Bali", pais: "Marrocos", blast: "0419b2b9-63f4-442a-98ce-86e2e683d74b", nota: "Campeão mundial de 1v1 em 2026 e MVP do Major de Boston" },
      { ign: "Oski", nome: "Oskar Gozdowski", pais: "Polônia", blast: "60b763b9-ba26-4e6b-a69a-ac17a41536b4", nota: "Campeão do Major de Boston 2026 com o nass, pela Gentle Mates" },
      { ign: "diaz", nome: "João Henrique", pais: "Brasil", blast: "55217698-3791-4d7a-aad0-62cd488aaa5e", nota: "Brasileiro, 18 anos. Vice mundial 2026 pela Spacestation" },
    ],
    fontes: [
      "https://liquipedia.net/rocketleague/Team_Vitality",
      "https://www.esportsearnings.com/players/",
    ],
  },
  "Ninjas in Pyjamas": {
    exibir: "NiP",
    regiao: "Europa",
    melhorTitulo: "3º lugar na Esports World Cup 2026",
    posicao: ["Cabeça de chave", "8º de 24"],
    tecnico: "ViolentPanda",
    jogadores: [
      { ign: "cRR", nome: "Cristian Fernández", pais: "Espanha", blast: "de63d930-95f5-4eea-b771-418c71cb6e3c", nota: "3º na EWC 2026 pela NiP. Vice do Gamers8 2022" },
      { ign: "stizzy", nome: "Gaspar Rosalen", pais: "Espanha", blast: "edfcd470-317a-4548-a7d5-9654bd1c138c", nota: "Jogou 2026 inteiro na Vitality: vice em Boston, top 4 em Paris" },
      { ign: "prozy", nome: "Simão Santos", pais: "Suíça", blast: "18203fc4-706a-4e6a-ad6a-1b8282c88821", nota: "15 anos. Primeira LAN de elite" },
    ],
    fontes: [
      "https://liquipedia.net/rocketleague/Ninjas_in_Pyjamas",
      "https://www.esportsearnings.com/players/",
    ],
  },
}

export const CONFRONTOS = {
  "Vitality|Ninjas in Pyjamas": {
    recorde: { Vitality: 4, "Ninjas in Pyjamas": 4 },
    desde: "2025",
    series: [
      { data: "22/05/2026", evento: "Major de Paris 2026", vencedor: "Vitality", placar: "4–0" },
      { data: "10/04/2026", evento: "Open 5 da Europa", vencedor: "Ninjas in Pyjamas", placar: "3–1" },
      { data: "29/03/2026", evento: "Open 4 da Europa, final", vencedor: "Vitality", placar: "4–0" },
      { data: "23/11/2025", evento: "Open 1 da Europa", vencedor: "Ninjas in Pyjamas", placar: "4–1" },
      { data: "12/09/2025", evento: "Mundial 2025, em Lyon", vencedor: "Ninjas in Pyjamas", placar: "3–1" },
    ],
    notas: [
      "Elencos trocados: o nass e o Oski estavam na NiP em 2025; o stizzy, na Vitality em 2026.",
    ],
    fontes: [
      "https://rocketleague.blast.tv/tournaments/rlcs-paris-major-2-2026/series/d955b45f/nip-vitality",
      "https://rocketleague.blast.tv/tournaments/world-championship-2025/series/4998b8be/vitality-nip",
    ],
  },
  "Team Falcons|Gen.G Mobil1 Racing": {
    recorde: { "Team Falcons": 3, "Gen.G Mobil1 Racing": 2 },
    desde: "2022",
    series: [
      { data: "11/09/2025", evento: "Mundial 2025, fase de grupos", vencedor: "Team Falcons", placar: "3–0" },
      { data: "23/08/2024", evento: "Esports World Cup 2024", vencedor: "Team Falcons", placar: "3–0" },
      { data: "22/06/2024", evento: "Major de Londres 2024, quartas, nesta arena", vencedor: "Team Falcons", placar: "4–1" },
      { data: "08/04/2023", evento: "Major de inverno 2022-23", vencedor: "Gen.G Mobil1 Racing", placar: "3–2" },
      { data: "09/12/2022", evento: "Major de outono 2022-23", vencedor: "Gen.G Mobil1 Racing", placar: "3–1" },
    ],
    notas: [
      "Primeiro encontro com estes elencos. O Chronic jogou quatro desses cinco, pela Gen.G.",
      "Em jogos, 13–7 pra Falcons.",
    ],
    fontes: [
      "https://rocketleague.blast.tv/tournaments/world-championship-2025/series/f3655fef/falcons-gen-g",
      "https://rocketleague.blast.tv/tournaments/major-2-2024/series/60ce1ba5/falcons-gen-g",
    ],
  },
  "Furia|Gentle Mates": {
    recorde: { Furia: 1, "Gentle Mates": 2 },
    desde: "2024",
    series: [
      { data: "12/12/2026", evento: "Kick-Off, semifinal superior", vencedor: "Gentle Mates", placar: "4–0" },
      { data: "20/05/2026", evento: "Major de Paris 2026", vencedor: "Gentle Mates", placar: "3–0" },
      { data: "20/06/2024", evento: "Major de Londres 2024, nesta mesma arena", vencedor: "Furia", placar: "3–1" },
    ],
    notas: [
      "No sábado, 4–0 da Gentle Mates: 13 gols a 3.",
      "Contra a KC de Vatira e Atow, a FURIA tem 1–4 em séries. Contra a Vitality do zen, 3–6.",
    ],
    fontes: [
      "https://api.blast.tv/v2/games/rl/tournaments/rlcs-club-championship-kick-off-2027/matches",
      "https://blast.tv/rl/tournaments/rlcs-paris-major-2-2026/series/314c9390/m8-furia",
      "https://blast.tv/rl/tournaments/major-2-2024/series/82721891/m8-furia",
    ],
  },
  // The Grande Final's possible pairings (researched 2026-12-12 night; Gentle Mates won the upper bracket). Sources:
  // this Kick-Off's from BLAST's API (the hub); the rest from BLAST, Strafe, Insider Gaming and Field Level Media.
  // `sub` replaces "em séries, desde …" where the list isn't the whole history. DRAFT: the Coupe de France's 4–1
  // (Insider Gaming; Sheep Esports' match page says 3–1) and the EWC group game's 3–2 (Strafe, no game scores).
  "Gentle Mates|Gen.G Mobil1 Racing": {
    recorde: { "Gentle Mates": 2, "Gen.G Mobil1 Racing": 0 },
    desde: "2024",
    series: [
      { data: "12/12/2026", evento: "Kick-Off, final superior", vencedor: "Gentle Mates", placar: "4–0" },
      { data: "30/03/2024", evento: "Major de Copenhague 2024, quartas", vencedor: "Gentle Mates", placar: "4–3" },
    ],
    notas: [
      "No sábado, 12 gols a 3 nos quatro jogos.",
      "Em 2024 a M8 passou pela Gen.G no jogo 7 e foi campeã em Copenhague.",
    ],
    fontes: [
      "https://api.blast.tv/v2/games/rl/tournaments/rlcs-club-championship-kick-off-2027/matches",
      "https://www.strafe.com/match/gentle-mates-alpine-vs-gen-g-mobil1-racing-quarterfinals-rocket-league-championship-series-2024-major-1-44a978/",
      "https://blast.tv/rl/tournaments/major-1-2024/series/144dc78b/m8-gen-g",
    ],
  },
  "Gentle Mates|Vitality": {
    recorde: { "Gentle Mates": 2, Vitality: 0 },
    sub: "nas duas últimas finais",
    series: [
      { data: "nov. 2026", evento: "Coupe de France, final", vencedor: "Gentle Mates", placar: "4–1" },
      { data: "fev. 2026", evento: "Major de Boston 2026, final", vencedor: "Gentle Mates", placar: "4–2" },
    ],
    notas: [
      "Em Boston, o nass e o Oski jogavam pela Gentle Mates. Agora jogam pela Vitality.",
      "Na Coupe de France os elencos já eram os de hoje: 18 gols a 6.",
    ],
    fontes: [
      "https://insider-gaming.com/gentle-mates-super-team-wins-the-coupe-de-france-slash-2026/",
      "https://esports-news.co.uk/?p=181340",
      "https://www.sheepesports.com/fr/articles/gentle-mates-announce-the-additions-of-atow-zen-and-vatira-for-rlcs-club-championship/en",
    ],
  },
  "Gentle Mates|Team Falcons": {
    recorde: { "Gentle Mates": 1, "Team Falcons": 1 },
    sub: "em 2026",
    series: [
      { data: "13/08/2026", evento: "Esports World Cup 2026, grupos", vencedor: "Team Falcons", placar: "3–2" },
      { data: "22/02/2026", evento: "Major de Boston 2026, semifinal", vencedor: "Gentle Mates", placar: "4–3" },
    ],
    notas: [
      "Os dois foram contra o elenco antigo da Gentle Mates. Com Vatira, Atow e zen, é o primeiro.",
      "Em Boston, a semifinal foi decidida no jogo 7, 2–1.",
    ],
    fontes: [
      "https://www.strafe.com/match/gentle-mates-alpine-vs-team-falcons-semifinals-rlcs-2026-boston-major-07acf3/",
      "https://www.strafe.com/match/team-falcons-vs-gentle-mates-group-b-esports-world-cup-2026-f9fd3e/",
      "https://blast.tv/rl/tournaments/rlcs-major-1-2026/series/87b47150/m8-falcons",
    ],
  },
  "Gentle Mates|Twisted Minds": {
    recorde: { "Gentle Mates": 1, "Twisted Minds": 1 },
    sub: "em 2026",
    series: [
      { data: "10/12/2026", evento: "Kick-Off, quartas superior", vencedor: "Gentle Mates", placar: "3–2" },
      { data: "24/05/2026", evento: "Major de Paris 2026, chave inferior", vencedor: "Twisted Minds", placar: "4–2" },
    ],
    notas: [
      "Nas quartas daqui, a Twisted Minds abriu 2–1 e a Gentle Mates virou.",
      "Em Paris, a TM eliminou a M8 e só parou na final.",
    ],
    fontes: [
      "https://api.blast.tv/v2/games/rl/tournaments/rlcs-club-championship-kick-off-2027/matches",
      "https://www.strafe.com/match/gentle-mates-vs-twisted-minds-lb-quarterfinals-rlcs-major-paris-a5e5c3/",
      "https://fieldlevelmedia.com/esports/karmine-corp-bests-twisted-minds-to-win-rlcs-paris-major/",
    ],
  },
  "Twisted Minds|Team Heretics": {
    series: [],
    semJogos: "Primeiro confronto: a Heretics estreia no Rocket League neste Kick-Off",
    notas: ["O AtomiK, da Heretics, jogou na Twisted Minds em 2025, ao lado do Nwpo.", "MD7 eliminatória: quem perde sai em 7º–8º."],
    fontes: ["https://www.esportsearnings.com/players/76791-atomik-sergio-perez-cortes/team-history"],
  },
}

export const HISTORIAS = {
  "Vitality|Ninjas in Pyjamas": [
    "Tem brasileiro na Vitality: o diaz, de 18 anos, vice mundial em 2026.",
    "O nass e o Oski jogaram na NiP e eliminaram a Vitality do Mundial de 2025, na França. Agora vestem a abelha.",
    "O stizzy fez o caminho contrário: jogou 2026 pela Vitality e agora está na NiP, com o prozy, de 15 anos.",
  ],
  "Team Falcons|Gen.G Mobil1 Racing": [
    "A Falcons é a atual campeã mundial e a única que manteve o elenco de 2026.",
    "O BeastMode, da Gen.G, venceu os gêmeos em duas finais: Londres 2024, nesta arena, e o Mundial de 2025.",
    "5 dos 8 jogos da Gen.G aqui foram pra prorrogação. Ela ganhou 4.",
  ],
  // The Grande Final's (2026-12-12 night, the sources above; this Kick-Off's numbers from BLAST's API).
  "Furia|Gentle Mates": [
    "É revanche: na semifinal da chave superior, no sábado, deu Gentle Mates, 4–0.",
    "A FURIA voltou pela chave inferior pra chegar na final.",
    "Em 2024, nesta mesma arena, a FURIA venceu a M8 por 3–1.",
  ],
  "Gentle Mates|Gen.G Mobil1 Racing": [
    "É revanche: na final da chave superior, no sábado, deu Gentle Mates, 4–0, 12 gols a 3.",
    "Em 2024 a M8 passou pela Gen.G no jogo 7 e foi campeã do Major de Copenhague.",
    "O BeastMode é campeão mundial de 2025 e foi MVP do Major de Londres 2024, nesta arena.",
  ],
  "Gentle Mates|Vitality": [
    "Troca de camisa: o nass e o Oski deram o Major de Boston pra Gentle Mates, 4–2 na Vitality. Agora vestem a abelha.",
    "O zen fez o caminho contrário: campeão mundial pela Vitality em 2023, hoje joga na Gentle Mates.",
    "Tem brasileiro na final: o diaz, de 18 anos, vice mundial em 2026.",
  ],
  "Gentle Mates|Team Falcons": [
    "A Falcons é a campeã mundial e a única que manteve o elenco de 2026.",
    "O dralii tem dois títulos mundiais aos 19 anos e nunca perdeu uma final.",
    "Em Boston, a Gentle Mates eliminou a Falcons no jogo 7 e foi campeã.",
  ],
  "Gentle Mates|Twisted Minds": [
    "É revanche: nas quartas daqui, a Twisted Minds abriu 2–1 e a Gentle Mates virou pra 3–2.",
    "Foi a série mais dura da Gentle Mates no Kick-Off: dos 2 jogos que ela perdeu, os 2 foram ali.",
    "O Nwpo é campeão mundial de 1v1 de 2025. Em 2026, perdeu a final pro nass.",
  ],
  "Twisted Minds|Team Heretics": [
    "A Heretics estreou perdendo pra PWR e desde então ganhou 10 jogos e perdeu 2. Varreu a NRG por 4–0.",
    "A Twisted Minds chegou à final do Major de Paris vindo da chave inferior: quatro eliminatórias seguidas.",
    "O AtomiK reencontra o Nwpo, seu parceiro na TM em 2025.",
  ],
}

// LINHAS[<BLAST's team name>] = [{ ano, texto }]: the team's past in a few marks, oldest first, for its "A história"
// slide (Luan, 2026-12-11: "entender bem o passado dos times pra dar uma lore pra partida"); the slide adds where it
// stands in this Kick-Off at the end. From the same research (each team's `fontes` above, Liquipedia's team pages,
// Sheep Esports, esportsearnings).
export const LINHAS = {
  Furia: [
    { ano: "2021", texto: "Entra no Rocket League comprando o elenco da Novus Aevi" },
    { ano: "2022", texto: "Campeã do Gamers8, em Riad, e top 4 no Mundial" },
    { ano: "2024", texto: "Top 4 no Major de Londres, nesta mesma arena" },
    { ano: "2025", texto: "Top 4 em Birmingham. Cai pra KC de Vatira e Atow por 4–0" },
    { ano: "2026", texto: "Top 12 no Mundial. Em outubro, o kv1 entra no lugar do Lostt" },
  ],
  "Gentle Mates": [
    { ano: "2023", texto: "Squeezie, Gotaga e Brawks fundam a M8 na França" },
    { ano: "2024", texto: "Estreia no RL em janeiro e ganha o Major de Copenhague em março" },
    { ano: "2026", texto: "Campeã do Major de Boston. O nass vira campeão mundial de 1v1" },
    { ano: "Out/26", texto: "O elenco inteiro sai. Chegam Vatira, Atow e zen" },
    { ano: "Nov/26", texto: "Primeiro título do trio: Coupe de France, 4–1 na Vitality" },
  ],
  "Twisted Minds": [
    { ano: "2022", texto: "Entra no RL na Arábia Saudita" },
    { ano: "2025", texto: "O Nwpo é campeão mundial de 1v1" },
    { ano: "2026", texto: "Vice do Major de Paris: 4 séries seguidas na chave inferior, FURIA e M8 no caminho" },
    { ano: "Set/26", texto: "O Nwpo chega de novo à final do Mundial de 1v1 e perde pro nass" },
  ],
  "Team Heretics": [
    { ano: "2016", texto: "Fundada na Espanha. Fez nome no Valorant: campeã da EWC 2025" },
    { ano: "2026", texto: "AtomiK, ajg e Dorito, como Mate y Tapa, vencem a última chance da Europa pro Mundial" },
    { ano: "Out/26", texto: "A Heretics entra no RL contratando o trio" },
  ],
  "Team Falcons": [
    { ano: "2021", texto: "Entra no RL contratando o elenco da Sleeping" },
    { ano: "2024", texto: "Vice do Major de Londres, nesta mesma arena: 1–4 pra G2" },
    { ano: "2025", texto: "Campeã em Raleigh: o primeiro LAN do RLCS de um time de fora da Europa e da América do Norte" },
    { ano: "2026", texto: "Campeã da EWC e do Mundial, as duas finais por 4–0 na Spacestation" },
  ],
  "Gen.G Mobil1 Racing": [
    { ano: "2022", texto: "Gen.G e Mobil 1 lançam o time na América do Norte" },
    { ano: "2022", texto: "Campeã do Major de outono, em Roterdã" },
    { ano: "2024", texto: "Top 4 na primeira Esports World Cup" },
    { ano: "2026", texto: "Fica fora dos dois Majors e do Mundial" },
    { ano: "Out/26", texto: "Elenco novo: BeastMode, Chronic e Tawk" },
  ],
  Vitality: [
    { ano: "2018", texto: "Entra no RL com o elenco da Guess Who" },
    { ano: "2019", texto: "Campeã mundial com Fairy Peak!, Scrub Killa e Kaydop" },
    { ano: "2023", texto: "Bicampeã mundial: a primeira organização com dois títulos" },
    { ano: "2026", texto: "Vice em Boston, 2–4 pra M8 do nass e do Oski" },
    { ano: "Out/26", texto: "Trio novo: nass, Oski e o brasileiro diaz" },
  ],
  "Ninjas in Pyjamas": [
    { ano: "2023", texto: "Entra no RL com um elenco brasileiro: Aztromick, Bemmz e CaioTG1" },
    { ano: "2024", texto: "Troca a América do Sul pela Europa" },
    { ano: "2025", texto: "Com nass e Oski, elimina a Vitality do Mundial, na França" },
    { ano: "2026", texto: "3º lugar na Esports World Cup, o melhor resultado da história" },
  ],
}
