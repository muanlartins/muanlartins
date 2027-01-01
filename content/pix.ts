/**
 * /pix: a Pix to the live, with a message on screen read by a voice (or a recording, or a song); /mural: every Pix, goal by goal, and the audience. The voices' ids are the narrator's (scripts/narrador.py); their samples are in public/pix/vozes/.
 */
import type { L10n } from "@/lib/site"

export const pix = {
  title: { pt: "Pix na live", en: "Pix on the live" },
  description: {
    pt: "Manda um Pix e a sua mensagem aparece na live, lida pela voz que você escolher.",
    en: "Send a Pix and your message shows up on the live, read by the voice you pick. Pix works with Brazilian banks only.",
  },
  soon: {
    pt: "O Pix na live está quase pronto. Volta daqui a pouco.",
    en: "Pix on the live is almost ready. Come back soon.",
  },
  name: { pt: "Seu nome na tela", en: "Your name on screen" },
  namePlaceholder: { pt: "Em branco, aparece como Anônimo", en: "Blank shows as Anonymous" },
  anonymous: { pt: "Anônimo", en: "Anonymous" },
  message: { pt: "Mensagem", en: "Message" },
  write: { pt: "Escrever", en: "Write" },
  record: { pt: "Gravar áudio", en: "Record audio" },
  messagePlaceholder: { pt: "Opcional", en: "Optional" },
  recordStart: { pt: "Gravar", en: "Record" },
  recordStop: { pt: "Parar", en: "Stop" },
  recordAgain: { pt: "Gravar de novo", en: "Record again" },
  recordLimit: { pt: "Até 1 minuto. Na live, o que você falou aparece escrito na tela.", en: "Up to a minute. On the live, what you said shows on screen as text." },
  recordFull: { pt: "A gravação parou no limite de tamanho. Ouve se ficou tudo.", en: "The recording stopped at its size limit. Listen to check it's all there." },
  recording: { pt: "Gravando", en: "Recording" },
  recordDenied: { pt: "O navegador não deixou usar o microfone.", en: "The browser didn't allow the microphone." },
  voice: { pt: "Voz", en: "Voice" },
  voiceHint: { pt: "Escolhe uma voz pra ouvir como ela fala.", en: "Pick a voice to hear how it sounds." },
  voiceRecordingHint: { pt: "Sua gravação sai na voz que você escolher.", en: "Your recording comes out in the voice you pick." },
  amount: { pt: "Valor", en: "Amount" },
  other: { pt: "Outro", en: "Other" },
  otherPlaceholder: { pt: "R$ 2,50", en: "R$ 2.50" },
  when: { pt: "Quando aparece", en: "When it shows" },
  now: { pt: "Na hora", en: "Right away" },
  between: { pt: "Entre partidas", en: "Between matches" },
  betweenHint: { pt: "Espera a partida acabar, pra não atrapalhar.", en: "Waits for the match to end, so it doesn't get in the way." },
  muralTitle: { pt: "Seu Pix no mural", en: "Your Pix on the mural" },
  muralNote: {
    pt: "O seu nome e a sua mensagem ficam no mural do canal, junto da meta que você ajudou a bater.",
    en: "Your name and message stay on the channel's mural, next to the goal you helped reach.",
  },
  muralFan: { pt: "Entrando com a Twitch, o seu torcedor aparece junto.", en: "Signed in with Twitch, your fan shows up too." },
  muralSee: { pt: "Ver o mural", en: "See the mural" },
  sigmaSignedIn: { pt: "Entrou como", en: "Signed in as" },
  sigmaGain: { pt: "Este Pix te dá", en: "This Pix gives you" },
  sigmaSignIn: { pt: "Entrar com a Twitch", en: "Sign in with Twitch" },
  sigmaNote: { pt: "Pra ganhar Σ, os pontos do site: 10 por real, somados aos da live. Sem entrar, o Pix sai do mesmo jeito.", en: "To earn Σ, the site's points: 10 per real, on top of the live's. Without signing in, the Pix goes through all the same." },
  signOut: { pt: "Sair", en: "Sign out" },
  generate: { pt: "Pagar com Pix", en: "Pay with Pix" },
  generating: { pt: "Preparando o Pix…", en: "Getting the Pix ready…" },
  error: { pt: "Não deu pra preparar o Pix. Tenta de novo.", en: "Couldn't get the Pix ready. Try again." },
  minimum: { pt: "O valor mínimo é R$ 1.", en: "The minimum is R$ 1." },
  payTitle: { pt: "Paga este valor exato", en: "Pay this exact amount" },
  payNote: {
    pt: "Lê o QR no app do seu banco, ou copia o código e usa o Pix copia e cola. O valor já vem preenchido: se tiver centavos, são eles que identificam o seu Pix.",
    en: "Scan the QR in your bank's app, or copy the code and use Pix copia e cola. The amount is filled in; any cents are what identify your Pix.",
  },
  validFor: { pt: "Válido por", en: "Valid for" },
  copy: { pt: "Copiar o código Pix", en: "Copy the Pix code" },
  code: { pt: "Código Pix copia e cola", en: "Pix copia e cola code" },
  qr: { pt: "QR code do Pix", en: "The Pix QR code" },
  copied: { pt: "Código copiado", en: "Code copied" },
  waiting: { pt: "Esperando o Pix chegar…", en: "Waiting for the Pix…" },
  doneTitle: { pt: "Recebido!", en: "Received!" },
  doneNote: { pt: "A sua mensagem já está na fila da live. Valeu demais!", en: "Your message is in the live's queue. Thanks a lot!" },
  lateTitle: { pt: "O tempo acabou", en: "Time's up" },
  lateNote: {
    pt: "Se você já pagou, espera uns minutos aqui: ele ainda pode chegar. Se não chegar, eu vejo o Pix e coloco na live, talvez sem a mensagem.",
    en: "If you already paid, wait a few minutes here: it may still arrive. If it doesn't, I see the Pix and put it on the live, maybe without the message.",
  },
  again: { pt: "Mandar outro Pix", en: "Send another Pix" },
  goal: { pt: "Meta atual", en: "Current goal" },
  // Christmas (a goal with tema "natal"): drafts for Luan.
  present: { pt: "Seu presente na árvore", en: "Your present on the tree" },
  presentHint: {
    pt: "Cada Pix da meta de Natal pendura um presente na árvore da live e do mural. A cada R$ 10, um sub de presente pra alguém da arquibancada.",
    en: "Every Pix of the Christmas goal hangs a present on the tree, on the live and on the mural. Every R$ 10 is a gift sub for someone in the stand.",
  },
  presentShape: { pt: "Formato", en: "Shape" },
  presentColor: { pt: "Cor", en: "Colour" },
  presentDetail: { pt: "Detalhe", en: "Detail" },
  presentPattern: { pt: "Estampa", en: "Pattern" },
  presentBox: { pt: "A caixa fica embaixo da árvore, maior a partir de R$ 5 e de R$ 20.", en: "The box goes under the tree, bigger from R$ 5 and from R$ 20." },
  presentDone: { pt: "Seu presente já está na árvore.", en: "Your present is on the tree." },
  presentSee: { pt: "Ver a árvore", en: "See the tree" },
  // The song (from R$ 5): a style and a theme or the lyrics; Google's AI writes and sings it.
  kind: { pt: "O que você quer mandar", en: "What you're sending" },
  kindMessage: { pt: "Mensagem", en: "Message" },
  kindSong: { pt: "Música feita por IA", en: "AI-made song" },
  kindSongPrice: { pt: "a partir de R$ 5", en: "from R$ 5" },
  style: { pt: "Estilo", en: "Style" },
  lyrics: { pt: "A letra", en: "The lyrics" },
  about: { pt: "Dizer sobre o que é", en: "Say what it's about" },
  writeLyrics: { pt: "Escrever a letra", en: "Write the lyrics" },
  aboutPlaceholder: { pt: "Ex.: o Luan perdendo gol feito no Rocket League", en: "E.g. Luan missing an open goal in Rocket League" },
  lyricsPlaceholder: { pt: "[Refrão]\nÔ Luan, chuta essa bola…", en: "[Chorus]\nÔ Luan, chuta essa bola…" },
  songHint: {
    pt: "A IA escreve (ou canta a sua letra) em português. Sem nome de cantor nem letra de música que já existe. Na live, toca até 1 minuto. Depois fica no mural pra você ouvir e baixar.",
    en: "The AI writes it (or sings your lyrics) in Portuguese. No singers' names, no lyrics from existing songs. On the live it plays up to a minute. Then it stays on the mural for you to listen to and download.",
  },
  songMinimum: { pt: "A música é a partir de R$ 5.", en: "Songs start at R$ 5." },
  songMaking: { pt: "Fazendo sua música…", en: "Making your song…" },
  songMakingNote: { pt: "Leva uns 30 segundos. Pode esperar aqui.", en: "It takes about 30 seconds. You can wait here." },
  songReady: { pt: "Sua música ficou pronta e entrou na fila da live.", en: "Your song is ready and in the live's queue." },
  songReadyNote: { pt: "Depois que ela tocar na live, fica no mural pra você ouvir e baixar.", en: "Once it plays on the live, it stays on the mural for you to listen to and download." },
  songRefused: { pt: "A música não saiu com esse texto", en: "The song didn't come out with that text" },
  songRetry: { pt: "Tentar de novo", en: "Try again" },
  songRetrying: { pt: "Conferindo…", en: "Checking…" },
  songTries: {
    pt: "Dá pra mudar até {n}× até as {hora}. Depois disso, o seu Pix toca na live só com o seu nome.",
    en: "You can change it up to {n}× until {hora}. After that, your Pix plays on the live with just your name.",
  },
  songFailed: {
    pt: "Não deu pra fazer a sua música. O seu Pix toca na live com o seu nome, e eu vejo no painel o que aconteceu.",
    en: "Your song couldn't be made. Your Pix plays on the live with your name, and I see what happened in my panel.",
  },
} as const

