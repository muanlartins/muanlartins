// The Bomba (2027-01-01, an idea of Duolingo's, a viewer; Luan: "um controle só no painel… esse evento único", the soot
// at the end, the whole set taking part): the Efeitos dock's "Bomba nuclear" drops a cartoon nuclear bomb on his camera,
// once a click. It's one clock that several pages keep together, each drawing its part from `desde` (epoch ms, in the
// event), so nobody waits for anybody:
//
//   the dock (efeitos.html)   sends obs-browser's "muanlartins-bomba" { id, desde, caixa, cena }, or { cancelar: true }
//                             (`caixa`: the camera filters' box in the scene on the air, in the screen's pixels, null in
//                             a scene without the camera); in Jogo it puts the camera on the whole screen (the Lance
//                             ruim's layer) while the smoke covers it, and takes it back to its frame
//   chuva.html (on top of     tela.js: the siren, the bomb, the flash, the mushroom cloud, the smoke, the ash; som.js
//   every scene with Pix)     the sounds. It passes the event on to this site's pages through the storage they share
//                             ("bomba:agora"), which reaches the ones in iframes too
//   filtros.html              camera.js: his hair on end, the soot, the eyes blinking in the dark, over any filter
//   arquibancada3d.js         the stand ducks, peeks, and comes back singed with marks for the explosion
//   stream.js, gatas.js       every page's stage shakes with the blast; the cats startle
//
// T: ms from `desde` to each beat.
export const T = {
  cai: 3000, // the bomb comes into sight
  toca: 4400, // it lands on his head, and doesn't go off
  tique: 5100, // its light comes on
  explode: 5700,
  fumaca: 8000, // the cloud's smoke comes over the screen
  corte: 8350, // it covers all of it: the camera's zoom changes under it
  abre: 8750, // and it goes
  olhos: 9200, // in the camera only his eyes show in the dark
  sopro: 10900, // the smoke blown off: the soot and the hair
  volta: 14000, // the camera back to its frame
  placas: 14700, // the stand's marks
  limpa: 17700, // the soot falls off
  fim: 18600,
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
