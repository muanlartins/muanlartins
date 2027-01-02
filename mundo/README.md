# Mundo muanlartins

O site vira a entrada de um mundo que existe 24 horas, onde moram os personagens da torcida e onde a live é mais uma
câmera. Este é o ponto de partida de quem for mexer nele. Decisões do Luan, 2026-12-31.

- [Estilo](estilo.md): como o mundo se parece, com as regras de cor, forma e luz.
- [Segurança e custo](seguranca-e-custo.md): o que nunca pode acontecer e o que impede.
- [Inventário](inventario.md): cada página e cena de hoje e o lugar dela no mundo.
- [Ilhas por rank](ilhas.md): as ilhas de moradia e de como os ranks de Σ crescem.
- [Bichinhos](bichinhos.md): quem são, como se mexem e como fazer outro.
- [A torre](aincrad.md): os andares e o combate, com um protótipo pra jogar.
- [As próximas sessões](sessoes.md): como o trabalho se divide daqui, e o que cada parte precisa.
- [A live dentro do mundo](live.md): cada cena, painel e comando de hoje, o lugar dele aqui e a ordem dos passos.
- [Menu](menu.md): o menu rápido, o que já faz e o que falta.

## O que está decidido

- **Deixou de ser segredo** (Luan, 2027-01-02: ele já contou). O que vale agora: **o site e a live de hoje não mudam** até o mundo estar completo, e
  a virada é uma só. Nada de roadmap, link ou release antes disso.
- **Toda cena da live vira um lugar do mundo** e o site inteiro também. Os painéis de hoje mandam nos lugares; redesenhar fica pro fim ([live.md](live.md)).
- Visitar o mundo na live é mostrar o navegador, com a câmera ligada, como em qualquer jogo.
- Um bairro pequeno e denso que cresce, em ilhas no céu ligadas por um trem. Viajar não tem tela de carregamento.
- Várias ilhas de moradia, as mais privilegiadas conforme o rank de Σ. Os ranks crescem junto com a torcida.
- Servidor de preço fixo, na região mais barata (`us-east-1`). Nunca pagar por mensagem.
- Σ é a moeda e nunca é gasta: o rank abre o catálogo e o total de Σ é quanto cabe montado. O do Pix conta igual.
- Mora no mundo quem entrou uma vez com a Twitch e segue o canal (Luan, 2027-01-01). O resto é um fantasminha que observa.
  Quem é banido na Twitch fica fora. Só o Luan expulsa, e as denúncias chegam no Discord.
- Quem volta em menos de 10 minutos aparece onde parou. Depois disso, acorda na própria cama.
- Chat próprio de texto e de voz, com canal global e de perto (Luan, 2027-01-02), numa sessão só dele. Até lá, só mensagens prontas. Ninguém é teleportado
  porque falou no chat da Twitch.
- Cenário colorido e pintado. O azul Klein é só do que é mágico.
- Canal, conteúdo, pessoal e profissional deixam de ser divisões. Tudo tem um lugar no mundo e um atalho no menu.
- O Pix também abre ilha. Depois de Lenda, cada degrau é um andar de uma torre no céu, que ganha a própria sessão.
- Por enquanto o Luan é um morador como os outros. RPG, guildas e segredos ficam pra depois.

## Onde está

