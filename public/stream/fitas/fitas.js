// The Cinema's tapes (fitas): motion-design presentations made for a special session, played on the Cinema scene's
// screen before (or between) the content, like putting in a different tape. Each is a page under fitas/ built on the
// kit (fitas/kit/motor.js: the pace, the boost gauge, the 45° wipe, the sounds and the music), driven by the Cinema
// dock through the sources' shared storage (fita:comando, fita:estado) and by its frame (postMessage).
// url is relative to public/stream/. cor/detalhe tint the room while it plays.
export const FITAS = [
  {
    id: "rlcs-final",
    nome: "RLCS · Grande Final",
    descricao: "Os dois finalistas do Kick-Off: a chave até a final, cada jogador com os números do evento e os líderes",
    url: "fitas/rlcs.html?serie=final",
    cor: "#002fa7",
    detalhe: "#ffd166",
  },
]

export const fitaPorId = (id) => FITAS.find((f) => f.id === id) ?? null
