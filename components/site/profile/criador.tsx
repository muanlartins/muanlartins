"use client"

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import css from "@/components/site/profile/fan-editor.module.css"
import { Cabeca } from "@/components/site/profile/fan-editor-controls"
import { FreeSwatch, Swatch } from "@/components/site/profile/swatches"
import { Button, Choice, Input, TabPanel, Tabs } from "@/components/site/ui"
import { cn } from "@/lib/utils"
import { ESPECIAIS, NOMES, UNIVERSOS, receitaDoPronto, receitaPadraoDe } from "@/public/stream/torcedor3d/elenco.js"
import * as R from "@/public/stream/torcedor3d/receita.js"

// TODO(Luan): every line of copy here is a draft.

type Usada = { id: string; cores: string[] }
/** receita.js's recipe, as normalizar returns it (its file has the whole format). */
type Receita = {
  v: number
  pele: string
  corpo: Record<"feminino" | "forte" | "cheinho" | "altura" | "cabeca" | "barriga" | "quadril" | "pernas" | "compacto", number>
  rosto: Record<string, string | number> & { marcas: string[]; corOlhos: string; corSobrancelha: string }
  pecas: Partial<Record<string, Usada>>
  gorroAutomatico?: boolean
  livre: PecaLivre[]
}
type PecaLivre = { forma: string; osso: string; pos: number[]; rot: number[]; esc: number[]; cor: string; espelho: boolean }
type Peca = { id: string; slot: string; nome?: string; cores?: string[]; estilo?: string; encaixe?: string | { ponto: string; ocupa?: string[] } }
type Opcao = { id: string; nome?: string; padrao?: boolean }
/** A ready-made look (scripts/criador/estilos.py): its clothes and props, in their colours. */
type Estilo = { id: string; nome: string; manter?: string[]; pecas: Record<string, Usada> }
type Catalogo = { mascaras?: Record<string, { cobreCabelo: boolean }>; pecas: Peca[]; rosto: Record<string, Opcao[]>; estilos?: Estilo[]; bases?: { id: string; nome: string; universo?: string; receita: Partial<Receita> }[] }
// receita.js is plain JS: its functions typed once here
const normalizar = R.normalizar as unknown as (r: unknown, catalogo?: Catalogo | null) => Receita
const receitaPadrao = R.receitaPadrao as unknown as (login: string, catalogo: Catalogo) => Receita
const receitaDoCodigo = R.receitaDoCodigo as unknown as (t: string) => Receita | null
const codigoDe = R.codigoDe as unknown as (r: Receita) => string
const tiradosPor = R.tiradosPor as unknown as (pecas: Receita["pecas"], slot: string, def: Peca | undefined, porId: Map<string, Peca>) => string[]
const FAIXAS = R.FAIXAS as unknown as { corpo: Record<string, [number, number]>; rosto: Record<string, [number, number]> }
const { CABELOS, CALCAS, CAMADAS_DO_ROSTO, OLHOS, PELES, ROUPAS } = R
const SLOTS_DE_ADERECO = R.SLOTS_DE_ADERECO as string[]
const cabeNoSlot = R.cabeNoSlot as unknown as (def: Peca, slot: string) => boolean
type Evento = "reacaoGol" | "reacaoTitulo" | "chegada"
const REACOES = [
  { campo: "reacaoGol", titulo: "Quando o gol é pra você", grupo: "Comemoração do gol", padrao: "comemora" },
  { campo: "reacaoTitulo", titulo: "Depois de levantar a taça", grupo: "Comemoração do título", padrao: "champanhe" },
] as const
/** The ways into the stand's VIP box (public/stream/camarote.js's CHEGADAS), the first the default. */
const CHEGADAS = [
  { id: "helicoptero", rotulo: "Helicóptero", foto: "heli-0" },
  { id: "limusine", rotulo: "Limusine", foto: "limo-0" },
  { id: "tapete", rotulo: "Tapete vermelho", foto: null },
  { id: "paraquedas", rotulo: "Paraquedas", foto: "paraquedas" },
] as const
type Acao = { nome: string; rotulo: string }
type Palco = { acoes: Acao[]; trocar(ref: string, o?: { cor?: string }): Promise<boolean>; tocar(acao: string): void; descartar(): void }
type Aba = "corpo" | "rosto" | "cabelo" | "roupa" | "aderecos" | "livre" | "estilos" | "live"
/** The creator's kit on the site (kit.js's default folder; publicar_personagens.py kit ships it). */
const KIT = "/personagens/kit"