| Parte | Estado em 2027-01-01 |
|---|---|
| Direção: praça, vizinhança, menu, ilhas por rank | aprovada |
| Personagens leves, com animação na placa de vídeo | pronto |
| Andar, correr, pular, sentar, câmera atrás | refeito depois do feedback de 01/01; pra ver |
| Trem do céu, com três estações | agora vem quando se chama e diz pra onde vai; pra ver |
| Mirante, a ilha de quem chegou no Diamante | pra ver ([ilhas.md](ilhas.md)) |
| Entrada com a Zosia e a Lumi, e três tarefas pra começar | pra ver; os textos são rascunho |
| Cada cena da live é uma ilha, e se entra andando: Cinema, Fliperama, Oficina, Ginásio, Festa, Estádio, Tribunal, Escola, Teatro, Estúdio, Sala de Análise, Consultório | pra ver |
| Castelo de andares no céu, visto de todo lugar, e o andar 1 com o de cima por teto | pra ver |
| Casa com 39 móveis, decorar, visitar vizinho | pra ver |
| Visitar a casa de quem está online, com porta que tranca | pra ver; precisa do servidor |
| Bichinhos: gato, cachorro, nuvelo e dragãozinho | pra ver ([bichinhos.md](bichinhos.md)) |
| Várias pessoas juntas, visitante sem corpo | funciona no servidor desta máquina |
| Câmera que passeia | pra ver |
| Cinema na live, com o painel de hoje, e a mesma sessão pra quem está no mundo | pra ver; ainda não aberto no OBS ([live.md](live.md)) |
| Torre e combate | proposta com um andar jogável ([aincrad.md](aincrad.md)) |
| Entrar com a Twitch de verdade | pronto (`?twitch`); testado com uma Twitch simulada, falta a conta do Luan |
| Casa, bicho, ilha e lugar salvos na conta | pronto |
| Bloquear, denunciar, expulsar, apagar os próprios dados | pronto, no menu |
| Moradores de verdade, com o personagem de cada um, no lugar dos inventados | falta, e é obrigatório antes de abrir |
| Celular e notebook fraco de verdade | falta medir |
| Servidor na AWS | nada contratado |

## Desempenho

Medido em 2026-12-31 num Chromium sem janela, 1920×1080, RTX 4070 pelo WSL, o melhor de cinco (a máquina estava em uso;
as medidas de cada linha variaram até 1,7×). **Falta medir em celular e em notebook sem placa de vídeo**, que é onde
o projeto pode falhar.

| Personagens | Como é hoje | Malha única | Malha única, 3 níveis |
|---|---|---|---|
| 20 | | | 7,5 ms · 41 desenhos |
| 60 | 56,5 ms · 1.725 desenhos | 20,3 ms · 121 | 16,3 ms · 89 |
| 100 | | | 25,3 ms · 129 |

**Segunda imagem** (praça e bairro, 1920×1080, 43 mil tufos de grama, bloom): 11 ms com 34 personagens, 16,8 ms com 60;
48 desenhos, 1,7 milhão de triângulos. Pra baixar: 7,7 MB as duas ilhas, a grama e a textura, comprimidas. Os triângulos
subiram pela grama (`?grama=0.3` desenha menos), o primeiro corte num aparelho fraco.

A primeira imagem:

A praça inteira com 26 personagens, em 1600×900: 8 a 14 ms, 52 desenhos, 1,15 milhão de triângulos. O arquivo dela tem
33 MB e cai pra 5,3 MB comprimido (2,7 MB com gzip).

**Tudo junto, hoje** (1280×720, 34 personagens, trem, bichos e menu): entre **9 e 13 ms** por quadro na
praça, com as três ilhas; sozinho na ilha, 7 ms. A conta da página é 0,2 a 0,4 ms; o resto é desenho. Casa, cinema, fliperama e oficina ficam
entre 79 mil e 450 mil triângulos. 

**A abertura** (2027-01-01): só a praça é esperada; a vizinhança e o Mirante baixam depois e sobem de trás das nuvens (`trazer`, em
`ilha.html`), e ninguém é desenhado onde o chão ainda não chegou. Os moradores também chegam depois (`vestirTodos`, em `moradores.js`): até
o corpo baixar, cada um vive o dia dele sem aparecer. Numa linha simulada de 20 Mb/s, entra-se em 5,4 s (eram 14) e está tudo pronto em
16,5 s. "Imagem: Automática" desce um degrau sozinha quando a máquina não passa de uns 40 quadros por segundo (`sentir`, em `mundo.js`). Com outros programas usando a placa, a praça já mediu
30 ms: antes de concluir que algo ficou lento, medir de novo com a máquina livre.

