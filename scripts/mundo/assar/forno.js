// Where somebody's light body is kept: a file named after what they look like, so a change of clothes is another file and
// two people dressed alike share one. The page asks for it and the oven (forno.mjs) bakes what isn't there yet.

/** Goes up when the baker, the kit or the format changes what comes out: everybody is baked again. */
export const FORNADA = 1
/** A look (K1:…, KP:login or a ready one's id) → its file's name. */
export function nomeDe(ref) {
  let a = 0xdeadbeef ^ FORNADA, b = 0x41c6ce57 ^ FORNADA
  for (let i = 0; i < ref.length; i++) { const c = ref.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677) }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909)
  return FORNADA + "-" + (4294967296 * (2097151 & b) + (a >>> 0)).toString(36).padStart(11, "0")
}
export const enderecoDe = (ref) => `/gente/${nomeDe(ref)}.mundo?de=${encodeURIComponent(ref)}`
