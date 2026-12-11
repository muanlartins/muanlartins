// DynamoDB in memory for the Σ API's tests (lives.test.mjs): what index.mjs's POST /presenca and the lives' routes use,
// BatchGet, Scan and Update with their expressions, including what DynamoDB refuses that matters there: setting a key
// in a map that isn't there is a ValidationException. ganchos.mjs points @aws-sdk's packages here. Not in the zip.

export const tabela = (globalThis.__sigmaLocal ??= { itens: new Map(), falhar: null })

const copia = (x) => (x instanceof Set ? new Set(x) : x === undefined ? undefined : structuredClone(x))
function erro(nome, mensagem) {
  const e = new Error(mensagem)
  e.name = nome
  return e
}

// --- Paths and operands ----------------------------------------------------------------------------------
const partes = (texto, nomes) =>
  texto
    .trim()
    .split(".")
    .map((p) => (p.startsWith("#") ? nomes[p] : p))
function pegar(item, caminho) {
  let v = item
  for (const p of caminho) v = v == null ? undefined : v[p]
  return v
}
function por(item, caminho, valor) {
  let alvo = item
  for (const p of caminho.slice(0, -1)) {
    if (alvo[p] === undefined || typeof alvo[p] !== "object" || alvo[p] instanceof Set)
      throw erro("ValidationException", "The document path provided in the update expression is invalid for update")
    alvo = alvo[p]
  }
  alvo[caminho.at(-1)] = valor
}
// Splits on commas outside parentheses.
function itensDe(texto) {
  const out = []
  let nivel = 0
  let atual = ""
  for (const c of texto) {
    if (c === "(") nivel++
    if (c === ")") nivel--
    if (c === "," && !nivel) {
      out.push(atual)
      atual = ""
    } else atual += c
  }
  if (atual.trim()) out.push(atual)
  return out.map((s) => s.trim())
}
function operando(texto, item, nomes, valores) {
  texto = texto.trim()
  const f = texto.match(/^if_not_exists\((.+)\)$/)
  if (f) {
    const [caminho, alternativa] = itensDe(f[1])
    const v = pegar(item, partes(caminho, nomes))
    return v === undefined ? operando(alternativa, item, nomes, valores) : copia(v)
  }
  if (texto.startsWith(":")) {
    if (!(texto in valores)) throw erro("ValidationException", `missing value ${texto}`)
    return copia(valores[texto])
  }
  const v = pegar(item, partes(texto, nomes))
  if (v === undefined) throw erro("ValidationException", "The provided expression refers to an attribute that does not exist in the item")
  return copia(v)
}
function valor(texto, item, nomes, valores) {
  const m = texto.match(/^(.*\))\s*([+-])\s*(.+)$/) || texto.match(/^([^+-]+?)\s*([+-])\s*(.+)$/)
  if (!m) return operando(texto, item, nomes, valores)
  const a = operando(m[1], item, nomes, valores)
  const b = operando(m[3], item, nomes, valores)
  return m[2] === "+" ? a + b : a - b
}

function atualizar(item, expressao, nomes = {}, valores = {}) {
  const clausulas = expressao.split(/\b(SET|ADD|DELETE|REMOVE)\b/).filter((s) => s.trim())
  // As DynamoDB: one path in two clauses is refused.
  const caminhos = []
  for (let k = 0; k < clausulas.length; k += 2)
    for (const parte of itensDe(clausulas[k + 1])) caminhos.push(partes(parte.split(/[\s=]/)[0], nomes).join("."))
  if (new Set(caminhos).size !== caminhos.length) throw erro("ValidationException", "Two document paths overlap with each other")
  for (let k = 0; k < clausulas.length; k += 2) {
    const tipo = clausulas[k]
    for (const parte of itensDe(clausulas[k + 1])) {
      if (tipo === "SET") {
        const i = parte.indexOf("=")
        const v = valor(parte.slice(i + 1).trim(), item, nomes, valores)
        por(item, partes(parte.slice(0, i), nomes), v)
      } else if (tipo === "ADD") {
        const [caminhoTexto, chave] = parte.split(/\s+/)
        const caminho = partes(caminhoTexto, nomes)
        const atual = pegar(item, caminho)
        const mais = valores[chave]
        if (mais instanceof Set) por(item, caminho, new Set([...(atual ?? []), ...mais]))
        else por(item, caminho, (atual ?? 0) + mais)
      } else if (tipo === "DELETE") {
        const [caminhoTexto, chave] = parte.split(/\s+/)
        const caminho = partes(caminhoTexto, nomes)
        const resto = new Set([...(pegar(item, caminho) ?? [])].filter((x) => !valores[chave].has(x)))
        if (resto.size) por(item, caminho, resto)
        else delete pegar(item, caminho.slice(0, -1))?.[caminho.at(-1)]
      } else for (const c of itensDe(clausulas[k + 1])) delete pegar(item, partes(c, nomes).slice(0, -1))?.[partes(c, nomes).at(-1)]
    }
  }
}