**Por que ficou leve:** cada pessoa é uma malha só, com quatro níveis de detalhe, e a animação é lida de uma textura com os
movimentos de todo mundo (`movimentos.mundo`). O processador não mexe mais em osso.

**Armadilha, duas vezes:** atributo de vértice que não ocupa um múltiplo de 4 bytes é convertido pelo driver a cada desenho.
Os personagens foram de 156 pra 25 ms ao alinhar; a ilha comprimida, de 100 pra 13 ms (`alinhar`, em `ilha.html`). Visto
no WSL; no Windows e no celular ainda não medi.

**Medir num aparelho** (`bancada/medicao.js`): `ilha.html?menu&direto&medir` passeia sozinho por um minuto e pouco, desliga uma parte da
imagem por vez e manda os números pro servidor de teste, em `~/.local/share/muanlartins/mundo/medidas`. Depois, jogando, manda uma linha a
cada 5 segundos (é onde se vê se esquenta). `&medir=jogo` só observa. O celular chega no servidor de teste pelo Tailscale, nunca pela internet.

**No Galaxy S24 Ultra** (2027-01-01, imagem "Alta", antes dos cortes): 60 quadros por segundo em cinco lugares e 56 na Festa; jogando, caía
pra 42 a 50 na Festa e na praça. Baixar a resolução quase não muda nada: **quem pesa no celular é o triângulo**. Por isso:

| Milhões de triângulos por quadro | Antes | Depois |
|---|---|---|
| Praça · Vizinhança · Mirante | 2,8 · 2,4 · 3,3 | 1,7 · 1,5 · 1,5 |
| Escola · Festa | 3,6 · 4,5 | 2,0 · 2,1 |
| Memória da página | 497 a 561 MB | 326 a 347 MB |

Depois dos cortes, no mesmo celular: 60 cravados nos seis lugares, a Festa também. O teto da tela é 60 quase sempre (às vezes 120), então a
folga só aparece jogando. O tempo por quadro medido "sem a tela" quase não mudou (uns 28 ms): o celular baixa o próprio ritmo quando sobra,
e esse número não serve pra comparar versões nele. Vale o de quadros por segundo.

**A entrada:** 18 MB (eram 33). Numa internet simulada de 16 Mb/s, entra-se em 21 s (eram 31). Até tudo chegar, só vem inteiro o lugar onde a
pessoa está (`chegando`, em `cenas.js`); a casa da Festa e os terrenos perto vêm logo depois.

- Cada ilha é dividida em pedaços de 20 m ao carregar (`bancada/fatias.js`), e só se desenha o que aparece ou faz sombra.
- Praça, Vizinhança e Mirante também têm versão leve de longe (`GRANDES`, em `ilha.html`; `blender/longe.sh`). A inteira vem a 24 m da beira.
- A casa da Festa do mundo é `modelos/festa-leve/` (`blender/festa-leve.sh`), com metade dos triângulos; a da live não muda.
- **Limite pras outras sessões:** nenhum lugar passa de 2 milhões de triângulos por quadro (`__medir()` diz). Peça nova grande entra em pedaços.

**Decidido pro celular** (Luan, 2027-01-01): o mundo inteiro, mais simples; deitado; recomendar Wi-Fi; e um modo "light", com o essencial do
site, pra quem não aguenta. Aparelho de teste: Galaxy S24 Ultra; o mais fraco ao alcance é um A54.

## Como funciona

- **O chão** (`chao.mundo`) é uma grade de 20 cm tirada dos próprios modelos: onde se pisa, a que altura e o que tapa a
  câmera. Mudou uma ilha, tem que refazer. O Mirante é guardado no mesmo nível das outras, e `ALTO`, em `chao.js`, soma a
  altura dele.
