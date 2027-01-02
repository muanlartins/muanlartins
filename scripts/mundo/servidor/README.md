# Servidor do mundo

Protótipo local do multijogador: quem está onde, quem vê quem, quem senta. Só atende esta máquina (`127.0.0.1`), não
instala nada e não está publicado em lugar nenhum. As ameaças e o custo que ele responde estão em
[`mundo/seguranca-e-custo.md`](../../../mundo/seguranca-e-custo.md).

```sh
node scripts/mundo/servidor/servidor.mjs            # ws://127.0.0.1:8191/mundo
node scripts/mundo/servidor/moradores.mjs 20        # 20 pessoas passeando na praça (Ctrl+C tira)
node --test scripts/mundo/servidor/*.test.mjs       # uns 15 segundos
node scripts/mundo/servidor/inundar.mjs             # carga e ataque, cerca de um minuto, num servidor próprio
```

| Arquivo | O que é |
|---|---|
| `protocolo.js` | os bytes, as frases, os gestos e os códigos de saída. Serve pro navegador e pro Node |
| `lugares.js` | salas, destinos de viagem e assentos. Também serve pros dois |
| `mundo.mjs` | as regras |
| `contas.mjs`, `bichos.js` | o que fica de cada conta, em SQLite (`contas.db`), e a cópia do dia · os bichos que existem |
| `canal.mjs`, `autorizar.mjs` | quem segue e quem está banido · a autorização do canal, uma vez |
| `avisos.mjs` | denúncias e dados do mês no Discord |
| `casas.mjs` | a decoração e a porta de cada casa, conferidas com o catálogo da página |
| `rede.mjs`, `ws.mjs` | a porta: HTTP, WebSocket, limites |
| `guardas.mjs`, `disco.mjs`, `identidade.mjs` | baldes e bytes do mês · o que fica salvo · quem é quem |
| `cliente.mjs`, `moradores.mjs`, `inundar.mjs` | jogador sem navegador, passeantes, carga e ataque |

## Na página

`bancada/rede.js` é o cliente: liga, desenha os outros e pede as coisas. `protocolo.js` e `lugares.js` vêm da origem da
página, que precisa estar em `MUNDO_ORIGENS` (já vem com a porta 8190 e a 3000).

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

O tique conta décimos de segundo e dá a volta em 256, mesmo com o ritmo reduzido. São 5 por segundo. Até 12 m, todo retrato; até 30 m, um a
cada 2; além disso, um a cada 5. No máximo 24 pessoas em cada um: as mais perto e as que esperam há mais tempo vão antes. Fantasma recebe na metade do ritmo.

**Correção** (servidor → cliente, 8 bytes): `2`, época, x, z, giro, estado. A página vai pra lá.

**Época**: muda toda vez que o servidor põe a pessoa em algum lugar. Movimento com época velha é ignorado, então o que
estava a caminho durante uma viagem não conta.

### JSON

O cliente manda um objeto por quadro, até 512 bytes; só `decorar` pode ter até 3 KB. O servidor manda sempre uma **lista** de objetos.

| Cliente manda | |
|---|---|
| `{t:"entrar", v, ficha?, lugar?}` | o primeiro, em até 5 s. Sem `lugar`, o servidor escolhe: onde parou, a cama ou a praça |
| `{t:"ir", lugar}` | viagem pra um destino de `LUGARES`, inclusive dentro do cinema, do fliperama e da oficina. Fantasma também pode |
| `{t:"ir", x, z, giro}` | viagem até um ponto da mesma sala, como ao lado de um amigo |
| `{t:"embarcar", l}` | lugar `l` do trem, a até 8 m de uma estação. Um por pessoa |
| `{t:"frase", f}` · `{t:"gesto", g}` | números em `FRASES` e `GESTOS` |
| `{t:"sentar", a}` · `{t:"levantar"}` | `a` em `ASSENTOS`, a até 3 m |
| `{t:"casa"}` · `{t:"visitar", i}` ou `m` | entra na própria casa · na de alguém |
| `{t:"porta", aberta}` · `{t:"decorar", planta}` | só da própria casa. Trancar põe as visitas na rua |
| `{t:"bicho", bicho}` · `{t:"morar", ilha}` | `"gato/preto"` ou `""` · `vizinhanca` ou `mirante` |
| `{t:"apagar", nome}` | apaga tudo da própria conta; `nome` é o dela |
| `{t:"expulsar", i, horas?}` | só o dono do canal. Sem `horas`, pra sempre |
| `{t:"bloquear", i}` ou `m` · `{t:"desbloquear", b}` | `i` pessoa, `m` morador, `b` da lista de bloqueados |
| `{t:"denunciar", i, motivo}` ou `m` | número em `MOTIVOS`. Vale até 5 min depois que a pessoa saiu |