// Conditions: "a OR b", each attribute_not_exists(x) / attribute_exists(x) / x < :v / x = :v.
function condicao(expressao, item, nomes = {}, valores = {}) {
  return expressao.split(/\bOR\b/).some((ramo) =>
    ramo.split(/\bAND\b/).every((t) => {
      t = t.trim()
      let m = t.match(/^attribute_(not_)?exists\((.+)\)$/)
      if (m) return (pegar(item, partes(m[2], nomes)) === undefined) === !!m[1]
      m = t.match(/^(.+?)\s*(<=|>=|<|>|=)\s*(:\w+)$/)
      if (!m) throw new Error(`condição não entendida: ${t}`)
      const a = pegar(item, partes(m[1], nomes))
      const b = valores[m[3]]
      if (a === undefined) return false
      return { "<": a < b, ">": a > b, "<=": a <= b, ">=": a >= b, "=": a === b }[m[2]]
    }),
  )
}

// --- The SDK's shapes ------------------------------------------------------------------------------------
class Comando {
  constructor(input) {
    this.input = input
  }
}
export class BatchGetCommand extends Comando {}
export class ScanCommand extends Comando {}
export class UpdateCommand extends Comando {}
export class GetCommand extends Comando {}
export class PutCommand extends Comando {}
export class TransactWriteCommand extends Comando {}
export class DynamoDBClient {}

const cliente = {
  async send(c) {
    const i = c.input
    if (c instanceof BatchGetCommand) {
      const [nome, { Keys }] = Object.entries(i.RequestItems)[0]
      if (Keys.length > 100) throw erro("ValidationException", "Too many items requested for the BatchGetItem call")
      return { Responses: { [nome]: Keys.map((k) => copia(tabela.itens.get(k.login))).filter(Boolean) } }
    }
    if (c instanceof ScanCommand) {
      let itens = [...tabela.itens.values()].map(copia)
      if (i.FilterExpression) itens = itens.filter((x) => condicao(i.FilterExpression, x, i.ExpressionAttributeNames, i.ExpressionAttributeValues))
      return { Items: itens }
    }
    if (c instanceof UpdateCommand) {
      tabela.falhar?.(i)
      const antes = tabela.itens.get(i.Key.login)
      if (i.ConditionExpression && !condicao(i.ConditionExpression, antes, i.ExpressionAttributeNames, i.ExpressionAttributeValues))
        throw erro("ConditionalCheckFailedException", "The conditional request failed")
      const item = copia(antes) ?? { ...i.Key }
      atualizar(item, i.UpdateExpression, i.ExpressionAttributeNames, i.ExpressionAttributeValues)
      tabela.itens.set(i.Key.login, item)
      return {}
    }
    // Updates only, all or none.
    if (c instanceof TransactWriteCommand) {
      const us = i.TransactItems.map((t) => t.Update)
      for (const u of us)
        if (u.ConditionExpression && !condicao(u.ConditionExpression, tabela.itens.get(u.Key.login), u.ExpressionAttributeNames, u.ExpressionAttributeValues))
          throw erro("TransactionCanceledException", "Transaction cancelled, please refer cancellation reasons for specific reasons [ConditionalCheckFailed]")
      const novos = us.map((u) => {
        const item = copia(tabela.itens.get(u.Key.login)) ?? { ...u.Key }
        atualizar(item, u.UpdateExpression, u.ExpressionAttributeNames, u.ExpressionAttributeValues)
        return item
      })
      for (const item of novos) tabela.itens.set(item.login, item)
      return {}
    }
    throw new Error(`comando sem falso: ${c.constructor.name}`)
  },
}
export const DynamoDBDocumentClient = { from: () => cliente }