- **A rotina** de cada morador e **o trem** são contas em cima do relógio. Todo mundo vê a mesma coisa sem o servidor
  mandar nada.
- **As ilhas das cenas** (`bancada/cenas.js`, `ILHAS` em `servidor/lugares.js`, `blender/mapa.py`): nada de teleporte. De longe, a ilha é a versão
  leve (`blender/longe.sh`, um oitavo dos triângulos, sem grama); a 42 m da beira vem a inteira, a 26 m do prédio vem a sala, e o prédio se abre do
  telhado pra baixo quando se pisa na soleira. O Estádio é a céu aberto (`aberto`), sem sala.
- **O que se faz em cada uma** (`bancada/cenarios.js`): lição na lousa da Escola, martelo no Tribunal, refletor que segue quem sobe no palco do Teatro, NO AR
  no Estúdio quando alguém senta, três visões de uma jogada de exemplo na Análise, respirar junto no Consultório. Os quadros são contas sobre o
  relógio. O Estádio não tem nada pra fazer, de propósito: a bola saiu em 2027-01-01 e a sessão 6 decide o que ele vira.
- **Os assentos das salas novas** saem dos modelos (`node scripts/mundo/blender/assentos.mjs`). A ordem deles é o que o servidor manda: assento novo vai no fim.
- **Pular em cima das coisas:** `chao.mundo` guarda também a altura do que não é chão (`cima`: borda da fonte, banco, mureta). `pe` é onde o pé fica e
  `solto` é o passo no ar, na água e em cima de algo (`chao.js`). Os moradores e os caminhos só usam o chão.
- **Piscina da Festa** (`PISCINA`, em `servidor/lugares.js`): entra-se andando ou pulando; `nadar` e `boiar` são os do kit. O bichinho espera na beira.
- **Portas da Festa** (`bancada/portas.js`): as do modelo vinham abertas no meio do vão; saem da malha ao carregar e entram outras, que abrem pra longe
  de quem chega. O batente desce inteiro com a parede.
- **Carregamento:** `#carga`, em `ilha.html`, até a praça aparecer; depois a entrada, com os botões só quando todas as ilhas chegaram (ou em 60 s).
- **Lugar fechado** é uma cena própria (`sala.js`), com luz e chão próprios. A parede entre você e a câmera some, como numa
  casa de boneca. Só carrega quando alguém entra.
- **Cinema:** a live é o player do YouTube atrás da imagem, com um furo na tela por onde ele aparece. Conta como
  visualização normal. Com uma sessão no ar (`bancada/cinema.js`), quem manda é o painel da live; as lives gravadas são só pra quando não há sessão.
- **Cena da live:** `&cena=cinema` é a página do OBS (`bancada/televisao.js`). O servidor repassa a sessão por `/admin/cinema`, e `servidor/cinema.js`
  diz o que pode sair do PC do Luan.
- **O piso de cada sala** fica 1,2 cm acima do chão da ilha (`ACIMA`, em `sala.js`). Na mesma altura, o chão claro aparecia por cima.
- **Fliperama:** Duelo e Corrida são as páginas que o canal já tem. Nelas a pessoa assiste, não joga. A Torre se joga.
- **Casa da Festa:** é a mesma casa da live (`public/stream/festa/casa_assada.js`), inteira, com as paredes que abaixam. O portão fica na praça. `bancada/festa.js`
  acha o chão livre e os 56 assentos no próprio modelo, abre a vista entre a câmera e a pessoa, e acende as luzes à noite. Os GLBs saem da release
  `personagens-festa-casa` e passam pelo `gltf-transform meshopt` pra `modelos/festa/` (67 MB viram 17, 11 na rede). Mudou a casa? Atualize `DA_FESTA` em `servidor/lugares.js`.
