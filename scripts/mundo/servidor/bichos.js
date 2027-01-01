// The pets one may have and their coats: the same as bancada/bichos.js, whose reserved ones (Zosia and Lumi) aren't here.
export const BICHOS = {
  gato: ["laranja", "preto", "cinza", "branco"],
  cachorro: ["caramelo", "malhado", "chocolate"],
  nuvelo: ["dia", "tarde", "noite"],
  dragao: ["anil", "menta", "cereja"],
}
/** "gato/laranja", or "" for none. */
export const bichoVale = (b) => { if (b === "") return true; const [tipo, pelo, sobra] = typeof b === "string" ? b.split("/") : []; return sobra === undefined && Object.hasOwn(BICHOS, tipo ?? "") && BICHOS[tipo].includes(pelo) }
