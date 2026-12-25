#!/usr/bin/env python3
"""The editor's pictures of every option: each part and face option on a neutral mannequin, framed on what it changes.

    uv run --no-project --with playwright --with pillow python3 scripts/criador/miniaturas.py [<kit> [<arquivo> ...]]

Writes <kit>/miniaturas/<group>-<id>.webp (192 px tall, transparent; the eyes' and brows' 384 wide, the pair), a group being a part's slot (cabelo, cima, baixo,
pes, a prop's chapeu, oculos, orelhas, pescoco, mao…) or a face layer (olhos, iris, sobrancelha, cilios, nariz, boca,
marcas), <slot>-nenhum.webp for "none", and estilo-<id>.webp for each style (estilos.py), the mannequin in it down to
the shins, 128 wide. Famous characters use a 240 × 360 portrait and each public action gets an eight-frame strip. A
prop is framed on its own box, on the mannequin with short hair.
The editor (components/site/profile/criador.tsx) finds them by that name, so the catalogue doesn't list them and a
part rebuilt by pecas.py or cabelos.py keeps its picture; run this again after adding or changing a part or a face
option. Refuses while OBS is live or recording (the GPU is the stream's).
"""
# The page is the creator's own modules (public/stream/torcedor3d/) and the kit, served from this checkout through
# Playwright's routing (no server), three.js from node_modules, as scripts/torcedor/render.py does.
import base64, io, json, mimetypes, pathlib, sys, tempfile

AQUI = pathlib.Path(__file__).resolve().parent
RAIZ = AQUI.parent.parent
sys.path.insert(0, str(RAIZ / "scripts/torcedor"))
from motor import AO_VIVO, ao_vivo  # noqa: E402
from render import navegador, three  # noqa: E402

KIT = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else pathlib.Path.home() / ".local/share/muanlartins/criador/kit").resolve()
BASE = "http://criador.local"
LADO = 192

