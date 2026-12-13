// Publishes one reel on Instagram at the time it was scheduled for. Meta's API publishes a reel but can't schedule
// one on Instagram (only the Facebook Page's reels take a `scheduled_publish_time`), so scripts/instagram.py uploads
// the video and its cover to this stack's bucket and makes an EventBridge Scheduler one-off that invokes this
// function at the reel's `publish_at` with { slug, video, capa, legenda, ia, teste }. Here: presign the two objects for an
// hour, make the REELS container from them (Meta fetches the URLs), wait for it to finish processing, publish, write
// feitos/<slug>.json (media id, permalink), delete the files. A second invocation for the same slug (Lambda's own
// async retries, the schedule's) finds feitos/<slug>.json and stops, so a reel is never posted twice. A failure
// writes erros/<slug>.json and throws; `instagram.py listar` shows both. The token (a system user's, never expires)
// and the Instagram account's id come in the environment, set by `instagram.py implantar`.

import { createHash, createHmac } from "node:crypto"

const GRAPH = "https://graph.facebook.com/v24.0"

const sha256 = (dado) => createHash("sha256").update(dado).digest("hex")
const hmac = (chave, dado) => createHmac("sha256", chave).update(dado).digest()
// RFC 3986, as SigV4 wants it (encodeURIComponent leaves !'()* alone).
const codificar = (texto) =>
  encodeURIComponent(texto).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase())

/** A presigned GET URL for an S3 object (SigV4, query string), so Meta can fetch a private file for a while. */
export function assinar({ host, chave, regiao, credenciais, segundos = 3600, agora = new Date() }) {
  const amzData = agora.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "")
  const dia = amzData.slice(0, 8)
  const escopo = `${dia}/${regiao}/s3/aws4_request`
  const params = {
    "X-Amz-Algorithm": "AWS4-HMAC-SHA256",
    "X-Amz-Credential": `${credenciais.accessKeyId}/${escopo}`,
    "X-Amz-Date": amzData,
    "X-Amz-Expires": String(segundos),
    "X-Amz-SignedHeaders": "host",
  }
  if (credenciais.sessionToken) params["X-Amz-Security-Token"] = credenciais.sessionToken
  const consulta = Object.keys(params)
    .sort()
    .map((k) => `${codificar(k)}=${codificar(params[k])}`)
    .join("&")
  const caminho = "/" + chave.split("/").map(codificar).join("/")
  const pedido = ["GET", caminho, consulta, `host:${host}`, "", "host", "UNSIGNED-PAYLOAD"].join("\n")
  const texto = ["AWS4-HMAC-SHA256", amzData, escopo, sha256(pedido)].join("\n")
  let k = hmac("AWS4" + credenciais.secretAccessKey, dia)
  for (const parte of [regiao, "s3", "aws4_request"]) k = hmac(k, parte)
  const assinatura = createHmac("sha256", k).update(texto).digest("hex")
  return `https://${host}${caminho}?${consulta}&X-Amz-Signature=${assinatura}`
}

async function graph(fetchar, caminho, { metodo = "GET", campos = {}, token }) {
  const corpo = new URLSearchParams({ ...campos, access_token: token })
  const url = metodo === "GET" ? `${GRAPH}${caminho}?${corpo}` : `${GRAPH}${caminho}`
  const r = await fetchar(url, metodo === "GET" ? {} : { method: metodo, body: corpo })
  const json = await r.json()
  if (!r.ok || json.error) throw new Error(`Graph ${caminho}: ${JSON.stringify(json.error ?? json)}`)
  return json
}

/** The S3 calls this needs, over the runtime's SDK; tests pass their own. */
async function s3Padrao() {
  const { S3Client, GetObjectCommand, PutObjectCommand, DeleteObjectCommand } = await import("@aws-sdk/client-s3")
  const c = new S3Client({})
  return {
    async ler(bucket, chave) {
      try {
        const r = await c.send(new GetObjectCommand({ Bucket: bucket, Key: chave }))
        return await r.Body.transformToString()
      } catch (e) {
        if (e.name === "NoSuchKey") return null
        throw e
      }
    },
    gravar: (bucket, chave, texto) =>
      c.send(new PutObjectCommand({ Bucket: bucket, Key: chave, Body: texto, ContentType: "application/json" })),
    apagar: (bucket, chave) => c.send(new DeleteObjectCommand({ Bucket: bucket, Key: chave })),
  }
}

