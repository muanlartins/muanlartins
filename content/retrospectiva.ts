/**
 * The Retrospectiva's copy (/retrospectiva, /retrospectiva/<login>): a draft for Luan, who has the last word. The
 * channel exists only on the Portuguese site, so it's Portuguese only. "{x}" are filled in by the page.
 */

/** Its year. */
export const ANO = 2026

/**
 * Whether it's out: yes since 2026-12-27 (Luan). While false the pages say "em breve",
 * nothing links them and search engines are kept off; `?previa` on the address, or signing in as the channel, shows it.
 */
export const ABERTA = true

/**
 * Whether its numbers are the ones kept in public/retrospectiva-2026/ rather than read live: set by
 * scripts/congelar_retrospectiva.mjs once the year is over.
 */
export const CONGELADA: boolean = false

export const retrospectiva = {
  title: `Retrospectiva ${ANO}`,
  description: "O seu ano na torcida: suas lives, horas, Σ, duelos e corridas.",
  /** /retrospectiva/<login>'s description, for links shared. */
  of: "O ano de {login} na torcida do muanlartins.",
  soon: `A Retrospectiva ${ANO} sai numa live de dezembro.`,
  signIn: "Entrar com a Twitch",
  signInWhy: "Pra abrir a sua. Sem entrar, dá pra ver a de qualquer pessoa pelo nome na Twitch.",
  someone: "Nome na Twitch",
  see: "Ver",
  opening: "Abrindo a sua…",
  loading: "Juntando o seu ano…",
  loadError: "Não deu pra carregar o seu ano.",
  notLogin: "Esse não é um nome da Twitch.",
  player: {
    previous: "Tela anterior",
    next: "Próxima tela",
    pause: "Pausar",
    play: "Continuar",
    /** "{n}" of "{total}". */
    step: "Tela {n} de {total}",
  },
  /** Where someone stands among the crowd (pecas.tsx's `Posicao`). */
  place: { podium: "{n}º lugar", top: "Top", of: "{n}º de {total}", you: "você" },
  slides: {
    intro: { eyebrow: "Retrospectiva", title: "O ano de {login} na torcida", line: "Antes do seu, o ano do canal." },
    lives: { eyebrow: `O canal em ${ANO}`, unit: "lives", hours: "{n} horas no ar", games: "O que rolou" },
    ranked: {
      eyebrow: "Nas ranqueadas",
      climb: "pontos no {mode}",
      matches: "partidas",
      wins: "vitórias",
      rate: "de vitórias",
      points: "{n} pontos",
      peak: "Melhor marca: {n} pontos",
      museum: "{n} obras no Museu",
    },
    crowd: { eyebrow: "A torcida", unit: "pessoas na arquibancada", you: "A dourada é você.", duels: "duelos de bolinha", races: "corridas" },
    since: { eyebrow: "Agora é com você", title: "Na torcida desde", start: "Na torcida desde o começo", lives: "{n} lives comigo" },
    hours: {
      eyebrow: "Tempo de live",
      unit: "horas comigo",
      top: "dos que mais assistiram",
      first: "Ninguém assistiu mais que você",
      longest: "Sua maior live: {n} em {date}",
      /** Hours as Rocket League matches of five minutes. */
      matches: "Dava pra jogar {n} partidas de Rocket League",
    },
    streak: { eyebrow: "Sequência", unit: "lives seguidas", line: "Seu recorde sem perder uma.", now: "Agora você está em {n}." },
    sigma: { eyebrow: "Σ, os pontos do site", unit: "Σ", top: "da torcida em Σ", first: "Ninguém tem mais Σ que você" },
    duels: { eyebrow: "Duelo de bolinhas", unit: "vitórias", line: "em {n} duelos", won: "venceu", lost: "perdeu", weapon: "Sua arma", top: "dos duelistas", first: "Ninguém venceu mais duelos" },
    races: { eyebrow: "Corrida de bolinhas", unit: "corridas", wins: "vitórias", podiums: "pódios", best: "melhor lugar", top: "dos corredores", first: "Ninguém ganhou mais corridas" },
    moments: { eyebrow: "Momentos", dedications: "gols dedicados a você", ideas: "ideias suas no roadmap", matches: "partidas comigo" },
    none: { title: "Ainda não te vi numa live", line: "A arquibancada tem lugar pra você." },
    end: {
      eyebrow: `Retrospectiva ${ANO}`,
      thanks: "Valeu demais por esse ano!",
      /** The highlights' chips: "Top 5% em horas", "1º em Σ". */
      in: { hours: "em horas", sigma: "em Σ", duels: "nos duelos", races: "nas corridas" },
      download: "Baixar imagem",
      share: "Compartilhar",
      page: "Ver a página",
      again: "Ver de novo",
      making: "Fazendo a imagem…",
      failed: "Não deu pra fazer a imagem. Tenta de novo.",
    },
  },
  /** The share image's labels. */
  card: { hours: "horas", lives: "lives", streak: "seguidas", sigma: "Σ", duels: "vitórias em duelos", races: "corridas", site: "muanlartins.com.br/retrospectiva" },
}
