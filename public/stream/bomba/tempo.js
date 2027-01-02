// The Bomba (2027-01-01, an idea of Duolingo's, a viewer; Luan: "um controle só no painel… esse evento único", the soot
// at the end, the whole set taking part): the Efeitos dock's "Bomba nuclear" drops a nuclear bomb on his camera,
// once a click. It's one clock that several pages keep together, each drawing its part from `desde` (epoch ms, in the
// event), so nobody waits for anybody:
//
//   the dock (efeitos.html)   sends obs-browser's "muanlartins-bomba" { id, desde, caixa, cena }, or { cancelar: true }
//                             (`caixa`: the camera filters' box in the scene on the air, in the screen's pixels, null in
//                             a scene without the camera); in Jogo it grows the camera to the whole screen (the Lance
//                             ruim's layer) before the bomb falls, and takes it back to its frame at the end
//   filtros.html              camera.js, over any filter: the bomb landing on his head and rocking there as he moves,
//                             the explosion rising behind him, its light on him, his hair blown up, the ash, the smoke
//                             out of his mouth when he opens it
//   chuva.html (on top of     tela.js: the siren, the flash, the dust that takes the whole screen, the ash in the air;
//   every scene with Pix)     som.js the sounds. It passes the event on to this site's pages through the storage they
//                             share ("bomba:agora"), which reaches the ones in iframes too
//   arquibancada3d.js         the stand sees it come, ducks, and comes back ashen with marks for the explosion
//   stream.js, gatas.js       every page's stage shakes with the blast; the cats startle
//
// The explosion and the dust are pictures rendered ahead (scripts/bomba/, midia/, quadros.js).
//
// T: ms from `desde` to each beat.
export const T = {
  aproxima: 1700, // the camera grows to the whole screen, until `cheia`
  cheia: 2300,
  cai: 2600, // the bomb comes into sight
  toca: 3250, // it lands on his head, and doesn't go off
  deita: 3900, // it has tipped over and rocks there
  conta: 4500, // its counter wakes: 3, and one less every `passo`
  passo: 800,
  zero: 6900, // 00, a long beep, and nothing
  explode: 7900,
  poeira: 11000, // the dust wall leaves the horizon
  coberto: 11850, // it covers everything
  abre: 12350, // it starts to open: him with the hair and the ash
  volta: 17000, // the camera back to its frame
  placas: 17900, // the stand's marks
  limpa: 20400, // the ash falls off
  fim: 21600,
}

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