PAGINA = """<!doctype html><html><head><meta charset='utf-8'>
<script type='importmap'>{"imports":{"three":"/three/build/three.module.js","three/addons/":"/three/examples/jsm/"}}</script>
</head><body><canvas id='c'></canvas><script type='module'>
import * as THREE from "three"
import { carregarKit, prepararReceita, montarPreparada } from "/stream/torcedor3d/kit.js"
import { acoesDe, criarDesenho, enquadrar } from "/stream/torcedor3d/personagem.js"
import { PADRAO, SLOT_DAS_PECAS, normalizar, receitaDoCodigo, receitaPadrao } from "/stream/torcedor3d/receita.js"
import { ESPECIAIS, receitaDoPronto } from "/stream/torcedor3d/elenco.js"
const LADO = %d
window.pronto = (async () => {
  const kit = await carregarKit()
  const cat = kit.catalogo
  const base = () => structuredClone(normalizar(PADRAO, cat))
  const arquivos = new Set(ARQUIVOS_PEDIDOS)
  const tarefas = []
  // a part: on the mannequin in its own colours (long hair would hide a shirt: none for clothes; a prop keeps the
  // short hair, which a hat sits on); a prop framed on itself (`adereco`)
  // and clothes, plain ones from a default, so a prop off the head isn't drawn on a bare body
  const roupa = receitaPadrao("miniatura", cat).pecas
  const curto = (r) => {
    r.pecas.cabelo = { id: "cabelo-curto", cores: ["#3b2a20", "#2a1d16"] }
    for (const s of ["cima", "baixo", "pes"]) if (roupa[s]) r.pecas[s] = structuredClone(roupa[s])
  }
  for (const p of cat.pecas) {
    const r = base()
    if (p.encaixe) curto(r)
    else if (p.slot !== "cabelo") delete r.pecas.cabelo
    r.pecas[p.slot] = { id: p.id, cores: [...p.cores] }
    tarefas.push({ arquivo: `${p.slot}-${p.id}`, r, zona: p.slot, adereco: Boolean(p.encaixe) })
  }
  for (const slot of new Set(cat.pecas.map((p) => p.slot))) {
    const r = base()
    if (cat.pecas.some((p) => p.slot === slot && p.encaixe)) curto(r)
    else if (slot !== "cabelo") delete r.pecas.cabelo
    delete r.pecas[slot]
    tarefas.push({ arquivo: `${slot}-nenhum`, r, zona: slot })
  }
  // a slot that takes another's parts (the right hand, mao2): each of them there, turned the other way
  for (const [outro, slot] of Object.entries(SLOT_DAS_PECAS)) {
    for (const p of cat.pecas.filter((x) => x.slot === slot)) {
      const r = base()
      curto(r)
      r.pecas[outro] = { id: p.id, cores: [...p.cores] }
      tarefas.push({ arquivo: `${outro}-${p.id}`, r, zona: outro, adereco: Boolean(p.encaixe) })
    }
    const r = base()
    curto(r)
    tarefas.push({ arquivo: `${outro}-nenhum`, r, zona: outro })
  }
  // a style: the whole mannequin dressed in it
  for (const e of cat.estilos ?? []) {
    const r = base()
    curto(r)
    for (const [slot, p] of Object.entries(e.pecas)) r.pecas[slot] = structuredClone(p)
    tarefas.push({ arquivo: `estilo-${e.id}`, r, zona: "estilo" })
  }
  for (const {id, receita} of cat.bases ?? []) {
    tarefas.push({arquivo: "base-" + id, r: normalizar(receita, cat), zona: "personagem"})
  }
  for (const id of Object.values(ESPECIAIS)) {
    if (cat.bases?.some(b => b.id === id)) continue
    tarefas.push({arquivo: "base-" + id, r: receitaDoCodigo(receitaDoPronto(id)), zona: "personagem"})
  }
  // a face option: the face from the front, no hair over the brows
  for (const [camada, opcoes] of Object.entries(cat.rosto ?? {}))
    for (const o of opcoes) {
      const r = base()
      delete r.pecas.cabelo
      if (camada === "marcas") r.rosto.marcas = [o.id]
      else r.rosto[camada] = o.id
      // the eyes and the brows as a pair, in a wide picture (2:1) so each eye is big enough to tell the options apart
      const zona = { nariz: "nariz", boca: "boca", marcas: "rosto" }[camada] ?? "olhos"
      tarefas.push({ arquivo: `${camada}-${o.id}`, r, zona })
    }

  const canvas = document.getElementById("c")
  const desenho = criarDesenho(canvas)
  desenho.renderer.setPixelRatio(1)
  const camera = new THREE.PerspectiveCamera(24, 1, 0.05, 20)
  const saida = []
  const y = (c, n) => c.corpo.getObjectByName(n)?.getWorldPosition(new THREE.Vector3()).y ?? 0
  for (const t of tarefas) {
    if (arquivos.size && !arquivos.has(t.arquivo)) continue
    const c = montarPreparada(kit, await prepararReceita(kit, t.r))
    const cena = new THREE.Scene()
    cena.add(c.corpo)
    c.tocar("parado", 0, 0)
    c.expressao(t.zona === "boca" ? "sorriso" : "neutro") // a mouth reads by its smile
    const doRosto = ["rosto", "olhos", "nariz", "boca"].includes(t.zona)
    const largo = t.zona === "olhos" ? 2 : ["estilo", "personagem"].includes(t.zona) ? 2 / 3 : 1
    // what's on the back, seen from behind; the right hand's, from its side
    const giro = doRosto ? 0 : t.zona === "costas" ? Math.PI - 0.6 : t.zona === "mao2" ? -0.42 : 0.42
    // A wide bulb projects past the edge of the portrait when seen at the usual angle.
    const traje = c.marcos.largura
    c.corpo.rotation.y = t.zona === "personagem" && t.r.pecas.costas?.id === "bulbo-de-folhas" ? 0.13 : giro
    if (t.zona === "personagem" && traje && t.r.pecas.cima?.id !== "traje-de-broto") c.corpo.rotation.y = -0.31
    c.corpo.updateMatrixWorld(true)
    const topo = new THREE.Box3().setFromObject(c.corpo, true).max.y
    const pescoco = y(c, "J_Bip_C_Neck"), quadril = y(c, "J_Bip_C_Hips"), joelho = y(c, "J_Bip_L_LowerLeg"), pe = y(c, "J_Bip_L_Foot")
    const cab = topo - pescoco
    // [top, bottom] of what the option changes
    const [a, b] = {
      rosto: [pescoco + cab * 0.7, pescoco - cab * 0.04], nariz: [pescoco + cab * 0.355, pescoco + cab * 0.245],
      boca: [pescoco + cab * 0.31, pescoco + cab * 0.13],
      cabelo: [topo + cab * 0.04, pescoco - cab * 0.2], chapeu: [topo + cab * 0.04, pescoco + cab * 0.08], oculos: [topo + cab * 0.04, pescoco + cab * 0.08],
      cima: [pescoco + cab * 0.15, quadril - (pescoco - quadril) * 0.15], pescoco: [pescoco + cab * 0.2, pescoco - cab * 0.6],
      orelhas: [topo + cab * 0.04, pescoco + cab * 0.08], brincos: [topo + cab * 0.04, pescoco + cab * 0.08], estilo: [topo + cab * 0.05, joelho * 0.45],
      baixo: [quadril + (pescoco - quadril) * 0.25, -0.01], pes: [joelho * 0.55, -0.02],
    }[t.zona] ?? [topo, -0.01]
    // the eyes and brows: centred between the eyes, from under them to over the brows (the drawn eye sits a little
    // under its bone, J_Adj_L_FaceEye)
    const olho = c.corpo.getObjectByName("J_Adj_L_FaceEye")?.getWorldPosition(new THREE.Vector3())
    let faixa = [a, b]
    if (t.zona === "olhos") {
      const meio = (olho ? olho.y - cab * 0.04 : pescoco + cab * 0.45) + cab * 0.05
      faixa = [meio + cab * 0.155, meio - cab * 0.155]
    }
    let zx = 0
    // a prop: framed on its own box with the bit of body round it; a hand with none, the left hand (a prop's)
    const caixa = new THREE.Box3()
    if (t.adereco) c.corpo.traverse((o) => { if (o.isMesh && o.userData.adereco) caixa.expandByObject(o, true) })
    else if (t.zona === "mao" || t.zona === "mao2") {
      const m = c.corpo.getObjectByName(t.zona === "mao" ? "J_Bip_L_Hand" : "J_Bip_R_Hand")?.getWorldPosition(new THREE.Vector3())
      if (m) caixa.setFromCenterAndSize(m, new THREE.Vector3(0.12, 0.12, 0.12))
    }
    if (!caixa.isEmpty() && ["chapeu", "oculos", "orelhas", "brincos", "face"].includes(t.zona)) {
      // on the head: the whole head with it, from the prop's top (or the hair's) to the chin
      faixa = [Math.max(caixa.max.y, topo) + cab * 0.04, pescoco + cab * 0.08]
    } else if (!caixa.isEmpty()) {
      const meio = caixa.getCenter(new THREE.Vector3()), tam = caixa.getSize(new THREE.Vector3())
      const h = Math.max(tam.x, tam.y, cab * 0.45) * 1.15
      faixa = [meio.y + h / 2, meio.y - h / 2]
      zx = meio.x
    }
    // Wide suits have their own silhouette. A wheelchair portrait includes the footrests.
    const especial = new THREE.Box3()
    if (traje && t.zona !== "personagem") c.corpo.traverse(o => {
      if (o.isMesh && o.userData.slot !== t.zona) o.visible = false
    })
    if (traje || (t.zona === "personagem" && t.r.pecas.cintura?.id === "cadeira-de-rodas")) {
      c.corpo.traverseVisible(o => {
        if (o.isMesh && (t.zona === "personagem" || o.userData.slot === t.zona)) especial.expandByObject(o, true)
      })
      if (!especial.isEmpty()) {
        const tam = especial.getSize(new THREE.Vector3()), meio = especial.getCenter(new THREE.Vector3())
        const h = Math.max(tam.x / largo, tam.y)
        faixa = [meio.y + h/2, meio.y - h/2]
        zx = meio.x
      }
    }
    const zh = (faixa[0] - faixa[1]) * 1.08, zy = (faixa[0] + faixa[1]) / 2
    const dist = zh / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
    // the distance counts from the face's front (from the body's centre, a close-up put the camera inside the head)
    const frente = !especial.isEmpty() ? Math.max(0, especial.max.z * .68) : doRosto ? new THREE.Box3().setFromObject(c.corpo, true).max.z : 0
    camera.position.set(zx, zy, frente + dist)
    camera.lookAt(zx, zy, 0)
    camera.aspect = largo
    camera.updateProjectionMatrix()
    const altura = t.zona === "personagem" ? 360 : LADO
    desenho.renderer.setSize(altura * 2 * largo, altura * 2, false)
    desenho.desenhar(cena, camera, 2, frente + dist)
    const p = document.createElement("canvas")
    p.width = altura * largo
    p.height = altura
    p.getContext("2d").drawImage(canvas, 0, 0, p.width, p.height)
    saida.push({ arquivo: t.arquivo, url: p.toDataURL("image/png") })
    c.descartar()
  }
  // The same public actions as the editor, captured once for both event pickers.
  const exemplo = receitaDoCodigo(receitaDoPronto(ESPECIAIS.o_jkxss)) ?? base()
  const padraoAcao = montarPreparada(kit, await prepararReceita(kit, exemplo))
  const cena = new THREE.Scene()
  const acoes = acoesDe({ acoes: kit.acoesPublicas }, padraoAcao.tem)
  const lado = 160, quadros = 8
  desenho.renderer.setSize(lado * 2, lado * 2, false)
  for (const [nome, acao] of Object.entries(acoes)) {
    if (arquivos.size && !arquivos.has("acao-" + nome)) continue
    const dona = cat.bases?.find(b => b.assinatura === nome)
    const ator = dona ? montarPreparada(kit, await prepararReceita(kit, normalizar(dona.receita, cat))) : padraoAcao
    cena.add(ator.corpo)
    ator.corpo.rotation.y = .18
    const dist = enquadrar(camera, "corpo", ator.dy, 1, ator.topo, ator.marcos)
    const folha = document.createElement("canvas")
    folha.width = lado * quadros
    folha.height = lado
    const ctx = folha.getContext("2d")
    for (let i = 0; i < quadros; i++) {
      const t = (i + .5) / quadros * acao.dur
      ator.tocar(nome, t, 0)
      ator.expressao(acao.exp(t))
      desenho.desenhar(cena, camera, 2, dist)
      ctx.drawImage(canvas, lado * i, 0, lado, lado)
    }
    cena.remove(ator.corpo)
    if (dona) ator.descartar()
    saida.push({ arquivo: "acao-" + nome, url: folha.toDataURL("image/png") })
  }
  padraoAcao.descartar()
  desenho.descartar()
  return saida
})().catch((e) => "ERRO " + (e?.stack ?? e))
</script></body></html>""" % LADO


