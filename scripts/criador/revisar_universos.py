"""Gera a fila local de revisão com as quatro vistas do kit e filmes das ações.

uv run --no-project --with pillow --with playwright python scripts/criador/revisar_universos.py [slug ...]
"""

import base64
import html
import json
import subprocess
import sys

from PIL import Image, ImageDraw, ImageFont

import receitas
from pagina import IMPORTS, KIT_PADRAO, RAIZ, rodar

SAIDA = RAIZ / "public/personagens/revisao-criador"
FILA = [
    ("Harry Potter", "harry-potter"),
    ("One Piece", "one-piece"),
    ("The Legend of Zelda", "wind-waker"),
    ("Frieren", "frieren"),
    ("League of Legends", "league-of-legends"),
    ("Piratas do Caribe", "piratas-do-caribe"),
    ("Tá Dando Onda", "ta-dando-onda"),
    ("Shrek", "shrek"),
    ("Jujutsu Kaisen", "jujutsu-kaisen"),
    ("Da comunidade", "sr-su"),
    ("Da comunidade", "torrada-coroada"),
    ("Bob Esponja", "bob-esponja"),
    ("Guardiões da Galáxia", "guardioes-da-galaxia"),
    ("Winx Club", "winx-club"),
    ("Chaves", "vila-do-chaves"),
    ("Phineas e Ferb", "phineas-e-ferb"),
    ("Minions", "minions"),
    ("Os Pinguins de Madagascar", "pinguins-de-madagascar"),
]

FILME = (
    IMPORTS
    + """<canvas></canvas><script type=module>
import * as T from 'three'
import { carregarKit, prepararReceita, montarPreparada } from '/stream/torcedor3d/kit.js'
import { normalizar } from '/stream/torcedor3d/receita.js'
import { criarDesenho, enquadrar, acoesDe } from '/stream/torcedor3d/personagem.js'
window.pronto=(async()=>{
  const {ids, troca} = OPÇÕES
  const kit=await carregarKit()
  const bases=ids.map(id=>kit.catalogo.bases.find(b=>b.id===id))
  const W=300,H=290, fps=18, cols=Math.min(2,bases.length)
  const canvas=document.querySelector('canvas'), desenho=criarDesenho(canvas)
  const cam=new T.PerspectiveCamera(), cena=new T.Scene(), folha=document.createElement('canvas')
  folha.width=W*cols; folha.height=(H+26)*Math.ceil(bases.length/cols)
  const ctx=folha.getContext('2d'); desenho.renderer.setSize(W*1.3,H*1.3,false)
  const atores=[]
  for(const [i,b] of bases.entries()){
    const alternativos = ['7uekvjjb','9pthekbh'].filter(id=>id!==b.id)
    const outro=kit.catalogo.bases.find(base=>base.id===alternativos[i%alternativos.length])
    const receita=troca?outro.receita:b.receita
    const c=montarPreparada(kit,await prepararReceita(kit,normalizar(receita,kit.catalogo)))
    const a=acoesDe({acoes:kit.acoesPublicas},c.tem)[b.assinatura]
    if(!a) throw Error('Ação ausente: '+b.assinatura)
    atores.push({b,c,a})
  }
  const longo=new Set(['centelha_final','zoltraak','braco_elastico'])
  const frames=[], total=troca?15:Math.ceil(fps*(.24+Math.max(...atores.map(o=>o.a.dur))))
  for(let i=0;i<total;i++){
    ctx.fillStyle='#eef2f8';ctx.fillRect(0,0,folha.width,folha.height)
    for(const [j,{b,c,a}] of atores.entries()){
      const t=troca?i/(total-1)*a.dur*.995:Math.min(a.dur-.001,Math.max(0,i/fps-.12))
      cena.add(c.corpo); c.corpo.rotation.y=troca?.75:.19
      c.tocar(b.assinatura,t,0);c.expressao(a.exp(t));c.corpo.updateMatrixWorld(true)
      const dist=enquadrar(cam,'corpo',c.dy,W/H,c.topo,c.marcos);cam.position.z*=longo.has(b.assinatura)?1.54:1.28
      if(b.assinatura==='zoltraak'||b.assinatura==='centelha_final') cam.position.x=.43
      cam.updateMatrixWorld(true)
      desenho.desenhar(cena,cam,1.3,dist)
      const x=j%cols*W,y=Math.floor(j/cols)*(H+26)
      ctx.drawImage(canvas,x,y,W,H)
      ctx.fillStyle='#22354e';ctx.font='bold 14px sans-serif';ctx.textAlign='center'
      ctx.fillText(a.rotulo,x+W/2,y+H+14);cena.remove(c.corpo)
    }
    frames.push(folha.toDataURL('image/jpeg',.89).split(',')[1])
  }
  for(const {c} of atores){c.tocar('parado',0,0);c.descartar()}
  desenho.descartar()
  return frames
})().catch(e=>'ERRO '+e.stack)</script>"""
)


