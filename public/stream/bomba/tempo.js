// The Bomba (2027-01-01, an idea of Duolingo's, a viewer; Luan: "um controle só no painel… esse evento único", the soot
// at the end, the whole set taking part). Since 2027-01-02 it happens in his camera's own frame, small as it is, with the
// game going on (Luan: "poderia ser com a câmera pequenininha mesmo sem muito mistério"), and its timing is his: the
// Efeitos dock's "Bomba nuclear" drops it on his head, where it counts down, fails, and stays for as long as he likes;
// the second click blows it up. Two moments on one clock that several pages keep, each drawing its part, so nobody waits
// for anybody:
//
//   the dock (efeitos.html)   sends obs-browser's "muanlartins-bomba": { preparar } (the camera opens and finds his face,
//                             and answers with filtros.html's `sinal` "pronto"), { id, desde, caixa, cena } as it falls,
//                             the same with `explode` on the second click, or { cancelar: true }. `desde` and `explode`
//                             are epoch ms; `caixa` is the camera's box in the scene on the air, in the screen's pixels
//   filtros.html              camera.js, over any filter: the bomb landing on his head and rocking there as he moves,
//                             the explosion rising behind him, its light on him, his hair blown up, the ash, the smoke
//                             out of his mouth when he opens it
//   chuva.html (on top of     tela.js: the flash and the dust in the camera's frame, the dust spilling out of it over
//   every scene with Pix)     the stand (never over the game); som.js the sounds. It passes the event on to this site's
//                             pages through the storage they share ("bomba:agora"), which reaches the ones in iframes too
//   arquibancada3d.js         the stand ducks, laughs when it fails, keeps an eye on it, ducks again, and comes back ashen
//                             with marks for the explosion
//   stream.js, gatas.js       every page's stage shakes a little with the blast; the cats startle
//
// The explosion and the dust are pictures rendered ahead (scripts/bomba/, midia/, quadros.js).
//
// T: ms on that clock. Up to `explode` it runs from `desde`, and waits just short of it until the second click, from
// when it runs on (`relogio`).
export const T = {
  cai: 450, // the bomb comes into sight, whistling since 0
  toca: 1100, // it lands on his head, and doesn't go off
  deita: 1750, // it has tipped over and rocks there; from here on it can be blown up
  conta: 2250, // its counter wakes: 3, and one less every `passo`
  passo: 650,
  zero: 4200, // 00, a long beep, and nothing
  espera: 6200, // the stand is back to its life, with an eye on it
  explode: 10000, // the second click, whenever it comes
  poeira: 12000, // the dust wall leaves the horizon
  coberto: 12550, // it covers his camera, and goes out of it over the stand
  abre: 12900, // it starts to open: him with the hair and the ash
  volta: 13700, // the stand comes up
  placas: 15300, // the stand's marks
  espana: 19000, // the stand shakes the ash off
  calma: 20200, // and is back to its life; he goes on as he is
  limpa: 33500, // his ash falls off
  fim: 34700,
}

/** Where an event is on the clock now, and since how long the page has had it (the bomb's own rocking never waits). */
export const relogio = ({ desde, explode }, agora = Date.now()) =>
  explode && agora >= explode ? T.explode + (agora - explode) : Math.min(agora - desde, T.explode - 1)

const entre = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x))
/** 0 to 1 as t goes from a to b, eased at both ends. */
export const suave = (t, a, b) => {
  const u = entre((t - a) / (b - a))
  return u * u * (3 - 2 * u)
}
/** The same, going a little past 1 before it settles. */
export const mola = (t, a, b) => {
  const u = entre((t - a) / (b - a)) - 1
  return 1 + 2.4 * u * u * u + 1.4 * u * u
}
/** A number from 0 to 1 that's always the same for the same n. */
export const acaso = (n) => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453
  return x - Math.floor(x)
}