/** The song's styles on the form; the musical direction behind each is ESTILOS in infra/pix/musica.mjs. */
/** The presents' shapes and patterns by their ids in presente.js. */
export const PRESENT_NAMES: Record<string, L10n> = {
  bola: { pt: "Bola", en: "Bauble" },
  sino: { pt: "Sino", en: "Bell" },
  estrela: { pt: "Estrela", en: "Star" },
  bengala: { pt: "Bengala", en: "Candy cane" },
  caixa: { pt: "Caixa", en: "Box" },
  liso: { pt: "Lisa", en: "Plain" },
  listras: { pt: "Listras", en: "Stripes" },
  bolinhas: { pt: "Bolinhas", en: "Dots" },
}

export const STYLES: { id: string; name: string }[] = [
  { id: "funk", name: "Funk" },
  { id: "sertanejo", name: "Sertanejo" },
  { id: "pagode", name: "Pagode" },
  { id: "forro", name: "Forró" },
  { id: "rock", name: "Rock" },
  { id: "rap", name: "Rap" },
  { id: "eletronica", name: "Eletrônica" },
  { id: "pop", name: "Pop" },
]

/** /mural: two tabs, the Pix (goal by goal, every Pix with its value, by the name and message its sender wrote) and the audience (the ranking by Σ, the milestones). */
export const mural = {
  title: { pt: "Mural", en: "Mural" },
  description: {
    pt: "Quem faz o canal acontecer: quem manda Pix na live e quem aparece pra assistir. Valeu a cada um!",
    en: "The people who make the channel happen: the ones who send a Pix on the live and the ones who show up to watch. Thanks, each of you!",
  },
  soon: { pt: "O mural abre junto com o Pix na live.", en: "The mural opens along with Pix on the live." },
  send: { pt: "Mandar um Pix", en: "Send a Pix" },
  tabPix: { pt: "Pix", en: "Pix" },
  tabAudience: { pt: "Torcida", en: "Crowd" },
  /** The crowd tab's address: /mural#torcida (Luan, 2026-11-21: "Audiência" became "Torcida", as voz.md says). */
  audienceHash: { pt: "torcida", en: "crowd" },
  /** Its old address, still opened by links already out (YouTube descriptions): /mural#audiencia. */
  audienceHashOld: { pt: "audiencia", en: "audience" },
  goalNow: { pt: "Meta atual", en: "Current goal" },
  noGoal: { pt: "Nenhuma meta agora. A próxima aparece aqui.", en: "No goal right now. The next one shows up here." },
  goalsBefore: { pt: "Metas anteriores", en: "Earlier goals" },
  reached: { pt: "Meta batida", en: "Goal reached" },
  missed: { pt: "Não bateu", en: "Not reached" },
  extra: { pt: "além da meta", en: "past the goal" },
  until: { pt: "até", en: "until" },
  noEnd: { pt: "sem data pra acabar", en: "no end date" },
  lastDay: { pt: "último dia", en: "last day" },
  oneDayLeft: { pt: "falta 1 dia", en: "1 day left" },
  /** "{n}" is the count. */
  daysLeft: { pt: "faltam {n} dias", en: "{n} days left" },
  /** After "até 30/11", in brackets: "{n}" is the count. */
  days: { pt: "{n} dias", en: "{n} days" },
  oneDay: { pt: "1 dia", en: "1 day" },
  next: { pt: "Próxima meta", en: "Next goal" },
  starts: { pt: "começa", en: "starts" },
  of: { pt: "de", en: "of" },
  toGo: { pt: "faltam", en: "to go:" },
  supporters: { pt: "Quem ajudou", en: "Who helped" },
  tree: { pt: "A árvore da meta, com um presente de cada Pix", en: "The goal's tree, with a present from each Pix" },
  subs: { pt: "Subs de presente", en: "Gift subs" },
  subsNote: {
    pt: "Um a cada R$ 10, sorteado na live entre quem está na arquibancada. Quem tem mais Σ tem um pouco mais de chance, e cada um ganha no máximo um.",
    en: "One for every R$ 10, drawn on the live among whoever is in the stand. More Σ is a little more luck, and nobody wins twice.",
  },
  subsNone: { pt: "Nenhum sorteado ainda.", en: "None drawn yet." },
  subsNext: { pt: "O próximo vem com mais R$ {x}.", en: "The next comes with R$ {x} more." },
  subsWaiting: { pt: "{n} esperando o sorteio na live.", en: "{n} waiting to be drawn on the live." },
  noneYet: { pt: "Nenhum Pix nesta meta ainda. O primeiro pode ser você.", en: "No Pix for this goal yet. The first could be you." },
  empty: { pt: "Nenhum Pix ainda. O primeiro pode ser você.", en: "No Pix yet. The first could be you." },
  loadError: { pt: "Não deu pra carregar o mural.", en: "Couldn't load the mural." },
  pixCount: { pt: "{n} Pix", en: "{n} Pix" },
  messageMore: { pt: "Ver tudo", en: "Show all" },
  messageLess: { pt: "Ver menos", en: "Show less" },
  outside: { pt: "Fora das metas", en: "Outside the goals" },
  anonymous: { pt: "Anônimo", en: "Anonymous" },
  songDownload: { pt: "Baixar a música", en: "Download the song" },
  songLyrics: { pt: "Ver a letra", en: "Show the lyrics" },
  privacy: {
    pt: "O nome do banco de quem paga nunca aparece, nem na live nem aqui: só o nome que a pessoa escreveu no site. Pra tirar um Pix seu do mural, fala comigo no chat. O valor continua, como anônimo.",
    en: "The payer's name at the bank never shows, not on the live and not here: only the name its sender wrote on the site. To take a Pix of yours off the mural, tell me in the chat. The amount stays, as anonymous.",
  },
  // The audience tab.
  audienceLead: {
    pt: "Até hoje, {pessoas} assistiram às lives, somando {horas} na arquibancada.",
    en: "So far, {pessoas} have watched the lives, {horas} in the stand altogether.",
  },
  // Singular|plural.
  people: { pt: "pessoa|pessoas", en: "person|people" },
  hours: { pt: "hora|horas", en: "hour|hours" },
  countPeople: { pt: "{n} pessoas na torcida", en: "{n} people in the crowd" },
  countHours: { pt: "{n} horas assistidas", en: "{n} hours watched" },
  ranking: { pt: "Ranking", en: "Ranking" },
  // TODO(Luan): rascunho da ordem de chegada, revisar
  /** The crowd in two orders: the ranking by Σ and who came first (Luan, 2027-01-01). */
  crowd: { pt: "Quem é da torcida", en: "Who is in the crowd" },
  orderLabel: { pt: "Ordem da torcida", en: "The crowd's order" },
  orderSigma: { pt: "Mais Σ", en: "Most Σ" },
  orderArrival: { pt: "Ordem de chegada", en: "Order of arrival" },
  /** Its address: /mural#chegada. */
  arrivalHash: { pt: "chegada", en: "arrival" },
  arrivalNote: {
    pt: "Pelo dia da primeira live de cada pessoa. Quem já vinha antes de 07/11 está desde o começo.",
    en: "By the day of each person's first live. Whoever came before 11/07 has been here from the start.",
  },
  arrivalStart: { pt: "Desde o começo", en: "From the start" },
  arrivalYou: { pt: "Você chegou em {d}.", en: "You arrived on {d}." },
  arrivalYouStart: { pt: "Você está aqui desde o começo.", en: "You've been here from the start." },
  /** Singular|plural. */
  arrivalAfter: { pt: "Depois de você chegou mais {n} pessoa.|Depois de você chegaram mais {n} pessoas.", en: "{n} more person came after you.|{n} more people came after you." },
  rankingNote: {
    pt: "Σ, os pontos do site: 1 por minuto de live, mais um bônus a cada live e a cada live seguida.",
    en: "Σ, the site's points: 1 per minute of a live, plus a bonus for each live and each live in a row.",
  },
  showAll: { pt: "Ver todos", en: "Show everyone" },
  showLess: { pt: "Ver menos", en: "Show fewer" },
  you: { pt: "você", en: "you" },
  livesUnit: { pt: "live|lives", en: "live|lives" },
  /** The audience's numbers, computed from everyone who has watched. */
  originsTitle: { pt: "De onde vêm os Σ", en: "Where the Σ come from" },
  statsTitle: { pt: "Quem vem às lives", en: "Who comes to the lives" },
  avgLive: { pt: "Tempo médio por live", en: "Average time per live" },
  avgLiveHint: { pt: "de cada pessoa, nas lives que veio", en: "per person, in the lives they came to" },
  back: { pt: "Voltaram", en: "Came back" },
  /** "21 de 53 vieram a mais de uma live". */
  backHint: { pt: "{n} de {t} vieram a mais de uma live", en: "{n} of {t} came to more than one live" },
  lastLive: { pt: "Na última live", en: "In the latest live" },
  /** "20/11 · 23 h somadas". */
  lastLiveHint: { pt: "{d} · {h} somadas", en: "{d} · {h} altogether" },
  streak: { pt: "Maior sequência", en: "Longest run" },
  /** "6 lives seguidas". */
  streakValue: { pt: "{n} lives seguidas", en: "{n} lives in a row" },
  livesTitle: { pt: "Quantas lives cada pessoa viu", en: "How many lives each person watched" },
  /** A bar's label: "1 live", "4 a 5 lives", "20 lives ou mais". */
  livesBin: { pt: "{a} a {b} lives", en: "{a} to {b} lives" },
  livesFrom: { pt: "{a} lives ou mais", en: "{a} lives or more" },
  milestones: { pt: "Marcos", en: "Milestones" },
  nextMilestone: { pt: "Próximo marco: {n}", en: "Next milestone: {n}" },
  peopleLadder: { pt: "Pessoas na torcida", en: "People in the crowd" },
  hoursLadder: { pt: "Horas assistidas", en: "Hours watched" },
  /** On the timeline, a live's newcomers, singular|plural: "+10 pessoas novas". */
  newcomers: { pt: "+{n} pessoa nova|+{n} pessoas novas", en: "+{n} new person|+{n} new people" },
  /** Whoever came before the channel kept anyone's first live. */
  before: { pt: "{n} pessoas na torcida até aqui", en: "{n} people in the crowd by then" },
  seeLive: { pt: "Ver a live", en: "See the live" },
  seeStand: { pt: "Ver a arquibancada", en: "See the stand" },
  /** The tree of December's crowd (Exp0nja's idea, 2026-12-03): a ball for each one who watched a live of December 2026. */
  treeTitle: { pt: "Árvore da torcida", en: "The crowd's tree" },
  treeText: {
    pt: "Uma bolinha pra cada torcedor que assistiu a pelo menos uma live de dezembro de 2026. Quem viu mais lives fica mais perto da estrela.",
    en: "A ball for each person who watched at least one live in December 2026. Whoever watched more lives hangs closer to the star.",
  },
  /** While December lasts. */
  treeGrowing: { pt: "Ela cresce a cada live até 31/12.", en: "It grows with every live until 12/31." },
  /** "33 torcedores em 2 lives". */
  treeCount: { pt: "{n} {t} em {l} {u}", en: "{n} {t} in {l} {u}" },
  fans: { pt: "torcedor|torcedores", en: "person|people" },
  treeYou: { pt: "A sua bolinha está na árvore.", en: "Your ball is on the tree." },
  treeFind: { pt: "Achar a minha", en: "Find mine" },
  /** Signed in, not on it yet, while December lasts. */
  treeNotYet: { pt: "Assiste uma live de dezembro e a sua bolinha entra na árvore.", en: "Watch a live in December and your ball goes on the tree." },
  treeEmpty: { pt: "Nenhuma bolinha ainda. Quem estiver no chat na primeira live de dezembro enfeita a árvore.", en: "No balls yet. Whoever is in the chat in December's first live decorates the tree." },
  treeError: { pt: "Não deu pra carregar a árvore agora.", en: "The tree couldn't be loaded right now." },
  /** A ball's name, for screen readers and its tooltip: "leila_m_30 · 2 lives de dezembro". */
  treeBall: { pt: "{login} · {n} {u} de dezembro", en: "{login} · {n} {u} in December" },
  /** The tree's address: /mural#arvore opens the crowd's tab at it. */
  treeHash: { pt: "arvore", en: "tree" },
  seeTree: { pt: "Ver a árvore", en: "See the tree" },
  audienceEmpty: { pt: "Ninguém na arquibancada ainda. Quem estiver no chat na próxima live aparece aqui.", en: "Nobody in the stand yet. Whoever is in the chat in the next live shows up here." },
  audienceError: { pt: "Não deu pra carregar a torcida agora.", en: "The crowd couldn't be loaded right now." },
  retry: { pt: "Tentar de novo", en: "Try again" },
  audiencePrivacy: {
    pt: "Aparece aqui quem estava logado no chat da Twitch durante uma live. Pra sair da lista, fala comigo no chat.",
    en: "Everyone logged in to the Twitch chat during a live shows up here. To be left out, tell me in the chat.",
  },
} as const