| Servidor manda | |
|---|---|
| `bemvindo {i, nome, visual, fantasma, hz, bloqueados:[{b,nome}], sigma, bicho, mora, novo, dono, porque?}` | uma vez. `porque: "seguir"`: a conta vale, mas não segue o canal |
| `sala {sala, lugar, x, z, giro, epoca, pessoas, moradores, fantasmas}` | ao entrar e ao trocar de sala |
| `entrou {p:{i, nome, visual, x, z, giro, estado, s, b?, a?, m?}}` · `saiu {i}` | `s` Σ, `b` bicho, `a` assento, `m` o morador que ela é |
| `chegou {lugar, x, z, giro, epoca}` · `viajou {i, x, z, giro}` | eu · outra pessoa, na mesma sala |
| `frase {i, f}` · `sentou {i, a}` · `levantou {i}` | os meus vêm com posição e época |
| `morador {m, online}` · `{m, fora:true}` · `{m, nome, …}` | mudou · some da lista · volta pra lista |
| `bicho {i, b}` · `mora {ilha}` · `expulso {nome}` | |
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
| `MUNDO_PASTA` | `~/.local/share/muanlartins/mundo` | `contas.db`, `copias/`, `bytes.json`, `pessoas.json`, `denuncias.jsonl`, `canal.json`. `memoria` não salva nada |
| `MUNDO_LIMITE_GB` | 1000 | por mês |
| `MUNDO_ORIGENS` | porta 8190 | separadas por vírgula |
| `MUNDO_MORADORES` | `moradores.exemplo.json` | gente inventada no exemplo |
| `MUNDO_ADMIN_CHAVE` | sem admin | abre as rotas abaixo |
| `MUNDO_PROXY_SEGREDO` | sem proxy | com ele, só entra quem traz o segredo em `MUNDO_PROXY_CABECALHO` (`x-mundo-segredo`), e o endereço vem de `MUNDO_PROXY_IP` (`cloudfront-viewer-address`). As fichas `dev:` param de valer |
| `MUNDO_TWITCH_CLIENTE` | sem Twitch | confere a ficha com a Twitch. Testado só com respostas simuladas |
| `MUNDO_CANAL_ID` | sem canal | o número do canal. Com a chave (`MUNDO_CANAL_CHAVE`, `canal.json` na pasta), só mora quem segue, banido não entra e o canal é o dono |
| `MUNDO_DISCORD_WEBHOOK` | sem Discord | pra onde vão as denúncias |
| `MUNDO_PING_MS`, `MUNDO_PONG_MS` | 15000 | |

```sh
curl -X POST -H "x-mundo-admin: $MUNDO_ADMIN_CHAVE" -d '{"i": 12, "horas": 24}' http://127.0.0.1:8191/admin/expulsar
```

Também há `GET /admin/pessoas` e `GET /admin/estado`, com a mesma chave. `expulsar` aceita `conta` no lugar de `i`.

`POST /admin/cinema` diz o que passa no cinema: `{sessao, etapa, conteudo, agito}`, repetido a cada 20 s pela página da live, ou `null` pra encerrar. Todo mundo
recebe `{t:"cinema", sessao}`, e quem chega depois recebe junto da `sala`. Sem notícia por um minuto, a sessão acaba. Só canal da Twitch e vídeo do YouTube
passam; o resto vira "a live do canal" (`cinema.js`). Ela e `/admin/torcida` são as únicas rotas de admin que um navegador pode chamar, e só dos endereços de `MUNDO_ORIGENS`.

`POST /admin/torcida` diz quem está no chat e o que falou: `{lugar, pessoas:[{login, id, ha}], falas:[{login, id, texto, emotes, m}], apagar:[{m} | {login, segundos} |
{todos}]}`; `lugar: null` encerra, e um minuto sem notícia também (`torcida.mjs`). Cada um vira uma pessoa do mundo sentada ali, sem conexão própria e fora da conta
de vagas. Quem entra com a mesma conta assume o corpo. `{t:"automatico", sim}` solta ou retoma os comandos; andar, levantar ou ir a outro lugar também retoma.
Saem daqui `fala`, `faz`, `ola`, `calou`, `live` e `automatico`. Os personagens, o Σ e o grito vêm de `MUNDO_PERFIL_API` e `MUNDO_SIGMA_API`; sem elas, cada um é o
padrão do próprio nome. As regras de quem é desenhado são as do site: `perfis.mjs` usa `public/stream/torcedor3d/elenco.js`, que vai junto no dia de publicar.

## Trocar quem diz quem é

`criarServidor({ identificar })` recebe `async (ficha) => ({ conta, nome, visual })`, `null` se a ficha não vale, e um erro
se não deu pra conferir. O nome e o personagem só vêm daí. `criarTwitch({ clientId, canal, perfilDe })` já faz isso com a
Twitch; falta ligar o `perfilDe` no perfil do site.

## Trazer uma cópia de volta

Com o mundo desligado: guarde a `contas.db` de agora, e as `-wal` e `-shm` dela, em outra pasta, ponha `copias/contas-AAAA-MM-DD.db` no lugar com o nome
`contas.db` e ligue.