def prancha(bases, slug):
    import io

    itens = [{"nome": b["nome"], "valor": "base:" + b["id"]} for b in bases]
    comparar = slug in {"minions", "pinguins-de-madagascar", "phineas-e-ferb"}
    opcoes = dict(receitas=itens, cor="", natal=False, fundo="#ffffff", comparar=comparar)
    cabecalho = 163 if comparar else 0
    url = rodar(receitas.PAGINA % (IMPORTS, json.dumps(opcoes)), KIT_PADRAO)
    with Image.open(io.BytesIO(base64.b64decode(url.split(",", 1)[1]))) as captura:
        folha = Image.new("RGB", (996, cabecalho + 52 + 218 * len(itens)), "white")
        d = ImageDraw.Draw(folha)
        fonte = ImageFont.truetype("DejaVuSans.ttf", 15)
        if comparar:
            d.text((12, 72), "Na mesma escala", font=fonte, fill="#263952")
            for j, b in enumerate(bases):
                mini = captura.crop((1544, (j+1)*420-130, 1664, (j+1)*420))
                centro = 248 + j * 210
                folha.paste(mini, (centro - 60, 1))
                d.text((centro, 145), b["nome"], font=fonte, anchor="mm", fill="#263952")
        for i, angulo in enumerate(("Frente", "Três quartos", "Perfil", "Costas")):
            d.text((248 + i * 210, cabecalho + 25), angulo, font=fonte, anchor="mm", fill="#46566c")
        for j, b in enumerate(bases):
            y = cabecalho + 49 + j * 218
            d.line((12, y, 982, y), fill="#d4dce2")
            for k, palavra in enumerate(b["nome"].split()):
                d.text((10, y + 70 + 19 * k), palavra, font=fonte, fill="#263952")
            for i in range(4):
                tile = captura.crop((386 * i, 420 * j, 386 * (i + 1), 420 * (j + 1)))
                tile.thumbnail((204, 212), Image.Resampling.LANCZOS)
                folha.paste(tile, (248 + i * 210 - tile.width // 2, y + 3))
        folha.save(SAIDA / f"quarteto-{slug}.webp", quality=89, method=5)


def filme(bases, slug, troca):
    dados = dict(ids=[b["id"] for b in bases], troca=troca)
    frames = rodar(FILME.replace("OPÇÕES", json.dumps(dados)), KIT_PADRAO)
    prefixo = "outros-corpos" if troca else "assinaturas"
    nome = SAIDA / f"{prefixo}-{slug}.mp4"
    temporario = nome.with_suffix(".tmp.mp4")
    cmd = [
        "ffmpeg",
        "-loglevel",
        "error",
        "-y",
        "-f",
        "image2pipe",
        "-vcodec",
        "mjpeg",
        "-framerate",
        "7" if troca else "18",
        "-i",
        "pipe:0",
        "-c:v",
        "libx264",
        "-pix_fmt",
        "yuv420p",
        "-crf",
        "20",
        "-movflags",
        "+faststart",
        str(temporario),
    ]
    subprocess.run(cmd, input=b"".join(base64.b64decode(f) for f in frames), check=True)
    temporario.replace(nome)


def indice(lotes):
    secoes = []
    atalhos = []
    for universo, slug, bases in lotes:
        if not (SAIDA / f"assinaturas-{slug}.mp4").is_file():
            continue
        nome = html.escape(bases[0]["nome"] if universo == "Da comunidade" else universo)
        atalhos.append(f'<a href="#{slug}">{nome}</a>')
        elenco = " · ".join(html.escape(b["nome"]) for b in bases)
        teste = (
            f'<a href="outros-corpos-{slug}.mp4">Ver em outros corpos</a>'
            if (SAIDA / f"outros-corpos-{slug}.mp4").is_file()
            else ""
        )
        comparativo = SAIDA / f"revisao-movimento-{slug}.webp"
        filme_atual = SAIDA / f"assinaturas-{slug}.mp4"
        if comparativo.is_file() and comparativo.stat().st_mtime >= filme_atual.stat().st_mtime:
            teste += f' <a href="{comparativo.name}">Comparar com a versão anterior</a>'
        secoes.append(f'''<section id="{slug}"><h2>{nome}</h2><p>{elenco}</p>
<a href="quarteto-{slug}.webp"><img loading="lazy" src="quarteto-{slug}.webp" alt="Quatro vistas de {nome}"></a>
<details><summary>Ver comemorações</summary><video controls playsinline preload="none" src="assinaturas-{slug}.mp4"></video></details>{teste}</section>''')
    pagina = """<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Personagens para revisar</title><link rel="stylesheet" href="/stream/stream.css"><style>
:root{color-scheme:light}html,body{height:auto;overflow:visible;background:var(--paper);color:var(--navy)}
main{margin:0 auto;padding:clamp(12px,3vw,32px);max-width:1040px}section{margin:24px 0;padding:clamp(12px,3vw,24px);border:1px solid var(--navy)}
img,video{display:block;width:100%;height:auto}h1,h2{margin:0}p{margin:8px 0 16px}
summary,a{color:var(--klein)}summary{cursor:pointer;padding:12px 0}video{max-width:630px}
nav{display:flex;flex-wrap:wrap;gap:4px 16px}nav a{padding:6px 0}:focus-visible{outline:2px solid var(--klein);outline-offset:2px}
</style><main><h1>Personagens para revisar</h1><p>Aguardando sua revisão. Abra uma prancha para ampliar ou veja as comemorações em movimento.</p>"""
    navegacao = '<nav aria-label="Universos">' + "".join(atalhos) + "</nav>"
    (SAIDA / "index.html").write_text(pagina + navegacao + "".join(secoes) + "</main></html>")



def main():
    escolhidos = set(sys.argv[1:])
    if escolhidos.difference(s for _, s in FILA):
        sys.exit("Universo desconhecido")
    SAIDA.mkdir(parents=True, exist_ok=True)
    catalogo = json.loads((KIT_PADRAO / "catalogo.json").read_text())
    lotes = [
        (
            u,
            s,
            [
                b
                for b in catalogo["bases"]
                if b["universo"] == u and b.get("assinatura")
                and (u != "Da comunidade" or b["id"] == ("30f93a09eb" if s == "sr-su" else s))
            ],
        )
        for u, s in FILA
    ]
    for _, slug, bases in lotes:
        if escolhidos and slug not in escolhidos:
            continue
        prancha(bases, slug)
        print(slug, "quatro vistas", flush=True)
        for troca in (False, True):
            filme(bases, slug, troca)
        indice(lotes)
        print(slug, "filmes prontos", flush=True)


if __name__ == "__main__":
    main()
