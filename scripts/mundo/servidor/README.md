# Servidor do mundo

Protótipo local do multijogador: quem está onde, quem vê quem, quem senta. Só atende esta máquina (`127.0.0.1`), não
instala nada e não está publicado em lugar nenhum. As ameaças e o custo que ele responde estão em
[`mundo/seguranca-e-custo.md`](../../../mundo/seguranca-e-custo.md).

```sh
node scripts/mundo/servidor/servidor.mjs            # ws://127.0.0.1:8191/mundo
node scripts/mundo/servidor/moradores.mjs 20        # 20 pessoas passeando na praça (Ctrl+C tira)
node --test scripts/mundo/servidor/servidor.test.mjs
node scripts/mundo/servidor/inundar.mjs             # carga e ataque, cerca de um minuto, num servidor próprio
```

| Arquivo | O que é |
|---|---|
| `protocolo.js` | os bytes, as frases, os gestos e os códigos de saída. Serve pro navegador e pro Node |
| `lugares.js` | salas, destinos de viagem e assentos. Também serve pros dois |
| `mundo.mjs` | as regras |
| `casas.mjs` | a decoração e a porta de cada casa, conferidas com o catálogo da página |
| `rede.mjs`, `ws.mjs` | a porta: HTTP, WebSocket, limites |
| `guardas.mjs`, `disco.mjs`, `identidade.mjs` | baldes e bytes do mês · o que fica salvo · quem é quem |
| `cliente.mjs`, `moradores.mjs`, `inundar.mjs` | jogador sem navegador, passeantes, carga e ataque |

## Na página

Em desenvolvimento, o próprio servidor entrega `protocolo.js` e `lugares.js`. A origem da página precisa estar em
`MUNDO_ORIGENS` (já vem com a porta 8190).

```js
const { ANDANDO, FECHOS, FRASES, HZ, PARADO, VERSAO, escreverMover, lerDoServidor } = await import("http://127.0.0.1:8191/protocolo.js")

const pessoas = new Map() // id → { nome, visual, x, z, giro, estado }
let eu = null, hz = HZ, mandado = ""
const ws = new WebSocket("ws://127.0.0.1:8191/mundo")
ws.binaryType = "arraybuffer"
// sem `ficha`, a pessoa é um fantasma
ws.onopen = () => ws.send(JSON.stringify({ t: "entrar", v: VERSAO, ficha: "dev:lua_azul", lugar: "praca" }))

const receber = {
  bemvindo: (m) => { hz = m.hz },
  sala: (m) => { eu = { x: m.x, z: m.z, giro: m.giro, epoca: m.epoca, estado: PARADO }; pessoas.clear(); m.pessoas.forEach((p) => pessoas.set(p.i, p)) },
  entrou: (m) => pessoas.set(m.p.i, m.p),
  saiu: (m) => pessoas.delete(m.i),
  viajou: (m) => Object.assign(pessoas.get(m.i) ?? {}, m), // pula pra lá, sem deslizar
  frase: (m) => console.log(pessoas.get(m.i)?.nome, FRASES[m.f].texto),
  ritmo: (m) => { hz = m.hz },
  // o servidor me pôs em outro lugar: vale o dele, com a época nova
  chegou: (m) => Object.assign(eu, m), sentou: (m) => m.epoca !== undefined && Object.assign(eu, m), levantou: (m) => m.epoca !== undefined && Object.assign(eu, m),
}
ws.onmessage = ({ data }) => {
  if (typeof data === "string") { for (const m of JSON.parse(data)) receber[m.t]?.(m); return } // texto é sempre uma lista
  const m = lerDoServidor(data)
  if (m?.tipo === "correcao") Object.assign(eu, m)
  // guarda posição e hora, e desenha um pouco no passado, entre as duas últimas: de longe chega uma por segundo
  if (m?.tipo === "retrato") for (const p of m.pessoas) Object.assign(pessoas.get(p.i) ?? {}, p)
}
ws.onclose = ({ code }) => { clearTimeout(relogio); console.log(FECHOS[code]?.texto ?? "A conexão caiu.", "volta sozinho:", FECHOS[code]?.volta ?? true) }

// manda o que mudou, até `hz` vezes por segundo; nada se a rede está parada, pra não chegar tudo de uma vez depois
let relogio
function mandar() {
  relogio = setTimeout(mandar, 1000 / hz)
  if (!eu || ws.readyState !== 1 || ws.bufferedAmount > 200) return
  const b = escreverMover(eu), igual = b.join()
  if (igual !== mandado) { ws.send(b); mandado = igual }
}
mandar()
const pedir = (m) => ws.send(JSON.stringify(m)) // pedir({ t: "frase", f: 5 })
```