export async function handler(evento, deps = {}) {
  const env = deps.env ?? process.env
  const fetchar = deps.fetch ?? fetch
  const esperar = deps.esperar ?? ((ms) => new Promise((r) => setTimeout(r, ms)))
  const s3 = deps.s3 ?? (await s3Padrao())
  const agora = deps.agora ?? (() => new Date())
  const { slug, video, capa, legenda, ia, teste } = evento
  const bucket = env.BUCKET
  const token = env.TOKEN
  const ig = env.IG_USER

  const feito = await s3.ler(bucket, `feitos/${slug}.json`)
  if (feito) {
    console.log(`${slug}: já publicado`, feito)
    return JSON.parse(feito)
  }
  try {
    const host = `${bucket}.s3.${env.AWS_REGION}.amazonaws.com`
    const credenciais = {
      accessKeyId: env.AWS_ACCESS_KEY_ID,
      secretAccessKey: env.AWS_SECRET_ACCESS_KEY,
      sessionToken: env.AWS_SESSION_TOKEN,
    }
    const url = (chave) => assinar({ host, chave, regiao: env.AWS_REGION, credenciais, agora: agora() })
    const campos = { media_type: "REELS", video_url: url(video), caption: legenda, share_to_feed: "true" }
    if (capa) campos.cover_url = url(capa)
    if (ia) campos.is_ai_generated = "true"
    // A trial reel (Luan, 2026-12-13: two hooks of one reel, to see which holds more people) goes first to
    // non-followers only; SS_PERFORMANCE shares it with the followers by itself if it does well, MANUAL waits for the app.
    if (teste) {
      campos.trial_params = JSON.stringify({ graduation_strategy: teste })
      delete campos.share_to_feed
    }
    const { id: container } = await graph(fetchar, `/${ig}/media`, { metodo: "POST", campos, token })

    // Meta processes the video on its side: a reel of a minute or two takes about a minute.
    let estado = ""
    for (let i = 0; i < 80; i++) {
      await esperar(10_000)
      const s = await graph(fetchar, `/${container}`, { campos: { fields: "status_code,status" }, token })
      estado = s.status_code
      if (estado === "FINISHED") break
      if (estado === "ERROR" || estado === "EXPIRED") throw new Error(`container ${estado}: ${s.status}`)
    }
    if (estado !== "FINISHED") throw new Error(`container ainda ${estado} depois de ~13 min`)
    // `instagram.py ensaiar`: everything up to a finished container (Meta fetched and took the files), nothing
    // posted. An unpublished container expires by itself in 24 h.
    if (evento.ensaio) return { slug, container, estado }

    const { id } = await graph(fetchar, `/${ig}/media_publish`, { metodo: "POST", campos: { creation_id: container }, token })
    let permalink = null
    try {
      permalink = (await graph(fetchar, `/${id}`, { campos: { fields: "permalink" }, token })).permalink
    } catch (e) {
      console.log(`${slug}: publicado, sem permalink`, e.message)
    }
    const resultado = { slug, media_id: id, permalink, em: agora().toISOString() }
    await s3.gravar(bucket, `feitos/${slug}.json`, JSON.stringify(resultado))
    for (const chave of [video, capa].filter(Boolean)) await s3.apagar(bucket, chave)
    await s3.apagar(bucket, `erros/${slug}.json`).catch(() => {})
    console.log(`${slug}: publicado`, resultado)
    return resultado
  } catch (e) {
    await s3.gravar(bucket, `erros/${slug}.json`, JSON.stringify({ slug, erro: e.message, em: agora().toISOString() }))
    throw e
  }
}