const ABAS: { id: Aba; label: string }[] = [
  { id: "corpo", label: "Corpo" },
  { id: "rosto", label: "Rosto" },
  { id: "cabelo", label: "Cabelo" },
  { id: "roupa", label: "Roupa" },
  { id: "aderecos", label: "Adereços" },
  { id: "livre", label: "Livre" },
  { id: "live", label: "Na live" },
  { id: "estilos", label: "Estilos" },
]
const CAMADA_NOME: Record<string, string> = { olhos: "Olhos", iris: "Íris", sobrancelha: "Sobrancelha", cilios: "Cílios", nariz: "Nariz", boca: "Boca" }
const ROUPA_NOME: Record<string, string> = { cima: "Parte de cima", baixo: "Parte de baixo", pes: "Calçado" }
// TODO(Luan): the names of the new slots are drafts (a slot shows only once the catalogue has a part for it)
const ADERECO_NOME: Record<string, string> = {
  chapeu: "Na cabeça", oculos: "Óculos", face: "No rosto", orelhas: "Nas orelhas", brincos: "Brincos", pescoco: "No pescoço", costas: "Nas costas", mao: "Na mão",
  mao2: "Na outra mão", peito: "No peito", cintura: "Na cintura", ombro: "No ombro",
}
const COR_NOME = ["Cor", "Detalhe", "Outro detalhe"]
/** What a style puts on: the clothes and every prop (one it has none for comes off). */
const SLOTS_DO_ESTILO = ["cima", "baixo", "pes", ...SLOTS_DE_ADERECO]
const CORPO: [keyof Receita["corpo"], string][] = [["feminino", "Feminino"], ["forte", "Forte"], ["cheinho", "Volume geral"], ["barriga", "Barriga"], ["quadril", "Quadril"], ["pernas", "Volume das pernas"], ["compacto", "Pernas mais curtas"], ["altura", "Altura"]]
const ROSTO_NUM: [string, string][] = [["olhosTam", "Tamanho dos olhos"], ["narizTam", "Tamanho do nariz"], ["queixo", "Queixo fino"], ["bochecha", "Bochechas"]]
const MARCAS_MAX = 4

/**
 * The character creator (Luan, 2026-12-10): the Klein Toon Chibi mannequin with the kit's parts and face options
 * (scripts/criador/), on a live stage. What it makes is a recipe (receita.js), handed up as its "K1:" code on every
 * change; `codigo` null is their plain default, drawn from their login. The parts' and options' names come from the
 * kit's catalogue, so a new part shows here with no change to this file.
 */