- **Não reconectar sozinho com `volta: false`.** Duas abas da mesma conta ficariam se derrubando pra sempre. Com
  `volta: true`, esperar 1, 2, 4… segundos, com um pouco de acaso.
- O fechamento com código fora da lista (1006) é queda ou porta recusada. O navegador não conta qual: `GET /estado`
  responde `{ v, modo, hz, pessoas, fantasmas, vagas }`, e `modo: "visita"` quer dizer que não adianta tentar.
- A página confere o chão com `SALAS[sala].cabe(x, z)`, de `lugares.js`. Fora dele o servidor devolve a pessoa.

## Protocolo, versão 1

Números em little-endian. Posição em `int16`, **200 por metro** (0,5 cm, até ±163,8 m). Giro em `uint8`, 256 por volta,
0 olha pra +z. A altura é da página.

Estado: `0` parado · `1` andando · `2` correndo · `3` sentado · `4` dentro de casa (some da rua) · `5` no trem · `16 + n` fazendo o gesto `n` de `GESTOS`.

### Binário

**Mover** (cliente → servidor, 8 bytes, até 10 por segundo). Estado só 0, 1, 2 ou 4: gesto, assento e trem são pedidos.

| byte | 0 | 1 | 2–3 | 4–5 | 6 | 7 |
|---|---|---|---|---|---|---|
| | `1` | época | x | z | giro | estado |

**Retrato** (servidor → cliente, 2 + 8 por pessoa), num quadro só, apenas quem mudou:

| byte | 0 | 1 | então, por pessoa: 0–1 | 2–3 | 4–5 | 6 | 7 |
|---|---|---|---|---|---|---|---|
| | `1` | tique | id `uint16` | x | z | giro | estado |

O tique conta décimos de segundo e dá a volta em 256, mesmo com o ritmo reduzido. Até 12 m, todo retrato; até 30 m, um a
cada 3; além disso, um a cada 10. Fantasma recebe na metade do ritmo.

**Correção** (servidor → cliente, 8 bytes): `2`, época, x, z, giro, estado. A página vai pra lá.

**Época**: muda toda vez que o servidor põe a pessoa em algum lugar. Movimento com época velha é ignorado, então o que
estava a caminho durante uma viagem não conta.

### JSON

O cliente manda um objeto por quadro, até 512 bytes; só `decorar` pode ter até 3 KB. O servidor manda sempre uma **lista** de objetos.

| Cliente manda | |
|---|---|
| `{t:"entrar", v, ficha?, lugar}` | o primeiro, em até 5 s |
| `{t:"ir", lugar}` | viagem pra um destino de `LUGARES`, inclusive dentro do cinema, do fliperama e da oficina. Fantasma também pode |
| `{t:"ir", x, z, giro}` | viagem até um ponto da mesma sala, como ao lado de um amigo |
| `{t:"embarcar", l}` | lugar `l` do trem, a até 8 m de uma estação. Um por pessoa |
| `{t:"frase", f}` · `{t:"gesto", g}` | números em `FRASES` e `GESTOS` |
| `{t:"sentar", a}` · `{t:"levantar"}` | `a` em `ASSENTOS`, a até 3 m |
| `{t:"casa"}` · `{t:"visitar", i}` ou `m` | entra na própria casa · na de alguém |
| `{t:"porta", aberta}` · `{t:"decorar", planta}` | só da própria casa. Trancar põe as visitas na rua |
| `{t:"bloquear", i}` ou `m` · `{t:"desbloquear", b}` | `i` pessoa, `m` morador, `b` da lista de bloqueados |
| `{t:"denunciar", i, motivo}` ou `m` | número em `MOTIVOS`. Vale até 5 min depois que a pessoa saiu |

