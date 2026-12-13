// The Cinema's sessions (Luan, 2026-12-12: "um 'cinema' pra visualização de algum conteúdo, uma cena fixa, que a gente
// pode customizar pra quando houver conteúdos especiais a serem assistidos"). Each is what the room looks like for one
// kind of content: its title on the marquee and on the poster, its colours (the screen's light on the audience, the
// poster's accents), what plays on the screen by default, the tape (fitas/fitas.js) that plays before it, and the
// poster's panel (cinema/painel-<painel>.js) under the camera.
//
// conteudo: { tipo, valor }
//   twitch   a channel's live (valor: the channel)
//   youtube  a video (valor: its id or its address)
//   video    a file the browser plays (valor: its address)
//   pagina   any page (valor: its address)
//   obs      his own browser: the screen is left see-through over "Cinema · Janela", Brave's window captured under the
//            page, which the Sala dock's Cinema tab turns on (with Brave's sound, "Navegador") while it's the content
// The Sala dock's Cinema tab (cinema/painel.js) picks the session and can override its content for the session.
export const SESSOES = [
  {
    id: "livre",
    titulo: "Sessão livre",
    subtitulo: "Assistindo junto com o chat",
    cor: "#002fa7",
    detalhe: "#ffd166",
    // his browser (Luan, 2026-12-13: "achei que nas opções do painel teria esse modo 'livre'")
    conteudo: { tipo: "obs", valor: "" },
    fita: null,
    painel: null,
  },
  {
    id: "rlcs-final",
    titulo: "RLCS · Grande Final",
    subtitulo: "Club Kick-Off · Londres",
    // the official broadcast's blue, and RL's orange on the poster
    cor: "#1f5fff",
    detalhe: "#ff9a3c",
    conteudo: { tipo: "twitch", valor: "rocketleague" },
    fita: "rlcs-final",
    painel: "rlcs",
  },
]

export const sessaoPorId = (id) => SESSOES.find((s) => s.id === id) ?? SESSOES[0]