def main():
    if ao_vivo():
        sys.exit(AO_VIVO)
    pasta_three = three()
    if not pasta_three:
        sys.exit("three.js não está no node_modules: rode o pnpm install")
    from playwright.sync_api import sync_playwright
    from PIL import Image

    def servir(route):
        caminho = route.request.url[len(BASE):].split("?")[0]
        if caminho == "/":
            return route.fulfill(body=PAGINA.replace("ARQUIVOS_PEDIDOS", json.dumps(sys.argv[2:]).replace("<", "\\u003c")), content_type="text/html")
        if caminho.startswith("/three/"):
            arq = pasta_three.parent / caminho[len("/three/"):]
        elif caminho.startswith("/personagens/kit/"):
            arq = KIT / caminho[len("/personagens/kit/"):]
        else:
            arq = RAIZ / "public" / caminho.lstrip("/")
        if not arq.is_file():
            return route.fulfill(status=404, body="")
        route.fulfill(body=arq.read_bytes(), content_type=mimetypes.guess_type(arq.name)[0] or "application/octet-stream")

    with sync_playwright() as p:
        exe, args, env = navegador()
        b = p.chromium.launch(executable_path=exe, args=args, env=env)
        pg = b.new_page()
        pg.on("pageerror", lambda e: print("pageerror:", e, file=sys.stderr))
        pg.route(f"{BASE}/**", servir)
        pg.goto(f"{BASE}/")
        res = pg.evaluate("window.pronto")
        b.close()
    if isinstance(res, str):
        sys.exit(res)
    ausentes = set(sys.argv[2:]) - {item["arquivo"] for item in res}
    if ausentes:
        sys.exit("Miniaturas desconhecidas: " + ", ".join(sorted(ausentes)))
    pasta = KIT / "miniaturas"
    pasta.mkdir(exist_ok=True)
    for item in res:
        img = Image.open(io.BytesIO(base64.b64decode(item["url"].split(",", 1)[1])))
        destino = pasta / f"{item['arquivo']}.webp"
        # The profile can request a strip while another batch is still encoding it.
        with tempfile.NamedTemporaryFile(dir=pasta, delete=False) as tmp:
            parcial = pathlib.Path(tmp.name)
        try:
            img.save(parcial, "WEBP", quality=86, method=6)
            parcial.chmod(0o644)
            parcial.replace(destino)
        finally:
            parcial.unlink(missing_ok=True)
    total = sum(f.stat().st_size for f in pasta.glob("*.webp"))
    print(f"ok {len(res)} miniaturas em {pasta} ({total // 1024} KB)")


if __name__ == "__main__":
    main()
