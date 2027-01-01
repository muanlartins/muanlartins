// The resolve hook lives.test.mjs installs: the @aws-sdk packages index.mjs imports resolve to dynamo.mjs, in memory.

const FALSO = new URL("./dynamo.mjs", import.meta.url).href
const PACOTES = new Set(["@aws-sdk/client-dynamodb", "@aws-sdk/lib-dynamodb"])

export async function resolve(especificador, contexto, proximo) {
  if (especificador === "@aws-sdk/client-s3") return { url: new URL("./s3.mjs", import.meta.url).href, shortCircuit: true }
  if (PACOTES.has(especificador)) return { url: FALSO, shortCircuit: true }
  return proximo(especificador, contexto)
}