- **Ginásio:** a arena é a do Ringue (`public/stream/ringue/arena.js`), 35% maior pro tamanho do nosso povo. O treino sai do relógio do mundo
  (`treino` em `bancada/ginasio.js`): 49 segundos, saudação, golpes, uma queda e uma reverência, igual pra todo mundo e sem mandar nada pelo
  servidor. A arquibancada de longe são retratos dos moradores. `bancada/assado.js` é o que qualquer cenário assado da live usa pra entrar no mundo.
- **Oficina:** o quadro lê `content/changelog.ts`.
- **Decorar:** o que está montado não passa do total de Σ, e o rank abre o catálogo (`catalogo.js`). Trocar é de graça.

## Arquivos

| Onde | O quê |
|---|---|
| `bancada/ilha.html` | a página: carrega as ilhas, as pessoas, a luz |
| `bancada/mundo.js`, `controle.js`, `menu.js` | você no mundo, teclado e toque, o menu |
| `bancada/chegada.js`, `gatas.js` | a entrada, e a Zosia e a Lumi |
| `bancada/sala.js`, `casa.js`, `interiores.js` | lugar fechado, a casa, os três prédios |
| `bancada/bichos.js`, `trem.js`, `moradores.js`, `rotina.js` | bichinhos, trem, moradores |
| `bancada/rede.js`, `servidor/` | as outras pessoas ([como funciona](../scripts/mundo/servidor/README.md)) |
| `bancada/conta.js` | entrar com a Twitch, do mesmo jeito que o site |
| `bancada/camera.js` | a câmera que passeia |
| `bancada/televisao.js`, `cinema.js`, `servidor/cinema.js` | o mundo na live, e a sessão do Cinema |
| `bancada/visual.js`, `texturas/` | luz, pintura, céu, grama, bloom |
| `blender/`, `assar/` | os modelos, e o que se tira deles |
| `aincrad/` | a torre |
| `bancada/plateia.js`, `servidor/torcida.mjs`, `perfis.mjs` | o chat da Twitch virando gente no lugar da live |
| `assar/forno.mjs`, `forno.js` | assa o personagem de cada pessoa na primeira vez que alguém a vê, e guarda em `modelos/gente/feitos/` |

## Rodar

```sh
node scripts/mundo/bancada/servidor.mjs                         # a página, em http://127.0.0.1:8190/bancada/ilha.html?menu
MUNDO_PASTA=memoria node scripts/mundo/servidor/servidor.mjs    # só pra ter mais gente, porta 8191
```

| No endereço, depois de `?menu` | |
|---|---|
| `&chegada` · `&direto` | repete a chegada inteira · pula a entrada |
| `&servidor&ficha=ana` · `&servidor` | entra como `ana` · como visitante |
| `&twitch` | entra com a Twitch de verdade; só na porta 3000 (`servidor.mjs 3000`), que a Twitch conhece |
| `&camera` · `&hora=noite` · `&hora=real` | a câmera da live · a hora do dia |
| `&cena=cinema` | o Cinema como a live mostra, comandado pela aba Cinema de `/stream/sala-painel.html` no mesmo endereço |
| `&gente=8` · `&grama=0.3` · `&dpr=1` | pra aparelho fraco |

Pra refazer os modelos, que ficam fora do git, em `~/.local/share/muanlartins/mundo/modelos`:

```sh
uv run --no-project --with numpy --with pillow python3 -I scripts/mundo/texturas/pintar.py ~/.local/share/muanlartins/mundo/modelos/pintura.webp
scripts/mundo/blender/fazer.sh praca bairro mirante trilho trem-loco trem-carro moveis quarto sala-cinema sala-fliperama sala-oficina   # e sala-, casca-, ilha-<lugar>
scripts/mundo/blender/longe.sh && node scripts/mundo/blender/assentos.mjs
node scripts/mundo/assar/assar.mjs movimentos && node scripts/mundo/assar/assar.mjs chao    # com a bancada ligada
```

`--rapido`, antes dos nomes, assa a luz com menos qualidade. Os bichos têm receita própria, em `bichinhos.md`.