/** A milestone's stand: everyone who had watched by its day, under its own words, at `#<id>` in the crowd's tab. */
export interface Dedication {
  id: string
  title: { pt: string; en: string }
  text: { pt: string; en: string }
  /** Under the stand, after how many people it shows. */
  since: { pt: string; en: string }
}

/**
 * The channel's dated milestones, oldest first, on the audience's timeline; `dedication` draws the stand of everyone
 * who had watched by that day, `live` links that day's live page (/canal/lives/<date>).
 */
export const MILESTONES: { date: string; title: { pt: string; en: string }; dedication?: Dedication; live?: boolean; tree?: boolean }[] = [
  { date: "2026-10-28", title: { pt: "Primeira live", en: "First live" }, live: true },
  { date: "2026-11-05", title: { pt: "A torcida ganha nomes e Σ", en: "The stand gets names and Σ" }, live: true },
  { date: "2026-11-06", title: { pt: "Primeiro Pix na live", en: "First Pix on the live" }, live: true },
  {
    date: "2026-11-07",
    title: { pt: "Afiliado à Twitch", en: "Twitch affiliate" },
    dedication: {
      id: "afiliacao",
      title: { pt: "Afiliado à Twitch", en: "Twitch affiliate" },
      text: {
        pt: "No dia 7 de novembro de 2026, o canal virou afiliado da Twitch. Isso só acontece quando gente de verdade aparece nas lives, e cada uma destas pessoas apareceu. Esta conquista é de vocês.",
        en: "On November 7, 2026, the channel became a Twitch affiliate. That only happens when real people show up to the lives, and each of these people did. This one is yours.",
      },
      since: {
        pt: "Conta quem esteve no chat desde 5 de novembro, quando o canal começou a registrar quem assiste.",
        en: "It counts everyone in the chat since November 5, when the channel started keeping track of who watches.",
      },
    },
  },
  // Luan, 2026-12-18: "uma conquista que alcançamos, na página do mural", like the affiliation's.
  {
    date: "2026-12-17",
    title: { pt: "100 seguidores na Twitch", en: "100 followers on Twitch" },
    dedication: {
      id: "seguidores-100",
      title: { pt: "100 seguidores", en: "100 followers" },
      text: {
        pt: "No dia 17 de dezembro de 2026, o canal chegou a 100 seguidores na Twitch. Cada follow é alguém que quis voltar, e cada uma destas pessoas é um motivo pra voltar. Esta conquista também é de vocês.",
        en: "On December 17, 2026, the channel reached 100 followers on Twitch. Each follow is someone who wanted to come back, and each of these people is a reason to. This one is yours too.",
      },
      since: {
        pt: "Conta quem esteve no chat de 5 de novembro a 17 de dezembro.",
        en: "It counts everyone in the chat from November 5 to December 17.",
      },
    },
  },
  // On the timeline once its day comes; the tree itself is on the tab all December, growing.
  { date: "2026-12-25", title: { pt: "Árvore da torcida de dezembro", en: "December's crowd tree" }, tree: true },
]