| Servidor manda | |
|---|---|
| `bemvindo {i, nome, visual, fantasma, hz, bloqueados:[{b,nome}]}` | uma vez |
| `sala {sala, lugar, x, z, giro, epoca, pessoas, moradores, fantasmas}` | ao entrar e ao trocar de sala |
| `entrou {p:{i, nome, visual, x, z, giro, estado, a?, m?}}` · `saiu {i}` | `a` assento, `m` o morador que ela é |
| `chegou {lugar, x, z, giro, epoca}` · `viajou {i, x, z, giro}` | eu · outra pessoa, na mesma sala |
| `frase {i, f}` · `sentou {i, a}` · `levantou {i}` | os meus vêm com posição e época |
| `morador {m, online}` · `{m, fora:true}` · `{m, nome, …}` | mudou · some da lista · volta pra lista |
| `bloqueado {b, nome}` · `desbloqueado {b}` · `denunciado` | |
| `emcasa {i, nome, sim}` | quem está em casa com a porta aberta. Só pra quem está nas ilhas |
| `planta {planta}` · `porta {aberta}` · `trancou` | o dono mudou a casa · a minha porta · fui pra rua |
| `fantasmas {n}` · `ritmo {hz}` · `visita` | |
| `recusado {de, motivo}` | `calma`, `fantasma`, `cheio`, `longe`, `ocupado`, `sentado`, `em_pe`, `pessoa`, `lugar`… |

Os códigos de fechamento e o texto de cada um estão em `FECHOS`.

## Regras

- **Velocidade**: 2,2 m/s andando, 4,6 correndo, com 15% de folga. Dá pra juntar até 1,2 s de passo, pra rede que
  engasga; passou disso, volta pro último lugar bom. Vinte correções seguidas derrubam.
- **Uma conexão por conta**, a mais nova fica. Assento é de quem pediu primeiro e fica livre quando a pessoa sai.
- **Bloqueio** vale pros dois lados e fica salvo. Some a pessoa, as frases dela e a casa de morador dela.
- **Casa**: 12 pessoas, sem fantasma. Até 60 peças, só do catálogo, então ninguém põe texto nem imagem própria na parede.
  Numa casa, `sala` traz `casa {dono, minha, planta, aberta?}` e os assentos são contados pela ordem das peças
  (`assentosDe`, em `bancada/catalogo.js`). Sair é `ir {x, z, giro}`, a calçada de onde a pessoa veio. O servidor
  confere se a decoração cabe no Σ da pessoa (`cabe`) e recusa com `sigma`. Sem saber o Σ, só aceita mudar de lugar ou
  guardar o que já estava lá. O Σ vem de `MUNDO_SIGMA_API`; nas contas de teste, é 2.310.
- **Vagas**: 100 pessoas e 40 fantasmas, contados à parte; cada sala tem o seu limite em `lugares.js`. Por endereço, 8
  conexões e 3 fantasmas.
- **Bytes do mês** (UTC), entrada e saída, com IP, TCP e TLS estimados. Em 70% o ritmo cai pela metade. Em 90% todo mundo
  recebe `visita` e a porta fecha até o mês virar. O arquivo estragado impede o servidor de ligar, de propósito: começar
  do zero esqueceria o que já foi gasto.

## Ajustes

Nenhum valor secreto entra no repositório.

| Variável | Padrão | |
|---|---|---|
| `MUNDO_PORTA` | 8191 | ou o primeiro argumento |
| `MUNDO_PASTA` | `~/.local/share/muanlartins/mundo` | `bytes.json`, `pessoas.json`, `casas.json`, `denuncias.jsonl`. `memoria` não salva nada |
| `MUNDO_LIMITE_GB` | 1000 | por mês |
| `MUNDO_ORIGENS` | porta 8190 | separadas por vírgula |
| `MUNDO_MORADORES` | `moradores.exemplo.json` | gente inventada no exemplo |
| `MUNDO_ADMIN_CHAVE` | sem admin | abre as rotas abaixo |
| `MUNDO_PROXY_SEGREDO` | sem proxy | com ele, só entra quem traz o segredo em `MUNDO_PROXY_CABECALHO` (`x-mundo-segredo`), e o endereço vem de `MUNDO_PROXY_IP` (`cloudfront-viewer-address`). As fichas `dev:` param de valer |
| `MUNDO_TWITCH_CLIENTE` | sem Twitch | confere a ficha com a Twitch. Testado só com respostas simuladas |
| `MUNDO_PING_MS`, `MUNDO_PONG_MS` | 15000 | |

```sh
curl -X POST -H "x-mundo-admin: $MUNDO_ADMIN_CHAVE" -d '{"i": 12, "horas": 24}' http://127.0.0.1:8191/admin/expulsar
```

Também há `GET /admin/pessoas` e `GET /admin/estado`, com a mesma chave. `expulsar` aceita `conta` no lugar de `i`.

## Trocar quem diz quem é

`criarServidor({ identificar })` recebe `async (ficha) => ({ conta, nome, visual })`, `null` se a ficha não vale, e um erro
se não deu pra conferir. O nome e o personagem só vêm daí. `criarTwitch({ clientId, perfilDe })` já faz isso com a
Twitch; falta ligar o `perfilDe` no perfil do site.
