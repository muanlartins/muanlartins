import assert from "node:assert/strict"
import { test } from "node:test"
import { assinar, handler } from "./index.mjs"

test("assinar: AWS's own SigV4 presigned-URL example", () => {
  const url = assinar({
    host: "examplebucket.s3.amazonaws.com",
    chave: "test.txt",
    regiao: "us-east-1",
    credenciais: { accessKeyId: "AKIAIOSFODNN7EXAMPLE", secretAccessKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY" },
    segundos: 86400,
    agora: new Date("2013-05-24T00:00:00Z"),
  })
  assert.equal(
    url,
    "https://examplebucket.s3.amazonaws.com/test.txt?X-Amz-Algorithm=AWS4-HMAC-SHA256" +
      "&X-Amz-Credential=AKIAIOSFODNN7EXAMPLE%2F20130524%2Fus-east-1%2Fs3%2Faws4_request" +
      "&X-Amz-Date=20130524T000000Z&X-Amz-Expires=86400&X-Amz-SignedHeaders=host" +
      "&X-Amz-Signature=aeeed9bbccd4d02ee5c0109b86d86835f995330da4c265957d157751f604d404",
  )
})

function falsos({ estados = ["IN_PROGRESS", "FINISHED"], feito = null } = {}) {
  const objetos = new Map(feito ? [["feitos/x.json", feito]] : [])
  const apagados = []
  const pedidos = []
  const respostas = [...estados]
  const env = {
    BUCKET: "b",
    TOKEN: "t",
    IG_USER: "17",
    AWS_REGION: "us-east-1",
    AWS_ACCESS_KEY_ID: "A",
    AWS_SECRET_ACCESS_KEY: "S",
  }
  const fetch = async (url, init = {}) => {
    pedidos.push({ url, init })
    const json = (corpo) => ({ ok: true, json: async () => corpo })
    if (url.endsWith("/17/media")) return json({ id: "C1" })
    if (url.includes("/C1?")) return json({ status_code: respostas.shift(), status: "" })
    if (url.endsWith("/17/media_publish")) return json({ id: "M1" })
    if (url.includes("/M1?")) return json({ permalink: "https://instagram.com/reel/x" })
    throw new Error("inesperado " + url)
  }
  const s3 = {
    ler: async (_b, k) => objetos.get(k) ?? null,
    gravar: async (_b, k, t) => void objetos.set(k, t),
    apagar: async (_b, k) => void apagados.push(k),
  }
  return { env, fetch, s3, esperar: async () => {}, agora: () => new Date("2026-12-12T21:00:00Z"), objetos, apagados, pedidos }
}

const evento = { slug: "x", video: "videos/x.mp4", capa: "videos/x.jpg", legenda: "Oi 🎉", ia: true }

test("handler: makes the container, waits, publishes, records and cleans up", async () => {
  const f = falsos()
  const r = await handler(evento, f)
  assert.equal(r.media_id, "M1")
  assert.equal(r.permalink, "https://instagram.com/reel/x")
  const criar = new URLSearchParams(f.pedidos[0].init.body)
  assert.equal(criar.get("media_type"), "REELS")
  assert.equal(criar.get("caption"), "Oi 🎉")
  assert.equal(criar.get("is_ai_generated"), "true")
  assert.match(criar.get("video_url"), /^https:\/\/b\.s3\.us-east-1\.amazonaws\.com\/videos\/x\.mp4\?X-Amz-/)
  assert.match(criar.get("cover_url"), /videos\/x\.jpg\?/)
  assert.equal(new URLSearchParams(f.pedidos.at(-2).init.body).get("creation_id"), "C1")
  assert.ok(f.objetos.has("feitos/x.json"))
  assert.deepEqual(f.apagados, ["videos/x.mp4", "videos/x.jpg", "erros/x.json"])
})

test("handler: a trial reel goes with its graduation and not to the feed", async () => {
  const f = falsos()
  await handler({ ...evento, teste: "SS_PERFORMANCE" }, f)
  const criar = new URLSearchParams(f.pedidos[0].init.body)
  assert.deepEqual(JSON.parse(criar.get("trial_params")), { graduation_strategy: "SS_PERFORMANCE" })
  assert.equal(criar.get("share_to_feed"), null)
})

test("handler: a rehearsal stops at the finished container", async () => {
  const f = falsos()
  const r = await handler({ ...evento, ensaio: true }, f)
  assert.deepEqual(r, { slug: "x", container: "C1", estado: "FINISHED" })
  assert.ok(!f.pedidos.some((p) => p.url.endsWith("media_publish")))
  assert.equal(f.objetos.size, 0)
  assert.deepEqual(f.apagados, [])
})

test("handler: a slug already published is not posted again", async () => {
  const f = falsos({ feito: JSON.stringify({ media_id: "M0" }) })
  const r = await handler(evento, f)
  assert.equal(r.media_id, "M0")
  assert.equal(f.pedidos.length, 0)
})

test("handler: a container in ERROR is recorded and thrown, nothing published", async () => {
  const f = falsos({ estados: ["ERROR"] })
  await assert.rejects(handler(evento, f), /container ERROR/)
  assert.ok(f.objetos.has("erros/x.json"))
  assert.ok(!f.pedidos.some((p) => p.url.endsWith("media_publish")))
})