/** The audience's milestones by count: a ladder each, up to the next one; the people's are dated on the timeline. */
export const COUNTS = {
  pessoas: [10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000],
  horas: [10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000],
}

/**
 * The voices on the form. "propria" is only for a recording: it plays as recorded. Each card shows an icon
 * (components/site/pix/voice-picker.tsx); `image` swaps it for public/pix/vozes/<id>.webp, for art Luan has the rights to.
 */
export const VOICES: { id: string; name: string; note?: { pt: string; en: string }; text: boolean; recording: boolean; image?: boolean }[] = [
  { id: "propria", name: "Minha voz", note: { pt: "como você gravou", en: "as you recorded it" }, text: false, recording: true },
  { id: "antonio", name: "Antônio", note: { pt: "voz neutra", en: "plain voice" }, text: true, recording: false },
  { id: "francisca", name: "Francisca", note: { pt: "voz neutra", en: "plain voice" }, text: true, recording: false },
  { id: "galvao", name: "Galvão Bueno", text: true, recording: true },
  { id: "bob", name: "Bob Esponja", text: true, recording: true },
  { id: "patrick", name: "Patrick", text: true, recording: true },
  { id: "lula", name: "Lula Molusco", text: true, recording: true },
  { id: "madruga", name: "Seu Madruga", text: true, recording: true },
  { id: "chaves", name: "Chaves", text: true, recording: true },
  { id: "silvio", name: "Silvio Santos", text: true, recording: true },
  { id: "faustao", name: "Faustão", text: true, recording: true },
  { id: "picapau", name: "Pica-Pau", text: true, recording: true },
  { id: "goku", name: "Goku", text: true, recording: true },
  { id: "cid", name: "Cid Moreira", text: true, recording: true },
  { id: "datena", name: "Datena", text: true, recording: true },
]

/** The line each voice's sample says. */
export const SAMPLE = "Fulano mandou cinco reais. Que jogada, Luan! Manda mais uma dessas."