export function Criador({ login, codigo, cor, aoMudar, torcida, reacoes, aoEscolherReacao }: { torcida: ReactNode; reacoes: Record<Evento, string> | null; aoEscolherReacao: (evento: Evento, id: string) => void; login: string; codigo: string | null; cor?: string; aoMudar: (codigo: string | null) => void }) {
  const [catalogo, setCatalogo] = useState<Catalogo | null>(null)
  const [falhou, setFalhou] = useState(false)
  const [acoes, setAcoes] = useState<Acao[]>([])
  const [aba, setAba] = useState<Aba>("corpo")
  const [universo, setUniverso] = useState("")
  const [indiceLivre, setIndiceLivre] = useState(0)
  const [colar, setColar] = useState("")
  const [recado, setRecado] = useState("")
  const tela = useRef<HTMLCanvasElement>(null)
  const palco = useRef<Palco | null>(null)

  useEffect(() => {
    let vivo = true
    import("@/public/stream/torcedor3d/kit.js")
      .then((K) => K.carregarKit())
      .then((kit) => vivo && setCatalogo(kit.catalogo as Catalogo), () => vivo && setFalhou(true))
    return () => {
      vivo = false
    }
  }, [])

  // the recipe on screen: theirs, or their default (only once the catalogue says which parts are plain)
  const receita: Receita | null = useMemo(() => {
    if (!catalogo) return null
    const salva = codigo && receitaDoCodigo(codigo)
    return salva ? normalizar(salva, catalogo) : receitaPadrao(login, catalogo)
  }, [catalogo, codigo, login])
  const bases = useMemo(() => [
    ...(catalogo?.bases ?? []).map(b => ({ id: b.id, nome: b.nome, universo: b.universo ?? "Outros", codigo: codigoDe(normalizar(b.receita, catalogo)) })),
    ...Object.values(ESPECIAIS).filter(id => !catalogo?.bases?.some(b => b.id === id)).map(id => ({ id, universo: (UNIVERSOS as Record<string, string>)[id] ?? "Da comunidade", nome: (NOMES as Record<string, string>)[id], codigo: receitaDoPronto(id)! })),
  ], [catalogo])
  const universos = [...new Set(bases.map(b => b.universo))].sort((a, b) => a.localeCompare(b, "pt-BR"))
  const ref = codigo ?? receitaPadraoDe(login)

  const desejado = useRef({ ref, cor })
  useEffect(() => { desejado.current = { ref, cor } }, [ref, cor])

  // the stage: built once, then each change swapped in place (a newer change wins over one still loading)
  useEffect(() => {
    if (!catalogo || !tela.current) return
    let vivo = true
    let p: Palco | null = null
    import("@/public/stream/torcedor3d/personagem.js")
      .then((M) => M.palco(tela.current!, ref, { quadro: "corpo", cor }))
      .then(
        (feito) => {
          if (!feito) return vivo && setFalhou(true)
          if (!vivo) return feito.descartar()
          p = feito as unknown as Palco
          palco.current = p
          setAcoes(p.acoes)
          const atual = desejado.current
          if (atual.ref !== ref || atual.cor !== cor) void p.trocar(atual.ref, { cor: atual.cor })
        },
        () => vivo && setFalhou(true),
      )
    return () => {
      vivo = false
      p?.descartar()
      palco.current = null
    }
    // the stage is made once per catalogue; later recipes go through trocar, below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalogo])
  useEffect(() => {
    const t = setTimeout(() => palco.current?.trocar(ref, { cor }), 60)
    return () => clearTimeout(t)
  }, [ref, cor])

  function mudar(f: (r: Receita) => void) {
    if (!receita) return
    const r = structuredClone(receita)
    f(r)
    aoMudar(codigoDe(normalizar(r, catalogo)))
    setRecado("")
  }
  // a slot's parts: its own, and the right hand the left one's (receita.js's cabeNoSlot)
  const pecasDo = (slot: string) => (catalogo?.pecas ?? []).filter((p) => cabeNoSlot(p, slot))

  const mascara = receita ? SLOTS_DE_ADERECO.flatMap(s => R.slotsDaMascara(receita.pecas, catalogo, s)) : []
  const indice = Math.min(indiceLivre, Math.max(0, (receita?.livre.length ?? 0) - 1))
  const livre = receita?.livre[indice]
  const editarLivre = (editar: (p: PecaLivre) => void) => mudar((r) => editar(r.livre[indice]))

  function sortear() {
    if (!catalogo) return
    aoMudar(codigoDe(receitaPadrao(`${login}|${Math.random()}`, catalogo)))
    setRecado("")
  }
  async function copiar() {
    try {
      if (receita) await navigator.clipboard.writeText(codigoDe(receita))
      setRecado("Código copiado. Quem usar ele no criador fica igual a você.")
    } catch {
      setRecado("Não deu pra copiar o código aqui.")
    }
  }
  function usarCodigo() {
    const r = receitaDoCodigo(colar)
    if (!r) return setRecado("Esse código não abriu. Confere se copiou ele inteiro.")
    aoMudar(codigoDe(normalizar(r, catalogo)))
    setColar("")
    setRecado("Pronto, é esse personagem agora.")
  }

  return (
    <div className={cn(css.criador, "md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] md:gap-6")}>
      <div className={css.colunaPrevia}>
        <div className={cn(css.previaCriador, "cut overflow-hidden bg-klein")}>
          <canvas ref={tela} role="img" aria-label="O seu personagem" className={cn("absolute inset-0 h-full w-full cursor-grab active:cursor-grabbing", falhou && "hidden")} />
          {falhou && <p className="absolute inset-0 grid place-items-center p-6 text-center text-paper">O criador não abriu. Recarrega a página pra tentar de novo.</p>}
        </div>
      </div>
      <div className={cn(css.painelCriador, "min-w-0 space-y-6")}>
        <div className="space-y-3">
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={sortear} disabled={!catalogo}>Sortear</Button>
            <Button size="sm" onClick={() => aoMudar(null)} disabled={!codigo}>Voltar ao padrão</Button>
            <Button size="sm" onClick={copiar} disabled={!receita}>Copiar código</Button>
          </div>
          {acoes.length > 0 && <details>
            <summary className="cursor-pointer text-sm font-medium">Testar animação</summary>
            <GaleriaAcoes titulo="Testar animação" acoes={acoes} tocar={nome => palco.current?.tocar(nome)} />
          </details>}
          <form className="flex gap-2" onSubmit={(e) => (e.preventDefault(), usarCodigo())}>
            <Input value={colar} onChange={(e) => setColar(e.target.value)} placeholder="Colar um código K1:…" aria-label="Código de um personagem" boxClassName="min-w-0 flex-1" />
            <Button size="sm" type="submit" disabled={!colar.trim() || !catalogo}>Usar código</Button>
          </form>
          {recado && <p role="status" className="text-[13px] text-muted">{recado}</p>}
        </div>
        <Tabs label="Partes do personagem" items={ABAS} value={aba} onChange={setAba} idPrefix="criador" />
        {!receita || !catalogo ? (
          <div className="grid gap-3" aria-busy>
            {[0, 1, 2].map((i) => <div key={i} className="h-16 bg-zinc-200 motion-safe:animate-pulse" />)}
          </div>
        ) : (
          <>
            {aba === "corpo" && <TabPanel id="corpo" idPrefix="criador" className="space-y-6">
              <Cores titulo="Pele" paleta={PELES} valor={receita.pele} mudar={(c) => mudar((r) => void (r.pele = c))} />
              <div className="grid gap-2">
                {CORPO.map(([k, nome]) => (
                  <Faixa key={k} id={`criador-${k}`} nome={nome} faixa={FAIXAS.corpo[k]} valor={receita.corpo[k]} mudar={(v) => mudar((r) => void (r.corpo[k] = v))} />
                ))}
              </div>
            </TabPanel>}

            {aba === "rosto" && <TabPanel id="rosto" idPrefix="criador" className="space-y-6">
              {mascara.length > 0 && <div className="space-y-2">
                <p className="text-sm text-muted">A máscara cobre as expressões do rosto.</p>
                <Button size="sm" onClick={() => mudar(r => {
                  for (const s of mascara) delete r.pecas[s]
                })}>Tirar máscara</Button>
              </div>}
              {CAMADAS_DO_ROSTO.map((k: string) => (
                <Opcoes key={k} titulo={CAMADA_NOME[k] ?? k} grupo={k} opcoes={catalogo.rosto[k] ?? []} valor={receita.rosto[k] as string}
                  mudar={(id) => mudar((r) => void (r.rosto[k] = id))} />
              ))}
              <Grupo titulo={`Marcas (até ${MARCAS_MAX})`}>
                <div className="flex flex-wrap gap-1.5">
                  {(catalogo.rosto.marcas ?? []).map((o) => {
                    const on = receita.rosto.marcas.includes(o.id)
                    return (
                      <Choice key={o.id} size="sm" on={on} disabled={!on && receita.rosto.marcas.length >= MARCAS_MAX} className={comFoto("marcas")}
                        onClick={() => mudar((r) => void (r.rosto.marcas = on ? r.rosto.marcas.filter((m) => m !== o.id) : [...r.rosto.marcas, o.id]))}>
                        <Miniatura grupo="marcas" id={o.id} />
                        <span className="text-center text-[13px] leading-tight">{o.nome ?? o.id}</span>
                      </Choice>
                    )
                  })}
                </div>
              </Grupo>
              <Cores titulo="Cor dos olhos" paleta={OLHOS} valor={receita.rosto.corOlhos} mudar={(c) => mudar((r) => void (r.rosto.corOlhos = c))} />
              <div className="grid gap-2">
                {ROSTO_NUM.map(([k, nome]) => (
                  <Faixa key={k} id={`criador-${k}`} nome={nome} faixa={FAIXAS.rosto[k]} valor={receita.rosto[k] as number}
                    mudar={(v) => mudar((r) => void (r.rosto[k] = v))} />
                ))}
              </div>
            </TabPanel>}

            {aba === "cabelo" && <TabPanel id="cabelo" idPrefix="criador" className="space-y-6">
              {mascara.some(s => catalogo.mascaras?.[receita.pecas[s]?.id ?? ""]?.cobreCabelo) &&
                <p className="text-sm text-muted">Pra ver o cabelo, tire a máscara na aba Rosto.</p>}
              <Opcoes titulo="Corte" grupo="cabelo" opcoes={[{ id: "", nome: "Sem cabelo" }, ...pecasDo("cabelo")]} valor={receita.pecas.cabelo?.id ?? ""}
                mudar={(id) => mudar((r) => {
                  if (!id) return void delete r.pecas.cabelo
                  const cor = r.pecas.cabelo?.cores?.[0] ?? r.rosto.corSobrancelha
                  r.pecas.cabelo = { id, cores: [cor, cor] }
                })} />
              <Cores titulo="Cor do cabelo e das sobrancelhas" paleta={CABELOS} valor={receita.pecas.cabelo?.cores?.[0] ?? receita.rosto.corSobrancelha}
                mudar={(c) => mudar((r) => {
                  r.rosto.corSobrancelha = c
                  if (r.pecas.cabelo) r.pecas.cabelo.cores = [c, c]
                })} />
            </TabPanel>}

            {aba === "roupa" && <TabPanel id="roupa" idPrefix="criador" className="space-y-8">
              {(["cima", "baixo", "pes"] as const).map((slot) => {
                const atual = receita.pecas[slot]
                const cores = pecasDo(slot).find((p) => p.id === atual?.id)?.cores ?? []
                const paleta = slot === "baixo" ? CALCAS : ROUPAS
                return (
                  <div key={slot} className="space-y-4">
                    <Opcoes titulo={ROUPA_NOME[slot]} grupo={slot} opcoes={[{ id: "", nome: "Nenhum" }, ...pecasDo(slot)]} valor={atual?.id ?? ""}
                      mudar={(id) => mudar((r) => {
                        const pecas = r.pecas
                        if (!id) return void delete pecas[slot]
                        const def = pecasDo(slot).find((p) => p.id === id)
                        pecas[slot] = { id, cores: (def?.cores ?? []).map((c, i) => pecas[slot]?.cores[i] ?? c) }
                      })} />
                    {atual && (
                      <div className="grid gap-4 sm:grid-cols-2">
                        {cores.map((cor, i) => (
                          <Cores key={i} titulo={COR_NOME[i]} paleta={i ? ["#f2f2ee", ...paleta] : paleta} valor={atual.cores[i] ?? cor}
                            mudar={(c) => mudar((r) => {
                              const p = r.pecas[slot]!
                              p.cores = [...p.cores]
                              p.cores[i] = c
                            })} />
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </TabPanel>}
            {aba === "aderecos" && <TabPanel id="aderecos" idPrefix="criador" className="space-y-8">
              {/* December's hat goes on everyone by itself, over no hat of theirs; each one may take it off (Luan, 2026-12-13:
                  "opcional, ligado por padrão"). kit.js's montarPreparada reads `gorroAutomatico`. */}
              <Grupo titulo="Gorro de Natal">
                <div className="flex flex-wrap gap-2">
                  <Choice size="sm" on={receita.gorroAutomatico !== false} onClick={() => mudar((r) => void delete r.gorroAutomatico)}>Em dezembro</Choice>
                  <Choice size="sm" on={receita.gorroAutomatico === false} onClick={() => mudar((r) => void (r.gorroAutomatico = false))}>Sem gorro</Choice>
                </div>
                {/* TODO(Luan): o texto */}
                <p className="text-[14px] text-muted">{receita.pecas.chapeu ? "Com um chapéu seu, ele fica no lugar do gorro." : "Em dezembro o gorro aparece sozinho em todo personagem. Aqui dá pra tirar o seu."}</p>
              </Grupo>
              {SLOTS_DE_ADERECO.filter((slot) => pecasDo(slot).length).map((slot) => {
                const atual = receita.pecas[slot]
                const def = atual && pecasDo(slot).find((p) => p.id === atual.id)
                return (
                  <div key={slot} className="space-y-4">
                    <Opcoes titulo={ADERECO_NOME[slot] ?? slot} grupo={slot} opcoes={[{ id: "", nome: "Nenhum" }, ...pecasDo(slot)]} valor={atual?.id ?? ""}
                      mudar={(id) => {
                        const d = pecasDo(slot).find((p) => p.id === id)
                        // the part just picked wins: one that takes the same slot comes off, and the editor says which
                        const porId = new Map((catalogo?.pecas ?? []).map((p) => [p.id, p]))
                        const tirados = id ? tiradosPor(receita.pecas, slot, d, porId) : []
                        const nomes = tirados.map((s) => porId.get(receita.pecas[s]?.id ?? "")?.nome).filter(Boolean)
                        setRecado(nomes.length ? `Saiu: ${nomes.join(", ")}` : "") // TODO(Luan): o texto
                        mudar((r) => {
                          // Changing the shell also removes its sculpted eyes or beak.
                          const remover = id === atual?.id ? tirados : [...tirados, slot]
                          for (const s of remover) {
                            for (const parte of R.slotsDaMascara(r.pecas, catalogo, s)) delete r.pecas[parte]
                            delete r.pecas[s]
                          }
                          if (!id) return
                          r.pecas[slot] = { id, cores: [...(d?.cores ?? [])] }
                        })
                      }} />
                    {(atual?.id === "carro-octane" || atual?.id === "carro-fennec") && (
                      <p className="text-[14px] text-muted">
                        Miniatura adaptada do {atual.id === "carro-octane"
                          ? <a className="underline" href="https://sketchfab.com/3d-models/octane-rocket-league-car-9910f0a5d158425bbc7deb60c7a81f69">Octane</a>
                          : <a className="underline" href="https://sketchfab.com/3d-models/fennec-rocket-league-car-5b43b50b6eeb4a12a29671df3418f57a">Fennec</a>} de Jako (<a className="underline" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>).
                      </p>
                    )}
                    {atual && def && (
                      <div className="grid gap-4 sm:grid-cols-2">
                        {(def.cores ?? []).map((original, i) => (
                          <Cores key={i} titulo={COR_NOME[i] ?? `Cor ${i + 1}`} paleta={[original, ...ROUPAS.filter((c: string) => c !== original)]} valor={atual.cores[i] ?? original}
                            mudar={(c) => mudar((r) => {
                              const p = r.pecas[slot]!
                              p.cores = [...p.cores]
                              p.cores[i] = c
                            })} />
                        ))}
                      </div>
                    )}
                  </div>
                )
              })}
            </TabPanel>}
            {aba === "livre" && <TabPanel id="livre" idPrefix="criador" className="space-y-4">
              <div className="flex flex-wrap gap-2">
                {receita.livre.map((p, i) => <Choice key={i} size="sm" on={i === indice} onClick={() => setIndiceLivre(i)}>{i + 1} · {p.forma}</Choice>)}
                <Button size="sm" disabled={receita.livre.length >= R.LIVRE_MAX} onClick={() => {
                  setIndiceLivre(receita.livre.length)
                  mudar((r) => r.livre.push({ forma: "esfera", osso: "peito", pos: [0, 0, 0.10], rot: [0, 0, 0], esc: [0.04, 0.04, 0.04], cor: "#ffd166", espelho: false }))
                }}>Adicionar peça</Button>
              </div>
              {livre && <>
                <Grupo titulo="Forma"><div className="flex flex-wrap gap-2">{R.FORMAS.map((forma: string) =>
                  <Choice key={forma} size="sm" on={forma === livre.forma} onClick={() => editarLivre((p) => { p.forma = forma })}>{forma}</Choice>)}</div></Grupo>
                <label className="grid gap-1">Encaixe<select value={livre.osso} onChange={(e) => editarLivre((p) => { p.osso = e.target.value })}>
                  {Object.keys(R.OSSOS_LIVRES).map((osso) => <option key={osso} value={osso}>{OSSOS_NOMES[osso]}</option>)}
                </select></label>
                {(["pos", "rot", "esc"] as const).map((campo) => <Grupo key={campo} titulo={LIVRE_CAMPOS[campo].nome}>
                  {["X", "Y", "Z"].map((eixo, j) => <Faixa key={eixo} id={`livre-${campo}-${eixo}`} nome={eixo} faixa={LIVRE_CAMPOS[campo].faixa}
                    valor={livre[campo][j]} mudar={(v) => editarLivre((p) => { p[campo][j] = v })} literal />)}
                </Grupo>)}
                <Cores titulo="Cor da peça" paleta={ROUPAS} valor={livre.cor} mudar={(v) => editarLivre((p) => { p.cor = v })} />
                <label className="flex gap-2"><input type="checkbox" checked={livre.espelho} onChange={(e) => editarLivre((p) => { p.espelho = e.target.checked })} />Espelhar</label>
                <Button size="sm" onClick={() => mudar((r) => { r.livre.splice(indice, 1) })}>Remover peça</Button>
              </>}
            </TabPanel>}
            {aba === "live" && <TabPanel id="live" idPrefix="criador" className="space-y-8">
              {REACOES.map(({ campo, titulo, grupo, padrao }) => {
                const atual = acoes.find(a => a.nome === reacoes?.[campo])?.nome ?? padrao
                return <Grupo key={campo} titulo={titulo}>
                  <GaleriaAcoes titulo={grupo} acoes={acoes} atual={atual} tocar={nome => {
                    aoEscolherReacao(campo, nome)
                    palco.current?.tocar(nome)
                  }} />
                </Grupo>
              })}
              <Grupo titulo="Sua chegada no camarote">
                <p className="text-[13px] text-muted">Os três com mais Σ na live sentam no camarote. É assim que você chega quando for um deles.</p>
                <div role="group" aria-label="Sua chegada no camarote" className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                  {CHEGADAS.map(({ id, rotulo, foto }) => {
                    const on = (CHEGADAS.find((c) => c.id === reacoes?.chegada) ?? CHEGADAS[0]).id === id
                    return <Choice key={id} size="sm" className="flex-col gap-1 p-2" on={on} aria-pressed={on} onClick={() => aoEscolherReacao("chegada", id)}>
                      <span aria-hidden="true" className="flex h-16 w-full items-center justify-center">
                        {foto
                          ? <span className="h-full w-full bg-contain bg-center bg-no-repeat" style={{ backgroundImage: `url(/stream/camarote/${foto}.webp)` }} />
                          : <svg viewBox="0 0 96 48" className="h-full"><path d="M38 6h20l30 38H8z" fill="#8f1d3f" /><path d="M38 6h3L14 44H8zM55 6h3l30 38h-6z" fill="#ffd166" /></svg>}
                      </span>
                      <span className="text-sm leading-tight">{rotulo}</span>
                    </Choice>
                  })}
                </div>
              </Grupo>
              {torcida}
            </TabPanel>}
            {aba === "estilos" && <TabPanel id="estilos" idPrefix="criador" className="space-y-4">
              <section aria-label="Personagens famosos" className="grid gap-3">
                <Cabeca>Personagens famosos</Cabeca>
                <div className="flex flex-wrap items-center gap-2 text-sm">
                  <label htmlFor="criador-universo">Universo</label>
                  <select id="criador-universo" value={universo} onChange={e => setUniverso(e.target.value)} className="border border-line bg-ground px-2 py-1.5">
                    <option value="">Todos</option>
                    {universos.map(u => <option key={u}>{u}</option>)}
                  </select>
                </div>
                <div role="group" aria-label="Personagens famosos" className={css.galeriaFamosos}>
                  {bases.filter(b => !universo || b.universo === universo).map(b =>
                    <Choice key={b.id} on={b.codigo === codigo} onClick={() => {
                      aoMudar(b.codigo)
                      setIndiceLivre(0)
                    }} className="justify-start gap-3 px-2 py-2 text-left">
                      <Miniatura grupo="base" id={b.id} />
                      <span className="grid min-w-0 gap-1">
                        <span className="text-base font-semibold leading-tight">{b.nome}</span>
                        <span className="text-xs font-normal">{b.universo}</span>
                      </span>
                    </Choice>)}
                </div>
              </section>
              <p className="text-[14px] text-muted">Um estilo troca a roupa e os adereços. O corpo, o rosto e o cabelo continuam os seus.</p>
              <Opcoes titulo="Estilos" grupo="estilo" opcoes={catalogo?.estilos ?? []}
                valor={(catalogo?.estilos ?? []).find((e) => Object.entries(e.pecas).every(([slot, p]) => receita.pecas[slot]?.id === p.id))?.id ?? ""}
                mudar={(id) => mudar((r) => {
                  const e = catalogo?.estilos?.find((x) => x.id === id)
                  if (!e) return
                  for (const slot of SLOTS_DO_ESTILO) if (!e.manter?.includes(slot)) delete r.pecas[slot]
                  Object.assign(r.pecas, structuredClone(e.pecas))
                })} />
            </TabPanel>}
          </>
        )}
      </div>
    </div>
  )
}

function GaleriaAcoes({ titulo, acoes, atual, tocar }: { titulo: string; acoes: Acao[]; atual?: string; tocar: (nome: string) => void }) {
  return <div role="group" aria-label={titulo} className={css.galeriaAcoes}>
    {acoes.map(a => <Choice key={a.nome} size="sm" className={cn(css.opcaoAcao, "flex-col gap-1 p-2")}
      on={atual === a.nome} aria-pressed={atual === undefined ? undefined : atual === a.nome} onClick={() => tocar(a.nome)}>
      <span aria-hidden="true" className={css.filmeAcao} style={{ backgroundImage: `url(${R.urlDoKit(KIT, `miniaturas/acao-${a.nome}.webp`)})` }} />
      <span className="text-sm leading-tight">{a.rotulo}</span>
    </Choice>)}
  </div>
}

function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="grid gap-2">
      <Cabeca>{titulo}</Cabeca>
      {children}
    </div>
  )
}

/**
 * An option's picture (scripts/criador/miniaturas.py: the option alone on a neutral mannequin, framed on what it
 * changes), by its group (a part's slot or a face layer) and id; "" is "none". Left out when the kit lacks it.
 */
function Miniatura({ grupo, id }: { grupo: string; id: string }) {
  const [falhou, setFalhou] = useState(false)
  if (falhou) return null
  const largo = LARGOS.has(grupo), alto = (grupo === "estilo" || grupo === "base")
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a file of the kit, outside the build
    <img src={R.urlDoKit(KIT, `miniaturas/${grupo}-${id || "nenhum"}.webp`)} alt="" width={largo ? 128 : 64} height={alto ? 96 : 64} loading="lazy"
      className={grupo === "base" ? "h-40 w-[6.667rem] shrink-0 object-contain" : largo ? "h-16 w-32" : alto ? "h-24 w-16" : "size-16"} onError={() => setFalhou(true)} />
  )
}

/** The groups whose pictures are the pair, eyes or brows, twice as wide (miniaturas.py); a style's is 2:3, standing. */
const LARGOS = new Set(["olhos", "iris", "cilios", "sobrancelha"])
/** A choice with its picture over its name. */
const comFoto = (grupo: string) => cn("flex-col gap-1 px-1 py-1.5", LARGOS.has(grupo) ? "w-[136px]" : "w-[84px]")

function Opcoes({ titulo, grupo, opcoes, valor, mudar }: { titulo: string; grupo: string; opcoes: Opcao[]; valor: string; mudar: (id: string) => void }) {
  return (
    <Grupo titulo={titulo}>
      <div role="group" aria-label={titulo} className="flex flex-wrap gap-1.5">
        {opcoes.map((o) => (
          <Choice key={o.id || "nenhum"} size="sm" on={valor === o.id} onClick={() => mudar(o.id)} className={comFoto(grupo)}>
            <Miniatura grupo={grupo} id={o.id} />
            <span className="text-center text-[13px] leading-tight">{o.nome ?? o.id}</span>
          </Choice>
        ))}
      </div>
    </Grupo>
  )
}

function Cores({ titulo, paleta, valor, mudar }: { titulo: string; paleta: string[]; valor: string; mudar: (hex: string) => void }) {
  return (
    <Grupo titulo={titulo}>
      <div role="group" aria-label={titulo} className="flex flex-wrap items-center gap-1.5">
        {paleta.map((hex) => <Swatch key={hex} background={hex} label={hex} on={valor === hex} onClick={() => mudar(hex)} />)}
        <FreeSwatch value={valor} on={!paleta.includes(valor)} label={`${titulo}: outra cor`} onChange={mudar} />
      </div>
    </Grupo>
  )
}

const LIVRE_CAMPOS = { pos: { nome: "Posição (m)", faixa: [-0.4, 0.4] }, rot: { nome: "Rotação (°)", faixa: [-180, 180] }, esc: { nome: "Escala (m)", faixa: [0.01, 0.6] } }
const OSSOS_NOMES: Record<string, string> = { cabeca: "Cabeça", pescoco: "Pescoço", peito: "Peito", barriga: "Barriga", quadril: "Quadril",
  bracoE: "Braço esquerdo", antebracoE: "Antebraço esquerdo", maoE: "Mão esquerda", bracoD: "Braço direito", antebracoD: "Antebraço direito", maoD: "Mão direita",
  coxaE: "Coxa esquerda", canelaE: "Canela esquerda", peE: "Pé esquerdo", coxaD: "Coxa direita", canelaD: "Canela direita", peD: "Pé direito" }

function Faixa({ id, nome, faixa, valor, mudar, literal = false }: { id: string; nome: string; faixa: number[]; valor: number; literal?: boolean; mudar: (v: number) => void }) {
  const [min, max] = faixa
  const p = (valor - min) / (max - min)
  return (
    <label htmlFor={id} className="grid min-h-8 grid-cols-[minmax(0,1fr)_34px] items-center gap-x-3 text-[14px] md:grid-cols-[minmax(0,170px)_minmax(80px,1fr)_34px]">
      <span className="min-w-0">{nome}</span>
      <input id={id} type="range" min={min} max={max} step={literal ? (max > 1 ? 1 : 0.001) : (max - min) / 100} value={valor} onChange={(e) => mudar(Number(e.target.value))}
        className={cn(css.faixa, "max-md:col-span-2 max-md:row-start-2")} style={{ ["--p" as string]: `${p * 100}%` }} />
      <output htmlFor={id} className="text-right text-[13px] tabular-nums text-muted max-md:col-start-2 max-md:row-start-1">{literal ? valor : Math.round(p * 100)}</output>
    </label>
  )
}
